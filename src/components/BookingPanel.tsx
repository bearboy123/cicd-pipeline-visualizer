'use client';

import { useEffect, useState } from 'react';
import { createBooking, getBookings, type Booking } from '@/lib/api-client';

const DEFAULT_RESOURCE = 'vehicle-1';

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Unable to complete booking request.';
}

export function BookingPanel() {
  const [resource, setResource] = useState(DEFAULT_RESOURCE);
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const [owner, setOwner] = useState('');
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function loadBookings(forResource: string) {
    setIsLoading(true);
    try {
      setBookings(await getBookings(forResource));
      setError(null);
    } catch (loadError) {
      setError(errorMessage(loadError));
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void loadBookings(DEFAULT_RESOURCE);
  }, []);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSaving(true);
    setError(null);
    try {
      await createBooking({
        resource: resource.trim(),
        start: new Date(start).toISOString(),
        end: new Date(end).toISOString(),
        owner: owner.trim(),
      });
      setStart('');
      setEnd('');
      setOwner('');
      await loadBookings(resource.trim());
    } catch (saveError) {
      setError(errorMessage(saveError));
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <section aria-labelledby="booking-heading" style={{ marginTop: 24 }}>
      <h2 id="booking-heading">Bookings</h2>
      <form onSubmit={handleSubmit} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12, maxWidth: 900 }}>
        <label style={{ display: 'grid', gap: 4 }}>
          Resource
          <input required value={resource} onChange={(event) => setResource(event.target.value)} />
        </label>
        <label style={{ display: 'grid', gap: 4 }}>
          Start
          <input required type="datetime-local" value={start} onChange={(event) => setStart(event.target.value)} />
        </label>
        <label style={{ display: 'grid', gap: 4 }}>
          End
          <input required type="datetime-local" value={end} onChange={(event) => setEnd(event.target.value)} />
        </label>
        <label style={{ display: 'grid', gap: 4 }}>
          Owner
          <input required value={owner} onChange={(event) => setOwner(event.target.value)} />
        </label>
        <div style={{ display: 'flex', alignItems: 'end', gap: 8 }}>
          <button type="submit" disabled={isSaving}>{isSaving ? 'Reserving…' : 'Reserve'}</button>
          <button type="button" disabled={isLoading || !resource.trim()} onClick={() => void loadBookings(resource.trim())}>
            Refresh list
          </button>
        </div>
      </form>
      {error && <p role="alert">{error}</p>}
      <ul aria-label="Bookings" style={{ paddingLeft: 20 }}>
        {isLoading ? <li>Loading bookings…</li> : bookings.length === 0 ? <li>No bookings for this resource.</li> : bookings.map((booking) => (
          <li key={booking.id}>
            <strong>{booking.resource}</strong> · {booking.owner} ·{' '}
            <time dateTime={booking.start}>{new Date(booking.start).toLocaleString()}</time>
            {' – '}
            <time dateTime={booking.end}>{new Date(booking.end).toLocaleString()}</time>
          </li>
        ))}
      </ul>
    </section>
  );
}
