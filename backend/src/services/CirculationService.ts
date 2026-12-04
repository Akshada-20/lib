import { memberRepo, copyRepo, loanRepo, policyRepo, transactionRepo, titleRepo } from '../repositories';
import { store } from '../repositories/Store';
import { addDays, diffDays, formatTimestamp } from '../utils/date';
import { config } from '../config/env';
import type { LoanRecord, CirculationTransaction, CopyStatus } from '../../../src/types';

export class CirculationService {
  issueCopy(
    tenantId: string,
    memberId: string,
    copyId: string,
    actorName: string
  ): { ok: true; loan: LoanRecord; transaction: CirculationTransaction } | { ok: false; error: string } {
    // Validate member
    const member = memberRepo.getMemberByIdentifier(tenantId, memberId);
    if (!member) return { ok: false, error: 'Member record not found.' };
    if (member.status !== 'active') return { ok: false, error: 'Member account is not active.' };
    
    const policy = policyRepo.getPolicy(tenantId);
    if (!policy) return { ok: false, error: 'Circulation policy not configured.' };
    
    if (member.activeLoanCount >= policy.maxActiveLoans) {
      return { ok: false, error: `Member has reached the maximum active loan limit (${policy.maxActiveLoans}).` };
    }

    // Validate copy
    const copy = copyRepo.getCopyById(tenantId, copyId);
    if (!copy) return { ok: false, error: 'Book copy not found.' };
    if (copy.status !== 'available') return { ok: false, error: 'This copy is not available for loan.' };

    const title = titleRepo.getTitleById(tenantId, copy.titleId);
    if (!title || title.status !== 'active') return { ok: false, error: 'Book title is not active.' };

    // Create loan
    const issueDate = config.referenceDate;
    const dueDate = addDays(issueDate, policy.loanDurationDays);
    const loanId = store.nextLoanId();

    const loan: LoanRecord = {
      id: store.generateId('ln'),
      tenantId,
      loanId,
      memberId: member.memberId,
      memberName: member.name,
      titleId: title.id,
      bookTitle: title.title,
      copyId: copy.copyId,
      issueDate,
      dueDate,
      returnDate: null,
      status: 'open',
      renewalsUsed: 0,
      appliedPolicyVersion: policy.version,
      appliedDailyFineRate: policy.dailyFineRate,
      appliedGraceDays: policy.gracePeriodDays,
      appliedMaxFineCap: policy.maxFineCap,
      calculatedFine: 0,
      waiverAmount: 0,
      netFine: 0,
    };

    loanRepo.createLoan(loan);

    // Update copy status
    copy.status = 'issued';
    copy.updatedAt = issueDate;
    copyRepo.updateCopy(copy);

    // Update member
    member.activeLoanCount++;
    memberRepo.updateMember(member);

    // Record transaction
    const txn: CirculationTransaction = {
      id: store.generateId('tx'),
      tenantId,
      refId: store.nextTxnId(),
      action: 'Issued',
      loanId: loan.loanId,
      bookTitle: title.title,
      copyId: copy.copyId,
      memberId: member.memberId,
      memberName: member.name,
      date: issueDate,
      fineAmount: 0,
      actorName,
    };
    transactionRepo.createTransaction(txn);

    return { ok: true, loan, transaction: txn };
  }

  returnCopy(
    tenantId: string,
    copyIdOrLoanId: string,
    condition: 'good' | 'damaged' | 'lost',
    waiverAmount: number,
    waiverReason: string | undefined,
    actorName: string
  ): { ok: true; loan: LoanRecord; transaction: CirculationTransaction } | { ok: false; error: string } {
    // Find loan
    let loan = loanRepo.getOpenLoanByCopyId(tenantId, copyIdOrLoanId);
    if (!loan) loan = loanRepo.getLoanById(tenantId, copyIdOrLoanId);
    if (!loan || loan.status !== 'open') return { ok: false, error: 'No open loan found for this copy or loan ID.' };

    const member = memberRepo.getMemberByIdentifier(tenantId, loan.memberId);
    if (!member) return { ok: false, error: 'Member record not found.' };

    const copy = copyRepo.getCopyById(tenantId, loan.copyId);
    if (!copy) return { ok: false, error: 'Book copy not found.' };

    // Calculate fine
    const returnDate = config.referenceDate;
    const overdueDays = Math.max(0, diffDays(loan.dueDate, returnDate));
    const chargeableDays = Math.max(0, overdueDays - loan.appliedGraceDays);
    const calculatedFine = Math.min(chargeableDays * loan.appliedDailyFineRate, loan.appliedMaxFineCap);
    const netFine = Math.max(0, calculatedFine - waiverAmount);

    // Update loan
    loan.returnDate = returnDate;
    loan.status = 'returned';
    loan.returnCondition = condition;
    loan.calculatedFine = calculatedFine;
    loan.waiverAmount = waiverAmount;
    loan.waiverReason = waiverReason;
    loan.netFine = netFine;
    loan.overdueDays = overdueDays;
    loanRepo.updateLoan(loan);

    // Update copy status based on condition
    if (condition === 'good') copy.status = 'available';
    else if (condition === 'damaged') copy.status = 'damaged';
    else if (condition === 'lost') copy.status = 'lost';
    copy.updatedAt = returnDate;
    copyRepo.updateCopy(copy);

    // Update member
    member.activeLoanCount--;
    member.pendingFines += netFine;
    memberRepo.updateMember(member);

    // Record transaction
    const txn: CirculationTransaction = {
      id: store.generateId('tx'),
      tenantId,
      refId: store.nextTxnId(),
      action: 'Returned',
      loanId: loan.loanId,
      bookTitle: loan.bookTitle,
      copyId: loan.copyId,
      memberId: loan.memberId,
      memberName: loan.memberName,
      date: returnDate,
      fineAmount: netFine,
      actorName,
    };
    transactionRepo.createTransaction(txn);

    return { ok: true, loan, transaction: txn };
  }

  renewLoan(
    tenantId: string,
    copyIdOrLoanId: string,
    actorName: string
  ): { ok: true; loan: LoanRecord; transaction: CirculationTransaction } | { ok: false; error: string } {
    let loan = loanRepo.getOpenLoanByCopyId(tenantId, copyIdOrLoanId);
    if (!loan) loan = loanRepo.getLoanById(tenantId, copyIdOrLoanId);
    if (!loan || loan.status !== 'open') return { ok: false, error: 'No open loan found.' };

    const policy = policyRepo.getPolicy(tenantId);
    if (!policy) return { ok: false, error: 'Circulation policy not configured.' };

    if (loan.renewalsUsed >= policy.renewalLimit) {
      return { ok: false, error: `Renewal limit (${policy.renewalLimit}) reached.` };
    }

    const today = config.referenceDate;
    if (loan.dueDate < today) {
      return { ok: false, error: 'Cannot renew overdue loan.' };
    }

    // Extend due date from current due date
    const newDueDate = addDays(loan.dueDate, policy.loanDurationDays);
    loan.dueDate = newDueDate;
    loan.renewalsUsed++;
    loanRepo.updateLoan(loan);

    // Record transaction
    const txn: CirculationTransaction = {
      id: store.generateId('tx'),
      tenantId,
      refId: store.nextTxnId(),
      action: 'Renewed',
      loanId: loan.loanId,
      bookTitle: loan.bookTitle,
      copyId: loan.copyId,
      memberId: loan.memberId,
      memberName: loan.memberName,
      date: today,
      fineAmount: 0,
      actorName,
    };
    transactionRepo.createTransaction(txn);

    return { ok: true, loan, transaction: txn };
  }

  adjustClosedLoanFine(
    tenantId: string,
    loanId: string,
    waiverAmount: number,
    reason: string,
    actorName: string
  ): { ok: true; loan: LoanRecord } | { ok: false; error: string } {
    const loan = loanRepo.getLoanById(tenantId, loanId);
    if (!loan) return { ok: false, error: 'Loan not found.' };
    if (loan.status !== 'returned') return { ok: false, error: 'Can only adjust fines on returned loans.' };
    if (waiverAmount < 0 || waiverAmount > loan.calculatedFine) {
      return { ok: false, error: 'Invalid waiver amount.' };
    }

    const previousNetFine = loan.netFine;
    loan.waiverAmount = waiverAmount;
    loan.waiverReason = reason;
    loan.netFine = loan.calculatedFine - waiverAmount;
    loanRepo.updateLoan(loan);

    // Adjust member pending fines
    const member = memberRepo.getMemberByIdentifier(tenantId, loan.memberId);
    if (member) {
      member.pendingFines += (loan.netFine - previousNetFine);
      memberRepo.updateMember(member);
    }

    // Record transaction
    const txn: CirculationTransaction = {
      id: store.generateId('tx'),
      tenantId,
      refId: store.nextTxnId(),
      action: 'Fine Adjusted',
      loanId: loan.loanId,
      bookTitle: loan.bookTitle,
      copyId: loan.copyId,
      memberId: loan.memberId,
      memberName: loan.memberName,
      date: config.referenceDate,
      fineAmount: loan.netFine - previousNetFine,
      actorName,
      note: reason,
    };
    transactionRepo.createTransaction(txn);

    return { ok: true, loan };
  }
}

export const circulationService = new CirculationService();
