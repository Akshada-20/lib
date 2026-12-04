import { ArrowRight, Search, SearchX } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { StatusBadge } from '../components/StatusBadge';
import { apiFetch } from '../lib/api';
import type { BookWithAvailability } from '../types';

interface MemberCataloguePageProps {
  tenantId: string;
  onOpenBookDetail: (bookId: string) => void;
}

export function MemberCataloguePage({ tenantId, onOpenBookDetail }: MemberCataloguePageProps) {
  const [books, setBooks] = useState<BookWithAvailability[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');

  const fetchCatalogue = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<{ items: BookWithAvailability[] }>(
        `/api/catalogue?tenantId=${encodeURIComponent(tenantId)}`
      );
      setBooks(res.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load library catalogue.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchCatalogue();
  }, [tenantId]);

  const categories = useMemo(() => {
    const set = new Set<string>(['Computer Science', 'Engineering', 'Mathematics', 'Economics']);
    books.forEach((b) => set.add(b.category));
    return Array.from(set);
  }, [books]);

  const filteredBooks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return books.filter((b) => {
      const matchesCat = selectedCategory === 'all' || b.category === selectedCategory;
      if (!matchesCat) return false;
      if (!q) return true;
      return `${b.title} ${b.author} ${b.isbn13} ${b.catalogueId} ${b.category}`.toLowerCase().includes(q);
    });
  }, [books, searchQuery, selectedCategory]);

  return (
    <>
      {/* Search & Filter Hero */}
      <section className="bg-light-surface-container-lowest rounded-md border border-light-outline-variant/40 p-gutter-lg shadow-card flex flex-col gap-gutter-md">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-gutter-sm">
          <div>
            <h1 className="font-headline text-headline-lg text-light-on-surface">Library Catalogue</h1>
            <p className="font-body text-body-md text-light-on-surface-variant">
              Search physical books by title, author, ISBN, or subject category and check live shelf availability.
            </p>
          </div>
          <span className="font-label text-label-md text-light-on-surface-variant tabular-nums whitespace-nowrap">
            Showing {filteredBooks.length} {filteredBooks.length === 1 ? 'title' : 'titles'}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-gutter-md">
          <div className="md:col-span-8 relative flex items-center">
            <Search className="w-5 h-5 text-light-outline absolute left-3 pointer-events-none" aria-hidden="true" />
            <input
              type="search"
              aria-label="Search catalogue by title, author, or ISBN"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search title, author, or ISBN (e.g. Clean Architecture, Cormen, 978-0134494166)..."
              className="w-full rounded border border-light-outline-variant bg-light-surface-container-lowest pl-10 pr-4 py-2.5 font-body text-body-md text-light-on-surface placeholder:text-light-outline focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none transition-colors duration-150"
            />
          </div>
          <div className="md:col-span-4">
            <select
              aria-label="Filter by category"
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full rounded border border-light-outline-variant bg-light-surface-container-lowest px-3.5 py-2.5 font-body text-body-md text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
            >
              <option value="all">All Categories</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {error ? (
        <div role="alert" className="rounded-md border border-light-error/40 bg-light-error-container p-gutter-lg flex items-center justify-between gap-gutter-md">
          <p className="font-body text-body-md text-light-on-error-container">{error}</p>
          <button
            type="button"
            onClick={() => void fetchCatalogue()}
            className="px-4 py-2 rounded bg-light-primary text-light-on-primary font-label text-label-md whitespace-nowrap"
          >
            Retry
          </button>
        </div>
      ) : null}

      {loading ? (
        <section aria-label="Loading catalogue" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-md">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div
              key={n}
              className="h-52 rounded-md border border-light-outline-variant/40 bg-light-surface-container-lowest p-gutter-lg animate-pulse flex flex-col justify-between"
            >
              <div className="space-y-3">
                <div className="h-4 w-1/3 bg-light-surface-container-high rounded" />
                <div className="h-6 w-5/6 bg-light-surface-container-high rounded" />
                <div className="h-4 w-2/3 bg-light-surface-container rounded" />
              </div>
              <div className="h-4 w-1/2 bg-light-surface-container rounded" />
            </div>
          ))}
        </section>
      ) : filteredBooks.length === 0 ? (
        <div className="rounded-md border border-light-outline-variant/60 bg-light-surface-container-lowest p-gutter-xl text-center flex flex-col items-center gap-gutter-sm">
          <SearchX className="w-8 h-8 text-light-outline" aria-hidden="true" />
          <h2 className="font-title text-title-lg text-light-on-surface">No matching titles found</h2>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Try clearing your category filter or searching by author or ISBN.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setSelectedCategory('all');
            }}
            className="mt-2 px-4 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container-low font-label text-label-md"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <section aria-label="Catalogue titles" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-md items-stretch">
          {filteredBooks.map((book) => {
            const tone =
              book.availableCopies === 0 ? 'error' : book.availableCopies === 1 ? 'warning' : 'success';
            const badgeLabel = `${book.availableCopies} of ${book.totalCopies} available`;

            return (
              <article
                key={book.id}
                className="h-full bg-light-surface-container-lowest rounded-md border border-light-outline-variant/40 p-gutter-lg shadow-card flex flex-col justify-between gap-gutter-md"
              >
                <div className="flex flex-col gap-gutter-sm">
                  <div className="flex items-center justify-between gap-gutter-sm">
                    <span className="font-label text-label-sm text-light-on-surface-variant">{book.category}</span>
                    <StatusBadge tone={tone} label={badgeLabel} />
                  </div>
                  <h2 className="font-title text-title-lg text-light-on-surface text-balance">{book.title}</h2>
                  <p className="font-body text-body-md text-light-on-surface-variant">
                    {book.author} · {book.publisher}
                  </p>
                  <p className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                    ISBN {book.isbn13} · {book.shelfLocation}
                  </p>
                </div>

                <footer className="pt-gutter-sm border-t border-light-outline-variant/40 flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => onOpenBookDetail(book.id)}
                    className="inline-flex items-center gap-1 font-label text-label-md text-light-primary hover:underline"
                  >
                    <span>View Title &amp; Copies</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </footer>
              </article>
            );
          })}
        </section>
      )}
    </>
  );
}
