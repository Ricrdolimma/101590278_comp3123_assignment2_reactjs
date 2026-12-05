export function errorMessage(error) {
    if (!error.response) {
        return "Cannot reach the server. Check your connection and try again."
    }

    const { status, data } = error.response

    if (status === 429) {
        return "Too many requests. Please wait one minute before trying again."
    }

    if (status >= 500) {
        return "The server could not complete your request. Please try again."
    }

    if (Array.isArray(data?.details)) {
        const messages = data.details.filter((item) => typeof item === "string")
        if (messages.length) return messages.join(". ")
    }

    if (typeof data?.error === "string") return data.error

    return "Your request could not be completed. Please try again."
}
