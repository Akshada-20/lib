import { History, Pencil, PersonStanding, UserPlus, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { StatusBadge } from '../components/StatusBadge';
import { apiFetch, formatDisplayDate, formatInr } from '../lib/api';
import type { AuthUser, LoanRecord, MemberRecord, MemberStatus } from '../types';

interface MemberManagementPageProps {
  globalSearchQuery: string;
  user: AuthUser;
  onIssueBook: (memberId: string) => void;
  onViewReturnLoan: (copyId: string) => void;
}

export function MemberManagementPage({
  globalSearchQuery,
  user,
  onIssueBook,
  onViewReturnLoan,
}: MemberManagementPageProps) {
  const [members, setMembers] = useState<MemberRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [banner, setBanner] = useState<string | null>(null);

  // Register member form
  const [showAddPanel, setShowAddPanel] = useState(false);
  const [newName, setNewName] = useState('');
  const [newMemberId, setNewMemberId] = useState('');
  const [newDept, setNewDept] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [savingNew, setSavingNew] = useState(false);

  // Edit member state
  const [editingMember, setEditingMember] = useState<MemberRecord | null>(null);
  const [editName, setEditName] = useState('');
  const [editDept, setEditDept] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editStatus, setEditStatus] = useState<MemberStatus>('active');
  const [editReason, setEditReason] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  // Member loan history drawer
  const [selectedMemberForLoans, setSelectedMemberForLoans] = useState<MemberRecord | null>(null);
  const [memberLoans, setMemberLoans] = useState<LoanRecord[]>([]);
  const [loadingLoans, setLoadingLoans] = useState(false);

  const loadMembers = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<{ members: MemberRecord[] }>('/api/members');
      setMembers(res.members);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load member records.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadMembers();
  }, []);

  const filteredMembers = useMemo(() => {
    const q = globalSearchQuery.trim().toLowerCase();
    if (!q) return members;
    return members.filter((m) =>
      `${m.name} ${m.memberId} ${m.department} ${m.email} ${m.status}`.toLowerCase().includes(q)
    );
  }, [members, globalSearchQuery]);

  const handleRegisterMember = async () => {
    setError(null);
    setBanner(null);
    if (!newName.trim() || !newEmail.trim()) {
      setError('Member full name and email address are required.');
      return;
    }
    setSavingNew(true);
    try {
      const res = await apiFetch<{ member: MemberRecord }>('/api/members', {
        method: 'POST',
        body: JSON.stringify({
          memberId: newMemberId.trim() || undefined,
          name: newName.trim(),
          department: newDept.trim() || 'Academic Member',
          email: newEmail.trim(),
        }),
      });
      setBanner(`Registered ${res.member.name} (${res.member.memberId}).`);
      setNewName('');
      setNewMemberId('');
      setNewDept('');
      setNewEmail('');
      setShowAddPanel(false);
      await loadMembers();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to register member.');
    } finally {
      setSavingNew(false);
    }
  };

  const openEditModal = (m: MemberRecord) => {
    setEditingMember(m);
    setEditName(m.name);
    setEditDept(m.department);
    setEditEmail(m.email);
    setEditStatus(m.status);
    setEditReason('');
    setError(null);
  };

  const handleSaveEdit = async () => {
    if (!editingMember) return;
    if (!editName.trim() || !editEmail.trim()) {
      setError('Member name and email cannot be empty.');
      return;
    }
    setSavingEdit(true);
    setError(null);
    try {
      const res = await apiFetch<{ member: MemberRecord }>(
        `/api/members/${encodeURIComponent(editingMember.memberId)}`,
        {
          method: 'PATCH',
          body: JSON.stringify({
            name: editName.trim(),
            department: editDept.trim(),
            email: editEmail.trim(),
            status: editStatus,
            reason: editReason.trim() || undefined,
          }),
        }
      );
      setBanner(`Updated ${res.member.name} (${res.member.memberId}).`);
      setEditingMember(null);
      await loadMembers();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update member details.');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleOpenLoans = async (m: MemberRecord) => {
    setSelectedMemberForLoans(m);
    setLoadingLoans(true);
    setError(null);
    try {
      const res = await apiFetch<{ member: MemberRecord; loans: LoanRecord[] }>(
        `/api/members/${encodeURIComponent(m.memberId)}/loans`
      );
      setSelectedMemberForLoans(res.member);
      setMemberLoans(res.loans);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load member loan history.');
    } finally {
      setLoadingLoans(false);
    }
  };

  const renderMemberStatusBadge = (m: MemberRecord) => {
    if (m.status === 'suspended') {
      return <StatusBadge tone="error" label="Suspended" icon="error" />;
    }
    if (m.status === 'deactivated') {
      return <StatusBadge tone="neutral" label="Deactivated" icon="error" />;
    }
    if (m.pendingFines > 0) {
      return <StatusBadge tone="warning" label="Overdue Fine" icon="alert" />;
    }
    return <StatusBadge tone="success" label="Active" icon="check" />;
  };

  return (
    <>
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-gutter-sm">
        <div>
          <h1 className="font-headline text-headline-lg text-light-on-surface">Member Management</h1>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Register borrowers, verify membership status, and manage borrowing eligibility.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setShowAddPanel((prev) => !prev);
            setError(null);
          }}
          className="inline-flex items-center justify-center gap-gutter-sm px-4 py-2 rounded bg-light-primary text-light-on-primary font-label hover:bg-light-primary-container transition-colors duration-150 self-start sm:self-auto whitespace-nowrap shrink-0"
        >
          <UserPlus className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span className="font-label text-label-md">Register Member</span>
        </button>
      </div>

      {/* Feedback & Error Banners */}
      {banner ? (
        <div
          role="status"
          className="rounded-md border border-success/40 bg-success-container px-gutter-lg py-gutter-md flex items-center justify-between gap-gutter-md"
        >
          <p className="font-body text-body-md text-on-success-container">{banner}</p>
          <button
            type="button"
            onClick={() => setBanner(null)}
            aria-label="Dismiss status message"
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

      {/* Inline Register New Member Panel */}
      {showAddPanel ? (
        <section className="bg-light-surface-container-lowest rounded-md border border-light-outline-variant/40 p-gutter-lg shadow-card flex flex-col gap-gutter-md">
          <h2 className="font-title text-title-lg text-light-on-surface">Register New Member</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md">
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-light-on-surface">Full Name *</span>
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g. Siddharth Verma"
                className="rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-body text-body-md text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-light-on-surface">Member ID (optional)</span>
              <input
                type="text"
                value={newMemberId}
                onChange={(e) => setNewMemberId(e.target.value)}
                placeholder="Auto-generated if blank"
                className="rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-mono text-mono-sm text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-light-on-surface">Department</span>
              <input
                type="text"
                value={newDept}
                onChange={(e) => setNewDept(e.target.value)}
                placeholder="e.g. M.Tech Data Science"
                className="rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-body text-body-md text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-light-on-surface">Email *</span>
              <input
                type="email"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                placeholder="siddharth.v@library.edu.in"
                className="rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-body text-body-md text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
              />
            </label>
          </div>
          <div className="flex justify-end gap-gutter-sm">
            <button
              type="button"
              onClick={() => setShowAddPanel(false)}
              className="px-4 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest font-label text-label-md text-light-on-surface hover:bg-light-surface-container-low"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={savingNew}
              onClick={() => void handleRegisterMember()}
              className="px-4 py-2 rounded bg-light-primary text-light-on-primary font-label text-label-md hover:bg-light-primary-container disabled:opacity-60"
            >
              {savingNew ? 'Saving...' : 'Save Member'}
            </button>
          </div>
        </section>
      ) : null}

      {/* Edit Member Panel */}
      {editingMember ? (
        <section className="bg-light-surface-container-lowest rounded-md border border-light-primary/40 p-gutter-lg shadow-card flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between gap-gutter-sm">
            <div>
              <h2 className="font-title text-title-lg text-light-on-surface">
                Edit Member · {editingMember.memberId}
              </h2>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Immutable member identifier cannot be reassigned directly. Status changes are recorded in the audit log.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setEditingMember(null)}
              aria-label="Close edit panel"
              className="text-light-on-surface-variant hover:text-light-on-surface"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md">
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-light-on-surface">Full Name</span>
              <input
                type="text"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-body text-body-md"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-light-on-surface">Department</span>
              <input
                type="text"
                value={editDept}
                onChange={(e) => setEditDept(e.target.value)}
                className="rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-body text-body-md"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-light-on-surface">Email</span>
              <input
                type="email"
                value={editEmail}
                onChange={(e) => setEditEmail(e.target.value)}
                className="rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-body text-body-md"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-light-on-surface">Membership Status</span>
              <select
                value={editStatus}
                onChange={(e) => setEditStatus(e.target.value as MemberStatus)}
                className="rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-body text-body-md"
              >
                <option value="active">Active</option>
                <option value="suspended">Suspended</option>
                <option value="deactivated">Deactivated</option>
              </select>
            </label>
          </div>

          {editStatus !== editingMember.status ? (
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-light-on-surface">
                Status Change Reason ({user.role === 'admin' ? 'Administrator Audit' : 'Staff Audit'})
              </span>
              <input
                type="text"
                value={editReason}
                onChange={(e) => setEditReason(e.target.value)}
                placeholder="e.g. Cleared overdue dues at desk, or graduated/withdrawn"
                className="rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-body text-body-md"
              />
            </label>
          ) : null}

          <div className="flex justify-end gap-gutter-sm">
            <button
              type="button"
              onClick={() => setEditingMember(null)}
              className="px-4 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest font-label text-label-md"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={savingEdit}
              onClick={() => void handleSaveEdit()}
              className="px-4 py-2 rounded bg-light-primary text-light-on-primary font-label text-label-md hover:bg-light-primary-container disabled:opacity-60"
            >
              {savingEdit ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </section>
      ) : null}

      {/* Member Table */}
      {loading ? (
        <div className="h-64 rounded-md bg-light-surface-container-lowest border border-light-outline-variant/40 animate-pulse" />
      ) : filteredMembers.length === 0 ? (
        <div className="bg-light-surface-container-lowest rounded-md border border-light-outline-variant/40 p-gutter-xl text-center shadow-card">
          <PersonStanding className="w-8 h-8 text-light-outline mx-auto mb-2" aria-hidden="true" />
          <p className="font-title text-title-md text-light-on-surface">No members match your filter</p>
          <p className="font-body text-body-sm text-light-on-surface-variant mt-1">
            Try searching by another name, Member ID, or department, or register a new member above.
          </p>
        </div>
      ) : (
        <div className="bg-light-surface-container-lowest rounded-md border border-light-outline-variant/40 shadow-card overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-light-outline-variant/60 bg-light-surface-container-low/70">
                <th scope="col" className="px-4 py-3 font-label text-label-md text-light-on-surface-variant">
                  Member
                </th>
                <th scope="col" className="px-4 py-3 font-label text-label-md text-light-on-surface-variant">
                  Department
                </th>
                <th scope="col" className="px-4 py-3 font-label text-label-md text-light-on-surface-variant">
                  Active Loans
                </th>
                <th scope="col" className="px-4 py-3 font-label text-label-md text-light-on-surface-variant">
                  Status
                </th>
                <th scope="col" className="px-4 py-3 font-label text-label-md text-light-on-surface-variant text-right">
                  Action
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-light-outline-variant/40">
              {filteredMembers.map((m) => (
                <tr key={m.id} className="hover:bg-light-surface-container-low/50 transition-colors duration-150">
                  <td className="px-4 py-3.5">
                    <div className="flex flex-col">
                      <span className="font-title text-title-md text-light-on-surface">{m.name}</span>
                      <span className="font-mono text-mono-sm text-light-on-surface-variant">
                        {m.memberId} · {m.email}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 font-body text-body-md text-light-on-surface-variant">
                    {m.department}
                  </td>
                  <td className="px-4 py-3.5 font-mono text-mono-md text-light-on-surface tabular-nums whitespace-nowrap">
                    {m.activeLoanCount} / {m.maxActiveLoans}
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="flex flex-col gap-1 items-start">
                      {renderMemberStatusBadge(m)}
                      {m.pendingFines > 0 ? (
                        <span className="font-mono text-mono-sm text-light-error tabular-nums">
                          {formatInr(m.pendingFines)} pending
                        </span>
                      ) : null}
                    </div>
                  </td>
                  <td className="px-4 py-3.5 text-right">
                    <div className="inline-flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => void handleOpenLoans(m)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container-low font-label text-label-md whitespace-nowrap"
                      >
                        <History className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>View Loans</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditModal(m)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container-low font-label text-label-md whitespace-nowrap"
                      >
                        <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Edit</span>
                      </button>
                      {m.status === 'active' && m.activeLoanCount < m.maxActiveLoans ? (
                        <button
                          type="button"
                          onClick={() => onIssueBook(m.memberId)}
                          className="inline-flex items-center px-3 py-1.5 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-label-md whitespace-nowrap"
                        >
                          Issue Book
                        </button>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Selected Member Loan History Panel (FR-CIRC-07) */}
      {selectedMemberForLoans ? (
        <section className="bg-light-surface-container-lowest rounded-md border border-light-outline-variant/60 p-gutter-lg shadow-card flex flex-col gap-gutter-md">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm border-b border-light-outline-variant/40 pb-gutter-sm">
            <div>
              <h2 className="font-headline text-headline-md text-light-on-surface">
                Loan History · {selectedMemberForLoans.name}
              </h2>
              <p className="font-mono text-mono-sm text-light-on-surface-variant">
                {selectedMemberForLoans.memberId} · {selectedMemberForLoans.department} · Status:{' '}
                {selectedMemberForLoans.status}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSelectedMemberForLoans(null)}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded border border-light-outline-variant font-label text-label-md text-light-on-surface hover:bg-light-surface-container-low self-start sm:self-auto"
            >
              <X className="w-4 h-4" aria-hidden="true" />
              <span>Close</span>
            </button>
          </div>

          {loadingLoans ? (
            <div className="h-28 rounded bg-light-surface-container-low animate-pulse" />
          ) : memberLoans.length === 0 ? (
            <p className="font-body text-body-md text-light-on-surface-variant py-gutter-md">
              No active or historical loans recorded for this member.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-light-outline-variant/60 bg-light-surface-container-low/70">
                    <th scope="col" className="px-3 py-2.5 font-label text-label-sm text-light-on-surface-variant">
                      Loan &amp; Copy
                    </th>
                    <th scope="col" className="px-3 py-2.5 font-label text-label-sm text-light-on-surface-variant">
                      Book Title
                    </th>
                    <th scope="col" className="px-3 py-2.5 font-label text-label-sm text-light-on-surface-variant">
                      Issued / Due
                    </th>
                    <th scope="col" className="px-3 py-2.5 font-label text-label-sm text-light-on-surface-variant">
                      Status
                    </th>
                    <th scope="col" className="px-3 py-2.5 font-label text-label-sm text-light-on-surface-variant text-right">
                      Fine
                    </th>
                    <th scope="col" className="px-3 py-2.5 font-label text-label-sm text-light-on-surface-variant text-right">
                      Desk
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-outline-variant/40">
                  {memberLoans.map((loan) => {
                    const isOverdue = loan.status === 'open' && (loan.overdueDays || 0) > 0;
                    return (
                      <tr key={loan.id}>
                        <td className="px-3 py-3 font-mono text-mono-sm text-light-on-surface whitespace-nowrap">
                          {loan.loanId} · {loan.copyId}
                        </td>
                        <td className="px-3 py-3 font-body text-body-md text-light-on-surface">{loan.bookTitle}</td>
                        <td className="px-3 py-3 font-mono text-mono-sm text-light-on-surface-variant tabular-nums whitespace-nowrap">
                          {formatDisplayDate(loan.issueDate)} → {formatDisplayDate(loan.dueDate)}
                        </td>
                        <td className="px-3 py-3">
                          {loan.status === 'returned' ? (
                            <StatusBadge
                              tone="neutral"
                              label={`Returned ${formatDisplayDate(loan.returnDate)}`}
                              icon="check"
                            />
                          ) : isOverdue ? (
                            <StatusBadge tone="error" label={`${loan.overdueDays}d overdue`} icon="alert" />
                          ) : (
                            <StatusBadge tone="success" label="Active" icon="clock" />
                          )}
                        </td>
                        <td className="px-3 py-3 font-mono text-mono-sm text-right tabular-nums">
                          {formatInr(loan.netFine)}
                        </td>
                        <td className="px-3 py-3 text-right">
                          {loan.status === 'open' ? (
                            <button
                              type="button"
                              onClick={() => onViewReturnLoan(loan.copyId)}
                              className="px-2.5 py-1 rounded border border-light-outline-variant text-light-on-surface hover:bg-light-surface-container-low font-label text-label-sm whitespace-nowrap"
                            >
                              Process Return
                            </button>
                          ) : (
                            <span className="font-body text-body-sm text-light-on-surface-variant">Closed</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      ) : null}
    </>
  );
}
