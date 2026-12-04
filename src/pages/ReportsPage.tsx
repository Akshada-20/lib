import { Download, FileSpreadsheet, SlidersHorizontal, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { StatusBadge } from '../components/StatusBadge';
import { apiFetch, downloadCsvExport, formatDisplayDate, formatInr } from '../lib/api';
import type { CirculationTransaction, LoanRecord } from '../types';

interface ReportPayload {
  startDate: string;
  endDate: string;
  issuesCount: number;
  returnsCount: number;
  finesCollected: number;
  transactions: CirculationTransaction[];
  overdueLoans: LoanRecord[];
}

interface ReportsPageProps {
  globalSearchQuery: string;
  onOverdueCountChange: (count: number) => void;
}

export function ReportsPage({ globalSearchQuery, onOverdueCountChange }: ReportsPageProps) {
  const [startDate, setStartDate] = useState('2026-11-01');
  const [endDate, setEndDate] = useState('2026-12-02');
  const [activeTab, setActiveTab] = useState<'ledger' | 'overdue'>('ledger');
  const [report, setReport] = useState<ReportPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [banner, setBanner] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);

  // Fine waiver/adjustment state
  const [adjustingLoan, setAdjustingLoan] = useState<LoanRecord | null>(null);
  const [waiverAmount, setWaiverAmount] = useState('0');
  const [waiverReason, setWaiverReason] = useState('');
  const [savingAdjustment, setSavingAdjustment] = useState(false);

  const loadReports = async (start = startDate, end = endDate) => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<{ report: ReportPayload }>(
        `/api/reports?startDate=${encodeURIComponent(start)}&endDate=${encodeURIComponent(end)}`
      );
      setReport(res.report);
      onOverdueCountChange(res.report.overdueLoans.length);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load operational reports.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (startDate && endDate && startDate <= endDate) {
      void loadReports(startDate, endDate);
    } else if (startDate && endDate && startDate > endDate) {
      setError('Start date cannot be later than end date.');
    }
  }, [startDate, endDate]);

  const filteredTransactions = useMemo(() => {
    if (!report) return [];
    const q = globalSearchQuery.trim().toLowerCase();
    if (!q) return report.transactions;
    return report.transactions.filter((tx) =>
      `${tx.refId} ${tx.action} ${tx.bookTitle} ${tx.copyId} ${tx.memberName} ${tx.memberId}`
        .toLowerCase()
        .includes(q)
    );
  }, [report, globalSearchQuery]);

  const filteredOverdueLoans = useMemo(() => {
    if (!report) return [];
    const q = globalSearchQuery.trim().toLowerCase();
    if (!q) return report.overdueLoans;
    return report.overdueLoans.filter((l) =>
      `${l.loanId} ${l.bookTitle} ${l.copyId} ${l.memberName} ${l.memberId}`
        .toLowerCase()
        .includes(q)
    );
  }, [report, globalSearchQuery]);

  const handleExport = async () => {
    setExporting(true);
    setError(null);
    try {
      const filename =
        activeTab === 'overdue' ? 'grantha-overdue-report.csv' : 'grantha-circulation-ledger.csv';
      await downloadCsvExport(
        `/api/reports/export?type=${activeTab}&startDate=${encodeURIComponent(startDate)}&endDate=${encodeURIComponent(endDate)}`,
        filename
      );
      setBanner(`Exported ${filename} and recorded export event in audit log.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to export CSV report.');
    } finally {
      setExporting(false);
    }
  };

  const handleAdjustFine = async () => {
    if (!adjustingLoan) return;
    setError(null);
    if (!waiverReason.trim()) {
      setError('A written reason is required before saving a fine adjustment.');
      return;
    }
    setSavingAdjustment(true);
    try {
      await apiFetch(`/api/loans/${encodeURIComponent(adjustingLoan.loanId)}/adjust-fine`, {
        method: 'POST',
        body: JSON.stringify({
          waiverAmount: Number(waiverAmount || 0),
          reason: waiverReason.trim(),
        }),
      });
      setBanner(`Adjusted fine for ${adjustingLoan.loanId} (${adjustingLoan.copyId}).`);
      setAdjustingLoan(null);
      setWaiverAmount('0');
      setWaiverReason('');
      await loadReports();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save fine adjustment.');
    } finally {
      setSavingAdjustment(false);
    }
  };

  return (
    <>
      {/* Header & Date Filter Controls */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-gutter-md">
        <div>
          <h1 className="font-headline text-headline-lg text-light-on-surface">Operational Reports</h1>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Date-filtered circulation activity, overdue loan reconciliation, and collection health.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-gutter-sm">
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            aria-label="Start date"
            className="rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-mono text-mono-sm text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
          />
          <span className="font-body text-body-sm text-light-on-surface-variant">to</span>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            aria-label="End date"
            className="rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-mono text-mono-sm text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
          />
          <button
            type="button"
            disabled={exporting}
            onClick={() => void handleExport()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container-low font-label text-label-md disabled:opacity-60 whitespace-nowrap"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>{exporting ? 'Exporting...' : 'Export CSV'}</span>
          </button>
        </div>
      </div>

      {banner ? (
        <div
          role="status"
          className="rounded-md border border-success/40 bg-success-container px-gutter-lg py-gutter-md flex items-center justify-between gap-gutter-md"
        >
          <p className="font-body text-body-md text-on-success-container">{banner}</p>
          <button
            type="button"
            onClick={() => setBanner(null)}
            aria-label="Dismiss banner"
            className="text-on-success-container hover:opacity-80"
          >
            <X className="w-4 h-4" />
          </button>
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

      {/* Summary Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md items-stretch">
        <article className="h-full bg-light-surface-container-lowest rounded-md border border-light-outline-variant/40 p-gutter-lg shadow-card flex flex-col justify-between gap-gutter-sm">
          <span className="font-label text-label-md text-light-on-surface-variant">Issues (Selected Period)</span>
          <p className="font-display text-display-lg text-light-on-surface tabular-nums">
            {loading ? '—' : (report?.issuesCount ?? 0).toLocaleString('en-IN')}
          </p>
        </article>
        <article className="h-full bg-light-surface-container-lowest rounded-md border border-light-outline-variant/40 p-gutter-lg shadow-card flex flex-col justify-between gap-gutter-sm">
          <span className="font-label text-label-md text-light-on-surface-variant">Returns (Selected Period)</span>
          <p className="font-display text-display-lg text-light-on-surface tabular-nums">
            {loading ? '—' : (report?.returnsCount ?? 0).toLocaleString('en-IN')}
          </p>
        </article>
        <article className="h-full bg-light-surface-container-lowest rounded-md border border-light-outline-variant/40 p-gutter-lg shadow-card flex flex-col justify-between gap-gutter-sm">
          <span className="font-label text-label-md text-light-on-surface-variant">Fines Collected</span>
          <p className="font-display text-display-lg text-light-secondary tabular-nums">
            {loading ? '—' : formatInr(report?.finesCollected ?? 0)}
          </p>
        </article>
      </section>

      {/* Report View Switcher */}
      <section className="flex flex-col gap-gutter-md">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm">
          <h2 className="font-headline text-headline-md text-light-on-surface">
            {activeTab === 'ledger' ? 'Recent Circulation Ledger' : 'Overdue Loans Reconciliation'}
          </h2>

          <div
            role="tablist"
            aria-label="Report views"
            className="inline-flex p-1 rounded bg-light-surface-container-high gap-1 self-start sm:self-auto"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'ledger'}
              onClick={() => setActiveTab('ledger')}
              className={`px-3.5 py-1.5 rounded font-label text-label-md whitespace-nowrap transition-colors duration-150 ${
                activeTab === 'ledger'
                  ? 'bg-light-surface-container-lowest text-light-on-surface shadow-sm'
                  : 'text-light-on-surface-variant hover:text-light-on-surface'
              }`}
            >
              Circulation Ledger ({filteredTransactions.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'overdue'}
              onClick={() => setActiveTab('overdue')}
              className={`px-3.5 py-1.5 rounded font-label text-label-md whitespace-nowrap transition-colors duration-150 ${
                activeTab === 'overdue'
                  ? 'bg-light-surface-container-lowest text-light-on-surface shadow-sm'
                  : 'text-light-on-surface-variant hover:text-light-on-surface'
              }`}
            >
              Overdue Loans ({filteredOverdueLoans.length})
            </button>
          </div>
        </div>

        {/* Fine Adjustment Drawer */}
        {adjustingLoan ? (
          <div className="bg-light-surface-container-lowest rounded-md border border-light-primary/40 p-gutter-lg shadow-card flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-title text-title-lg text-light-on-surface">
                  Adjust Overdue Fine · {adjustingLoan.loanId}
                </h3>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  {adjustingLoan.bookTitle} ({adjustingLoan.copyId}) · Borrower: {adjustingLoan.memberName} ·
                  Calculated fine: {formatInr(adjustingLoan.calculatedFine)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAdjustingLoan(null)}
                aria-label="Cancel fine adjustment"
                className="text-light-on-surface-variant hover:text-light-on-surface"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md">
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md text-light-on-surface">Waiver Amount (₹)</span>
                <input
                  type="number"
                  min={0}
                  max={adjustingLoan.calculatedFine}
                  value={waiverAmount}
                  onChange={(e) => setWaiverAmount(e.target.value)}
                  className="rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-mono text-mono-md tabular-nums"
                />
              </label>
              <label className="sm:col-span-2 flex flex-col gap-1">
                <span className="font-label text-label-md text-light-on-surface">Written Audit Reason *</span>
                <input
                  type="text"
                  value={waiverReason}
                  onChange={(e) => setWaiverReason(e.target.value)}
                  placeholder="e.g. Institutional closure grace or verified return delay"
                  className="rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-body text-body-md"
                />
              </label>
            </div>
            <div className="flex justify-end gap-gutter-sm">
              <button
                type="button"
                onClick={() => setAdjustingLoan(null)}
                className="px-4 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest font-label text-label-md"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={savingAdjustment}
                onClick={() => void handleAdjustFine()}
                className="px-4 py-2 rounded bg-light-primary text-light-on-primary font-label text-label-md hover:bg-light-primary-container disabled:opacity-60"
              >
                {savingAdjustment ? 'Saving...' : 'Apply Adjustment'}
              </button>
            </div>
          </div>
        ) : null}

        {/* Table Content */}
        {loading ? (
          <div className="h-56 rounded-md bg-light-surface-container-lowest border border-light-outline-variant/40 animate-pulse" />
        ) : activeTab === 'ledger' ? (
          filteredTransactions.length === 0 ? (
            <div className="bg-light-surface-container-lowest rounded-md border border-light-outline-variant/40 p-gutter-xl text-center shadow-card">
              <FileSpreadsheet className="w-8 h-8 text-light-outline mx-auto mb-2" aria-hidden="true" />
              <p className="font-title text-title-md text-light-on-surface">
                No circulation transactions in selected period
              </p>
              <p className="font-body text-body-sm text-light-on-surface-variant mt-1">
                Adjust the date range above or clear your search filter to view matching transactions.
              </p>
            </div>
          ) : (
            <div className="bg-light-surface-container-lowest rounded-md border border-light-outline-variant/40 shadow-card overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-light-outline-variant/60 bg-light-surface-container-low/70">
                    <th scope="col" className="px-4 py-3 font-label text-label-md text-light-on-surface-variant">
                      Ref ID
                    </th>
                    <th scope="col" className="px-4 py-3 font-label text-label-md text-light-on-surface-variant">
                      Action
                    </th>
                    <th scope="col" className="px-4 py-3 font-label text-label-md text-light-on-surface-variant">
                      Book &amp; Copy
                    </th>
                    <th scope="col" className="px-4 py-3 font-label text-label-md text-light-on-surface-variant">
                      Member
                    </th>
                    <th scope="col" className="px-4 py-3 font-label text-label-md text-light-on-surface-variant">
                      Date
                    </th>
                    <th scope="col" className="px-4 py-3 font-label text-label-md text-light-on-surface-variant text-right">
                      Fine
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-outline-variant/40">
                  {filteredTransactions.map((tx) => {
                    const tone =
                      tx.action === 'Issued' ? 'success' : tx.action === 'Returned' ? 'warning' : 'neutral';
                    return (
                      <tr key={tx.id} className="hover:bg-light-surface-container-low/50 transition-colors duration-150">
                        <td className="px-4 py-3.5 font-mono text-mono-sm text-light-on-surface-variant whitespace-nowrap">
                          {tx.refId}
                        </td>
                        <td className="px-4 py-3.5">
                          <StatusBadge tone={tone} label={tx.action} />
                        </td>
                        <td className="px-4 py-3.5 font-body text-body-md text-light-on-surface">
                          {tx.bookTitle}{' '}
                          <span className="font-mono text-mono-sm text-light-on-surface-variant">({tx.copyId})</span>
                        </td>
                        <td className="px-4 py-3.5 font-body text-body-md text-light-on-surface-variant">
                          {tx.memberName}
                        </td>
                        <td className="px-4 py-3.5 font-mono text-mono-sm text-light-on-surface-variant tabular-nums whitespace-nowrap">
                          {formatDisplayDate(tx.date)}
                        </td>
                        <td className="px-4 py-3.5 font-mono text-mono-sm text-light-on-surface text-right tabular-nums whitespace-nowrap">
                          {tx.fineAmount > 0 ? formatInr(tx.fineAmount) : '—'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )
        ) : filteredOverdueLoans.length === 0 ? (
          <div className="bg-light-surface-container-lowest rounded-md border border-light-outline-variant/40 p-gutter-xl text-center shadow-card">
            <p className="font-title text-title-md text-light-on-surface">No overdue loans match your filter</p>
            <p className="font-body text-body-sm text-light-on-surface-variant mt-1">
              All matching active loans are within their policy due dates.
            </p>
          </div>
        ) : (
          <div className="bg-light-surface-container-lowest rounded-md border border-light-outline-variant/40 shadow-card overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-light-outline-variant/60 bg-light-surface-container-low/70">
                  <th scope="col" className="px-4 py-3 font-label text-label-md text-light-on-surface-variant">
                    Loan &amp; Copy
                  </th>
                  <th scope="col" className="px-4 py-3 font-label text-label-md text-light-on-surface-variant">
                    Book Title
                  </th>
                  <th scope="col" className="px-4 py-3 font-label text-label-md text-light-on-surface-variant">
                    Member
                  </th>
                  <th scope="col" className="px-4 py-3 font-label text-label-md text-light-on-surface-variant">
                    Due Date
                  </th>
                  <th scope="col" className="px-4 py-3 font-label text-label-md text-light-on-surface-variant text-right">
                    Net Fine
                  </th>
                  <th scope="col" className="px-4 py-3 font-label text-label-md text-light-on-surface-variant text-right">
                    Adjustment
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant/40">
                {filteredOverdueLoans.map((loan) => (
                  <tr key={loan.id} className="hover:bg-light-surface-container-low/50 transition-colors duration-150">
                    <td className="px-4 py-3.5 font-mono text-mono-sm text-light-on-surface whitespace-nowrap">
                      {loan.loanId} · {loan.copyId}
                    </td>
                    <td className="px-4 py-3.5 font-body text-body-md text-light-on-surface">{loan.bookTitle}</td>
                    <td className="px-4 py-3.5">
                      <div className="flex flex-col">
                        <span className="font-body text-body-md text-light-on-surface">{loan.memberName}</span>
                        <span className="font-mono text-mono-sm text-light-on-surface-variant">{loan.memberId}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex flex-col gap-1 items-start">
                        <span className="font-mono text-mono-sm text-light-on-surface tabular-nums">
                          {formatDisplayDate(loan.dueDate)}
                        </span>
                        <StatusBadge
                          tone={(loan.overdueDays || 0) >= 7 ? 'error' : 'warning'}
                          label={`${loan.overdueDays || 0}d overdue`}
                        />
                      </div>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-mono-md text-light-error text-right tabular-nums whitespace-nowrap">
                      {formatInr(loan.netFine)}
                      {loan.waiverAmount > 0 ? (
                        <span className="block font-body text-body-sm text-light-on-surface-variant">
                          Waived {formatInr(loan.waiverAmount)}
                        </span>
                      ) : null}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          setAdjustingLoan(loan);
                          setWaiverAmount(String(loan.waiverAmount || 0));
                          setWaiverReason(loan.waiverReason || '');
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container-low font-label text-label-md whitespace-nowrap"
                      >
                        <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Adjust Fine</span>
                      </button>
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
