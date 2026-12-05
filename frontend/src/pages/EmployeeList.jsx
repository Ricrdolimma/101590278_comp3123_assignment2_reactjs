import { useEffect, useState } from "react"
import { Link, useLocation } from "react-router-dom"
import api from "../api/client"
import { errorMessage } from "../api/errorMessage"
import DeleteEmployeeButton from "../components/DeleteEmployeeButton"

export default function EmployeeList() {
    const location = useLocation()
    const [employees, setEmployees] = useState([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState("")
    const [reload, setReload] = useState(0)
    const [success, setSuccess] = useState("")

    useEffect(() => {
        const controller = new AbortController()
        api.get("/api/v1/emp/employees", { signal: controller.signal })
            .then(({ data }) => {
                if (controller.signal.aborted) return
                if (!Array.isArray(data.employees)) throw new Error("Invalid employee response")
                setEmployees(data.employees)
            })
            .catch((failure) => {
                if (!controller.signal.aborted) setError(errorMessage(failure))
            })
            .finally(() => {
                if (!controller.signal.aborted) setLoading(false)
            })

        return () => controller.abort()
    }, [reload])

    function retry() {
        setLoading(true)
        setError("")
        setReload((value) => value + 1)
    }

    function handleDeleted(id) {
        setEmployees((current) => current.filter((employee) => employee._id !== id))
        setSuccess("Employee deleted successfully.")
    }

    return (
        <main className="page">
            <div className="page-heading heading-actions">
                <div>
                    <h1>Employees</h1>
                    <p className="muted">Employee records in your workspace.</p>
                </div>
                <Link className="button primary" to="/employees/add">Add employee</Link>
            </div>
            {(success || location.state?.success) && <p className="notice success" role="status">{success || location.state.success}</p>}
            {loading ? <p className="panel" role="status">Loading employees…</p>
                : error ? <div className="panel"><p className="notice error" role="alert">{error}</p>
                    <button className="button" onClick={retry}>Try again</button></div>
                    : employees.length === 0 ? <div className="panel empty-state"><h2>No employees yet</h2>
                        <p className="muted">Your employee records will appear here.</p></div>
                        : <div className="table-container"><table>
                            <caption className="sr-only">Your employees</caption>
                            <thead><tr><th scope="col">Employee</th><th scope="col">Position</th>
                                <th scope="col">Department</th><th scope="col">Salary</th><th scope="col">Joined</th><th scope="col">Actions</th></tr></thead>
                            <tbody>{employees.map((employee) => <tr key={employee._id}>
                                <td><div className="employee-name">
                                    {employee.profile_picture ? <img className="avatar" src={new URL(employee.profile_picture, api.defaults.baseURL).href} alt="" />
                                        : <span className="avatar initials" aria-hidden="true">{employee.first_name?.[0]}{employee.last_name?.[0]}</span>}
                                    <div><strong>{employee.first_name} {employee.last_name}</strong><span className="employee-email">{employee.email}</span></div>
                                </div></td>
                                <td>{employee.position}</td><td>{employee.department}</td>
                                <td>{new Intl.NumberFormat("en-CA", { style: "currency", currency: "CAD", maximumFractionDigits: 0 }).format(employee.salary)}</td>
                                <td>{new Intl.DateTimeFormat("en-CA", { dateStyle: "medium", timeZone: "UTC" }).format(new Date(employee.date_of_joining))}</td>
                                <td><div className="row-actions">
                                    <Link className="button" to={`/employees/${employee._id}`} aria-label={`View ${employee.first_name} ${employee.last_name}`}>View</Link>
                                    <Link className="button" to={`/employees/${employee._id}/edit`} aria-label={`Edit ${employee.first_name} ${employee.last_name}`}>Edit</Link>
                                    <DeleteEmployeeButton employee={employee} onDeleted={handleDeleted} />
                                </div></td>
                            </tr>)}</tbody>
                        </table></div>}
        </main>
    )
}
