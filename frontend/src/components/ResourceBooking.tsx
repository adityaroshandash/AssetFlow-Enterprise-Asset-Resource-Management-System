import React, { useState } from 'react';

import { type BookingPayload } from '../types/booking';
import { apiUrl, authHeaders } from '../utils/auth';

const BOOKING_API_BASE = apiUrl('/api/bookings');

interface ResourceBookingProps {
  resourceId: number;
  onBookingSuccess: () => void;
}

export default function ResourceBooking({ resourceId, onBookingSuccess }: ResourceBookingProps): JSX.Element {
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setError('');

    // Client-side guard: stop before any network call on an invalid window.
    if (startTime >= endTime) {
      setError('Start time must be before end time.');
      return;
    }

    setSubmitting(true);
    try {
      const payload: BookingPayload = {
        resource_id: resourceId,
        start_time: new Date(startTime).toISOString(),
        end_time: new Date(endTime).toISOString(),
      };

      const response = await fetch(BOOKING_API_BASE, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify(payload),
      });

      const data = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) {
        setError(data.error || 'Unable to create the booking.');
        return;
      }

      setStartTime('');
      setEndTime('');
      onBookingSuccess();
    } catch {
      setError('Unable to reach the booking service.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="form-card">
      <div className="section-header">
        <div>
          <h3 className="section-title" style={{ fontSize: '1.25rem' }}>Book this resource</h3>
          <p className="section-copy">Pick a start and end window. Overlapping bookings are blocked automatically.</p>
        </div>
      </div>

      <form className="form-grid" onSubmit={handleSubmit}>
        <label className="field">
          <span className="field-label">Start</span>
          <input
            type="datetime-local"
            value={startTime}
            onChange={(event): void => setStartTime(event.target.value)}
            className="field-input"
          />
        </label>

        <label className="field">
          <span className="field-label">End</span>
          <input
            type="datetime-local"
            value={endTime}
            onChange={(event): void => setEndTime(event.target.value)}
            className="field-input"
          />
        </label>

        <div className="actions-row" style={{ gridColumn: '1 / -1' }}>
          <button type="submit" className="primary-button" disabled={submitting}>
            {submitting ? 'Booking…' : 'Book resource'}
          </button>
        </div>

        {error ? (
          <div
            className="status-banner"
            style={{ gridColumn: '1 / -1', color: 'var(--error-text)', background: 'var(--error-bg)', borderColor: 'rgba(180,35,24,0.12)' }}
          >
            {error}
          </div>
        ) : null}
      </form>
    </section>
  );
}
