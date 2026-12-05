import { useEffect, useState } from "react"
import api from "../api/client"
import { errorMessage } from "../api/errorMessage"

export function useEmployee(id) {
    const [result, setResult] = useState({ id: null, employee: null, error: "", loading: true })
    const [attempt, setAttempt] = useState(0)

    useEffect(() => {
        if (!id) return
        const controller = new AbortController()

        api.get(`/api/v1/emp/employees/${id}`, { signal: controller.signal })
            .then(({ data }) => {
                if (controller.signal.aborted) return
                if (!data.employee) throw new Error("Invalid employee response")
                setResult({ id, employee: data.employee, error: "", loading: false })
            })
            .catch((error) => {
                if (!controller.signal.aborted) {
                    setResult({ id, employee: null, error: errorMessage(error), loading: false })
                }
            })

        return () => controller.abort()
    }, [id, attempt])

    function retry() {
        setResult({ id, employee: null, error: "", loading: true })
        setAttempt((value) => value + 1)
    }

    if (result.id !== id) {
        return { employee: null, loading: true, error: "", retry }
    }

    return { ...result, retry }
}
