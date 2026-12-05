import { useEffect, useState } from "react"
import { Link, useNavigate, useParams } from "react-router-dom"
import api from "../api/client"
import { errorMessage } from "../api/errorMessage"
import { useEmployee } from "../hooks/useEmployee"

const fields = [
    { name: "first_name", label: "First name", type: "text" },
    { name: "last_name", label: "Last name", type: "text" },
    { name: "email", label: "Email address", type: "email" },
    { name: "position", label: "Position", type: "text" },
    { name: "department", label: "Department", type: "text" },
    { name: "salary", label: "Annual salary (CAD)", type: "number" },
    { name: "date_of_joining", label: "Date of joining", type: "date" }
]

export default function EmployeeFormPage({ edit = false }) {
    const { id } = useParams()
    const { employee, loading, error, retry } = useEmployee(edit ? id : null)

    if (edit && loading) {
        return <main className="page"><p className="panel" role="status">Loading employee…</p></main>
    }

    if (edit && error) {
        return <main className="page"><Link className="back-link" to="/employees">Back to employees</Link>
            <div className="panel"><p className="notice error" role="alert">{error}</p>
                <button className="button" onClick={retry}>Try again</button></div></main>
    }

    return <EmployeeForm key={edit ? id : "new"} employee={edit ? employee : null} />
}

function EmployeeForm({ employee }) {
    const editing = Boolean(employee)
    const navigate = useNavigate()
    const [values, setValues] = useState({
        first_name: employee?.first_name ?? "",
        last_name: employee?.last_name ?? "",
        email: employee?.email ?? "",
        position: employee?.position ?? "",
        department: employee?.department ?? "",
        salary: employee ? String(employee.salary) : "",
        date_of_joining: employee?.date_of_joining?.slice(0, 10) ?? ""
    })
    const [picture, setPicture] = useState(null)
    const [preview, setPreview] = useState("")
    const [pictureError, setPictureError] = useState("")
    const [errors, setErrors] = useState({})
    const [failure, setFailure] = useState("")
    const [pending, setPending] = useState(false)

    useEffect(() => {
        return () => {
            if (preview) URL.revokeObjectURL(preview)
        }
    }, [preview])

    function update(event) {
        const { name, value } = event.target
        setValues((previous) => ({ ...previous, [name]: value }))
        setErrors((previous) => ({ ...previous, [name]: "" }))
        setFailure("")
    }

    function choosePicture(event) {
        const selected = event.target.files?.[0]
        setPicture(null)
        setPreview("")
        setPictureError("")
        setFailure("")

        if (!selected) return

        if (!["image/jpeg", "image/png", "image/webp"].includes(selected.type)) {
            setPictureError("Choose a JPEG, PNG or WebP image.")
            event.target.value = ""
            return
        }

        if (selected.size > 2 * 1024 * 1024) {
            setPictureError("Profile picture must be 2 MB or smaller.")
            event.target.value = ""
            return
        }

        setPicture(selected)
        setPreview(URL.createObjectURL(selected))
    }

    async function submit(event) {
        event.preventDefault()
        if (pending) return

        const nextErrors = {}
        for (const name of ["first_name", "last_name", "position", "department"]) {
            if (!values[name].trim() || values[name].trim().length > 100) {
                nextErrors[name] = "Enter between 1 and 100 characters."
            }
        }

        if (values.email.trim().length > 254 ||
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) {
            nextErrors.email = "Enter a valid email address."
        }

        const salary = Number(values.salary)
        if (!Number.isFinite(salary) || salary <= 0) {
            nextErrors.salary = "Enter a salary greater than zero."
        }

        const dateText = values.date_of_joining
        const date = new Date(`${dateText}T00:00:00.000Z`)
        if (!/^\d{4}-\d{2}-\d{2}$/.test(dateText) ||
            Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== dateText) {
            nextErrors.date_of_joining = "Enter a valid date."
        }

        setErrors(nextErrors)
        setFailure("")
        if (Object.keys(nextErrors).length || pictureError) return

        setPending(true)
        try {
            const data = new FormData()
            for (const field of fields) {
                data.append(field.name, values[field.name].trim())
            }
            if (picture) data.append("profile_picture", picture)

            if (editing) {
                await api.put(`/api/v1/emp/employees/${employee._id}`, data)
            } else {
                await api.post("/api/v1/emp/employees", data)
            }

            navigate(editing ? `/employees/${employee._id}` : "/employees", {
                replace: true,
                state: { success: editing ? "Employee updated successfully." : "Employee added successfully." }
            })
        } catch (error) {
            setFailure(errorMessage(error))
        } finally {
            setPending(false)
        }
    }

    return (
        <main className="page form-page">
            <Link className="back-link" to="/employees">Back to employees</Link>
            <div className="page-heading">
                <h1>{editing ? "Edit employee" : "Add employee"}</h1>
                <p className="muted">{editing ? "Update the details or choose a replacement picture." : "Enter the employee’s details. A profile picture is optional."}</p>
            </div>
            <form className="panel employee-form" onSubmit={submit} noValidate>
                {failure && <p className="notice error" role="alert">{failure}</p>}
                <fieldset disabled={pending}>
                    <div className="form-grid">
                        {fields.map((field) => <div className="field" key={field.name}>
                            <label htmlFor={field.name}>{field.label}</label>
                            <input id={field.name} name={field.name} type={field.type}
                                value={values[field.name]} onChange={update} required
                                step={field.type === "number" ? "any" : undefined}
                                aria-invalid={Boolean(errors[field.name])}
                                aria-describedby={errors[field.name] ? `${field.name}-error` : undefined} />
                            {errors[field.name] && <span className="field-error" id={`${field.name}-error`}>
                                {errors[field.name]}
                            </span>}
                        </div>)}
                    </div>
                    <div className="picture-picker">
                        <div className="field">
                            <label htmlFor="profile_picture">Profile picture (optional)</label>
                            <input id="profile_picture" name="profile_picture" type="file"
                                accept="image/jpeg,image/png,image/webp" onChange={choosePicture}
                                aria-invalid={Boolean(pictureError)}
                                aria-describedby={pictureError ? "picture-help picture-error" : "picture-help"} />
                            <p id="picture-help" className="field-hint picture-hint">JPEG, PNG or WebP. Maximum 2 MB. {editing && "Leave unselected to keep the current picture."}</p>
                            {pictureError && <p id="picture-error" className="field-error" role="alert">{pictureError}</p>}
                        </div>
                        {(preview || employee?.profile_picture) && <figure className="picture-preview">
                            <img src={preview || new URL(employee.profile_picture, api.defaults.baseURL).href}
                                alt={preview ? "Selected employee profile preview" : "Current employee profile picture"} />
                            <figcaption>{preview ? "Picture preview" : "Current picture"}</figcaption>
                        </figure>}
                    </div>
                    <div className="form-actions">
                        <button className="button" type="button" disabled={pending} onClick={() => navigate("/employees")}>Cancel</button>
                        <button className="button primary" type="submit" disabled={pending}>
                            {pending ? "Saving…" : editing ? "Save changes" : "Add employee"}
                        </button>
                    </div>
                </fieldset>
            </form>
        </main>
    )
}
