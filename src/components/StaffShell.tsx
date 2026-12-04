import {
  ArrowLeftRight,
  BarChart3,
  BookMarked,
  BookOpen,
  ExternalLink,
  LayoutDashboard,
  Library,
  LogOut,
  Search,
  SlidersHorizontal,
  Users,
} from 'lucide-react';
import { type FormEvent, type ReactNode, useState } from 'react';
import type { AuthUser, Tenant } from '../types';

export type StaffRoute =
  | 'staff-dashboard'
  | 'circulation-desk'
  | 'catalogue-management'
  | 'member-management'
  | 'reports'
  | 'admin-settings';

interface StaffShellProps {
  activeRoute: StaffRoute;
  user: AuthUser;
  tenant: Tenant;
  overdueCount: number;
  searchPlaceholder?: string;
  searchValue?: string;
  onSearchChange?: (q: string) => void;
  onSearchSubmit?: (q: string) => void;
  onNavigate: (route: StaffRoute | 'member-catalogue' | 'login') => void;
  onNewIssue: () => void;
  onLogout: () => void;
  children: ReactNode;
}

export function StaffShell({
  activeRoute,
  user,
  tenant,
  overdueCount,
  searchPlaceholder = 'Search title, ISBN, copy ID, or member...',
  searchValue,
  onSearchChange,
  onSearchSubmit,
  onNavigate,
  onNewIssue,
  onLogout,
  children,
}: StaffShellProps) {
  const [localSearch, setLocalSearch] = useState('');
  const query = searchValue !== undefined ? searchValue : localSearch;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (onSearchSubmit) {
      onSearchSubmit(query);
    }
  };

  const navItems: Array<{
    id: StaffRoute;
    label: string;
    icon: typeof LayoutDashboard;
    badge?: number;
  }> = [
    { id: 'staff-dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'circulation-desk', label: 'Circulation Desk', icon: ArrowLeftRight },
    { id: 'catalogue-management', label: 'Catalogue', icon: BookOpen },
    { id: 'member-management', label: 'Members', icon: Users },
    { id: 'reports', label: 'Reports', icon: BarChart3, badge: overdueCount },
    { id: 'admin-settings', label: 'Library Policy', icon: SlidersHorizontal },
  ];

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-light-surface text-light-on-surface">
      {/* Persistent Left Sidebar Rail (240px on desktop) */}
      <aside className="w-full lg:w-[240px] lg:shrink-0 bg-light-surface-container-low border-b lg:border-b-0 lg:border-r border-light-outline-variant/60 flex flex-col justify-between min-h-0 lg:min-h-screen">
        <div className="p-gutter-lg flex flex-col gap-gutter-xl">
          <div className="flex items-center gap-gutter-sm">
            <div className="w-9 h-9 rounded bg-light-primary text-light-on-primary flex items-center justify-center shrink-0">
              <Library className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="flex flex-col min-w-0">
              <span className="font-headline text-title-lg text-light-on-surface leading-tight truncate">Grantha</span>
              <span className="font-label text-label-sm text-light-on-surface-variant truncate">
                {tenant.shortName}
              </span>
            </div>
          </div>

          <nav aria-label="Primary navigation" className="flex flex-col gap-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeRoute === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded text-left transition-colors duration-150 ${
                    isActive
                      ? 'bg-light-primary text-light-on-primary'
                      : 'text-light-on-surface-variant hover:bg-light-surface-container hover:text-light-on-surface'
                  }`}
                >
                  <span className="flex items-center gap-gutter-sm min-w-0">
                    <Icon className="w-5 h-5 shrink-0" aria-hidden="true" />
                    <span className="font-label text-label-lg whitespace-nowrap truncate">{item.label}</span>
                  </span>
                  {item.badge !== undefined && item.badge > 0 ? (
                    <span
                      role="status"
                      className={`inline-flex items-center justify-center min-w-6 px-1.5 py-0.5 rounded-sm font-label text-label-sm tabular-nums ${
                        isActive
                          ? 'bg-light-error-container text-light-on-error-container'
                          : 'bg-light-error-container text-light-on-error-container'
                      }`}
                    >
                      {item.badge}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Staff Identity Footer */}
        <div className="p-gutter-md border-t border-light-outline-variant/60 flex flex-col gap-gutter-sm">
          <button
            type="button"
            onClick={() => onNavigate('member-catalogue')}
            className="w-full flex items-center justify-between px-2.5 py-1.5 rounded bg-light-surface-container text-light-on-surface-variant hover:text-light-on-surface font-label text-label-sm transition-colors duration-150"
          >
            <span>Member Portal</span>
            <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
          </button>

          <div className="flex items-center justify-between gap-gutter-sm">
            <div className="flex items-center gap-gutter-sm min-w-0">
              <div className="w-9 h-9 rounded-full bg-light-surface-variant text-light-on-surface-variant flex items-center justify-center shrink-0">
                <span className="font-label text-label-md">{user.initials}</span>
              </div>
              <div className="flex flex-col min-w-0">
                <span className="font-label text-label-md text-light-on-surface truncate">{user.name}</span>
                <span className="font-body text-body-sm text-light-on-surface-variant truncate">{user.title}</span>
              </div>
            </div>
            <button
              type="button"
              onClick={onLogout}
              aria-label="Sign out"
              title="Sign out"
              className="inline-flex items-center justify-center w-8 h-8 rounded text-light-on-surface-variant hover:bg-light-surface-container hover:text-light-on-surface transition-colors duration-150 shrink-0"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Workspace Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Context Bar */}
        <header className="bg-light-surface border-b border-light-outline-variant/60 px-gutter-lg py-gutter-md flex flex-col sm:flex-row sm:items-center sm:justify-between gap-gutter-md">
          <form onSubmit={handleSubmit} className="relative flex items-center w-full sm:max-w-md">
            <Search className="w-5 h-5 text-light-outline absolute left-3 pointer-events-none" aria-hidden="true" />
            <input
              type="search"
              aria-label={searchPlaceholder}
              placeholder={searchPlaceholder}
              value={query}
              onChange={(e) => {
                const val = e.target.value;
                if (onSearchChange) onSearchChange(val);
                else setLocalSearch(val);
              }}
              className="w-full rounded border border-light-outline-variant bg-light-surface-container-lowest pl-10 pr-4 py-2 font-body text-body-md text-light-on-surface placeholder:text-light-outline focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none transition-colors duration-150"
            />
          </form>

          <div className="flex items-center gap-gutter-md shrink-0">
            <span className="font-body text-body-sm text-light-on-surface-variant tabular-nums whitespace-nowrap">
              02 Dec 2026 · {tenant.deskLabel}
            </span>
            <button
              type="button"
              onClick={onNewIssue}
              className="inline-flex items-center justify-center gap-gutter-sm px-4 py-2 rounded bg-light-primary text-light-on-primary font-label hover:bg-light-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary transition-colors duration-150 whitespace-nowrap shrink-0"
            >
              <BookMarked className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="font-label text-label-lg">New Issue</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-gutter-lg max-w-7xl w-full mx-auto flex flex-col gap-gutter-lg">
          {children}
        </main>
      </div>
    </div>
  );
}
