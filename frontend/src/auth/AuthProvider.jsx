import { useEffect, useState } from "react"
import api from "../api/client"
import { AuthContext } from "./AuthContext"

export default function AuthProvider({ children }) {
    const [token, setToken] = useState(() => localStorage.getItem("token"))
    const [sessionMessage, setSessionMessage] = useState("")

    useEffect(() => {
        function handleExpiredSession() {
            setToken(null)
            setSessionMessage("Your session has expired. Please log in again.")
        }

        function handleStorageChange(event) {
            if (event.key === "token" || event.key === null) {
                setToken(localStorage.getItem("token"))
                setSessionMessage("")
            }
        }

        window.addEventListener("session-expired", handleExpiredSession)
        window.addEventListener("storage", handleStorageChange)

        return () => {
            window.removeEventListener("session-expired", handleExpiredSession)
            window.removeEventListener("storage", handleStorageChange)
        }
    }, [])

    async function login(credentials) {
        const response = await api.post("/api/v1/user/login", credentials)
        const receivedToken = response.data.token

        if (typeof receivedToken !== "string" || !receivedToken) {
            throw new Error("Login could not be completed. Please try again.")
        }

        localStorage.setItem("token", receivedToken)
        setToken(receivedToken)
        setSessionMessage("")
    }

    function logout() {
        localStorage.removeItem("token")
        setToken(null)
        setSessionMessage("")
    }

    return (
        <AuthContext.Provider value={{ token, login, logout, sessionMessage }}>
            {children}
        </AuthContext.Provider>
    )
}
