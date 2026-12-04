import { BookOpen, Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import { StatusBadge } from '../components/StatusBadge';
import { apiFetch, formatDisplayDate, formatInr } from '../lib/api';
import type { CirculationPolicy, LoanRecord, MemberRecord } from '../types';

interface MyLoansPageProps {
  onBrowseCatalogue: () => void;
  onOpenBookDetail: (bookId: string) => void;
}

export function MyLoansPage({ onBrowseCatalogue, onOpenBookDetail }: MyLoansPageProps) {
  const [member, setMember] = useState<MemberRecord | null>(null);
  const [activeLoans, setActiveLoans] = useState<LoanRecord[]>([]);
  const [history, setHistory] = useState<LoanRecord[]>([]);
  const [policy, setPolicy] = useState<CirculationPolicy | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadLoans = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<{
        member: MemberRecord | null;
        activeLoans: LoanRecord[];
        history: LoanRecord[];
        policy: CirculationPolicy;
      }>('/api/my-loans');
      setMember(res.member);
      setActiveLoans(res.activeLoans);
      setHistory(res.history);
      setPolicy(res.policy);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load your loans.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadLoans();
  }, []);

  const nextDue = activeLoans
    .slice()
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))[0]?.dueDate;

  const totalFines = activeLoans.reduce((sum, l) => sum + l.netFine, 0);

  return (
    <>
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-gutter-sm">
        <div>
          <h1 className="font-headline text-headline-lg text-light-on-surface">My Loans</h1>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Track your active borrowed copies, due dates, and past borrowing history.
          </p>
        </div>
        <button
          type="button"
          onClick={onBrowseCatalogue}
          className="inline-flex items-center gap-gutter-sm px-4 py-2 rounded bg-light-primary text-light-on-primary font-label text-label-md hover:bg-light-primary-container transition-colors duration-150 self-start sm:self-auto whitespace-nowrap"
        >
          <Search className="w-4 h-4" aria-hidden="true" />
          <span>Browse Catalogue</span>
        </button>
      </div>

      {error ? (
        <div role="alert" className="rounded-md border border-light-error/40 bg-light-error-container p-gutter-lg flex items-center justify-between">
          <p className="font-body text-body-md text-light-on-error-container">{error}</p>
          <button
            type="button"
            onClick={() => void loadLoans()}
            className="px-4 py-2 rounded bg-light-primary text-light-on-primary font-label text-label-md"
          >
            Retry
          </button>
        </div>
      ) : null}

      {/* Summary Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md items-stretch">
        <article className="h-full bg-light-surface-container-lowest rounded-md border border-light-outline-variant/40 p-gutter-lg shadow-card flex flex-col justify-between gap-gutter-sm">
          <span className="font-label text-label-md text-light-on-surface-variant">Active Loans</span>
          <p className="font-display text-display-lg text-light-on-surface tabular-nums">
            {loading ? '—' : `${activeLoans.length} of ${member?.maxActiveLoans ?? policy?.maxActiveLoans ?? 4}`}
          </p>
        </article>
        <article className="h-full bg-light-surface-container-lowest rounded-md border border-light-outline-variant/40 p-gutter-lg shadow-card flex flex-col justify-between gap-gutter-sm">
          <span className="font-label text-label-md text-light-on-surface-variant">Next Due Date</span>
          <p className="font-headline text-headline-lg text-light-on-surface tabular-nums">
            {loading ? '—' : nextDue ? formatDisplayDate(nextDue) : 'No active due'}
          </p>
        </article>
        <article className="h-full bg-light-surface-container-lowest rounded-md border border-light-outline-variant/40 p-gutter-lg shadow-card flex flex-col justify-between gap-gutter-sm">
          <span className="font-label text-label-md text-light-on-surface-variant">Accrued Fines</span>
          <p
            className={`font-display text-display-lg tabular-nums ${
              totalFines > 0 ? 'text-light-error' : 'text-light-secondary'
            }`}
          >
            {loading ? '—' : formatInr(totalFines)}
          </p>
        </article>
      </section>

      {/* Active Loans Table */}
      <section className="flex flex-col gap-gutter-md">
        <h2 className="font-headline text-headline-md text-light-on-surface">Active Loans</h2>
        {loading ? (
          <div className="h-40 rounded-md border border-light-outline-variant/40 bg-light-surface-container-lowest animate-pulse" />
        ) : activeLoans.length === 0 ? (
          <div className="rounded-md border border-light-outline-variant/60 bg-light-surface-container-lowest p-gutter-xl text-center flex flex-col items-center gap-gutter-sm">
            <BookOpen className="w-8 h-8 text-light-outline" aria-hidden="true" />
            <h3 className="font-title text-title-lg text-light-on-surface">No active loans</h3>
            <p className="font-body text-body-md text-light-on-surface-variant">
              {member
                ? 'You have no books currently checked out.'
                : 'Sign in with a Member account to inspect personal borrowed copies.'}
            </p>
          </div>
        ) : (
          <div className="bg-light-surface-container-lowest rounded-md border border-light-outline-variant/40 shadow-card overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-light-outline-variant/60 bg-light-surface-container-low/70">
                  <th scope="col" className="px-4 py-3 font-label text-label-md text-light-on-surface-variant">
                    Book Title &amp; Copy ID
                  </th>
                  <th scope="col" className="px-4 py-3 font-label text-label-md text-light-on-surface-variant">
                    Issue Date
                  </th>
                  <th scope="col" className="px-4 py-3 font-label text-label-md text-light-on-surface-variant">
                    Due Date
                  </th>
                  <th scope="col" className="px-4 py-3 font-label text-label-md text-light-on-surface-variant">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant/40">
                {activeLoans.map((loan) => {
                  const overdueDays = loan.overdueDays || 0;
                  const daysUntilDue = Math.ceil(
                    (new Date(`${loan.dueDate}T00:00:00Z`).getTime() - new Date('2026-12-02T00:00:00Z').getTime()) /
                      86400000
                  );
                  const tone = overdueDays > 0 ? 'error' : daysUntilDue <= 2 ? 'warning' : 'success';
                  const statusText =
                    overdueDays > 0
                      ? `${overdueDays}d overdue`
                      : daysUntilDue === 0
                      ? 'Due today'
                      : daysUntilDue <= 2
                      ? `Due in ${daysUntilDue} ${daysUntilDue === 1 ? 'day' : 'days'}`
                      : 'On Time';

                  return (
                    <tr key={loan.id}>
                      <td className="px-4 py-3.5">
                        <div className="flex flex-col">
                          <button
                            type="button"
                            onClick={() => onOpenBookDetail(loan.titleId)}
                            className="text-left font-title text-title-md text-light-primary hover:underline"
                          >
                            {loan.bookTitle}
                          </button>
                          <span className="font-mono text-mono-sm text-light-on-surface-variant">{loan.copyId}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 font-body text-body-md text-light-on-surface-variant tabular-nums">
                        {formatDisplayDate(loan.issueDate)}
                      </td>
                      <td className="px-4 py-3.5 font-mono text-mono-md text-light-on-surface tabular-nums">
                        {formatDisplayDate(loan.dueDate)}
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge tone={tone} label={statusText} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Borrowing History */}
      <section className="flex flex-col gap-gutter-md">
        <h2 className="font-headline text-headline-md text-light-on-surface">Borrowing History</h2>
        {history.length === 0 ? (
          <div className="rounded-md border border-light-outline-variant/40 bg-light-surface-container-lowest p-gutter-lg text-center">
            <p className="font-body text-body-md text-light-on-surface-variant">No returned loans recorded yet.</p>
          </div>
        ) : (
          <div className="bg-light-surface-container-lowest rounded-md border border-light-outline-variant/40 shadow-card overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-light-outline-variant/60 bg-light-surface-container-low/70">
                  <th scope="col" className="px-4 py-3 font-label text-label-md text-light-on-surface-variant">
                    Book Title &amp; Copy ID
                  </th>
                  <th scope="col" className="px-4 py-3 font-label text-label-md text-light-on-surface-variant">
                    Borrowed
                  </th>
                  <th scope="col" className="px-4 py-3 font-label text-label-md text-light-on-surface-variant">
                    Returned
                  </th>
                  <th scope="col" className="px-4 py-3 font-label text-label-md text-light-on-surface-variant text-right">
                    Fine
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant/40">
                {history.map((loan) => (
                  <tr key={loan.id}>
                    <td className="px-4 py-3.5">
                      <div className="flex flex-col">
                        <span className="font-title text-title-md text-light-on-surface">{loan.bookTitle}</span>
                        <span className="font-mono text-mono-sm text-light-on-surface-variant">{loan.copyId}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 font-body text-body-md text-light-on-surface-variant tabular-nums">
                      {formatDisplayDate(loan.issueDate)}
                    </td>
                    <td className="px-4 py-3.5 font-body text-body-md text-light-on-surface-variant tabular-nums">
                      {formatDisplayDate(loan.returnDate)}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-mono-md text-light-on-surface text-right tabular-nums">
                      {formatInr(loan.netFine)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
