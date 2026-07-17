import { useEffect, useMemo, useState } from 'react'
import './App.css'
import { createResourceNotesApi } from './api/createResourceNotesApi'
import { ResourceNotesSection } from './components/ResourceNotesSection'

type HealthResponse = {
  status: string
  service: string
  db: string
  schemaBootstrap: string
  timestamp: string
}

function App() {
  const [health, setHealth] = useState<HealthResponse | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const resourceNotesApi = useMemo(() => createResourceNotesApi(), [])

  useEffect(() => {
    let cancelled = false

    async function loadHealth() {
      setLoading(true)
      setError(null)
      try {
        const response = await fetch('/api/health')
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`)
        }
        const data = (await response.json()) as HealthResponse
        if (!cancelled) {
          setHealth(data)
        }
      } catch (err) {
        if (!cancelled) {
          setHealth(null)
          setError(err instanceof Error ? err.message : 'unknown error')
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    void loadHealth()
    return () => {
      cancelled = true
    }
  }, [])

  return (
    <main className="app-main">
      <h1>my-webapp</h1>
      <p className="app-lead">React + Spring Boot + MySQL local scaffold.</p>

      <ResourceNotesSection api={resourceNotesApi} />

      <section className="health-section">
        <h2>Backend health</h2>
        {loading && <p className="rn-muted">Checking `/api/health`…</p>}
        {!loading && error && (
          <p className="rn-error">
            Failed to reach API: {error}. Start MySQL and `apps/api`, then refresh.
          </p>
        )}
        {!loading && health && (
          <ul className="health-list">
            <li>status: {health.status}</li>
            <li>service: {health.service}</li>
            <li>db: {health.db}</li>
            <li>schemaBootstrap: {health.schemaBootstrap}</li>
            <li>timestamp: {health.timestamp}</li>
          </ul>
        )}
      </section>
    </main>
  )
}

export default App
