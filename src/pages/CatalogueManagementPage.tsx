import { Pencil, Plus } from 'lucide-react';
import { useEffect, useState } from 'react';
import { StatusBadge } from '../components/StatusBadge';
import { apiFetch } from '../lib/api';
import type { BookWithAvailability } from '../types';

interface CatalogueManagementPageProps {
  globalSearchQuery: string;
  onInspectCopies: (bookId: string) => void;
}

export function CatalogueManagementPage({ globalSearchQuery, onInspectCopies }: CatalogueManagementPageProps) {
  const [books, setBooks] = useState<BookWithAvailability[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [showWithdrawn, setShowWithdrawn] = useState(false);

  // Add form fields
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [isbn13, setIsbn13] = useState('');
  const [category, setCategory] = useState('Computer Science');
  const [publisher, setPublisher] = useState('');
  const [shelfLocation, setShelfLocation] = useState('');
  const [initialCopies, setInitialCopies] = useState('1');
  const [saving, setSaving] = useState(false);

  // Edit modal state
  const [editingBook, setEditingBook] = useState<BookWithAvailability | null>(null);

  const loadCatalogue = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<{ items: BookWithAvailability[] }>(
        `/api/catalogue?includeInactive=${showWithdrawn ? 'true' : 'false'}`
      );
      setBooks(res.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load catalogue.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadCatalogue();
  }, [showWithdrawn]);

  const handleSaveTitle = async () => {
    setError(null);
    if (!title.trim() || !author.trim()) {
      setError('Title and Author are required.');
      return;
    }
    setSaving(true);
    try {
      await apiFetch('/api/catalogue', {
        method: 'POST',
        body: JSON.stringify({
          title: title.trim(),
          author: author.trim(),
          isbn13: isbn13.trim() || '978-0000000000',
          category,
          publisher: publisher.trim() || 'Academic Press',
          shelfLocation: shelfLocation.trim() || undefined,
          initialCopies: Number(initialCopies || 1),
        }),
      });
      setTitle('');
      setAuthor('');
      setIsbn13('');
      setPublisher('');
      setShelfLocation('');
      setInitialCopies('1');
      setShowAddForm(false);
      await loadCatalogue();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create book title.');
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateBook = async () => {
    if (!editingBook) return;
    setError(null);
    try {
      await apiFetch(`/api/catalogue/${editingBook.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          title: editingBook.title,
          author: editingBook.author,
          category: editingBook.category,
          isbn13: editingBook.isbn13,
          publisher: editingBook.publisher,
          shelfLocation: editingBook.shelfLocation,
          status: editingBook.status,
        }),
      });
      setEditingBook(null);
      await loadCatalogue();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update book title.');
    }
  };

  const filteredBooks = books.filter((b) => {
    const q = globalSearchQuery.trim().toLowerCase();
    if (!q) return true;
    return `${b.title} ${b.author} ${b.catalogueId} ${b.isbn13} ${b.category}`.toLowerCase().includes(q);
  });

  return (
    <>
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-gutter-sm">
        <div>
          <h1 className="font-headline text-headline-lg text-light-on-surface">Catalogue Management</h1>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Maintain bibliographic titles, track physical copies, and update damaged or withdrawn items.
          </p>
        </div>
        <div className="flex items-center gap-gutter-sm self-start sm:self-auto">
          <label className="inline-flex items-center gap-2 px-3 py-2 rounded border border-light-outline-variant/60 bg-light-surface-container-lowest cursor-pointer">
            <input
              type="checkbox"
              checked={showWithdrawn}
              onChange={(e) => setShowWithdrawn(e.target.checked)}
              className="rounded border-light-outline-variant text-light-primary focus:ring-light-primary"
            />
            <span className="font-label text-label-sm text-light-on-surface-variant whitespace-nowrap">
              Show Withdrawn
            </span>
          </label>
          <button
            type="button"
            onClick={() => setShowAddForm((prev) => !prev)}
            className="inline-flex items-center justify-center gap-gutter-sm px-4 py-2 rounded bg-light-primary text-light-on-primary font-label text-label-md hover:bg-light-primary-container transition-colors duration-150 whitespace-nowrap"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Add Book Title</span>
          </button>
        </div>
      </div>

      {error ? (
        <p role="alert" className="rounded bg-light-error-container text-light-on-error-container px-4 py-2.5 font-body text-body-sm">
          {error}
        </p>
      ) : null}

      {/* Inline Add Title Form */}
      {showAddForm ? (
        <section className="bg-light-surface-container-lowest rounded-md border border-light-outline-variant/40 p-gutter-lg shadow-card flex flex-col gap-gutter-md">
          <h2 className="font-title text-title-lg text-light-on-surface">Register New Book Title</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md">
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-light-on-surface">Title</span>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Structure and Interpretation"
                className="rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-body text-body-md"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-light-on-surface">Author</span>
              <input
                type="text"
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                placeholder="e.g. Harold Abelson"
                className="rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-body text-body-md"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-light-on-surface">ISBN-13</span>
              <input
                type="text"
                value={isbn13}
                onChange={(e) => setIsbn13(e.target.value)}
                placeholder="978-0262510875"
                className="rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-mono text-mono-md"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-light-on-surface">Category</span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-body text-body-md"
              >
                <option>Computer Science</option>
                <option>Engineering</option>
                <option>Mathematics</option>
                <option>Economics</option>
              </select>
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-light-on-surface">Publisher</span>
              <input
                type="text"
                value={publisher}
                onChange={(e) => setPublisher(e.target.value)}
                placeholder="MIT Press"
                className="rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-body text-body-md"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-light-on-surface">Shelf Location</span>
              <input
                type="text"
                value={shelfLocation}
                onChange={(e) => setShelfLocation(e.target.value)}
                placeholder="Rack CS-09"
                className="rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-mono text-mono-md"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-light-on-surface">Initial Copies</span>
              <input
                type="number"
                min={1}
                max={20}
                value={initialCopies}
                onChange={(e) => setInitialCopies(e.target.value)}
                className="rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-mono text-mono-md tabular-nums"
              />
            </label>
          </div>
          <div className="flex justify-end gap-gutter-sm">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="px-4 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest font-label text-label-md"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleSaveTitle()}
              className="px-4 py-2 rounded bg-light-primary text-light-on-primary font-label text-label-md disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save Title'}
            </button>
          </div>
        </section>
      ) : null}

      {/* Edit Metadata Panel */}
      {editingBook ? (
        <section className="bg-light-surface-container-lowest rounded-md border border-light-primary/40 p-gutter-lg shadow-card flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between">
            <h2 className="font-title text-title-lg text-light-on-surface">
              Edit Title · {editingBook.catalogueId}
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md">
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md">Title</span>
              <input
                type="text"
                value={editingBook.title}
                onChange={(e) => setEditingBook({ ...editingBook, title: e.target.value })}
                className="rounded border border-light-outline-variant px-3 py-2 font-body text-body-md"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md">Author</span>
              <input
                type="text"
                value={editingBook.author}
                onChange={(e) => setEditingBook({ ...editingBook, author: e.target.value })}
                className="rounded border border-light-outline-variant px-3 py-2 font-body text-body-md"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md">Status</span>
              <select
                value={editingBook.status}
                onChange={(e) =>
                  setEditingBook({ ...editingBook, status: e.target.value as 'active' | 'withdrawn' })
                }
                className="rounded border border-light-outline-variant px-3 py-2 font-body text-body-md"
              >
                <option value="active">Active</option>
                <option value="withdrawn">Withdrawn / Inactive</option>
              </select>
            </label>
          </div>
          <div className="flex justify-end gap-gutter-sm">
            <button
              type="button"
              onClick={() => setEditingBook(null)}
              className="px-4 py-2 rounded border border-light-outline-variant font-label text-label-md"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => void handleUpdateBook()}
              className="px-4 py-2 rounded bg-light-primary text-light-on-primary font-label text-label-md"
            >
              Save Changes
            </button>
          </div>
        </section>
      ) : null}

      {/* Titles & Copies Table */}
      <div className="bg-light-surface-container-lowest rounded-md border border-light-outline-variant/40 shadow-card overflow-x-auto">
        {loading ? (
          <div className="h-48 animate-pulse" />
        ) : filteredBooks.length === 0 ? (
          <div className="p-gutter-xl text-center">
            <p className="font-title text-title-md text-light-on-surface">No titles match your search</p>
            <p className="font-body text-body-sm text-light-on-surface-variant mt-1">
              Try another keyword or add a new book title.
            </p>
          </div>
        ) : (
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-light-outline-variant/60 bg-light-surface-container-low/70">
                <th scope="col" className="px-4 py-3 font-label text-label-md text-light-on-surface-variant">
                  Catalogue ID &amp; Title
                </th>
                <th scope="col" className="px-4 py-3 font-label text-label-md text-light-on-surface-variant">
                  Category
                </th>
                <th scope="col" className="px-4 py-3 font-label text-label-md text-light-on-surface-variant">
                  ISBN-13
                </th>
                <th scope="col" className="px-4 py-3 font-label text-label-md text-light-on-surface-variant">
                  Copies (Avail / Total)
                </th>
                <th scope="col" className="px-4 py-3 font-label text-label-md text-light-on-surface-variant text-right">
                  Action
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-light-outline-variant/40">
              {filteredBooks.map((book) => {
                const tone = book.status === 'withdrawn' ? 'neutral' : book.availableCopies === 0 ? 'error' : 'success';
                const badgeLabel =
                  book.status === 'withdrawn'
                    ? 'Withdrawn'
                    : `${book.availableCopies} / ${book.totalCopies} Available`;

                return (
                  <tr key={book.id} className="hover:bg-light-surface-container-low/50 transition-colors duration-150">
                    <td className="px-4 py-3.5">
                      <div className="flex flex-col">
                        <span className="font-title text-title-md text-light-on-surface">{book.title}</span>
                        <span className="font-mono text-mono-sm text-light-on-surface-variant">
                          {book.catalogueId} · {book.author}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 font-body text-body-md text-light-on-surface-variant">{book.category}</td>
                    <td className="px-4 py-3.5 font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                      {book.isbn13}
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge tone={tone} label={badgeLabel} />
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingBook(book)}
                          aria-label={`Edit ${book.title}`}
                          className="inline-flex items-center px-2.5 py-1.5 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container-low font-label text-label-md"
                        >
                          <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onInspectCopies(book.id)}
                          className="inline-flex items-center px-3 py-1.5 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container-low font-label text-label-md"
                        >
                          Inspect Copies
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
