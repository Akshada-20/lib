import { ArrowLeft, Pencil, Plus } from 'lucide-react';
import { useEffect, useState } from 'react';
import { StatusBadge, type BadgeTone } from '../components/StatusBadge';
import { apiFetch } from '../lib/api';
import type { AuthUser, BookCopy, BookWithAvailability, CopyStatus } from '../types';

interface BookDetailPageProps {
  bookId: string;
  tenantId: string;
  user: AuthUser | null;
  onBackToCatalogue: () => void;
  onManageInStaffCatalogue?: () => void;
}

const COPY_STATUS_META: Record<
  CopyStatus,
  { label: string; tone: BadgeTone; icon: 'check' | 'clock' | 'alert' | 'repair' | 'error' }
> = {
  available: { label: 'Available', tone: 'success', icon: 'check' },
  issued: { label: 'Issued', tone: 'warning', icon: 'clock' },
  under_repair: { label: 'Under Repair', tone: 'error', icon: 'repair' },
  damaged: { label: 'Damaged', tone: 'error', icon: 'alert' },
  lost: { label: 'Lost', tone: 'error', icon: 'error' },
  withdrawn: { label: 'Withdrawn', tone: 'neutral', icon: 'error' },
};

export function BookDetailPage({
  bookId,
  tenantId,
  user,
  onBackToCatalogue,
  onManageInStaffCatalogue,
}: BookDetailPageProps) {
  const [book, setBook] = useState<BookWithAvailability | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCopyManager, setShowCopyManager] = useState(false);
  const [newRackShelf, setNewRackShelf] = useState('');
  const [newCondition, setNewCondition] = useState('Good');
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const isStaff = Boolean(user && (user.role === 'librarian' || user.role === 'admin'));

  const loadDetail = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<{ item: BookWithAvailability }>(
        `/api/catalogue/${encodeURIComponent(bookId)}?tenantId=${encodeURIComponent(tenantId)}`
      );
      setBook(res.item);
      setNewRackShelf(`${res.item.shelfLocation} · Shelf 1`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load book details.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadDetail();
  }, [bookId, tenantId]);

  const handleAddCopy = async () => {
    if (!book) return;
    setActionError(null);
    setActionMessage(null);
    try {
      const res = await apiFetch<{ copy: BookCopy }>(`/api/catalogue/${book.id}/copies`, {
        method: 'POST',
        body: JSON.stringify({
          rackShelf: newRackShelf.trim() || `${book.shelfLocation} · Shelf 1`,
          condition: newCondition.trim() || 'Good',
        }),
      });
      setActionMessage(`Added physical copy ${res.copy.copyId}.`);
      await loadDetail();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to add copy.');
    }
  };

  const handleCopyStatusChange = async (copyId: string, status: CopyStatus) => {
    setActionError(null);
    setActionMessage(null);
    try {
      await apiFetch<{ copy: BookCopy }>(`/api/copies/${encodeURIComponent(copyId)}`, {
        method: 'PATCH',
        body: JSON.stringify({
          status,
          condition: status === 'available' ? 'Good' : status === 'under_repair' ? 'Binding repair' : status,
          reason: `Updated from Book Detail screen`,
        }),
      });
      setActionMessage(`Copy ${copyId} updated to ${COPY_STATUS_META[status].label}.`);
      await loadDetail();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to update copy status.');
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col gap-gutter-lg">
        <div className="h-6 w-36 bg-light-surface-container-high rounded animate-pulse" />
        <div className="h-64 bg-light-surface-container-lowest rounded-md border border-light-outline-variant/40 animate-pulse" />
      </div>
    );
  }

  if (error || !book) {
    return (
      <div className="rounded-md border border-light-error/40 bg-light-error-container p-gutter-xl flex flex-col items-start gap-gutter-md">
        <p className="font-body text-body-md text-light-on-error-container">{error || 'Title not found.'}</p>
        <button
          type="button"
          onClick={onBackToCatalogue}
          className="px-4 py-2 rounded bg-light-primary text-light-on-primary font-label text-label-md"
        >
          Back to Catalogue
        </button>
      </div>
    );
  }

  const availTone: BadgeTone =
    book.availableCopies === 0 ? 'error' : book.availableCopies === 1 ? 'warning' : 'success';

  return (
    <>
      {/* Contextual Back Link */}
      <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
        <button
          type="button"
          onClick={onBackToCatalogue}
          className="inline-flex items-center gap-gutter-xs font-label text-label-md text-light-primary hover:underline"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back to Catalogue</span>
        </button>

        {isStaff ? (
          <div className="flex items-center gap-gutter-sm">
            <button
              type="button"
              onClick={() => setShowCopyManager((prev) => !prev)}
              className="inline-flex items-center gap-gutter-xs px-3.5 py-1.5 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container-low font-label text-label-md transition-colors duration-150"
            >
              <Pencil className="w-4 h-4" aria-hidden="true" />
              <span>{showCopyManager ? 'Hide Copy Controls' : 'Manage Copies (Staff)'}</span>
            </button>
            {onManageInStaffCatalogue ? (
              <button
                type="button"
                onClick={onManageInStaffCatalogue}
                className="inline-flex items-center gap-gutter-xs px-3.5 py-1.5 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-label-md transition-colors duration-150"
              >
                <span>Open Catalogue Desk</span>
              </button>
            ) : null}
          </div>
        ) : null}
      </div>

      {/* Book Metadata Card */}
      <article className="bg-light-surface-container-lowest rounded-md border border-light-outline-variant/40 p-gutter-xl shadow-card flex flex-col gap-gutter-lg">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-md text-light-on-surface-variant">
              {book.category}
            </span>
            <h1 className="font-headline text-headline-lg text-light-on-surface text-balance">
              {book.title}
            </h1>
            <p className="font-body text-body-lg text-light-on-surface-variant">by {book.author}</p>
          </div>
          <StatusBadge
            tone={availTone}
            label={`${book.availableCopies} of ${book.totalCopies} copies available`}
            className="px-3 py-1"
          />
        </div>

        <p className="font-body text-body-md text-light-on-surface max-w-prose text-pretty">
          {book.description}
        </p>

        <dl className="grid grid-cols-2 sm:grid-cols-4 gap-gutter-md pt-gutter-md border-t border-light-outline-variant/40">
          <div className="flex flex-col">
            <dt className="font-label text-label-sm text-light-on-surface-variant">ISBN-13</dt>
            <dd className="font-mono text-mono-md text-light-on-surface tabular-nums">{book.isbn13}</dd>
          </div>
          <div className="flex flex-col">
            <dt className="font-label text-label-sm text-light-on-surface-variant">Catalogue ID</dt>
            <dd className="font-mono text-mono-md text-light-on-surface">{book.catalogueId}</dd>
          </div>
          <div className="flex flex-col">
            <dt className="font-label text-label-sm text-light-on-surface-variant">Publisher</dt>
            <dd className="font-body text-body-md text-light-on-surface">
              {book.publisher} ({book.publicationYear})
            </dd>
          </div>
          <div className="flex flex-col">
            <dt className="font-label text-label-sm text-light-on-surface-variant">Shelf Location</dt>
            <dd className="font-mono text-mono-md text-light-on-surface">{book.shelfLocation}</dd>
          </div>
        </dl>
      </article>

      {isStaff && showCopyManager ? (
        <section className="bg-light-surface-container-lowest rounded-md border border-light-outline-variant/40 p-gutter-lg shadow-card flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between">
            <h2 className="font-title text-title-lg text-light-on-surface">Add Physical Copy</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md items-end">
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-light-on-surface">Rack / Shelf</span>
              <input
                type="text"
                value={newRackShelf}
                onChange={(e) => setNewRackShelf(e.target.value)}
                className="rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-body text-body-md"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-light-on-surface">Condition</span>
              <input
                type="text"
                value={newCondition}
                onChange={(e) => setNewCondition(e.target.value)}
                className="rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-body text-body-md"
              />
            </label>
            <button
              type="button"
              onClick={() => void handleAddCopy()}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-label-md"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Add Copy</span>
            </button>
          </div>
        </section>
      ) : null}

      {actionMessage ? (
        <p role="status" className="rounded bg-success-container text-on-success-container px-4 py-2.5 font-body text-body-sm">
          {actionMessage}
        </p>
      ) : null}
      {actionError ? (
        <p role="alert" className="rounded bg-light-error-container text-light-on-error-container px-4 py-2.5 font-body text-body-sm">
          {actionError}
        </p>
      ) : null}

      {/* Physical Copies Availability Table */}
      <section className="flex flex-col gap-gutter-md">
        <div>
          <h2 className="font-headline text-headline-md text-light-on-surface">Physical Copies</h2>
          <p className="font-body text-body-sm text-light-on-surface-variant">
            Visit the Circulation Desk with an available Copy ID to borrow.
          </p>
        </div>

        <div className="bg-light-surface-container-lowest rounded-md border border-light-outline-variant/40 shadow-card overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-light-outline-variant/60 bg-light-surface-container-low/70">
                <th scope="col" className="px-4 py-3 font-label text-label-md text-light-on-surface-variant">Copy ID</th>
                <th scope="col" className="px-4 py-3 font-label text-label-md text-light-on-surface-variant">Rack / Shelf</th>
                <th scope="col" className="px-4 py-3 font-label text-label-md text-light-on-surface-variant">Condition</th>
                <th scope="col" className="px-4 py-3 font-label text-label-md text-light-on-surface-variant">Status</th>
                {isStaff && showCopyManager ? (
                  <th scope="col" className="px-4 py-3 font-label text-label-md text-light-on-surface-variant text-right">
                    Update Status
                  </th>
                ) : null}
              </tr>
            </thead>
            <tbody className="divide-y divide-light-outline-variant/40">
              {(book.copies || []).map((copy) => {
                const meta = COPY_STATUS_META[copy.status];
                return (
                  <tr key={copy.id}>
                    <td className="px-4 py-3.5 font-mono text-mono-md text-light-on-surface">{copy.copyId}</td>
                    <td className="px-4 py-3.5 font-body text-body-md text-light-on-surface-variant">{copy.rackShelf}</td>
                    <td className="px-4 py-3.5 font-body text-body-md text-light-on-surface-variant">{copy.condition}</td>
                    <td className="px-4 py-3.5">
                      <StatusBadge tone={meta.tone} label={meta.label} icon={meta.icon} />
                    </td>
                    {isStaff && showCopyManager ? (
                      <td className="px-4 py-3.5 text-right">
                        <select
                          aria-label={`Update status for ${copy.copyId}`}
                          value={copy.status}
                          disabled={copy.status === 'issued'}
                          onChange={(e) => void handleCopyStatusChange(copy.copyId, e.target.value as CopyStatus)}
                          className="rounded border border-light-outline-variant bg-light-surface-container-lowest px-2.5 py-1 font-body text-body-sm text-light-on-surface disabled:opacity-50"
                        >
                          <option value="available">Available</option>
                          <option value="issued" disabled>
                            Issued
                          </option>
                          <option value="under_repair">Under Repair</option>
                          <option value="damaged">Damaged</option>
                          <option value="lost">Lost</option>
                          <option value="withdrawn">Withdrawn</option>
                        </select>
                      </td>
                    ) : null}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
