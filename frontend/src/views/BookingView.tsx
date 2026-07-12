import React, { useCallback, useEffect, useState } from 'react';

import ResourceBooking from '../components/ResourceBooking';
import { type Resource } from '../types/booking';
import { apiUrl, authHeaders } from '../utils/auth';

const RESOURCE_API_BASE = apiUrl('/api/resources');

export default function BookingView(): JSX.Element {
  const [resources, setResources] = useState<Resource[]>([]);
  const [selectedId, setSelectedId] = useState<number | ''>('');
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>('');

  const load = useCallback(async (): Promise<void> => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch(RESOURCE_API_BASE, { headers: authHeaders() });
      const data = (await response.json().catch(() => ({}))) as { resources?: Resource[]; error?: string };
      if (!response.ok) {
        throw new Error(data.error || 'Failed to load resources.');
      }
      const list = data.resources ?? [];
      setResources(list);
      setSelectedId(list.length > 0 ? list[0].id : '');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load resources.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  function handleResourceChange(event: React.ChangeEvent<HTMLSelectElement>): void {
    const value = event.target.value;
    setSelectedId(value === '' ? '' : Number(value));
  }

  return (
    <main className="admin-page">
      <div className="admin-panel">
        <header className="admin-hero">
          <div className="admin-hero-row">
            <div>
              <p className="eyebrow">Shared resources</p>
              <h1>Book a Resource</h1>
              <p>Reserve rooms, vehicles, and equipment with zero-overlap guarantees enforced at the database level.</p>
            </div>
          </div>
        </header>

        {error ? (
          <div className="status-banner" style={{ color: 'var(--error-text)', background: 'var(--error-bg)', borderColor: 'rgba(180,35,24,0.12)' }}>
            {error}
          </div>
        ) : null}

        {loading ? <div className="empty-card">Loading resources…</div> : null}

        {!loading && resources.length === 0 ? <div className="empty-card">No resources are available to book.</div> : null}

        {!loading && resources.length > 0 ? (
          <section className="form-card">
            <div className="section-header">
              <div>
                <h3 className="section-title" style={{ fontSize: '1.25rem' }}>Choose a resource</h3>
                <p className="section-copy">Select the resource you want to reserve.</p>
              </div>
            </div>
            <label className="field">
              <span className="field-label">Resource</span>
              <select className="field-select" value={selectedId} onChange={handleResourceChange}>
                {resources.map((resource) => (
                  <option key={resource.id} value={resource.id}>
                    {resource.name} ({resource.type})
                  </option>
                ))}
              </select>
            </label>
          </section>
        ) : null}

        {selectedId !== '' ? (
          <ResourceBooking resourceId={selectedId} onBookingSuccess={load} />
        ) : null}
      </div>
    </main>
  );
}
