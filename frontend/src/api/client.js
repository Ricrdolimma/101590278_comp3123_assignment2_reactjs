import axios from "axios"

const api = axios.create({
    baseURL: import.meta.env.VITE_API_BASE_URL,
    timeout: 15000
})

api.interceptors.request.use((config) => {
    const token = localStorage.getItem("token")

    if (token) {
        config.headers.Authorization = `Bearer ${token}`
    }

    return config
})

api.interceptors.response.use(
    (response) => response,
    (error) => {
        const currentToken = localStorage.getItem("token")
        const sentToken = error.config?.headers?.Authorization

        if (
            error.response?.status === 401 &&
            currentToken &&
            sentToken === `Bearer ${currentToken}`
        ) {
            localStorage.removeItem("token")
            window.dispatchEvent(new Event("session-expired"))
        }

        return Promise.reject(error)
    }
)

export default api
