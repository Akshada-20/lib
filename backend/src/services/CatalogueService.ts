import { titleRepo, copyRepo } from '../repositories';
import { store } from '../repositories/Store';
import type { BookTitle, BookCopy, BookWithAvailability, CopyStatus } from '../../../src/types';

export class CatalogueService {
  getTitlesWithAvailability(tenantId: string, query: string, category: string, includeInactive: boolean): BookWithAvailability[] {
    const titles = titleRepo.searchTitles(tenantId, query, category, includeInactive);
    return titles.map(t => {
      const copies = copyRepo.getCopiesByTitleId(tenantId, t.id);
      const activeCopies = copies.filter(c => c.status !== 'withdrawn');
      return {
        ...t,
        totalCopies: activeCopies.length,
        availableCopies: copies.filter(c => c.status === 'available').length,
      };
    });
  }

  getTitleDetail(tenantId: string, titleId: string): BookWithAvailability | undefined {
    const title = titleRepo.getTitleById(tenantId, titleId);
    if (!title) return undefined;
    const copies = copyRepo.getCopiesByTitleId(tenantId, title.id);
    const activeCopies = copies.filter(c => c.status !== 'withdrawn');
    return {
      ...title,
      totalCopies: activeCopies.length,
      availableCopies: copies.filter(c => c.status === 'available').length,
      copies,
    };
  }

  createTitle(tenantId: string, data: {
    title: string; author: string; category: string; isbn13?: string;
    catalogueId?: string; publisher?: string; shelfLocation?: string;
    description?: string; initialCopies?: number;
  }): { ok: true; data: BookWithAvailability } | { ok: false; error: string } {
    // Check ISBN uniqueness within tenant
    if (data.isbn13) {
      const exists = store.getState().titles.find(t => t.tenantId === tenantId && t.isbn13 === data.isbn13);
      if (exists) return { ok: false, error: 'A title with this ISBN already exists in this library.' };
    }

    const id = store.generateId('ttl');
    const today = new Date().toISOString().slice(0, 10);
    const year = new Date().getUTCFullYear();
    const counter = store.getState().titles.filter(t => t.tenantId === tenantId).length + 1;

    const title: BookTitle = {
      id,
      tenantId,
      catalogueId: data.catalogueId || `CAT-${String(counter).padStart(4, '0')}`,
      title: data.title,
      author: data.author,
      category: data.category,
      isbn13: data.isbn13 || '',
      publisher: data.publisher || '',
      publicationYear: year,
      shelfLocation: data.shelfLocation || '',
      description: data.description || '',
      status: 'active',
      createdAt: today,
    };
    titleRepo.createTitle(title);

    // Create initial copies
    const initialCopies = Math.max(1, Math.min(Number(data.initialCopies) || 1, 20));
    for (let i = 1; i <= initialCopies; i++) {
      const suffix = String.fromCharCode(64 + i); // A, B, C...
      const copy: BookCopy = {
        id: store.generateId('cpy'),
        tenantId,
        titleId: title.id,
        copyId: `CPY-${id.split('-')[1]?.toUpperCase()}-${suffix}`,
        rackShelf: data.shelfLocation || '',
        condition: 'Good',
        status: 'available',
        updatedAt: today,
      };
      copyRepo.createCopy(copy);
    }

    return { ok: true, data: this.getTitleDetail(tenantId, id)! };
  }

  updateTitle(tenantId: string, titleId: string, data: Partial<BookTitle>): BookTitle | undefined {
    const title = titleRepo.getTitleById(tenantId, titleId);
    if (!title) return undefined;
    if (data.title !== undefined) title.title = data.title;
    if (data.author !== undefined) title.author = data.author;
    if (data.category !== undefined) title.category = data.category;
    if (data.isbn13 !== undefined) title.isbn13 = data.isbn13;
    if (data.publisher !== undefined) title.publisher = data.publisher;
    if (data.shelfLocation !== undefined) title.shelfLocation = data.shelfLocation;
    if (data.description !== undefined) title.description = data.description;
    if (data.status !== undefined) title.status = data.status;
    return titleRepo.updateTitle(title);
  }

  addCopy(tenantId: string, titleId: string, data: { copyId?: string; rackShelf?: string; condition?: string }): { ok: true; data: BookCopy } | { ok: false; error: string } {
    const title = titleRepo.getTitleById(tenantId, titleId);
    if (!title) return { ok: false, error: 'Book title not found.' };
    if (title.status !== 'active') return { ok: false, error: 'Cannot add copies to a withdrawn title.' };

    const today = new Date().toISOString().slice(0, 10);
    const existingCopies = copyRepo.getCopiesByTitleId(tenantId, titleId);
    const suffix = String.fromCharCode(65 + existingCopies.length);
    const generatedCopyId = data.copyId || `CPY-${titleId.split('-')[1]?.toUpperCase()}-${suffix}`;

    // Ensure copy ID uniqueness
    const dup = store.getState().copies.find(c => c.tenantId === tenantId && c.copyId === generatedCopyId);
    if (dup) return { ok: false, error: 'Copy ID already exists.' };

    const copy: BookCopy = {
      id: store.generateId('cpy'),
      tenantId,
      titleId,
      copyId: generatedCopyId,
      rackShelf: data.rackShelf || title.shelfLocation,
      condition: data.condition || 'Good',
      status: 'available',
      updatedAt: today,
    };
    copyRepo.createCopy(copy);
    return { ok: true, data: copy };
  }

  updateCopyStatus(tenantId: string, copyId: string, data: {
    status: CopyStatus; condition?: string; rackShelf?: string; reason?: string;
  }): { ok: true; data: BookCopy } | { ok: false; error: string } {
    const copy = copyRepo.getCopyById(tenantId, copyId);
    if (!copy) return { ok: false, error: 'Copy not found.' };
    copy.status = data.status;
    if (data.condition) copy.condition = data.condition;
    if (data.rackShelf) copy.rackShelf = data.rackShelf;
    copy.updatedAt = new Date().toISOString().slice(0, 10);
    copyRepo.updateCopy(copy);
    return { ok: true, data: copy };
  }
}

export const catalogueService = new CatalogueService();
