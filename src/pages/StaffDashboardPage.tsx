import { ArrowRight, BookOpen, CheckCircle2, Clock, Download, LibraryBig } from 'lucide-react';
import { useEffect, useState } from 'react';
import { StatusBadge } from '../components/StatusBadge';
import { apiFetch, downloadCsvExport, formatDisplayDate, formatInr } from '../lib/api';
import type { CirculationPolicy, DashboardSummary } from '../types';

interface StaffDashboardPageProps {
  onOpenCirculation: (tab: 'issue' | 'return' | 'renew', copyId?: string) => void;
  onOverdueCountChange: (count: number) => void;
}

export function StaffDashboardPage({ onOpenCirculation, onOverdueCountChange }: StaffDashboardPageProps) {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [policy, setPolicy] = useState<CirculationPolicy | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);

  const loadDashboard = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<{ summary: DashboardSummary; policy: CirculationPolicy }>('/api/dashboard');
      setSummary(res.summary);
      setPolicy(res.policy);
      onOverdueCountChange(res.summary.overdueLoansCount);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load dashboard summary.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadDashboard();
  }, []);

  const handleExportOverdue = async () => {
    setExporting(true);
    try {
      await downloadCsvExport('/api/reports/export?type=overdue', 'grantha-overdue-loans.csv');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to export overdue list.');
    } finally {
      setExporting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col gap-gutter-lg">
        <div className="h-12 w-72 bg-light-surface-container-high rounded animate-pulse" />
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-gutter-md">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-36 rounded-md bg-light-surface-container-lowest border border-light-outline-variant/40 animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (error || !summary) {
    return (
      <div role="alert" className="rounded-md border border-light-error/40 bg-light-error-container p-gutter-lg flex items-center justify-between">
        <p className="font-body text-body-md text-light-on-error-container">{error || 'Unable to load data.'}</p>
        <button
          type="button"
          onClick={() => void loadDashboard()}
          className="px-4 py-2 rounded bg-light-primary text-light-on-primary font-label text-label-md"
        >
          Retry
        </button>
      </div>
    );
  }

  const shelfPct =
    summary.totalCopies > 0 ? ((summary.availableCopies / summary.totalCopies) * 100).toFixed(1) : '0.0';

  return (
    <>
      {/* Page Title */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-gutter-sm">
        <div>
          <h1 className="font-headline text-headline-lg text-light-on-surface">Staff Dashboard</h1>
          <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
            Live overview of collection availability, active loans, and overdue follow-ups.
          </p>
        </div>
        <div className="flex items-center gap-gutter-sm shrink-0">
          <button
            type="button"
            disabled={exporting}
            onClick={() => void handleExportOverdue()}
            className="inline-flex items-center justify-center gap-gutter-sm px-4 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container-low disabled:opacity-60 transition-colors duration-150 whitespace-nowrap"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span className="font-label text-label-md">
              {exporting ? 'Exporting...' : 'Export Overdue List'}
            </span>
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <section aria-label="Collection and circulation summary" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-gutter-md items-stretch">
        <article className="h-full bg-light-surface-container-lowest rounded-md border border-light-outline-variant/40 p-gutter-lg shadow-card flex flex-col justify-between gap-gutter-sm">
          <header className="flex items-center justify-between gap-gutter-sm">
            <h2 className="font-label text-label-md text-light-on-surface-variant">Total Titles</h2>
            <LibraryBig className="w-5 h-5 text-light-primary" aria-hidden="true" />
          </header>
          <div className="flex flex-col gap-1">
            <p className="font-display text-display-lg text-light-on-surface tabular-nums">
              {summary.totalTitles.toLocaleString('en-IN')}
            </p>
            <p className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
              {summary.totalCopies.toLocaleString('en-IN')} copies catalogued
            </p>
          </div>
        </article>

        <article className="h-full bg-light-surface-container-lowest rounded-md border border-light-outline-variant/40 p-gutter-lg shadow-card flex flex-col justify-between gap-gutter-sm">
          <header className="flex items-center justify-between gap-gutter-sm">
            <h2 className="font-label text-label-md text-light-on-surface-variant">Available Copies</h2>
            <CheckCircle2 className="w-5 h-5 text-light-secondary" aria-hidden="true" />
          </header>
          <div className="flex flex-col gap-1">
            <p className="font-display text-display-lg text-light-on-surface tabular-nums">
              {summary.availableCopies.toLocaleString('en-IN')}
            </p>
            <p className="font-body text-body-sm text-light-secondary tabular-nums">{shelfPct}% on shelf</p>
          </div>
        </article>

        <article className="h-full bg-light-surface-container-lowest rounded-md border border-light-outline-variant/40 p-gutter-lg shadow-card flex flex-col justify-between gap-gutter-sm">
          <header className="flex items-center justify-between gap-gutter-sm">
            <h2 className="font-label text-label-md text-light-on-surface-variant">Active Loans</h2>
            <BookOpen className="w-5 h-5 text-light-primary" aria-hidden="true" />
          </header>
          <div className="flex flex-col gap-1">
            <p className="font-display text-display-lg text-light-on-surface tabular-nums">
              {summary.activeLoans.toLocaleString('en-IN')}
            </p>
            <p className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
              {summary.todayStats.issuedToday} issued today · {policy?.loanDurationDays ?? 14}d limit
            </p>
          </div>
        </article>

        <article className="h-full bg-light-surface-container-lowest rounded-md border border-light-error/30 p-gutter-lg shadow-card flex flex-col justify-between gap-gutter-sm">
          <header className="flex items-center justify-between gap-gutter-sm">
            <h2 className="font-label text-label-md text-light-error">Overdue Loans</h2>
            <Clock className="w-5 h-5 text-light-error" aria-hidden="true" />
          </header>
          <div className="flex flex-col gap-1">
            <p className="font-display text-display-lg text-light-error tabular-nums">
              {summary.overdueLoansCount.toLocaleString('en-IN')}
            </p>
            <p className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
              {formatInr(summary.totalAccruedFines)} accrued fines
            </p>
          </div>
        </article>
      </section>

      {/* 12-Column Operational Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        {/* Overdue Loans Table (8 columns) */}
        <section className="lg:col-span-8 flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between gap-gutter-sm">
            <div>
              <h2 className="font-headline text-headline-md text-light-on-surface">Overdue Loans</h2>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Ordered by days past due (₹{policy?.dailyFineRate ?? 5}/day fine).
              </p>
            </div>
            <button
              type="button"
              onClick={() => onOpenCirculation('return')}
              className="font-label text-label-md text-light-primary hover:underline whitespace-nowrap"
            >
              Open Return Desk
            </button>
          </div>

          {summary.overdueLoans.length === 0 ? (
            <div className="bg-light-surface-container-lowest rounded-md border border-light-outline-variant/40 p-gutter-xl text-center shadow-card">
              <p className="font-title text-title-md text-light-on-surface">No overdue loans</p>
              <p className="font-body text-body-sm text-light-on-surface-variant mt-1">
                All active borrowed copies are currently within their due dates.
              </p>
            </div>
          ) : (
            <div className="bg-light-surface-container-lowest rounded-md border border-light-outline-variant/40 shadow-card overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-light-outline-variant/60 bg-light-surface-container-low/70">
                    <th scope="col" className="px-4 py-3 font-label text-label-md text-light-on-surface-variant">
                      Book &amp; Copy ID
                    </th>
                    <th scope="col" className="px-4 py-3 font-label text-label-md text-light-on-surface-variant">
                      Member
                    </th>
                    <th scope="col" className="px-4 py-3 font-label text-label-md text-light-on-surface-variant">
                      Due Date
                    </th>
                    <th scope="col" className="px-4 py-3 font-label text-label-md text-light-on-surface-variant text-right">
                      Fine
                    </th>
                    <th scope="col" className="px-4 py-3 font-label text-label-md text-light-on-surface-variant text-right">
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-outline-variant/40">
                  {summary.overdueLoans.map((loan) => {
                    const days = loan.overdueDays || 0;
                    const tone = days >= 7 ? 'error' : 'warning';
                    return (
                      <tr key={loan.id} className="hover:bg-light-surface-container-low/50 transition-colors duration-150">
                        <td className="px-4 py-3.5">
                          <div className="flex flex-col">
                            <span className="font-title text-title-md text-light-on-surface">{loan.bookTitle}</span>
                            <span className="font-mono text-mono-sm text-light-on-surface-variant">{loan.copyId}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="flex flex-col">
                            <span className="font-body text-body-md text-light-on-surface whitespace-nowrap">
                              {loan.memberName}
                            </span>
                            <span className="font-mono text-mono-sm text-light-on-surface-variant">{loan.memberId}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <div className="flex flex-col gap-1">
                            <span className="font-body text-body-sm text-light-on-surface tabular-nums">
                              {formatDisplayDate(loan.dueDate)}
                            </span>
                            <StatusBadge tone={tone} label={`${days}d overdue`} className="self-start" />
                          </div>
                        </td>
                        <td className="px-4 py-3.5 font-mono text-mono-md text-light-error text-right tabular-nums">
                          {formatInr(loan.netFine)}
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          <button
                            type="button"
                            onClick={() => onOpenCirculation('return', loan.copyId)}
                            className="inline-flex items-center px-3 py-1.5 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container-low font-label text-label-md transition-colors duration-150"
                          >
                            Return
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Right Column: Desk Activity & Quick Actions (4 columns) */}
        <aside className="lg:col-span-4 flex flex-col gap-gutter-md">
          <article className="bg-light-surface-container-lowest rounded-md border border-light-outline-variant/40 p-gutter-lg shadow-card flex flex-col gap-gutter-md">
            <header className="flex items-center justify-between">
              <h2 className="font-title text-title-lg text-light-on-surface">Today at the Desk</h2>
              <span className="font-label text-label-sm text-light-on-surface-variant tabular-nums">
                {summary.referenceDate}
              </span>
            </header>
            <dl className="divide-y divide-light-outline-variant/40">
              <div className="py-2.5 flex items-center justify-between">
                <dt className="font-body text-body-md text-light-on-surface-variant">Copies Issued</dt>
                <dd className="font-mono text-mono-md text-light-on-surface tabular-nums">
                  {summary.todayStats.issuedToday}
                </dd>
              </div>
              <div className="py-2.5 flex items-center justify-between">
                <dt className="font-body text-body-md text-light-on-surface-variant">Copies Returned</dt>
                <dd className="font-mono text-mono-md text-light-on-surface tabular-nums">
                  {summary.todayStats.returnedToday}
                </dd>
              </div>
              <div className="py-2.5 flex items-center justify-between">
                <dt className="font-body text-body-md text-light-on-surface-variant">Loans Renewed</dt>
                <dd className="font-mono text-mono-md text-light-on-surface tabular-nums">
                  {summary.todayStats.renewedToday}
                </dd>
              </div>
              <div className="py-2.5 flex items-center justify-between">
                <dt className="font-body text-body-md text-light-on-surface-variant">Fines Recorded</dt>
                <dd className="font-mono text-mono-md text-light-secondary tabular-nums">
                  {formatInr(summary.todayStats.finesRecordedToday)}
                </dd>
              </div>
            </dl>
          </article>

          <button
            type="button"
            onClick={() => onOpenCirculation('issue')}
            className="text-left bg-light-surface-container-lowest rounded-md border border-light-outline-variant/40 p-gutter-lg shadow-card hover:border-light-primary/60 transition-colors duration-150 flex flex-col gap-gutter-sm"
          >
            <header className="flex items-center justify-between gap-gutter-sm w-full">
              <h3 className="font-title text-title-md text-light-on-surface">Launch Circulation Desk</h3>
              <ArrowRight className="w-5 h-5 text-light-primary shrink-0" aria-hidden="true" />
            </header>
            <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
              Issue available copies, accept returns with condition checks, or renew eligible loans.
            </p>
          </button>
        </aside>
      </div>
    </>
  );
}
