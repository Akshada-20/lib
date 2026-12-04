import type { CopyStatus, MemberStatus, UserRole } from '../../src/types';

export const VALID_COPY_STATUSES: CopyStatus[] = [
  'available',
  'issued',
  'damaged',
  'under_repair',
  'lost',
  'withdrawn',
];

export const VALID_MEMBER_STATUSES: MemberStatus[] = [
  'active',
  'suspended',
  'deactivated',
];

export const VALID_USER_ROLES: UserRole[] = [
  'librarian',
  'member',
  'admin',
];

export const RETURN_CONDITIONS = ['good', 'damaged', 'lost'] as const;
export type ReturnCondition = typeof RETURN_CONDITIONS[number];
