import { Lock, ShieldCheck, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { StatusBadge } from '../components/StatusBadge';
import { apiFetch } from '../lib/api';
import type { AuditEvent, AuthUser, CirculationPolicy, UserRole } from '../types';

interface AdminSettingsPageProps {
  user: AuthUser;
  globalSearchQuery: string;
}

export function AdminSettingsPage({ user, globalSearchQuery }: AdminSettingsPageProps) {
  const isAdmin = user.role === 'admin';

  const [policy, setPolicy] = useState<CirculationPolicy | null>(null);
  const [users, setUsers] = useState<AuthUser[]>([]);
  const [auditEvents, setAuditEvents] = useState<AuditEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);
  const [savingPolicy, setSavingPolicy] = useState(false);

  // Policy form state
  const [loanDurationDays, setLoanDurationDays] = useState('14');
  const [maxActiveLoans, setMaxActiveLoans] = useState('4');
  const [renewalLimit, setRenewalLimit] = useState('2');
  const [dailyFineRate, setDailyFineRate] = useState('5');
  const [gracePeriodDays, setGracePeriodDays] = useState('0');
  const [maxFineCap, setMaxFineCap] = useState('500');

  const loadSettingsData = async () => {
    setLoading(true);
    setError(null);
    try {
      const pRes = await apiFetch<{ policy: CirculationPolicy }>('/api/policy');
      setPolicy(pRes.policy);
      setLoanDurationDays(String(pRes.policy.loanDurationDays));
      setMaxActiveLoans(String(pRes.policy.maxActiveLoans));
      setRenewalLimit(String(pRes.policy.renewalLimit));
      setDailyFineRate(String(pRes.policy.dailyFineRate));
      setGracePeriodDays(String(pRes.policy.gracePeriodDays));
      setMaxFineCap(String(pRes.policy.maxFineCap));

      if (isAdmin) {
        const [uRes, aRes] = await Promise.all([
          apiFetch<{ users: AuthUser[] }>('/api/admin/users'),
          apiFetch<{ events: AuditEvent[] }>('/api/audit'),
        ]);
        setUsers(uRes.users);
        setAuditEvents(aRes.events);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load library policy and settings.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadSettingsData();
  }, [isAdmin]);

  const filteredAudit = useMemo(() => {
    const q = globalSearchQuery.trim().toLowerCase();
    if (!q) return auditEvents;
    return auditEvents.filter((ev) =>
      `${ev.timestamp} ${ev.actor} ${ev.action} ${ev.target} ${ev.reason || ''}`.toLowerCase().includes(q)
    );
  }, [auditEvents, globalSearchQuery]);

  const handleSavePolicy = async () => {
    setError(null);
    setSavedMessage(null);

    const dur = Number(loanDurationDays);
    const maxLoans = Number(maxActiveLoans);
    const renew = Number(renewalLimit);
    const fine = Number(dailyFineRate);
    const grace = Number(gracePeriodDays);
    const cap = Number(maxFineCap);

    if (
      !Number.isFinite(dur) ||
      dur < 1 ||
      !Number.isFinite(maxLoans) ||
      maxLoans < 1 ||
      !Number.isFinite(renew) ||
      renew < 0 ||
      !Number.isFinite(fine) ||
      fine < 0 ||
      !Number.isFinite(grace) ||
      grace < 0 ||
      !Number.isFinite(cap) ||
      cap < fine
    ) {
      setError('Policy values must be non-negative, durations and limits must be at least 1, and Max Fine Cap cannot be lower than Daily Fine.');
      return;
    }

    setSavingPolicy(true);
    try {
      const res = await apiFetch<{ policy: CirculationPolicy }>('/api/policy', {
        method: 'PUT',
        body: JSON.stringify({
          loanDurationDays: dur,
          maxActiveLoans: maxLoans,
          renewalLimit: renew,
          dailyFineRate: fine,
          gracePeriodDays: grace,
          maxFineCap: cap,
        }),
      });
      setPolicy(res.policy);
      setSavedMessage(`Policy ${res.policy.version} saved and logged to audit trail.`);
      const aRes = await apiFetch<{ events: AuditEvent[] }>('/api/audit');
      setAuditEvents(aRes.events);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save circulation policy.');
    } finally {
      setSavingPolicy(false);
    }
  };

  const handleRoleChange = async (targetUser: AuthUser, newRole: UserRole) => {
    if (targetUser.role === newRole) return;
    setError(null);
    setSavedMessage(null);
    try {
      const res = await apiFetch<{ user: AuthUser }>(
        `/api/admin/users/${encodeURIComponent(targetUser.id)}/role`,
        {
          method: 'PATCH',
          body: JSON.stringify({ role: newRole }),
        }
      );
      setUsers((prev) => prev.map((u) => (u.id === res.user.id ? res.user : u)));
      setSavedMessage(`Updated ${res.user.name} role to ${res.user.role}.`);
      const aRes = await apiFetch<{ events: AuditEvent[] }>('/api/audit');
      setAuditEvents(aRes.events);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update user role.');
    }
  };

  return (
    <>
      <div>
        <h1 className="font-headline text-headline-lg text-light-on-surface">
          Admin Settings &amp; Library Policy
        </h1>
        <p className="font-body text-body-md text-light-on-surface-variant">
          Configure circulation limits, overdue fine rules, and inspect the append-only audit log.
        </p>
      </div>

      {!isAdmin ? (
        <div
          role="status"
          className="rounded-md border border-warning/40 bg-warning-container px-gutter-lg py-gutter-md flex items-start gap-gutter-sm"
        >
          <Lock className="w-5 h-5 text-on-warning-container shrink-0 mt-0.5" aria-hidden="true" />
          <div className="flex flex-col">
            <span className="font-title text-title-md text-on-warning-container">
              Administrator privilege required for edits
            </span>
            <span className="font-body text-body-sm text-on-warning-container">
              You are signed in as {user.title}. Policy parameters below are shown read-only; modifying circulation
              rules, assigning user roles, and inspecting the audit log require a Library Administrator account.
            </span>
          </div>
        </div>
      ) : null}

      {error ? (
        <div
          role="alert"
          className="rounded-md border border-light-error/40 bg-light-error-container px-gutter-lg py-gutter-md flex items-center justify-between gap-gutter-md"
        >
          <p className="font-body text-body-md text-light-on-error-container">{error}</p>
          <button
            type="button"
            onClick={() => setError(null)}
            aria-label="Dismiss error"
            className="text-light-on-error-container hover:opacity-80"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ) : null}

      {loading ? (
        <div className="h-64 rounded-md bg-light-surface-container-lowest border border-light-outline-variant/40 animate-pulse" />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
          {/* Left 5 columns: Circulation Policy + Role Management */}
          <section className="lg:col-span-5 flex flex-col gap-gutter-lg">
            <article className="bg-light-surface-container-lowest rounded-md border border-light-outline-variant/40 p-gutter-lg shadow-card flex flex-col gap-gutter-md">
              <header className="flex items-start justify-between gap-gutter-sm">
                <div>
                  <h2 className="font-title text-title-lg text-light-on-surface">
                    Circulation Policy {policy?.version || 'v2.1'}
                  </h2>
                  <p className="font-body text-body-sm text-light-on-surface-variant text-balance">
                    Changes apply to new loans and are recorded in the audit log.
                  </p>
                </div>
                <StatusBadge tone="neutral" label={policy?.effectiveDate || 'Active'} />
              </header>

              <div className="grid grid-cols-2 gap-gutter-md">
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-md text-light-on-surface">Loan Duration (days)</span>
                  <input
                    type="number"
                    min={1}
                    disabled={!isAdmin}
                    value={loanDurationDays}
                    onChange={(e) => setLoanDurationDays(e.target.value)}
                    className="rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-mono text-mono-md tabular-nums disabled:bg-light-surface-container-low disabled:text-light-on-surface-variant"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-md text-light-on-surface">Max Active Loans</span>
                  <input
                    type="number"
                    min={1}
                    disabled={!isAdmin}
                    value={maxActiveLoans}
                    onChange={(e) => setMaxActiveLoans(e.target.value)}
                    className="rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-mono text-mono-md tabular-nums disabled:bg-light-surface-container-low disabled:text-light-on-surface-variant"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-md text-light-on-surface">Renewal Limit</span>
                  <input
                    type="number"
                    min={0}
                    disabled={!isAdmin}
                    value={renewalLimit}
                    onChange={(e) => setRenewalLimit(e.target.value)}
                    className="rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-mono text-mono-md tabular-nums disabled:bg-light-surface-container-low disabled:text-light-on-surface-variant"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-md text-light-on-surface">Daily Fine (₹)</span>
                  <input
                    type="number"
                    min={0}
                    disabled={!isAdmin}
                    value={dailyFineRate}
                    onChange={(e) => setDailyFineRate(e.target.value)}
                    className="rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-mono text-mono-md tabular-nums disabled:bg-light-surface-container-low disabled:text-light-on-surface-variant"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-md text-light-on-surface">Grace Period (days)</span>
                  <input
                    type="number"
                    min={0}
                    disabled={!isAdmin}
                    value={gracePeriodDays}
                    onChange={(e) => setGracePeriodDays(e.target.value)}
                    className="rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-mono text-mono-md tabular-nums disabled:bg-light-surface-container-low disabled:text-light-on-surface-variant"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-md text-light-on-surface">Max Fine Cap (₹)</span>
                  <input
                    type="number"
                    min={0}
                    disabled={!isAdmin}
                    value={maxFineCap}
                    onChange={(e) => setMaxFineCap(e.target.value)}
                    className="rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-mono text-mono-md tabular-nums disabled:bg-light-surface-container-low disabled:text-light-on-surface-variant"
                  />
                </label>
              </div>

              {savedMessage ? (
                <p role="status" className="rounded bg-success-container text-on-success-container px-3 py-2 font-body text-body-sm">
                  {savedMessage}
                </p>
              ) : null}

              {isAdmin ? (
                <footer className="flex justify-end pt-2">
                  <button
                    type="button"
                    disabled={savingPolicy}
                    onClick={() => void handleSavePolicy()}
                    className="px-5 py-2.5 rounded bg-light-primary text-light-on-primary font-label text-label-md hover:bg-light-primary-container disabled:opacity-60 transition-colors duration-150"
                  >
                    {savingPolicy ? 'Saving Policy...' : 'Save Policy'}
                  </button>
                </footer>
              ) : null}
            </article>

            {/* User Roles & Access (Admin Only) */}
            {isAdmin ? (
              <article className="bg-light-surface-container-lowest rounded-md border border-light-outline-variant/40 p-gutter-lg shadow-card flex flex-col gap-gutter-md">
                <header className="flex items-center justify-between gap-gutter-sm">
                  <div>
                    <h2 className="font-title text-title-lg text-light-on-surface">User Roles &amp; Access</h2>
                    <p className="font-body text-body-sm text-light-on-surface-variant">
                      Assign tenant-scoped permissions. Role changes take effect on next sign-in or request check.
                    </p>
                  </div>
                  <ShieldCheck className="w-5 h-5 text-light-secondary shrink-0" aria-hidden="true" />
                </header>

                <ul className="divide-y divide-light-outline-variant/40">
                  {users.map((u) => (
                    <li key={u.id} className="py-3 flex items-center justify-between gap-gutter-sm">
                      <div className="flex flex-col min-w-0">
                        <span className="font-title text-title-md text-light-on-surface truncate">{u.name}</span>
                        <span className="font-mono text-mono-sm text-light-on-surface-variant truncate">
                          {u.identifier}
                        </span>
                      </div>
                      <select
                        aria-label={`Role for ${u.name}`}
                        value={u.role}
                        disabled={u.id === user.id}
                        onChange={(e) => void handleRoleChange(u, e.target.value as UserRole)}
                        className="rounded border border-light-outline-variant bg-light-surface-container-lowest px-2.5 py-1.5 font-label text-label-md text-light-on-surface disabled:opacity-60"
                      >
                        <option value="librarian">Librarian</option>
                        <option value="member">Member</option>
                        <option value="admin">Administrator</option>
                      </select>
                    </li>
                  ))}
                </ul>
              </article>
            ) : null}
          </section>

          {/* Right 7 columns: Audit Log (Admin Only) */}
          <section className="lg:col-span-7 flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-headline-md text-light-on-surface">Audit Log (Append-Only)</h2>
              {isAdmin ? (
                <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                  {filteredAudit.length} events
                </span>
              ) : null}
            </div>

            {!isAdmin ? (
              <div className="bg-light-surface-container-lowest rounded-md border border-light-outline-variant/40 p-gutter-xl text-center shadow-card">
                <Lock className="w-8 h-8 text-light-outline mx-auto mb-2" aria-hidden="true" />
                <p className="font-title text-title-md text-light-on-surface">Audit Log Restricted</p>
                <p className="font-body text-body-sm text-light-on-surface-variant mt-1">
                  Only Library Administrators can inspect system security and policy audit records.
                </p>
              </div>
            ) : filteredAudit.length === 0 ? (
              <div className="bg-light-surface-container-lowest rounded-md border border-light-outline-variant/40 p-gutter-xl text-center shadow-card">
                <p className="font-title text-title-md text-light-on-surface">No matching audit events</p>
                <p className="font-body text-body-sm text-light-on-surface-variant mt-1">
                  Clear the search filter above to view all recorded security and policy events.
                </p>
              </div>
            ) : (
              <div className="bg-light-surface-container-lowest rounded-md border border-light-outline-variant/40 shadow-card overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-light-outline-variant/60 bg-light-surface-container-low/70">
                      <th scope="col" className="px-4 py-3 font-label text-label-md text-light-on-surface-variant">
                        Timestamp
                      </th>
                      <th scope="col" className="px-4 py-3 font-label text-label-md text-light-on-surface-variant">
                        Actor
                      </th>
                      <th scope="col" className="px-4 py-3 font-label text-label-md text-light-on-surface-variant">
                        Action
                      </th>
                      <th scope="col" className="px-4 py-3 font-label text-label-md text-light-on-surface-variant">
                        Target
                      </th>
                      <th scope="col" className="px-4 py-3 font-label text-label-md text-light-on-surface-variant text-right">
                        Outcome
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-light-outline-variant/40">
                    {filteredAudit.map((ev) => (
                      <tr key={ev.id} className="hover:bg-light-surface-container-low/50 transition-colors duration-150">
                        <td className="px-4 py-3.5 font-mono text-mono-sm text-light-on-surface-variant tabular-nums whitespace-nowrap">
                          {ev.timestamp}
                        </td>
                        <td className="px-4 py-3.5 font-body text-body-md text-light-on-surface whitespace-nowrap">
                          {ev.actor}
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="flex flex-col">
                            <span className="font-body text-body-md text-light-on-surface-variant">{ev.action}</span>
                            {ev.reason ? (
                              <span className="font-body text-body-sm text-light-outline">{ev.reason}</span>
                            ) : null}
                          </div>
                        </td>
                        <td className="px-4 py-3.5 font-mono text-mono-sm text-light-on-surface-variant whitespace-nowrap">
                          {ev.target}
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          <StatusBadge
                            tone={ev.outcome === 'Success' ? 'success' : ev.outcome === 'Denied' ? 'error' : 'warning'}
                            label={ev.outcome}
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}
    </>
  );
}
