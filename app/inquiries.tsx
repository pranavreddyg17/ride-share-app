'use client';
import { useState } from 'react';
import type { State } from '@/lib/types';
type Inquiry = {
  id: string;
  name: string;
  email: string;
  role: string;
  message: string;
  created_at: string;
};
export function InquiryInbox({ state }: { state: State }) {
  const [rows, setRows] = useState<Inquiry[] | null>(null),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false),
    [summary, setSummary] = useState('');
  return (
    <section className="panel settings-card" style={{ marginTop: 24 }}>
      <div className="section-head">
        <h2>Community inbox</h2>
        <button
          className="btn"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            setError('');
            try {
              const res = await fetch(
                '/api/inquiries?mode=' + (state.demo ? 'practice' : 'pilot'),
              );
              const value = (await res.json()) as {
                error?: string;
                inquiries: Inquiry[];
              };
              if (!res.ok) throw new Error(value.error ?? 'Inbox unavailable');
              setRows(value.inquiries);
            } catch (e) {
              setError((e as Error).message);
            } finally {
              setBusy(false);
            }
          }}
        >
          {busy ? 'Loading…' : 'Check messages'}
        </button>
      </div>
      <p>
        Messages from the public Contact page. Review manually and reply through
        your organization’s email process.
      </p>
      {error && (
        <p role="alert" className="error-message">
          {error}
        </p>
      )}
      {rows?.length === 0 && (
        <p className="notice">
          {state.demo
            ? 'Practice mode doesn’t contain public inquiries.'
            : 'No messages yet.'}
        </p>
      )}
      {rows?.map((r) => (
        <article
          key={r.id}
          style={{ borderTop: '1px solid #e5e5e5', padding: '20px 0' }}
        >
          <strong>{r.name}</strong>
          <p style={{ fontSize: 14, margin: '6px 0' }}>
            <a href={'mailto:' + encodeURIComponent(r.email)}>{r.email}</a> ·{' '}
            {r.role} · {new Date(r.created_at).toLocaleDateString()}
          </p>
          <p style={{ whiteSpace: 'pre-wrap', fontSize: 15 }}>{r.message}</p>
        </article>
      ))}
      <div
        style={{
          borderTop: '1px solid #e5e5e5',
          paddingTop: 24,
          marginTop: 20,
        }}
      >
        <h3>Weekly impact update</h3>
        <p>
          Create an aggregate draft from the last seven days. Review before
          sharing with supporters.
        </p>
        <button
          className="btn"
          onClick={() => {
            const since = Date.now() - 7 * 86400000;
            const completed = state.rides.filter(
              (r) =>
                r.status === 'completed' &&
                r.completedAt &&
                Date.parse(r.completedAt) >= since,
            );
            const ids = new Set(completed.map((r) => r.id));
            const hours =
              state.credits
                .filter((c) => c.status === 'approved' && ids.has(c.rideId))
                .reduce((n, c) => n + c.minutes, 0) / 60;
            setSummary(
              `${state.demo ? 'PRACTICE DATA — ' : ''}KineticYouth weekly update\n${new Date(since).toLocaleDateString()} – ${new Date().toLocaleDateString()}\n\n${completed.length} completed rides\n${new Set(completed.map((r) => r.familyId)).size} students served\n${new Set(completed.map((r) => r.driverId).filter(Boolean)).size} volunteer drivers\n${hours.toFixed(1)} coordinator-approved service hours\n\nThank you for helping our community get there.\nDraft for coordinator review. Figures reflect recorded rides completed in this period.`,
            );
          }}
        >
          Create weekly summary
        </button>
        {summary && (
          <>
            <textarea
              aria-label="Weekly impact draft"
              rows={12}
              readOnly
              value={summary}
              style={{
                display: 'block',
                width: '100%',
                marginTop: 18,
                padding: 15,
                border: '1px solid #ddd',
                borderRadius: 8,
                fontSize: 14,
              }}
            />
            <button
              className="btn"
              style={{ marginTop: 12 }}
              onClick={() => {
                const url = URL.createObjectURL(
                  new Blob([summary], { type: 'text/plain' }),
                );
                const a = document.createElement('a');
                a.href = url;
                a.download = 'kinetic-youth-weekly-impact.txt';
                a.click();
                URL.revokeObjectURL(url);
              }}
            >
              Download draft
            </button>
          </>
        )}
      </div>
    </section>
  );
}
