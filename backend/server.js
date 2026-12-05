require("dotenv").config()

const express = require("express")
const mongoose = require("mongoose")
const helmet = require("helmet")
const cors = require("cors")
const { rateLimit } = require("express-rate-limit")

const User = require("./models/User")
const userRoutes = require("./routes/UserRoutes")
const employeeRoutes = require("./routes/EmployeeRoutes")
const { requestLogger, logEvent } = require("./middleware/logger")

const app = express()

const PORT = process.env.PORT || 8081
const corsOrigin = process.env.CORS_ORIGIN

const { uploadsDirectory } = require("./utils/profilePictures")
app.use("/uploads", express.static(uploadsDirectory, {
    dotfiles: "deny",
    index: false,
    setHeaders: (response) => {
        response.setHeader("Cross-Origin-Resource-Policy", "cross-origin")
        response.setHeader("X-Content-Type-Options", "nosniff")
    }
}))

// Check required configuration before starting the application.
if (!process.env.MONGODB_URI) {
    console.error("MONGODB_URI is missing from the environment")
    process.exit(1)
}

if (
    !process.env.JWT_SECRET ||
    Buffer.byteLength(process.env.JWT_SECRET, "utf8") < 32
) {
    console.error("JWT_SECRET must be set to at least 32 bytes")
    process.exit(1)
}

if (!corsOrigin || corsOrigin === "*") {
    console.error("CORS_ORIGIN must specify the frontend origin, not a wildcard")
    process.exit(1)
}

// Protect signup and login against excessive requests.
const authLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: 10,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
        error: "Too many authentication requests. Try again in one minute."
    }
})

// Log requests without recording passwords or tokens.
app.use(requestLogger)

// Configure CORS before authentication and routes.
app.use(cors({
    origin: corsOrigin,
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"]
}))

// Apply security headers and parse incoming JSON.
app.use(helmet())
app.use(express.json())

// Application routes.
app.use("/api/v1/user", authLimiter, userRoutes)
app.use("/api/v1/emp", employeeRoutes)

// Health check.
app.get("/health", (request, response) => {
    response.status(200).json({
        status: "ok",
        message: "API is running"
    })
})

// Handle unknown routes.
app.use((request, response) => {
    response.status(404).json({
        error: "Route not found"
    })
})

// Central error handler.
app.use((error, request, response, next) => {
    if (error.type === "entity.parse.failed") {
        return response.status(400).json({
            error: "Malformed JSON"
        })
    }

    if (error.name === "MulterError") {
        if (error.code === "LIMIT_FILE_SIZE") {
            return response.status(413).json({
                error: "Profile picture must be 2 MB or smaller."
            })
        }

        return response.status(400).json({
            error: "Invalid upload. Use one file named profile_picture and the employee fields."
        })
    }

    if (error.status === 400) {
        return response.status(400).json({
            error: error.message
        })
    }

    if (error.status === 404) {
        return response.status(404).json({
            error: "Resource not found"
        })
    }

    if (error.type === "entity.too.large") {
        return response.status(413).json({
            error: "Request is too large."
        })
    }

    console.error("Request failed:", error.name)

    return response.status(500).json({
        error: "Internal server error"
    })
})

// Connect to MongoDB before accepting requests.
mongoose.connect(process.env.MONGODB_URI, {
    dbName: "comp3123_assignment2"
})
    .then(async () => {
        await User.init()

        console.log("Connected to MongoDB")
        logEvent("MongoDB connection established")

        app.listen(PORT, () => {
            console.log(`Server is listening on port ${PORT}`)
            logEvent(`Server startup | port ${PORT}`)
        })
    })
    .catch(() => {
        console.error(
            "Could not connect to MongoDB. Check the database configuration and network access."
        )

        logEvent("MongoDB connection error")
        process.exit(1)
    })