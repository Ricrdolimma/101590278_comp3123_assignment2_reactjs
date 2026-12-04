const multer = require("multer")

const allowedImageTypes = new Set([
    "image/jpeg",
    "image/png",
    "image/webp"
])

const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: 2 * 1024 * 1024,
        files: 1,
        fields: 10
    },
    fileFilter: (request, file, callback) => {
        if (!allowedImageTypes.has(file.mimetype)) {
            const error = new Error(
                "Profile picture must be a JPEG, PNG or WebP image."
            )
            error.status = 400
            return callback(error)
        }

        callback(null, true)
    }
})

module.exports = upload