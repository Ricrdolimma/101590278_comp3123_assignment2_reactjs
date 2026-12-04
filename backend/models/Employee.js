const mongoose = require("mongoose")

const employeeSchema = new mongoose.Schema({
    first_name: {
        type: String,
        required: true,
        trim: true,
        maxlength: 100
    },
    last_name: {
        type: String,
        required: true,
        trim: true,
        maxlength: 100
    },
    email: {
        type: String,
        required: true,
        trim: true,
        lowercase: true,
        maxlength: 254,
        match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    },
    position: {
        type: String,
        required: true,
        trim: true,
        maxlength: 100
    },
    salary: {
        type: Number,
        required: true,
        validate: {
            validator: value => Number.isFinite(value) && value > 0,
            message: "Salary must be a positive number"
        }
    },
    date_of_joining: {
        type: Date,
        required: true
    },
    department: {
        type: String,
        required: true,
        trim: true,
        maxlength: 100
    },
        profile_picture: {
        type: String,
        default: ""
    },
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
        immutable: true
    }
}, {
    timestamps: {
        createdAt: "created_at",
        updatedAt: "updated_at"
    }
})

employeeSchema.index({ user: 1 })

module.exports = mongoose.model("Employee", employeeSchema)
