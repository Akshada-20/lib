import { memberRepo, loanRepo, policyRepo } from '../repositories';
import { store } from '../repositories/Store';
import type { MemberRecord, MemberStatus } from '../../../src/types';

export class MemberService {
  createMember(tenantId: string, data: { memberId?: string; name: string; email: string; department?: string }): { ok: true; data: MemberRecord } | { ok: false; error: string } {
    const policy = policyRepo.getPolicy(tenantId);
    const existing = store.getState().members.find(m => m.tenantId === tenantId && m.email === data.email);
    if (existing) return { ok: false, error: 'A member with this email already exists.' };

    if (data.memberId) {
      const dupId = store.getState().members.find(m => m.tenantId === tenantId && m.memberId === data.memberId);
      if (dupId) return { ok: false, error: 'Member ID already in use.' };
    }

    const year = new Date().getUTCFullYear();
    const counter = store.getState().members.filter(m => m.tenantId === tenantId).length + 1;
    const memberId = data.memberId || `MEM-${year}-${String(counter).padStart(4, '0')}`;

    const member: MemberRecord = {
      id: store.generateId('mem'),
      tenantId,
      memberId,
      name: data.name,
      department: data.department || '',
      email: data.email,
      status: 'active',
      activeLoanCount: 0,
      maxActiveLoans: policy?.maxActiveLoans ?? 4,
      pendingFines: 0,
      createdAt: new Date().toISOString().slice(0, 10),
    };
    memberRepo.createMember(member);
    return { ok: true, data: member };
  }

  updateMember(tenantId: string, memberId: string, data: {
    name?: string; department?: string; email?: string;
    status?: MemberStatus; reason?: string;
  }): MemberRecord | undefined {
    const member = memberRepo.getMemberByIdentifier(tenantId, memberId);
    if (!member) return undefined;
    if (data.name) member.name = data.name;
    if (data.department !== undefined) member.department = data.department;
    if (data.email) member.email = data.email;
    if (data.status) member.status = data.status;
    return memberRepo.updateMember(member);
  }
}

export const memberService = new MemberService();
