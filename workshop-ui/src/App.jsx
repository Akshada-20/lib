import { useCallback, useEffect, useState } from 'react'
import './App.css'
import EventCard from './EventCard.jsx'
import EventForm from './EventForm.jsx'

const EVENTS_API_URL = 'http://localhost:8080/api/events'

async function readErrorMessage(response, fallback) {
  try {
    const data = await response.json()
    return data?.error || fallback
  } catch {
    return fallback
  }
}

function App() {
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadEvents = useCallback(async ({ clearError = true, showLoading = true } = {}) => {
    try {
      if (showLoading) {
        setLoading(true)
      }
      if (clearError) {
        setError('')
      }

      const response = await fetch(EVENTS_API_URL)
      if (!response.ok) {
        const message = await readErrorMessage(
          response,
          `Failed to load events (status ${response.status})`,
        )
        throw new Error(message)
      }

      const data = await response.json()
      setEvents(data)
    } catch (err) {
      setError(err.message || 'Unable to load events.')
    } finally {
      if (showLoading) {
        setLoading(false)
      }
    }
  }, [])

  useEffect(() => {
    loadEvents()
  }, [loadEvents])

  function handleEventCreated(newEvent) {
    setError('')
    setEvents((prev) => [...prev, newEvent])
  }

  async function handleBookSeat(id) {
    setError('')
    try {
      const response = await fetch(`${EVENTS_API_URL}/${id}/book`, {
        method: 'POST',
      })

      if (!response.ok) {
        const message = await readErrorMessage(
          response,
          `Failed to book seat (status ${response.status})`,
        )
        setError(message)
        await loadEvents({ clearError: false, showLoading: false })
        return
      }

      const updatedEvent = await response.json()
      setEvents((prev) =>
        prev.map((event) => (event.id === updatedEvent.id ? updatedEvent : event)),
      )
    } catch (err) {
      setError(err.message || 'Unable to book seat.')
      await loadEvents({ clearError: false, showLoading: false })
    }
  }

  async function handleDeleteEvent(id) {
    setError('')
    try {
      const response = await fetch(`${EVENTS_API_URL}/${id}`, {
        method: 'DELETE',
      })

      if (!response.ok) {
        const message = await readErrorMessage(
          response,
          `Failed to delete event (status ${response.status})`,
        )
        setError(message)
        await loadEvents({ clearError: false, showLoading: false })
        return
      }

      setEvents((prev) => prev.filter((event) => event.id !== id))
    } catch (err) {
      setError(err.message || 'Unable to delete event.')
      await loadEvents({ clearError: false, showLoading: false })
    }
  }

  return (
    <main className="events-page">
      <header className="events-page__header">
        <h1>Campus Events</h1>
      </header>

      <EventForm onEventCreated={handleEventCreated} />

      {error && (
        <p className="events-status events-status--error events-banner" role="alert">
          {error}
        </p>
      )}

      {loading && <p className="events-status">Loading events…</p>}

      {!loading && !error && events.length === 0 && (
        <p className="events-status">No events available.</p>
      )}

      {!loading && events.length > 0 && (
        <section className="events-grid" aria-label="Events list">
          {events.map((event) => (
            <EventCard
              key={event.id}
              event={event}
              onBookSeat={handleBookSeat}
              onDeleteEvent={handleDeleteEvent}
            />
          ))}
        </section>
      )}
    </main>
  )
}

export default App
