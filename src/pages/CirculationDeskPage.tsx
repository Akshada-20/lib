import { CheckCircle2, UserSearch, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { StatusBadge } from '../components/StatusBadge';
import { apiFetch, createIdempotencyKey, formatDisplayDate, formatInr } from '../lib/api';
import type {
  BookCopy,
  CirculationPolicy,
  CirculationTransaction,
  LoanRecord,
  MemberRecord,
} from '../types';

type CirculationTab = 'issue' | 'return' | 'renew';

interface EnrichedCopy extends BookCopy {
  bookTitle: string;
  author: string;
  isbn13: string;
  availableForTitle: number;
  totalForTitle: number;
}

interface CirculationDeskPageProps {
  initialTab?: CirculationTab;
  initialMemberId?: string;
  initialCopyId?: string;
  onDataChanged: () => void;
}

export function CirculationDeskPage({
  initialTab = 'issue',
  initialMemberId,
  initialCopyId,
  onDataChanged,
}: CirculationDeskPageProps) {
  const [activeTab, setActiveTab] = useState<CirculationTab>(initialTab);
  const [members, setMembers] = useState<MemberRecord[]>([]);
  const [copies, setCopies] = useState<EnrichedCopy[]>([]);
  const [openLoans, setOpenLoans] = useState<LoanRecord[]>([]);
  const [policy, setPolicy] = useState<CirculationPolicy | null>(null);
  const [loading, setLoading] = useState(true);

  // Issue state
  const [memberInput, setMemberInput] = useState(initialMemberId || 'MEM-2026-0418');
  const [copyInput, setCopyInput] = useState(initialCopyId || 'CPY-20419-B');

  // Return state
  const [returnInput, setReturnInput] = useState(initialCopyId || 'CPY-10284-A');
  const [returnCondition, setReturnCondition] = useState<'good' | 'damaged' | 'lost'>('good');
  const [waiveFine, setWaiveFine] = useState(false);
  const [waiverAmount, setWaiverAmount] = useState('0');
  const [waiverReason, setWaiverReason] = useState('');

  // Renew state
  const [renewInput, setRenewInput] = useState('CPY-30192-A');

  // Feedback
  const [submitting, setSubmitting] = useState(false);
  const [banner, setBanner] = useState<{ title: string; detail: string } | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (initialMemberId) setMemberInput(initialMemberId);
  }, [initialMemberId]);

  useEffect(() => {
    if (initialCopyId) {
      if (initialTab === 'return') setReturnInput(initialCopyId);
      else if (initialTab === 'renew') setRenewInput(initialCopyId);
      else setCopyInput(initialCopyId);
    }
  }, [initialCopyId, initialTab]);

  const loadWorkspaceData = async () => {
    setLoading(true);
    try {
      const [mRes, cRes, lRes, pRes] = await Promise.all([
        apiFetch<{ members: MemberRecord[] }>('/api/members'),
        apiFetch<{ copies: EnrichedCopy[] }>('/api/copies'),
        apiFetch<{ loans: LoanRecord[] }>('/api/loans?status=open'),
        apiFetch<{ policy: CirculationPolicy }>('/api/policy'),
      ]);
      setMembers(mRes.members);
      setCopies(cRes.copies);
      setOpenLoans(lRes.loans);
      setPolicy(pRes.policy);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to load circulation desk data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadWorkspaceData();
  }, []);

  const matchedMember = useMemo(() => {
    const q = memberInput.trim().toLowerCase();
    if (!q) return null;
    return (
      members.find(
        (m) =>
          m.memberId.toLowerCase() === q ||
          m.email.toLowerCase() === q ||
          m.name.toLowerCase() === q
      ) ||
      members.find((m) => `${m.memberId} ${m.name} ${m.email}`.toLowerCase().includes(q)) ||
      null
    );
  }, [members, memberInput]);

  const matchedCopy = useMemo(() => {
    const q = copyInput.trim().toLowerCase();
    if (!q) return null;
    return (
      copies.find((c) => c.copyId.toLowerCase() === q) ||
      copies.find((c) => `${c.copyId} ${c.bookTitle} ${c.isbn13}`.toLowerCase().includes(q)) ||
      null
    );
  }, [copies, copyInput]);

  const matchedReturnLoan = useMemo(() => {
    const q = returnInput.trim().toLowerCase();
    if (!q) return null;
    return (
      openLoans.find((l) => l.copyId.toLowerCase() === q || l.loanId.toLowerCase() === q) ||
      openLoans.find((l) => `${l.copyId} ${l.loanId} ${l.bookTitle} ${l.memberName}`.toLowerCase().includes(q)) ||
      null
    );
  }, [openLoans, returnInput]);

  const matchedRenewLoan = useMemo(() => {
    const q = renewInput.trim().toLowerCase();
    if (!q) return null;
    return (
      openLoans.find((l) => l.copyId.toLowerCase() === q || l.loanId.toLowerCase() === q) ||
      openLoans.find((l) => `${l.copyId} ${l.loanId} ${l.bookTitle} ${l.memberName}`.toLowerCase().includes(q)) ||
      null
    );
  }, [openLoans, renewInput]);

  const memberEligible = Boolean(
    matchedMember &&
      matchedMember.status === 'active' &&
      matchedMember.activeLoanCount < (policy?.maxActiveLoans ?? 4)
  );
  const copyEligible = Boolean(matchedCopy && matchedCopy.status === 'available');

  const computedDueDate = useMemo(() => {
    const d = new Date('2026-12-02T00:00:00Z');
    d.setUTCDate(d.getUTCDate() + (policy?.loanDurationDays ?? 14));
    return d.toISOString().slice(0, 10);
  }, [policy]);

  const computedRenewDueDate = useMemo(() => {
    if (!matchedRenewLoan) return null;
    const d = new Date(`${matchedRenewLoan.dueDate}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() + (policy?.loanDurationDays ?? 14));
    return d.toISOString().slice(0, 10);
  }, [matchedRenewLoan, policy]);

  const handleIssue = async () => {
    setErrorMsg(null);
    setBanner(null);
    if (!matchedMember || !matchedCopy) {
      setErrorMsg('Select a valid member and physical copy before issuing.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiFetch<{ loan: LoanRecord; transaction: CirculationTransaction }>('/api/circulation/issue', {
        method: 'POST',
        headers: { 'Idempotency-Key': createIdempotencyKey() },
        body: JSON.stringify({
          memberId: matchedMember.memberId,
          copyId: matchedCopy.copyId,
        }),
      });
      setBanner({
        title: 'Loan issued successfully',
        detail: `Reference ${res.transaction.refId} · Copy ${res.loan.copyId} issued to ${res.loan.memberName} until ${formatDisplayDate(
          res.loan.dueDate
        )}.`,
      });
      await loadWorkspaceData();
      onDataChanged();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to issue copy.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReturn = async () => {
    setErrorMsg(null);
    setBanner(null);
    const target = matchedReturnLoan ? matchedReturnLoan.copyId : returnInput.trim();
    if (!target) {
      setErrorMsg('Enter a valid Copy ID or Loan ID to record return.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiFetch<{ loan: LoanRecord; transaction: CirculationTransaction }>('/api/circulation/return', {
        method: 'POST',
        headers: { 'Idempotency-Key': createIdempotencyKey() },
        body: JSON.stringify({
          copyIdOrLoanId: target,
          condition: returnCondition,
          waiverAmount: waiveFine ? Number(waiverAmount || 0) : 0,
          waiverReason: waiveFine ? waiverReason : undefined,
        }),
      });
      setBanner({
        title: 'Return recorded and loan closed',
        detail: `Reference ${res.transaction.refId} · Copy ${res.loan.copyId} returned with ${formatInr(
          res.loan.netFine
        )} overdue fine.`,
      });
      setWaiveFine(false);
      setWaiverAmount('0');
      setWaiverReason('');
      await loadWorkspaceData();
      onDataChanged();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to record return.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRenew = async () => {
    setErrorMsg(null);
    setBanner(null);
    const target = matchedRenewLoan ? matchedRenewLoan.copyId : renewInput.trim();
    if (!target) {
      setErrorMsg('Select an active loan to renew.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiFetch<{ loan: LoanRecord; transaction: CirculationTransaction }>('/api/circulation/renew', {
        method: 'POST',
        headers: { 'Idempotency-Key': createIdempotencyKey() },
        body: JSON.stringify({ copyIdOrLoanId: target }),
      });
      setBanner({
        title: `Loan renewed for ${policy?.loanDurationDays ?? 14} days`,
        detail: `Reference ${res.transaction.refId} · Copy ${res.loan.copyId} due date updated to ${formatDisplayDate(
          res.loan.dueDate
        )}.`,
      });
      await loadWorkspaceData();
      onDataChanged();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to renew loan.');
    } finally {
      setSubmitting(false);
    }
  };

  const renewEligible = Boolean(
    matchedRenewLoan &&
      (matchedRenewLoan.overdueDays || 0) === 0 &&
      matchedRenewLoan.renewalsUsed < (policy?.renewalLimit ?? 2)
  );

  return (
    <>
      {/* Page Title & Workflow Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-gutter-md border-b border-light-outline-variant/60 pb-gutter-md">
        <div>
          <h1 className="font-headline text-headline-lg text-light-on-surface">Circulation Desk</h1>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Verify member eligibility, scan physical copy identifiers, and commit circulation transactions.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Circulation workflows"
          className="inline-flex p-1 rounded bg-light-surface-container-high gap-1 self-start sm:self-auto shrink-0"
        >
          {([
            { id: 'issue', label: 'Issue Copy' },
            { id: 'return', label: 'Record Return' },
            { id: 'renew', label: 'Renew Loan' },
          ] as Array<{ id: CirculationTab; label: string }>).map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => {
                  setActiveTab(tab.id);
                  setErrorMsg(null);
                }}
                className={`whitespace-nowrap px-4 py-2 rounded font-label text-label-md transition-colors duration-150 ${
                  active
                    ? 'bg-light-surface-container-lowest text-light-on-surface shadow-sm'
                    : 'text-light-on-surface-variant hover:text-light-on-surface'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Confirmation Banner */}
      {banner ? (
        <div
          role="status"
          className="rounded-md border border-success/40 bg-success-container px-gutter-lg py-gutter-md flex items-center justify-between gap-gutter-md"
        >
          <div className="flex items-center gap-gutter-sm">
            <CheckCircle2 className="w-5 h-5 text-on-success-container shrink-0" aria-hidden="true" />
            <div className="flex flex-col">
              <span className="font-title text-title-md text-on-success-container">{banner.title}</span>
              <span className="font-body text-body-sm text-on-success-container tabular-nums">{banner.detail}</span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setBanner(null)}
            aria-label="Dismiss confirmation"
            className="text-on-success-container hover:opacity-80"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      ) : null}

      {/* Error Banner */}
      {errorMsg ? (
        <div
          role="alert"
          className="rounded-md border border-light-error/40 bg-light-error-container px-gutter-lg py-gutter-md flex items-center justify-between gap-gutter-md"
        >
          <p className="font-body text-body-md text-light-on-error-container">{errorMsg}</p>
          <button
            type="button"
            onClick={() => setErrorMsg(null)}
            aria-label="Dismiss error"
            className="text-light-on-error-container hover:opacity-80"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      ) : null}

      {loading ? (
        <div className="h-64 rounded-md bg-light-surface-container-lowest border border-light-outline-variant/40 animate-pulse" />
      ) : null}

      {/* TAB PANEL 1: ISSUE COPY */}
      {!loading && activeTab === 'issue' ? (
        <section role="tabpanel" className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
          <div className="lg:col-span-8 flex flex-col gap-gutter-lg">
            {/* Step 1: Member Verification */}
            <article className="bg-light-surface-container-lowest rounded-md border border-light-outline-variant/40 p-gutter-lg shadow-card flex flex-col gap-gutter-md">
              <header className="flex items-center justify-between gap-gutter-sm">
                <h2 className="font-title text-title-lg text-light-on-surface">1. Verify Member</h2>
                {matchedMember ? (
                  memberEligible ? (
                    <StatusBadge tone="success" label="Eligible to Borrow" />
                  ) : (
                    <StatusBadge
                      tone="error"
                      label={
                        matchedMember.status !== 'active'
                          ? `Account ${matchedMember.status}`
                          : 'Borrowing Limit Reached'
                      }
                    />
                  )
                ) : (
                  <StatusBadge tone="neutral" label="Select Member" />
                )}
              </header>

              <div className="flex flex-col gap-2">
                <label className="flex flex-col gap-1.5">
                  <span className="font-label text-label-md text-light-on-surface">Member ID or name</span>
                  <div className="relative flex items-center">
                    <UserSearch className="w-5 h-5 text-light-outline absolute left-3 pointer-events-none" aria-hidden="true" />
                    <input
                      type="search"
                      list="grantha-members-list"
                      value={memberInput}
                      onChange={(e) => setMemberInput(e.target.value)}
                      placeholder="Enter Member ID, email, or full name..."
                      className="w-full rounded border border-light-outline-variant bg-light-surface-container-lowest pl-10 pr-4 py-2.5 font-mono text-mono-md text-light-on-surface placeholder:text-light-outline focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none transition-colors duration-150"
                    />
                    <datalist id="grantha-members-list">
                      {members.map((m) => (
                        <option key={m.id} value={m.memberId}>
                          {m.name} ({m.department})
                        </option>
                      ))}
                    </datalist>
                  </div>
                </label>
              </div>

              {matchedMember ? (
                <div className="rounded bg-light-surface-container-low p-gutter-md grid grid-cols-1 sm:grid-cols-3 gap-gutter-md">
                  <div className="flex flex-col">
                    <span className="font-label text-label-sm text-light-on-surface-variant">Selected Member</span>
                    <span className="font-title text-title-md text-light-on-surface">{matchedMember.name}</span>
                    <span className="font-mono text-mono-sm text-light-on-surface-variant">{matchedMember.department}</span>
                  </div>
                  <div className="flex flex-col">
                    <span className="font-label text-label-sm text-light-on-surface-variant">Borrowing Limit</span>
                    <span className="font-title text-title-md text-light-on-surface tabular-nums">
                      {matchedMember.activeLoanCount} of {matchedMember.maxActiveLoans} active loans
                    </span>
                    <span className="font-body text-body-sm text-light-secondary tabular-nums">
                      {Math.max(0, matchedMember.maxActiveLoans - matchedMember.activeLoanCount)} slots remaining
                    </span>
                  </div>
                  <div className="flex flex-col">
                    <span className="font-label text-label-sm text-light-on-surface-variant">Pending Fines</span>
                    <span className="font-mono text-mono-md text-light-on-surface tabular-nums">
                      {formatInr(matchedMember.pendingFines)}
                    </span>
                    <span className="font-body text-body-sm text-light-on-surface-variant capitalize">
                      Account {matchedMember.status}
                    </span>
                  </div>
                </div>
              ) : (
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  No member matched your query. Select a registered member ID such as MEM-2026-0418.
                </p>
              )}
            </article>

            {/* Step 2: Physical Copy Lookup */}
            <article className="bg-light-surface-container-lowest rounded-md border border-light-outline-variant/40 p-gutter-lg shadow-card flex flex-col gap-gutter-md">
              <header className="flex items-center justify-between gap-gutter-sm">
                <h2 className="font-title text-title-lg text-light-on-surface">2. Select Physical Copy</h2>
                {matchedCopy ? (
                  copyEligible ? (
                    <StatusBadge tone="success" label="Copy Available" />
                  ) : (
                    <StatusBadge tone="error" label={`Status: ${matchedCopy.status.replace('_', ' ')}`} />
                  )
                ) : (
                  <StatusBadge tone="neutral" label="Scan Copy ID" />
                )}
              </header>

              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md text-light-on-surface">Copy identifier or ISBN</span>
                <input
                  type="text"
                  list="grantha-copies-list"
                  value={copyInput}
                  onChange={(e) => setCopyInput(e.target.value)}
                  placeholder="Scan or enter Copy ID (e.g. CPY-20419-B)"
                  className="w-full rounded border border-light-outline-variant bg-light-surface-container-lowest px-3.5 py-2.5 font-mono text-mono-md text-light-on-surface placeholder:text-light-outline focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none transition-colors duration-150"
                />
                <datalist id="grantha-copies-list">
                  {copies.map((c) => (
                    <option key={c.id} value={c.copyId}>
                      {c.bookTitle} [{c.status}]
                    </option>
                  ))}
                </datalist>
              </label>

              {matchedCopy ? (
                <div className="rounded bg-light-surface-container-low p-gutter-md grid grid-cols-1 sm:grid-cols-3 gap-gutter-md">
                  <div className="sm:col-span-2 flex flex-col">
                    <span className="font-label text-label-sm text-light-on-surface-variant">Title &amp; Author</span>
                    <span className="font-title text-title-md text-light-on-surface">{matchedCopy.bookTitle}</span>
                    <span className="font-body text-body-sm text-light-on-surface-variant">
                      {matchedCopy.author} · ISBN <span className="font-mono">{matchedCopy.isbn13}</span>
                    </span>
                  </div>
                  <div className="flex flex-col">
                    <span className="font-label text-label-sm text-light-on-surface-variant">Shelf &amp; Condition</span>
                    <span className="font-mono text-mono-md text-light-on-surface">{matchedCopy.rackShelf}</span>
                    <span className="font-body text-body-sm text-light-secondary tabular-nums">
                      {matchedCopy.condition} · {matchedCopy.availableForTitle} of {matchedCopy.totalForTitle} free
                    </span>
                  </div>
                </div>
              ) : (
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  No physical copy matched. Choose an available copy ID such as CPY-20419-B.
                </p>
              )}
            </article>
          </div>

          {/* Right Column: Loan Summary & Commit */}
          <aside className="lg:col-span-4 flex flex-col gap-gutter-md">
            <article className="bg-light-surface-container-lowest rounded-md border border-light-outline-variant/40 p-gutter-lg shadow-card flex flex-col gap-gutter-md">
              <header>
                <h2 className="font-title text-title-lg text-light-on-surface">Loan Summary</h2>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  Standard academic circulation policy {policy?.version || 'v2.1'}
                </p>
              </header>

              <dl className="divide-y divide-light-outline-variant/40">
                <div className="py-2.5 flex items-center justify-between">
                  <dt className="font-body text-body-md text-light-on-surface-variant">Issue Date</dt>
                  <dd className="font-mono text-mono-md text-light-on-surface tabular-nums">02 Dec 2026</dd>
                </div>
                <div className="py-2.5 flex items-center justify-between">
                  <dt className="font-body text-body-md text-light-on-surface-variant">Loan Duration</dt>
                  <dd className="font-mono text-mono-md text-light-on-surface tabular-nums">
                    {policy?.loanDurationDays ?? 14} days
                  </dd>
                </div>
                <div className="py-2.5 flex items-center justify-between">
                  <dt className="font-body text-body-md text-light-on-surface-variant">Due Date</dt>
                  <dd className="font-mono text-mono-md text-light-primary tabular-nums">
                    {formatDisplayDate(computedDueDate)}
                  </dd>
                </div>
                <div className="py-2.5 flex items-center justify-between">
                  <dt className="font-body text-body-md text-light-on-surface-variant">Overdue Fine Rate</dt>
                  <dd className="font-mono text-mono-md text-light-on-surface tabular-nums">
                    {formatInr(policy?.dailyFineRate ?? 5)} / day
                  </dd>
                </div>
              </dl>

              <footer className="flex flex-col gap-gutter-sm pt-2">
                <button
                  type="button"
                  disabled={submitting || !memberEligible || !copyEligible}
                  onClick={() => void handleIssue()}
                  className="w-full inline-flex items-center justify-center gap-gutter-sm px-5 py-3 rounded bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary transition-colors duration-150"
                >
                  <span>{submitting ? 'Issuing Copy...' : 'Issue Copy'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMemberInput('');
                    setCopyInput('');
                    setErrorMsg(null);
                  }}
                  className="w-full inline-flex items-center justify-center gap-gutter-sm px-5 py-2.5 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-label text-label-lg hover:bg-light-surface-container-low transition-colors duration-150"
                >
                  <span>Clear Form</span>
                </button>
              </footer>
            </article>
          </aside>
        </section>
      ) : null}

      {/* TAB PANEL 2: RECORD RETURN */}
      {!loading && activeTab === 'return' ? (
        <section role="tabpanel" className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
          <div className="lg:col-span-8 flex flex-col gap-gutter-lg">
            <article className="bg-light-surface-container-lowest rounded-md border border-light-outline-variant/40 p-gutter-lg shadow-card flex flex-col gap-gutter-md">
              <header className="flex items-center justify-between gap-gutter-sm">
                <h2 className="font-title text-title-lg text-light-on-surface">Locate Active Loan</h2>
                {matchedReturnLoan ? (
                  (matchedReturnLoan.overdueDays || 0) > 0 ? (
                    <StatusBadge
                      tone="warning"
                      label={`${matchedReturnLoan.overdueDays} Days Overdue`}
                    />
                  ) : (
                    <StatusBadge tone="success" label="On Time" />
                  )
                ) : (
                  <StatusBadge tone="neutral" label="Enter Copy ID" />
                )}
              </header>

              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md text-light-on-surface">Copy identifier or Loan ID</span>
                <input
                  type="text"
                  list="grantha-open-loans-list"
                  value={returnInput}
                  onChange={(e) => setReturnInput(e.target.value)}
                  placeholder="Scan returned Copy ID..."
                  className="w-full rounded border border-light-outline-variant bg-light-surface-container-lowest px-3.5 py-2.5 font-mono text-mono-md text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
                />
                <datalist id="grantha-open-loans-list">
                  {openLoans.map((l) => (
                    <option key={l.id} value={l.copyId}>
                      {l.loanId} · {l.bookTitle} ({l.memberName})
                    </option>
                  ))}
                </datalist>
              </label>

              {matchedReturnLoan ? (
                <div className="rounded bg-light-surface-container-low p-gutter-md grid grid-cols-1 sm:grid-cols-3 gap-gutter-md">
                  <div className="flex flex-col">
                    <span className="font-label text-label-sm text-light-on-surface-variant">Book Title</span>
                    <span className="font-title text-title-md text-light-on-surface">{matchedReturnLoan.bookTitle}</span>
                    <span className="font-mono text-mono-sm text-light-on-surface-variant">{matchedReturnLoan.loanId}</span>
                  </div>
                  <div className="flex flex-col">
                    <span className="font-label text-label-sm text-light-on-surface-variant">Borrower</span>
                    <span className="font-title text-title-md text-light-on-surface">{matchedReturnLoan.memberName}</span>
                    <span className="font-mono text-mono-sm text-light-on-surface-variant">
                      {matchedReturnLoan.memberId}
                    </span>
                  </div>
                  <div className="flex flex-col">
                    <span className="font-label text-label-sm text-light-on-surface-variant">Due Date</span>
                    <span
                      className={`font-mono text-mono-md tabular-nums ${
                        (matchedReturnLoan.overdueDays || 0) > 0 ? 'text-light-error' : 'text-light-on-surface'
                      }`}
                    >
                      {formatDisplayDate(matchedReturnLoan.dueDate)}
                    </span>
                    <span className="font-body text-body-sm text-light-on-surface-variant">
                      Issued {formatDisplayDate(matchedReturnLoan.issueDate)}
                    </span>
                  </div>
                </div>
              ) : (
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  No open loan matches "{returnInput}". Choose an active Copy ID from the suggestions.
                </p>
              )}

              <div className="flex flex-col gap-1.5">
                <span className="font-label text-label-md text-light-on-surface">Physical condition on return</span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-sm">
                  {([
                    { value: 'good', label: 'Good (Available)' },
                    { value: 'damaged', label: 'Damaged (Inspect)' },
                    { value: 'lost', label: 'Reported Lost' },
                  ] as const).map((opt) => {
                    const selected = returnCondition === opt.value;
                    return (
                      <label
                        key={opt.value}
                        className={`flex items-center gap-2 p-3 rounded border cursor-pointer transition-colors duration-150 ${
                          selected
                            ? 'border-light-primary bg-light-surface-container-low'
                            : 'border-light-outline-variant bg-light-surface-container-lowest'
                        }`}
                      >
                        <input
                          type="radio"
                          name="condition"
                          value={opt.value}
                          checked={selected}
                          onChange={() => setReturnCondition(opt.value)}
                          className="text-light-primary focus:ring-light-primary"
                        />
                        <span className="font-label text-label-md text-light-on-surface">{opt.label}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              {matchedReturnLoan && matchedReturnLoan.calculatedFine > 0 ? (
                <div className="pt-2 border-t border-light-outline-variant/40 flex flex-col gap-2">
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={waiveFine}
                      onChange={(e) => setWaiveFine(e.target.checked)}
                      className="rounded border-light-outline-variant text-light-primary focus:ring-light-primary"
                    />
                    <span className="font-label text-label-md text-light-on-surface">
                      Record authorized fine waiver / adjustment
                    </span>
                  </label>
                  {waiveFine ? (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-sm">
                      <label className="flex flex-col gap-1">
                        <span className="font-label text-label-sm text-light-on-surface-variant">Waive Amount (₹)</span>
                        <input
                          type="number"
                          min={0}
                          max={matchedReturnLoan.calculatedFine}
                          value={waiverAmount}
                          onChange={(e) => setWaiverAmount(e.target.value)}
                          className="rounded border border-light-outline-variant px-3 py-1.5 font-mono text-mono-sm"
                        />
                      </label>
                      <label className="sm:col-span-2 flex flex-col gap-1">
                        <span className="font-label text-label-sm text-light-on-surface-variant">Audit Reason (required)</span>
                        <input
                          type="text"
                          value={waiverReason}
                          onChange={(e) => setWaiverReason(e.target.value)}
                          placeholder="e.g. Approved medical leave exemption"
                          className="rounded border border-light-outline-variant px-3 py-1.5 font-body text-body-sm"
                        />
                      </label>
                    </div>
                  ) : null}
                </div>
              ) : null}
            </article>
          </div>

          <aside className="lg:col-span-4 flex flex-col gap-gutter-md">
            <article className="bg-light-surface-container-lowest rounded-md border border-light-outline-variant/40 p-gutter-lg shadow-card flex flex-col gap-gutter-md">
              <header>
                <h2 className="font-title text-title-lg text-light-on-surface">Return &amp; Fine Summary</h2>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  Calculated automatically under policy
                </p>
              </header>
              <dl className="divide-y divide-light-outline-variant/40">
                <div className="py-2.5 flex items-center justify-between">
                  <dt className="font-body text-body-md text-light-on-surface-variant">Return Date</dt>
                  <dd className="font-mono text-mono-md text-light-on-surface tabular-nums">02 Dec 2026</dd>
                </div>
                <div className="py-2.5 flex items-center justify-between">
                  <dt className="font-body text-body-md text-light-on-surface-variant">Overdue Days</dt>
                  <dd
                    className={`font-mono text-mono-md tabular-nums ${
                      (matchedReturnLoan?.overdueDays || 0) > 0 ? 'text-light-error' : 'text-light-on-surface'
                    }`}
                  >
                    {matchedReturnLoan ? `${matchedReturnLoan.overdueDays || 0} days` : '—'}
                  </dd>
                </div>
                <div className="py-2.5 flex items-center justify-between">
                  <dt className="font-body text-body-md text-light-on-surface-variant">Calculated Fine</dt>
                  <dd
                    className={`font-headline text-headline-md tabular-nums ${
                      (matchedReturnLoan?.calculatedFine || 0) > 0 ? 'text-light-error' : 'text-light-secondary'
                    }`}
                  >
                    {matchedReturnLoan
                      ? formatInr(
                          Math.max(
                            0,
                            matchedReturnLoan.calculatedFine - (waiveFine ? Number(waiverAmount || 0) : 0)
                          )
                        )
                      : '₹0.00'}
                  </dd>
                </div>
              </dl>
              <button
                type="button"
                disabled={submitting || !matchedReturnLoan}
                onClick={() => void handleReturn()}
                className="w-full inline-flex items-center justify-center gap-gutter-sm px-5 py-3 rounded bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container disabled:opacity-50 transition-colors duration-150"
              >
                <span>{submitting ? 'Recording...' : 'Record Return'}</span>
              </button>
            </article>
          </aside>
        </section>
      ) : null}

      {/* TAB PANEL 3: RENEW LOAN */}
      {!loading && activeTab === 'renew' ? (
        <section role="tabpanel" className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
          <div className="lg:col-span-8 flex flex-col gap-gutter-lg">
            <article className="bg-light-surface-container-lowest rounded-md border border-light-outline-variant/40 p-gutter-lg shadow-card flex flex-col gap-gutter-md">
              <header className="flex items-center justify-between gap-gutter-sm">
                <h2 className="font-title text-title-lg text-light-on-surface">Check Renewal Eligibility</h2>
                {matchedRenewLoan ? (
                  renewEligible ? (
                    <StatusBadge
                      tone="success"
                      label={`Eligible (${(policy?.renewalLimit ?? 2) - matchedRenewLoan.renewalsUsed} of ${
                        policy?.renewalLimit ?? 2
                      } renewals left)`}
                    />
                  ) : (
                    <StatusBadge
                      tone="error"
                      label={
                        (matchedRenewLoan.overdueDays || 0) > 0
                          ? 'Ineligible (Overdue)'
                          : 'Renewal Limit Reached'
                      }
                    />
                  )
                ) : (
                  <StatusBadge tone="neutral" label="Select Loan" />
                )}
              </header>

              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md text-light-on-surface">Copy identifier or Loan ID</span>
                <input
                  type="text"
                  list="grantha-open-loans-list"
                  value={renewInput}
                  onChange={(e) => setRenewInput(e.target.value)}
                  placeholder="Enter active Copy ID or Loan ID..."
                  className="w-full rounded border border-light-outline-variant bg-light-surface-container-lowest px-3.5 py-2.5 font-mono text-mono-md text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
                />
              </label>

              {matchedRenewLoan ? (
                <div className="rounded bg-light-surface-container-low p-gutter-md grid grid-cols-1 sm:grid-cols-3 gap-gutter-md">
                  <div className="flex flex-col">
                    <span className="font-label text-label-sm text-light-on-surface-variant">Active Loan</span>
                    <span className="font-title text-title-md text-light-on-surface">{matchedRenewLoan.bookTitle}</span>
                    <span className="font-mono text-mono-sm text-light-on-surface-variant">
                      {matchedRenewLoan.copyId} · {matchedRenewLoan.memberName}
                    </span>
                  </div>
                  <div className="flex flex-col">
                    <span className="font-label text-label-sm text-light-on-surface-variant">Current Due Date</span>
                    <span className="font-mono text-mono-md text-light-on-surface tabular-nums">
                      {formatDisplayDate(matchedRenewLoan.dueDate)}
                    </span>
                    <span className="font-body text-body-sm text-light-on-surface-variant">No pending holds</span>
                  </div>
                  <div className="flex flex-col">
                    <span className="font-label text-label-sm text-light-on-surface-variant">New Due Date</span>
                    <span className="font-mono text-mono-md text-light-secondary tabular-nums">
                      {computedRenewDueDate ? formatDisplayDate(computedRenewDueDate) : '—'}
                    </span>
                    <span className="font-body text-body-sm text-light-secondary">
                      +{policy?.loanDurationDays ?? 14} days extended
                    </span>
                  </div>
                </div>
              ) : (
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  Select an active loan such as CPY-30192-A to inspect renewal eligibility.
                </p>
              )}

              <footer className="flex justify-end">
                <button
                  type="button"
                  disabled={submitting || !matchedRenewLoan || !renewEligible}
                  onClick={() => void handleRenew()}
                  className="inline-flex items-center justify-center gap-gutter-sm px-5 py-2.5 rounded bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container disabled:opacity-50 transition-colors duration-150"
                >
                  <span>{submitting ? 'Renewing...' : 'Renew Loan'}</span>
                </button>
              </footer>
            </article>
          </div>
        </section>
      ) : null}
    </>
  );
}
