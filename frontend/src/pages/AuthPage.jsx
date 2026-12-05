import { useState } from "react"
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom"
import api from "../api/client"
import { errorMessage } from "../api/errorMessage"
import { useAuth } from "../auth/AuthContext"

function Field({ name, label, error, ...props }) {
    return (
        <div className="field">
            <label htmlFor={name}>{label}</label>
            <input id={name} name={name} aria-invalid={Boolean(error)}
                aria-describedby={error ? `${name}-error` : undefined} {...props} />
            {error && <span className="field-error" id={`${name}-error`}>{error}</span>}
        </div>
    )
}

export default function AuthPage({ signup = false }) {
    const { token, login, sessionMessage } = useAuth()
    const navigate = useNavigate()
    const location = useLocation()
    const [values, setValues] = useState({ username: "", email: "", identifier: "", password: "" })
    const [errors, setErrors] = useState({})
    const [failure, setFailure] = useState("")
    const [pending, setPending] = useState(false)

    if (token) return <Navigate to="/employees" replace />

    function update(event) {
        const { name, value } = event.target
        setValues((previous) => ({ ...previous, [name]: value }))
        setErrors((previous) => ({ ...previous, [name]: "" }))
        setFailure("")
    }

    async function submit(event) {
        event.preventDefault()
        if (pending) return

        const nextErrors = {}
        const passwordBytes = new TextEncoder().encode(values.password).length
        const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
        const usernamePattern = /^[a-z0-9_]{3,30}$/

        if (signup) {
            if (!usernamePattern.test(values.username.trim().toLowerCase())) {
                nextErrors.username = "Use 3–30 letters, numbers or underscores."
            }
            if (values.email.trim().length > 254 || !emailPattern.test(values.email.trim())) {
                nextErrors.email = "Enter a valid email address."
            }
            if (values.password.length < 8 || passwordBytes > 72 ||
                !/[A-Za-z]/.test(values.password) || !/[0-9]/.test(values.password)) {
                nextErrors.password = "Use at least 8 characters with a letter and a number, up to 72 bytes."
            }
        } else {
            const identifier = values.identifier.trim().toLowerCase()
            if (identifier.includes("@")) {
                if (identifier.length > 254 || !emailPattern.test(identifier)) {
                    nextErrors.identifier = "Enter a valid email address."
                }
            } else if (!usernamePattern.test(identifier)) {
                nextErrors.identifier = "Enter your username or email address."
            }
            if (!values.password || passwordBytes > 72) {
                nextErrors.password = "Enter your password, up to 72 bytes."
            }
        }

        setErrors(nextErrors)
        setFailure("")
        if (Object.keys(nextErrors).length) return

        setPending(true)
        try {
            if (signup) {
                await api.post("/api/v1/user/signup", {
                    username: values.username.trim().toLowerCase(),
                    email: values.email.trim().toLowerCase(),
                    password: values.password
                })
                navigate("/login", {
                    replace: true,
                    state: { success: "Account created. You can log in now." }
                })
            } else {
                const identifier = values.identifier.trim().toLowerCase()
                const credentials = { password: values.password }
                if (identifier.includes("@")) credentials.email = identifier
                else credentials.username = identifier
                await login(credentials)
                navigate("/employees", { replace: true })
            }
        } catch (error) {
            setFailure(errorMessage(error))
        } finally {
            setPending(false)
        }
    }

    return (
        <main className="auth-layout">
            <section className="auth-intro">
                <p className="eyebrow">Employee management</p>
                <h1>Your team.<br />In one place.</h1>
                <p>Keep employee details, departments and profile pictures organized in your own workspace.</p>
            </section>
            <section className="auth-card" aria-labelledby="auth-title">
                <h2 id="auth-title">{signup ? "Create an account" : "Welcome back"}</h2>
                <p className="muted">{signup ? "Set up your employee workspace." : "Log in to manage your employees."}</p>
                {!signup && location.state?.success && <p className="notice success" role="status">{location.state.success}</p>}
                {!signup && sessionMessage && <p className="notice" role="status">{sessionMessage}</p>}
                {failure && <p className="notice error" role="alert">{failure}</p>}
                <form onSubmit={submit} noValidate>
                    <fieldset disabled={pending}>
                        {signup ? <>
                            <Field name="username" label="Username" value={values.username}
                                onChange={update} error={errors.username} autoComplete="username" required />
                            <Field name="email" label="Email address" type="email" value={values.email}
                                onChange={update} error={errors.email} autoComplete="email" required />
                        </> : <Field name="identifier" label="Username or email" value={values.identifier}
                            onChange={update} error={errors.identifier} autoComplete="username" required />}
                        <Field name="password" label="Password" type="password" value={values.password}
                            onChange={update} error={errors.password}
                            autoComplete={signup ? "new-password" : "current-password"} required />
                        {signup && <p className="field-hint">At least 8 characters, including a letter and a number. Maximum 72 bytes.</p>}
                        <button className="button primary full-width" type="submit" disabled={pending}>
                            {pending ? "Please wait…" : signup ? "Create account" : "Log in"}
                        </button>
                    </fieldset>
                </form>
                <p className="auth-switch">{signup ? "Already have an account? " : "New here? "}
                    <Link to={signup ? "/login" : "/signup"}>{signup ? "Log in" : "Create an account"}</Link>
                </p>
            </section>
        </main>
    )
}
