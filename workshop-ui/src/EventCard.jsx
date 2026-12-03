import { useState } from 'react'

function EventCard({ event, onBookSeat, onDeleteEvent }) {
  const { id, title, venue, category, capacity, registered } = event
  const [booking, setBooking] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const seatsLeft = Math.max(0, capacity - registered)
  const isFull = seatsLeft === 0
  const fillRatio = capacity > 0 ? registered / capacity : 0
  const isAmber = !isFull && fillRatio > 0.8
  const fillPercent = Math.min(100, Math.round(fillRatio * 100))
  const categorySlug = (category || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')

  const progressFillClass = [
    'progress-bar__fill',
    isFull ? 'progress-bar__fill--full' : '',
    isAmber ? 'progress-bar__fill--amber' : '',
  ]
    .filter(Boolean)
    .join(' ')

  async function handleBook() {
    if (isFull || booking || deleting) return
    setBooking(true)
    try {
      await onBookSeat(id)
    } finally {
      setBooking(false)
    }
  }

  async function handleDelete() {
    if (deleting || booking) return
    if (!window.confirm(`Delete "${title}"?`)) {
      return
    }
    setDeleting(true)
    try {
      await onDeleteEvent(id)
    } finally {
      setDeleting(false)
    }
  }

  return (
    <article className={`event-card ${isFull ? 'event-card--full' : ''}`}>
      <div className="event-card__badges">
        <span
          className={`badge badge--category ${categorySlug ? `badge--${categorySlug}` : ''}`}
        >
          {category}
        </span>
        {isFull && <span className="badge badge--full">FULL</span>}
      </div>

      <h2 className="event-card__title">{title}</h2>
      <p className="event-card__venue">{venue}</p>

      <div className="event-card__capacity">
        <div
          className="progress-bar"
          role="progressbar"
          aria-valuenow={registered}
          aria-valuemin={0}
          aria-valuemax={capacity}
          aria-label={`${registered} of ${capacity} seats registered`}
        >
          <div
            className={progressFillClass}
            style={{ width: `${fillPercent}%` }}
          />
        </div>
        <p className="event-card__stats">
          {registered} / {capacity} registered · {seatsLeft}{' '}
          {seatsLeft === 1 ? 'seat' : 'seats'} left
        </p>

        <div className="event-card__actions">
          <button
            type="button"
            className="btn btn--primary event-card__book-btn"
            onClick={handleBook}
            disabled={isFull || booking || deleting}
          >
            {isFull ? 'Full' : booking ? 'Booking…' : 'Book a seat'}
          </button>
          <button
            type="button"
            className="btn btn--danger event-card__delete-btn"
            onClick={handleDelete}
            disabled={deleting || booking}
          >
            {deleting ? 'Deleting…' : 'Delete'}
          </button>
        </div>
      </div>
    </article>
  )
}

export default EventCard
