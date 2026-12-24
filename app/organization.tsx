'use client';
import { useState } from 'react';
import { ShieldCheck, KeyRound, Users, MapPin } from 'lucide-react';
import { Badge } from './shell';
import { dateKey, date, time, type State } from '@/lib/types';
import type { Commit } from './dialogs';
export function OrganizationHome({
  state,
  commit,
}: {
  state: State;
  commit: Commit;
}) {
  const [busy, setBusy] = useState(''),
    [error, setError] = useState(''),
    [all, setAll] = useState(false);
  const anchor = state.anchors.find((a) => a.id === state.recordId);
  const rides = state.rides
    .filter((r) => all || dateKey(r.scheduledAt) === dateKey(state.serverTime))
    .sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt));
  return (
    <div className="org-workspace">
      <div className="org-heading">
        <span className="badge green">Receiving organization</span>
        <h1>{anchor?.name ?? state.name}</h1>
        <p>
          <MapPin size={17} />
          {anchor?.address}
        </p>
        <p>
          Welcome students, confirm they’re with a receiving adult, and share
          Key 2 with the assigned driver.
        </p>
      </div>
      <div className="org-summary">
        <div>
          <Users />
          <strong>
            {
              rides.filter(
                (r) => !['completed', 'cancelled'].includes(r.status),
              ).length
            }
          </strong>
          <span>Expected arrivals</span>
        </div>
        <div>
          <ShieldCheck />
          <strong>
            {rides.filter((r) => r.status === 'completed').length}
          </strong>
          <span>Completed handoffs</span>
        </div>
      </div>
      <div className="org-list-heading">
        <h2>{all ? 'All scheduled students' : 'Today’s expected students'}</h2>
        <button className="btn" onClick={() => setAll(!all)}>
          {all ? 'Show today' : 'Show all dates'}
        </button>
      </div>
      {error && (
        <p className="notice error" role="alert">
          {error}
        </p>
      )}
      {!rides.length && (
        <div className="panel org-empty">
          <Users size={30} />
          <h3>No expected students {all ? 'yet' : 'today'}.</h3>
          <p>Rides assigned to your meeting point will appear here.</p>
        </div>
      )}
      {rides.map((r) => {
        const family = state.families.find((f) => f.id === r.familyId);
        const driver = state.drivers.find((d) => d.id === r.driverId);
        const valid =
          r.dropoffOtp &&
          r.dropoffOtpExpiresAt &&
          r.dropoffOtpExpiresAt > state.serverTime;
        return (
          <article className="panel org-arrival" key={r.id}>
            <div>
              <Badge value={r.status} />
              <h3>
                {family?.student ?? r.familySnapshot?.student ?? 'Student'}
              </h3>
              <p>
                {r.activity} · Pickup {date(r.scheduledAt)} at{' '}
                {time(r.scheduledAt)} CT
              </p>
              <small>
                {r.id} · Driver: {driver?.name ?? 'Awaiting assignment'}
              </small>
            </div>
            {r.status === 'in_progress' && (
              <div className="org-handoff">
                {valid ? (
                  <>
                    <span>
                      <KeyRound size={18} />
                      Key 2 · Give to the assigned driver
                    </span>
                    <strong className="org-key">{r.dropoffOtp}</strong>
                    <small>
                      Expires {time(r.dropoffOtpExpiresAt!)} CT. Share only
                      after receiving this student.
                    </small>
                  </>
                ) : (
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      setBusy(r.id);
                      setError('');
                      try {
                        await commit({
                          op: 'ride.action',
                          action: 'release-dropoff-key',
                          id: r.id,
                          confirmed: true,
                        });
                      } catch (e) {
                        setError((e as Error).message);
                      } finally {
                        setBusy('');
                      }
                    }}
                  >
                    <label>
                      <input type="checkbox" required /> I confirm this student
                      is with me at the destination.
                    </label>
                    <button className="btn primary" disabled={!!busy}>
                      <ShieldCheck size={17} />
                      {busy === r.id
                        ? 'Verifying…'
                        : 'Confirm arrival & show Key 2'}
                    </button>
                    <small>
                      Share Key 2 only when the student is with the receiving
                      adult.
                    </small>
                  </form>
                )}
              </div>
            )}
            {r.status === 'completed' && (
              <span className="org-complete">
                <ShieldCheck />
                Handoff complete
              </span>
            )}
          </article>
        );
      })}
      <div className="notice" style={{ marginTop: 24 }}>
        Only rides ending at your approved meeting point appear here. Use the
        coordinator’s established phone contact if a handoff needs help.
      </div>
    </div>
  );
}
