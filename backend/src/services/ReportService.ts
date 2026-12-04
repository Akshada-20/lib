import { loanRepo, transactionRepo, titleRepo, copyRepo, memberRepo } from '../repositories';
import { config } from '../config/env';
import { diffDays } from '../utils/date';
import type { LoanRecord, DashboardSummary, CirculationPolicy } from '../../../src/types';

export interface OverdueLoanRow {
  loanId: string;
  bookTitle: string;
  copyId: string;
  memberName: string;
  memberId: string;
  dueDate: string;
  overdueDays: number;
  netFine: number;
}

export interface ReportData {
  startDate: string;
  endDate: string;
  overdueLoans: OverdueLoanRow[];
  transactions: Array<{
    refId: string;
    action: string;
    loanId: string;
    bookTitle: string;
    copyId: string;
    memberName: string;
    memberId: string;
    date: string;
    fineAmount: number;
  }>;
  totalFinesAccrued: number;
  totalFinesCollected: number;
}

export class ReportService {
  getDashboardSummary(tenantId: string, policy: CirculationPolicy): DashboardSummary {
    const today = config.referenceDate;
    const titles = titleRepo.searchTitles(tenantId, '', 'all', false);
    const copies = copyRepo.findCopies(tenantId, '');
    const activeCopies = copies.filter(c => c.status !== 'withdrawn');
    const availableCopies = copies.filter(c => c.status === 'available');
    const openLoans = loanRepo.getLoans(tenantId, { status: 'open' });
    const overdueLoans = openLoans.filter(l => l.dueDate < today);
    const totalAccruedFines = openLoans.reduce((sum, l) => sum + l.netFine, 0);

    const transactions = transactionRepo.getTransactions(tenantId, today, today);
    const issuedToday = transactions.filter(t => t.action === 'Issued').length;
    const returnedToday = transactions.filter(t => t.action === 'Returned').length;
    const renewedToday = transactions.filter(t => t.action === 'Renewed').length;
    const finesRecordedToday = transactions.filter(t => t.fineAmount > 0).reduce((s, t) => s + t.fineAmount, 0);

    // Recompute overdue fines based on reference date
    const overdueWithFines = overdueLoans.map(loan => {
      const overdueDays = Math.max(0, diffDays(loan.dueDate, today));
      const chargeableDays = Math.max(0, overdueDays - loan.appliedGraceDays);
      const fine = Math.min(chargeableDays * loan.appliedDailyFineRate, loan.appliedMaxFineCap);
      return { ...loan, calculatedFine: fine, overdueDays };
    });

    return {
      referenceDate: today,
      deskLabel: `Desk ${tenantId.includes('deccan') ? '02' : '01'}`,
      totalTitles: titles.length,
      totalCopies: activeCopies.length,
      availableCopies: availableCopies.length,
      activeLoans: openLoans.length,
      overdueLoansCount: overdueLoans.length,
      totalAccruedFines,
      overdueLoans: overdueWithFines,
      todayStats: {
        issuedToday,
        returnedToday,
        renewedToday,
        finesRecordedToday,
      },
    };
  }

  getReports(tenantId: string, startDate?: string, endDate?: string): ReportData {
    const today = config.referenceDate;
    const resolvedStart = startDate || new Date(new Date(today).setDate(new Date(today).getDate() - 30)).toISOString().slice(0, 10);
    const resolvedEnd = endDate || today;

    const openLoans = loanRepo.getLoans(tenantId, { status: 'open' });
    const overdueLoans = openLoans.filter(l => l.dueDate < today);
    const overdueRows: OverdueLoanRow[] = overdueLoans.map(l => {
      const overdueDays = Math.max(0, diffDays(l.dueDate, today));
      return {
        loanId: l.loanId,
        bookTitle: l.bookTitle,
        copyId: l.copyId,
        memberName: l.memberName,
        memberId: l.memberId,
        dueDate: l.dueDate,
        overdueDays,
        netFine: l.netFine,
      };
    });

    const transactions = transactionRepo.getTransactions(tenantId, resolvedStart, resolvedEnd);
    const txnRows = transactions.map(t => ({
      refId: t.refId,
      action: t.action,
      loanId: t.loanId,
      bookTitle: t.bookTitle,
      copyId: t.copyId,
      memberName: t.memberName,
      memberId: t.memberId,
      date: t.date,
      fineAmount: t.fineAmount,
    }));

    const totalFinesAccrued = openLoans.reduce((s, l) => s + l.netFine, 0);
    const totalFinesCollected = transactions.filter(t => t.action === 'Returned').reduce((s, t) => s + t.fineAmount, 0);

    return {
      startDate: resolvedStart,
      endDate: resolvedEnd,
      overdueLoans: overdueRows,
      transactions: txnRows,
      totalFinesAccrued,
      totalFinesCollected,
    };
  }
}

export const reportService = new ReportService();
