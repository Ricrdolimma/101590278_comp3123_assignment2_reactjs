import { useRef, useState } from "react"
import api from "../api/client"
import { errorMessage } from "../api/errorMessage"

export default function DeleteEmployeeButton({ employee, onDeleted }) {
    const dialog = useRef(null)
    const [pending, setPending] = useState(false)
    const [error, setError] = useState("")
    const fullName = `${employee.first_name} ${employee.last_name}`
    const titleId = `delete-title-${employee._id}`
    const descriptionId = `delete-description-${employee._id}`

    function openConfirmation() {
        setError("")
        dialog.current.showModal()
    }

    async function confirmDelete() {
        if (pending) return
        setPending(true)
        setError("")

        try {
            await api.delete("/api/v1/emp/employees", {
                params: { eid: employee._id }
            })
            dialog.current?.close()
            onDeleted(employee._id)
        } catch (failure) {
            setError(errorMessage(failure))
        } finally {
            setPending(false)
        }
    }

    return (
        <>
            <button className="button danger" type="button"
                onClick={openConfirmation} aria-label={`Delete ${fullName}`}>
                Delete
            </button>
            <dialog className="confirmation-dialog" ref={dialog}
                aria-labelledby={titleId} aria-describedby={descriptionId}
                onCancel={(event) => { if (pending) event.preventDefault() }}>
                <h2 id={titleId}>Delete employee?</h2>
                <p id={descriptionId}>Delete {fullName} and their profile picture? This action is permanent.</p>
                {error && <p className="notice error" role="alert">{error}</p>}
                <div className="form-actions">
                    <button className="button" type="button" autoFocus disabled={pending}
                        onClick={() => dialog.current.close()}>Cancel</button>
                    <button className="button danger-solid" type="button" disabled={pending}
                        onClick={confirmDelete}>{pending ? "Deleting…" : "Delete employee"}</button>
                </div>
            </dialog>
        </>
    )
}
