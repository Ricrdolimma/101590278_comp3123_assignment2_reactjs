import { Link, Navigate, Route, Routes, useNavigate } from "react-router-dom"
import { useAuth } from "./auth/AuthContext"
import ProtectedRoute from "./auth/ProtectedRoute"
import AuthPage from "./pages/AuthPage"
import EmployeeList from "./pages/EmployeeList"
import EmployeeForm from "./pages/EmployeeForm"
import EmployeeDetails from "./pages/EmployeeDetails"
import "./App.css"

export default function App() {
    const { token, logout } = useAuth()
    const navigate = useNavigate()

    function handleLogout() {
        logout()
        navigate("/login", { replace: true })
    }

    return (
        <>
            <header className="site-header">
                <Link className="brand" to={token ? "/employees" : "/login"}>EmployeeDesk</Link>
                <nav aria-label="Main navigation">
                    {token ? <><Link to="/employees">Employees</Link>
                        <button className="button" onClick={handleLogout}>Log out</button></>
                        : <><Link to="/login">Log in</Link><Link className="button" to="/signup">Create account</Link></>}
                </nav>
            </header>
            <Routes key={token ?? "guest"}>
                <Route path="/" element={<Navigate to={token ? "/employees" : "/login"} replace />} />
                <Route path="/login" element={<AuthPage key="login" />} />
                <Route path="/signup" element={<AuthPage key="signup" signup />} />
                <Route element={<ProtectedRoute />}>
                    <Route path="/employees" element={<EmployeeList />} />
                    <Route path="/employees/add" element={<EmployeeForm key="add" />} />
                    <Route path="/employees/:id" element={<EmployeeDetails />} />
                    <Route path="/employees/:id/edit" element={<EmployeeForm key="edit" edit />} />
                </Route>
                <Route path="*" element={<main className="page"><div className="panel empty-state">
                    <h1>Page not found</h1><p className="muted">Check the address or return to your workspace.</p>
                    <Link className="button primary" to={token ? "/employees" : "/login"}>Go back</Link>
                </div></main>} />
            </Routes>
        </>
    )
}
