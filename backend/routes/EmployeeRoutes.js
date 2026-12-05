const express = require("express")
const Employee = require("../models/Employee")
const authenticate = require("../middleware/authenticate")

const router = express.Router()
const upload = require("../middleware/upload")
const {
    saveProfilePicture,
    removeProfilePicture
} = require("../utils/profilePictures")


// Every employee route requires authentication.
router.use(authenticate)

router.post(
    "/employees",
    upload.single("profile_picture"),
    async (request, response, next) => {
        const body = request.body

        if (!body || typeof body !== "object" || Array.isArray(body)) {
            return response.status(400).json({
                error: "Employee fields are required"
            })
        }

        if (Object.prototype.hasOwnProperty.call(body, "user")) {
            return response.status(403).json({
                error: "You cannot set the employee owner"
            })
        }

        const allowedFields = [
            "first_name",
            "last_name",
            "email",
            "position",
            "salary",
            "date_of_joining",
            "department"
        ]

        const errors = []

        if (Object.keys(body).some(field => !allowedFields.includes(field))) {
            errors.push("Unexpected fields are not allowed")
        }

        for (const field of [
            "first_name",
            "last_name",
            "position",
            "department"
        ]) {
            if (
                typeof body[field] !== "string" ||
                body[field].trim().length === 0 ||
                body[field].trim().length > 100
            ) {
                errors.push(`${field} is required and must be 1-100 characters`)
            }
        }

        if (
            typeof body.email !== "string" ||
            body.email.trim().length > 254 ||
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email.trim())
        ) {
            errors.push("A valid email is required")
        }

        // Multipart form fields arrive as strings.
        let salary = body.salary

        if (
            request.is("multipart/form-data") &&
            typeof salary === "string"
        ) {
            salary = Number(salary.trim())
        }

        if (
            typeof salary !== "number" ||
            !Number.isFinite(salary) ||
            salary <= 0
        ) {
            errors.push("Salary must be a positive number")
        }

        const dateText = body.date_of_joining
        const joiningDate =
            typeof dateText === "string" &&
            /^\d{4}-\d{2}-\d{2}$/.test(dateText)
                ? new Date(`${dateText}T00:00:00.000Z`)
                : new Date("invalid")

        if (
            Number.isNaN(joiningDate.getTime()) ||
            joiningDate.toISOString().slice(0, 10) !== dateText
        ) {
            errors.push("date_of_joining must be a valid YYYY-MM-DD date")
        }

        if (errors.length > 0) {
            return response.status(400).json({
                error: "Validation failed",
                details: errors
            })
        }

        let picturePath = ""

        try {
            if (request.file) {
                picturePath = await saveProfilePicture(request.file)
            }

            const employee = await Employee.create({
                first_name: body.first_name.trim(),
                last_name: body.last_name.trim(),
                email: body.email.trim().toLowerCase(),
                position: body.position.trim(),
                salary,
                date_of_joining: joiningDate,
                department: body.department.trim(),
                profile_picture: picturePath,
                user: request.userId
            })

            return response.status(201).json({
                message: "Employee created",
                employee
            })
        } catch (error) {
            // Remove the new file if creating the database record failed.
            try {
                await removeProfilePicture(picturePath)
            } catch (cleanupError) {
                console.error("Picture cleanup failed:", cleanupError.name)
            }

            if (
                error.name === "ValidationError" ||
                error.name === "CastError"
            ) {
                return response.status(400).json({
                    error: "Invalid employee data"
                })
            }

            next(error)
        }
    }
)

router.get("/employees", async (request, response) => {
    try {
        const employees = await Employee.find({
            user: request.userId
        }).sort({ created_at: -1 })

        return response.status(200).json({ employees })
    } catch (error) {
        console.error("Employee list failed:", error.name)
        return response.status(500).json({
            error: "Internal server error"
        })
    }
})

// Keep this route before /employees/:eid.
router.get("/employees/search", async (request, response, next) => {
    const allowedFields = ["department", "position"]
    const query = request.query

    if (Object.keys(query).some(field => !allowedFields.includes(field))) {
        return response.status(400).json({
            error: "Only department and position search parameters are allowed"
        })
    }

    // Ownership is determined by the verified JWT, not by client input.
    const filter = {
        user: request.userId
    }

    let hasSearchTerm = false

    for (const field of allowedFields) {
        if (query[field] === undefined) continue

        if (
            typeof query[field] !== "string" ||
            query[field].trim().length === 0 ||
            query[field].trim().length > 100
        ) {
            return response.status(400).json({
                error: `${field} must be a string of 1-100 characters`
            })
        }

        const searchText = query[field].trim()

        // Treat regex characters as literal search text.
        const escapedText = searchText.replace(
            /[.*+?^${}()|[\]\\]/g,
            "\\$&"
        )

        filter[field] = {
            $regex: escapedText,
            $options: "i"
        }

        hasSearchTerm = true
    }

    if (!hasSearchTerm) {
        return response.status(400).json({
            error: "Provide a department or position to search"
        })
    }

    try {
        const employees = await Employee.find(filter)
            .sort({ created_at: -1 })

        return response.status(200).json({ employees })
    } catch (error) {
        next(error)
    }
})

router.get("/employees/:eid", async (request, response) => {
    const eid = request.params.eid

    if (!/^[0-9a-fA-F]{24}$/.test(eid)) {
        return response.status(400).json({
            error: "Invalid employee ID"
        })
    }

    try {
        const employee = await Employee.findOne({
            _id: eid,
            user: request.userId
        })

        if (!employee) {
            return response.status(404).json({
                error: "Employee not found"
            })
        }

        return response.status(200).json({ employee })
    } catch (error) {
        console.error("Employee lookup failed:", error.name)
        return response.status(500).json({
            error: "Internal server error"
        })
    }
})

router.put(
    "/employees/:eid",
    upload.single("profile_picture"),
    async (request, response, next) => {
        const eid = request.params.eid

        if (!/^[0-9a-fA-F]{24}$/.test(eid)) {
            return response.status(400).json({
                error: "Invalid employee ID"
            })
        }

        const body = request.body

        if (!body || typeof body !== "object" || Array.isArray(body)) {
            return response.status(400).json({
                error: "Employee fields are required"
            })
        }

        if (Object.prototype.hasOwnProperty.call(body, "user")) {
            return response.status(403).json({
                error: "You cannot set the employee owner"
            })
        }

        const allowedFields = [
            "first_name",
            "last_name",
            "email",
            "position",
            "salary",
            "date_of_joining",
            "department"
        ]

        const errors = []

        if (Object.keys(body).some(field => !allowedFields.includes(field))) {
            errors.push("Unexpected fields are not allowed")
        }

        for (const field of [
            "first_name",
            "last_name",
            "position",
            "department"
        ]) {
            if (
                typeof body[field] !== "string" ||
                body[field].trim().length === 0 ||
                body[field].trim().length > 100
            ) {
                errors.push(`${field} is required and must be 1-100 characters`)
            }
        }

        if (
            typeof body.email !== "string" ||
            body.email.trim().length > 254 ||
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email.trim())
        ) {
            errors.push("A valid email is required")
        }

        let salary = body.salary

        if (
            request.is("multipart/form-data") &&
            typeof salary === "string"
        ) {
            salary = Number(salary.trim())
        }

        if (
            typeof salary !== "number" ||
            !Number.isFinite(salary) ||
            salary <= 0
        ) {
            errors.push("Salary must be a positive number")
        }

        const dateText = body.date_of_joining
        const joiningDate =
            typeof dateText === "string" &&
            /^\d{4}-\d{2}-\d{2}$/.test(dateText)
                ? new Date(`${dateText}T00:00:00.000Z`)
                : new Date("invalid")

        if (
            Number.isNaN(joiningDate.getTime()) ||
            joiningDate.toISOString().slice(0, 10) !== dateText
        ) {
            errors.push("date_of_joining must be a valid YYYY-MM-DD date")
        }

        if (errors.length > 0) {
            return response.status(400).json({
                error: "Validation failed",
                details: errors
            })
        }

        let picturePath = ""
        let updateCommitted = false

        try {
            const ownershipFilter = {
                _id: eid,
                user: request.userId
            }

            // Check ownership before saving an uploaded file.
            const exists = await Employee.exists(ownershipFilter)

            if (!exists) {
                return response.status(404).json({
                    error: "Employee not found"
                })
            }

            const changes = {
                first_name: body.first_name.trim(),
                last_name: body.last_name.trim(),
                email: body.email.trim().toLowerCase(),
                position: body.position.trim(),
                salary,
                date_of_joining: joiningDate,
                department: body.department.trim(),
                updated_at: new Date()
            }

            if (request.file) {
                picturePath = await saveProfilePicture(request.file)
                changes.profile_picture = picturePath
            }

            // Return the previous record so cleanup uses the picture
            // replaced by this exact update, including concurrent updates.
            const previousEmployee = await Employee.findOneAndUpdate(
                ownershipFilter,
                { $set: changes },
                {
                    new: false,
                    runValidators: true,
                    timestamps: false
                }
            )

            if (!previousEmployee) {
                await removeProfilePicture(picturePath)

                return response.status(404).json({
                    error: "Employee not found"
                })
            }

            updateCommitted = true

            if (picturePath) {
                try {
                    await removeProfilePicture(
                        previousEmployee.profile_picture
                    )
                } catch (cleanupError) {
                    console.error(
                        "Old picture cleanup failed:",
                        cleanupError.name
                    )
                }
            }

            previousEmployee.set(changes)

            return response.status(200).json({
                message: "Employee updated",
                employee: previousEmployee
            })
        } catch (error) {
            if (!updateCommitted) {
                try {
                    await removeProfilePicture(picturePath)
                } catch (cleanupError) {
                    console.error(
                        "Picture cleanup failed:",
                        cleanupError.name
                    )
                }
            }

            if (
                error.name === "ValidationError" ||
                error.name === "CastError"
            ) {
                return response.status(400).json({
                    error: "Invalid employee data"
                })
            }

            next(error)
        }
    }
)

router.delete("/employees", async (request, response) => {
    const eid = request.query.eid

    if (typeof eid !== "string" || !/^[0-9a-fA-F]{24}$/.test(eid)) {
        return response.status(400).json({
            error: "Invalid employee ID"
        })
    }

    try {
        const employee = await Employee.findOneAndDelete({
            _id: eid,
            user: request.userId
        })

        if (!employee) {
            return response.status(404).json({
                error: "Employee not found"
            })
        }
        try {
            await removeProfilePicture(employee.profile_picture)
        } catch (cleanupError) {
            console.error(
                "Deleted employee picture cleanup failed:",
                cleanupError.name
            )
        }
        return response.status(204).send()
    } catch (error) {
        console.error("Employee deletion failed:", error.name)
        return response.status(500).json({
            error: "Internal server error"
        })
    }
})

module.exports = router