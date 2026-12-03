import { useState } from 'react'

const EVENTS_API_URL = 'http://localhost:8080/api/events'
const CATEGORIES = ['Tech', 'Cultural', 'Sports', 'Career', 'Club']

function EventForm({ onEventCreated }) {
  const [title, setTitle] = useState('')
  const [venue, setVenue] = useState('')
  const [category, setCategory] = useState(CATEGORIES[0])
  const [capacity, setCapacity] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')

    const parsedCapacity = capacity === '' ? 0 : Number(capacity)

    try {
      setSubmitting(true)
      const response = await fetch(EVENTS_API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          title,
          venue,
          category,
          capacity: Number.isNaN(parsedCapacity) ? 0 : parsedCapacity,
        }),
      })

      let data = null
      try {
        data = await response.json()
      } catch {
        data = null
      }

      if (!response.ok) {
        setError(data?.error || `Failed to create event (status ${response.status})`)
        return
      }

      onEventCreated(data)
      setTitle('')
      setVenue('')
      setCategory(CATEGORIES[0])
      setCapacity('')
    } catch (err) {
      setError(err.message || 'Unable to create event.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className="event-form-card" aria-label="Add new event">
      <h2 className="event-form-card__title">Add Event</h2>

      {error && (
        <p className="event-form__error" role="alert">
          {error}
        </p>
      )}

      <form className="event-form" onSubmit={handleSubmit} noValidate>
        <div className="event-form__field">
          <label className="event-form__label" htmlFor="event-title">
            Title
          </label>
          <input
            id="event-title"
            className="event-form__input"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. AI Study Jam"
          />
        </div>

        <div className="event-form__field">
          <label className="event-form__label" htmlFor="event-venue">
            Venue
          </label>
          <input
            id="event-venue"
            className="event-form__input"
            type="text"
            value={venue}
            onChange={(e) => setVenue(e.target.value)}
            placeholder="e.g. Room 302"
          />
        </div>

        <div className="event-form__field">
          <label className="event-form__label" htmlFor="event-category">
            Category
          </label>
          <select
            id="event-category"
            className="event-form__input"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            {CATEGORIES.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>

        <div className="event-form__field">
          <label className="event-form__label" htmlFor="event-capacity">
            Seats
          </label>
          <input
            id="event-capacity"
            className="event-form__input"
            type="number"
            value={capacity}
            onChange={(e) => setCapacity(e.target.value)}
            placeholder="e.g. 50"
          />
        </div>

        <div className="event-form__actions">
          <button
            className="btn btn--primary"
            type="submit"
            disabled={submitting}
          >
            {submitting ? 'Adding…' : 'Add Event'}
          </button>
        </div>
      </form>
    </section>
  )
}

export default EventForm
