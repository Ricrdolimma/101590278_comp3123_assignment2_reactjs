const path = require("node:path")
const { randomUUID } = require("node:crypto")
const fs = require("node:fs/promises")

const uploadsDirectory = path.join(__dirname, "..", "uploads")

function getImageExtension(file) {
    const buffer = file.buffer

    const isJpeg =
        buffer.length >= 3 &&
        buffer[0] === 0xff &&
        buffer[1] === 0xd8 &&
        buffer[2] === 0xff

    const isPng =
        buffer.length >= 8 &&
        buffer.subarray(0, 8).equals(
            Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
        )

    const isWebp =
        buffer.length >= 12 &&
        buffer.toString("ascii", 0, 4) === "RIFF" &&
        buffer.toString("ascii", 8, 12) === "WEBP"

    if (file.mimetype === "image/jpeg" && isJpeg) {
        return ".jpg"
    }

    if (file.mimetype === "image/png" && isPng) {
        return ".png"
    }

    if (file.mimetype === "image/webp" && isWebp) {
        return ".webp"
    }

    const error = new Error(
        "The file contents do not match an allowed image type."
    )
    error.status = 400
    throw error
}

async function saveProfilePicture(file) {
    const extension = getImageExtension(file)
    const filename = `${randomUUID()}${extension}`

    await fs.mkdir(uploadsDirectory, { recursive: true })
    await fs.writeFile(
        path.join(uploadsDirectory, filename),
        file.buffer,
        { flag: "wx" }
    )

    return `/uploads/${filename}`
}

async function removeProfilePicture(picturePath) {
    if (!picturePath) {
        return
    }

    const generatedPath =
        /^\/uploads\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp)$/

    if (!generatedPath.test(picturePath)) {
        return
    }

    const filename = path.basename(picturePath)

    try {
        await fs.unlink(path.join(uploadsDirectory, filename))
    } catch (error) {
        if (error.code !== "ENOENT") {
            throw error
        }
    }
}

module.exports = {
    uploadsDirectory,
    saveProfilePicture,
    removeProfilePicture
}