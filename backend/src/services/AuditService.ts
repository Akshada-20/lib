import { auditRepo } from '../repositories';
import { store } from '../repositories/Store';
import { formatTimestamp } from '../utils/date';
import type { AuditEvent, UserRole } from '../../../src/types';

export class AuditService {
  log(params: {
    tenantId: string;
    actor: string;
    actorRole: UserRole | 'system';
    action: string;
    target: string;
    outcome: 'Success' | 'Denied' | 'Failed';
    reason?: string;
  }): AuditEvent {
    const event: AuditEvent = {
      id: store.generateId('aud'),
      tenantId: params.tenantId,
      timestamp: formatTimestamp(new Date()),
      actor: params.actor,
      actorRole: params.actorRole,
      action: params.action,
      target: params.target,
      outcome: params.outcome,
      reason: params.reason,
    };
    auditRepo.appendAudit(event);
    return event;
  }

  getEvents(tenantId: string, query?: string): AuditEvent[] {
    const events = auditRepo.getAuditEvents(tenantId);
    if (!query) return events.slice().reverse();
    const q = query.toLowerCase();
    return events
      .filter(e => `${e.actor} ${e.action} ${e.target} ${e.outcome}`.toLowerCase().includes(q))
      .slice()
      .reverse();
  }
}

export const auditService = new AuditService();
