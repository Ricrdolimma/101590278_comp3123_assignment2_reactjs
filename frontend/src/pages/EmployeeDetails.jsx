import { Link, useLocation, useNavigate, useParams } from "react-router-dom"
import api from "../api/client"
import { useEmployee } from "../hooks/useEmployee"
import DeleteEmployeeButton from "../components/DeleteEmployeeButton"

export default function EmployeeDetails() {
    const { id } = useParams()
    const navigate = useNavigate()
    const location = useLocation()
    const { employee, loading, error, retry } = useEmployee(id)

    if (loading) {
        return <main className="page"><p className="panel" role="status">Loading employee…</p></main>
    }

    if (error) {
        return <main className="page"><Link className="back-link" to="/employees">Back to employees</Link>
            <div className="panel"><p className="notice error" role="alert">{error}</p>
                <button className="button" onClick={retry}>Try again</button></div></main>
    }

    const dateFormat = new Intl.DateTimeFormat("en-CA", { dateStyle: "medium", timeZone: "UTC" })
    const details = [
        ["Email address", employee.email],
        ["Position", employee.position],
        ["Department", employee.department],
        ["Annual salary", new Intl.NumberFormat("en-CA", { style: "currency", currency: "CAD" }).format(employee.salary)],
        ["Date of joining", dateFormat.format(new Date(employee.date_of_joining))],
        ["Employee ID", employee._id]
    ]
    if (employee.created_at) details.push(["Created", dateFormat.format(new Date(employee.created_at))])
    if (employee.updated_at) details.push(["Updated", dateFormat.format(new Date(employee.updated_at))])

    return (
        <main className="page form-page">
            <Link className="back-link" to="/employees">Back to employees</Link>
            <div className="page-heading heading-actions">
                <h1>Employee details</h1>
                <div className="row-actions">
                    <Link className="button primary" to={`/employees/${id}/edit`}>Edit employee</Link>
                    <DeleteEmployeeButton employee={employee} onDeleted={() => navigate("/employees", {
                        replace: true,
                        state: { success: "Employee deleted successfully." }
                    })} />
                </div>
            </div>
            {location.state?.success && <p className="notice success" role="status">{location.state.success}</p>}
            <section className="panel" aria-label="Employee details">
                <div className="detail-profile">
                    {employee.profile_picture ? <img className="detail-picture"
                        src={new URL(employee.profile_picture, api.defaults.baseURL).href}
                        alt={`${employee.first_name} ${employee.last_name}`} />
                        : <span className="detail-picture initials" aria-label="No profile picture">
                            {employee.first_name?.[0]}{employee.last_name?.[0]}</span>}
                    <div><h2>{employee.first_name} {employee.last_name}</h2>
                        <p className="muted">{employee.position}</p></div>
                </div>
                <dl className="detail-grid">{details.map(([label, value]) => <div key={label}>
                    <dt>{label}</dt><dd>{value}</dd>
                </div>)}</dl>
            </section>
        </main>
    )
}
