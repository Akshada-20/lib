import { Library, LogIn, LogOut } from 'lucide-react';
import type { ReactNode } from 'react';
import type { AuthUser, Tenant } from '../types';

export type MemberRoute = 'member-catalogue' | 'book-detail' | 'my-loans';

interface MemberShellProps {
  activeRoute: MemberRoute;
  user: AuthUser | null;
  tenant: Tenant | null;
  onNavigate: (route: MemberRoute | 'staff-dashboard' | 'login') => void;
  onLogout: () => void;
  children: ReactNode;
}

export function MemberShell({
  activeRoute,
  user,
  tenant,
  onNavigate,
  onLogout,
  children,
}: MemberShellProps) {
  const isStaff = user && (user.role === 'librarian' || user.role === 'admin');

  return (
    <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface">
      <header className="bg-light-surface-container-low border-b border-light-outline-variant/60 px-gutter-lg py-gutter-md">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center sm:justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-xl">
            <button
              type="button"
              onClick={() => onNavigate('member-catalogue')}
              className="flex items-center gap-gutter-sm text-left shrink-0"
            >
              <div className="w-9 h-9 rounded bg-light-primary text-light-on-primary flex items-center justify-center shrink-0">
                <Library className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="flex flex-col">
                <span className="font-headline text-title-lg text-light-on-surface leading-tight whitespace-nowrap">
                  Grantha
                </span>
                <span className="font-label text-label-sm text-light-on-surface-variant whitespace-nowrap">
                  {tenant ? `${tenant.shortName} · Portal` : 'Member Portal'}
                </span>
              </div>
            </button>

            <nav aria-label="Member navigation" className="flex items-center gap-gutter-sm">
              <button
                type="button"
                onClick={() => onNavigate('member-catalogue')}
                aria-current={activeRoute === 'member-catalogue' || activeRoute === 'book-detail' ? 'page' : undefined}
                className={`px-3.5 py-2 rounded font-label text-label-md whitespace-nowrap shrink-0 transition-colors duration-150 ${
                  activeRoute === 'member-catalogue' || activeRoute === 'book-detail'
                    ? 'bg-light-primary text-light-on-primary'
                    : 'text-light-on-surface-variant hover:bg-light-surface-container hover:text-light-on-surface'
                }`}
              >
                Catalogue
              </button>
              <button
                type="button"
                onClick={() => onNavigate(user ? 'my-loans' : 'login')}
                aria-current={activeRoute === 'my-loans' ? 'page' : undefined}
                className={`px-3.5 py-2 rounded font-label text-label-md whitespace-nowrap shrink-0 transition-colors duration-150 ${
                  activeRoute === 'my-loans'
                    ? 'bg-light-primary text-light-on-primary'
                    : 'text-light-on-surface-variant hover:bg-light-surface-container hover:text-light-on-surface'
                }`}
              >
                My Loans
              </button>
            </nav>
          </div>

          <div className="flex items-center gap-gutter-md shrink-0">
            {user ? (
              <>
                <div className="flex items-center gap-gutter-sm">
                  <div className="w-8 h-8 rounded-full bg-light-surface-variant text-light-on-surface-variant flex items-center justify-center shrink-0">
                    <span className="font-label text-label-sm">{user.initials}</span>
                  </div>
                  <div className="flex flex-col">
                    <span className="font-label text-label-md text-light-on-surface whitespace-nowrap">{user.name}</span>
                    <span className="font-mono text-mono-sm text-light-on-surface-variant whitespace-nowrap">
                      {user.memberId || user.identifier}
                    </span>
                  </div>
                </div>
                {isStaff ? (
                  <button
                    type="button"
                    onClick={() => onNavigate('staff-dashboard')}
                    className="px-3 py-1.5 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container-low font-label text-label-md whitespace-nowrap shrink-0 transition-colors duration-150"
                  >
                    Staff Desk
                  </button>
                ) : null}
                <button
                  type="button"
                  onClick={onLogout}
                  aria-label="Sign out"
                  title="Sign out"
                  className="inline-flex items-center justify-center w-8 h-8 rounded text-light-on-surface-variant hover:bg-light-surface-container hover:text-light-on-surface transition-colors duration-150 shrink-0"
                >
                  <LogOut className="w-4 h-4" aria-hidden="true" />
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => onNavigate('login')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-label-md whitespace-nowrap shrink-0 transition-colors duration-150"
              >
                <LogIn className="w-4 h-4" aria-hidden="true" />
                <span>Sign In</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 p-gutter-lg max-w-7xl w-full mx-auto flex flex-col gap-gutter-lg">
        {children}
      </main>
    </div>
  );
}
