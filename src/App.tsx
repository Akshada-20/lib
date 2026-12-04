/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import { useCallback, useEffect, useState } from 'react';
import { MemberShell } from './components/MemberShell';
import { StaffShell, type StaffRoute } from './components/StaffShell';
import { apiFetch, setAuthToken, setUnauthorizedHandler } from './lib/api';
import { AdminSettingsPage } from './pages/AdminSettingsPage';
import { BookDetailPage } from './pages/BookDetailPage';
import { CatalogueManagementPage } from './pages/CatalogueManagementPage';
import { CirculationDeskPage } from './pages/CirculationDeskPage';
import { LoginPage } from './pages/LoginPage';
import { MemberCataloguePage } from './pages/MemberCataloguePage';
import { MemberManagementPage } from './pages/MemberManagementPage';
import { MyLoansPage } from './pages/MyLoansPage';
import { ReportsPage } from './pages/ReportsPage';
import { StaffDashboardPage } from './pages/StaffDashboardPage';
import type { AuthUser, DashboardSummary, Tenant } from './types';

type AppRoute =
  | 'login'
  | 'member-catalogue'
  | 'book-detail'
  | 'my-loans'
  | StaffRoute;

const STAFF_ROUTES: StaffRoute[] = [
  'staff-dashboard',
  'circulation-desk',
  'catalogue-management',
  'member-management',
  'reports',
  'admin-settings',
];

function isStaffRoute(route: AppRoute): route is StaffRoute {
  return (STAFF_ROUTES as string[]).includes(route);
}

export default function App() {
  const [route, setRoute] = useState<AppRoute>('login');
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [selectedTenantId, setSelectedTenantId] = useState('tnt-grantha-central');
  const [authInitialized, setAuthInitialized] = useState(true);
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [activeTenant, setActiveTenant] = useState<Tenant | null>(null);
  const [selectedBookId, setSelectedBookId] = useState<string>('ttl-clean-arch');
  const [globalSearchQuery, setGlobalSearchQuery] = useState('');
  const [overdueCount, setOverdueCount] = useState<number>(4);
  const [sessionMessage, setSessionMessage] = useState<string | null>(null);
  const [accessNotice, setAccessNotice] = useState<string | null>(null);
  const [circulationCtx, setCirculationCtx] = useState<{
    tab: 'issue' | 'return' | 'renew';
    memberId?: string;
    copyId?: string;
  }>({ tab: 'issue' });

  const loadAuthStatus = useCallback(async () => {
    try {
      const res = await apiFetch<{ initialized: boolean; tenants: Tenant[] }>('/api/auth/status');
      setAuthInitialized(res.initialized);
      setTenants(res.tenants);
      if (res.tenants.length > 0 && !res.tenants.some((t) => t.id === selectedTenantId)) {
        setSelectedTenantId(res.tenants[0].id);
      }
    } catch {
      // Fall back gracefully if server is starting up
    }
  }, [selectedTenantId]);

  useEffect(() => {
    void loadAuthStatus();
  }, [loadAuthStatus]);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setAuthToken(null);
      setAuthUser(null);
      setActiveTenant(null);
      setSessionMessage('Your session has expired or is no longer valid. Please sign in again.');
      setRoute('login');
    });
  }, []);

  const refreshOverdueCount = useCallback(async () => {
    if (!authUser || (authUser.role !== 'librarian' && authUser.role !== 'admin')) return;
    try {
      const res = await apiFetch<{ summary: DashboardSummary }>('/api/dashboard');
      setOverdueCount(res.summary.overdueLoansCount);
    } catch {
      // Ignore background badge refresh errors
    }
  }, [authUser]);

  const handleLoginSuccess = (token: string, user: AuthUser, tenant: Tenant) => {
    setAuthToken(token);
    setAuthUser(user);
    setActiveTenant(tenant);
    setSelectedTenantId(tenant.id);
    setSessionMessage(null);
    setAccessNotice(null);
    setGlobalSearchQuery('');

    if (user.role === 'member') {
      setRoute('member-catalogue');
    } else if (user.role === 'admin') {
      setRoute('admin-settings');
      void refreshOverdueCount();
    } else {
      setRoute('staff-dashboard');
      void refreshOverdueCount();
    }
  };

  const handleLogout = async () => {
    try {
      await apiFetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // Clear local session regardless
    } finally {
      setAuthToken(null);
      setAuthUser(null);
      setActiveTenant(null);
      setGlobalSearchQuery('');
      setSessionMessage('You have signed out cleanly.');
      setRoute('login');
    }
  };

  const navigateTo = (target: AppRoute) => {
    setAccessNotice(null);
    if (isStaffRoute(target)) {
      if (!authUser) {
        setSessionMessage('Sign in with a staff account to open the desk workspace.');
        setRoute('login');
        return;
      }
      if (authUser.role !== 'librarian' && authUser.role !== 'admin') {
        setAccessNotice('Access denied: staff circulation and management tools are restricted to library staff.');
        setRoute('member-catalogue');
        return;
      }
    }
    if (target === 'my-loans' && !authUser) {
      setSessionMessage('Sign in with your Member ID to view your active loans.');
      setRoute('login');
      return;
    }
    setRoute(target);
  };

  const handleOpenCirculation = (
    tab: 'issue' | 'return' | 'renew',
    opts?: { memberId?: string; copyId?: string }
  ) => {
    setCirculationCtx({ tab, memberId: opts?.memberId, copyId: opts?.copyId });
    navigateTo('circulation-desk');
  };

  const currentTenant =
    activeTenant ||
    tenants.find((t) => t.id === selectedTenantId) || {
      id: selectedTenantId,
      name: 'Grantha Central Academic Library',
      shortName: 'Academic Library',
      code: 'GRANTHA-01',
      deskLabel: 'Desk 01',
      timezone: 'Asia/Kolkata',
      status: 'active' as const,
    };

  if (route === 'login') {
    return (
      <LoginPage
        tenants={tenants}
        selectedTenantId={selectedTenantId}
        onTenantChange={(tid) => setSelectedTenantId(tid)}
        initialized={authInitialized}
        onInitialized={() => {
          setAuthInitialized(true);
          setSessionMessage('Workspace passphrase initialized. You can now sign in.');
        }}
        sessionMessage={sessionMessage}
        onLoginSuccess={handleLoginSuccess}
        onBrowseCatalogue={() => {
          setSessionMessage(null);
          setRoute('member-catalogue');
        }}
      />
    );
  }

  if (isStaffRoute(route) && authUser && (authUser.role === 'librarian' || authUser.role === 'admin')) {
    const searchPlaceholderMap: Record<StaffRoute, string> = {
      'staff-dashboard': 'Search title, ISBN, copy ID, or member...',
      'circulation-desk': 'Search copy ID, ISBN, or member...',
      'catalogue-management': 'Search catalogue by title, author, ISBN, or category...',
      'member-management': 'Search member name, ID, or department...',
      reports: 'Search transaction ref, book title, copy ID, or member...',
      'admin-settings': 'Search policy rules, roles, or audit events...',
    };

    return (
      <StaffShell
        activeRoute={route}
        user={authUser}
        tenant={currentTenant}
        overdueCount={overdueCount}
        searchPlaceholder={searchPlaceholderMap[route]}
        searchValue={globalSearchQuery}
        onSearchChange={setGlobalSearchQuery}
        onSearchSubmit={() => {
          if (route === 'staff-dashboard' || route === 'circulation-desk') {
            navigateTo('catalogue-management');
          }
        }}
        onNavigate={(next) => {
          if (next === 'login') void handleLogout();
          else navigateTo(next);
        }}
        onNewIssue={() => handleOpenCirculation('issue')}
        onLogout={() => void handleLogout()}
      >
        {route === 'staff-dashboard' ? (
          <StaffDashboardPage
            onOpenCirculation={(tab, copyId) => handleOpenCirculation(tab, { copyId })}
            onOverdueCountChange={setOverdueCount}
          />
        ) : null}

        {route === 'circulation-desk' ? (
          <CirculationDeskPage
            initialTab={circulationCtx.tab}
            initialMemberId={circulationCtx.memberId}
            initialCopyId={circulationCtx.copyId}
            onDataChanged={() => void refreshOverdueCount()}
          />
        ) : null}

        {route === 'catalogue-management' ? (
          <CatalogueManagementPage
            globalSearchQuery={globalSearchQuery}
            onInspectCopies={(bookId) => {
              setSelectedBookId(bookId);
              navigateTo('book-detail');
            }}
          />
        ) : null}

        {route === 'member-management' ? (
          <MemberManagementPage
            globalSearchQuery={globalSearchQuery}
            user={authUser}
            onIssueBook={(memberId) => handleOpenCirculation('issue', { memberId })}
            onViewReturnLoan={(copyId) => handleOpenCirculation('return', { copyId })}
          />
        ) : null}

        {route === 'reports' ? (
          <ReportsPage
            globalSearchQuery={globalSearchQuery}
            onOverdueCountChange={setOverdueCount}
          />
        ) : null}

        {route === 'admin-settings' ? (
          <AdminSettingsPage user={authUser} globalSearchQuery={globalSearchQuery} />
        ) : null}
      </StaffShell>
    );
  }

  // Member / Public Portal Shell
  const activeMemberRoute =
    route === 'book-detail' ? 'book-detail' : route === 'my-loans' ? 'my-loans' : 'member-catalogue';

  return (
    <MemberShell
      activeRoute={activeMemberRoute}
      user={authUser}
      tenant={currentTenant}
      onNavigate={(next) => {
        if (next === 'login') {
          setSessionMessage(null);
          setRoute('login');
        } else {
          navigateTo(next);
        }
      }}
      onLogout={() => void handleLogout()}
    >
      {accessNotice ? (
        <div
          role="alert"
          className="rounded-md border border-light-error/40 bg-light-error-container px-gutter-lg py-gutter-md flex items-center justify-between gap-gutter-md"
        >
          <p className="font-body text-body-md text-light-on-error-container">{accessNotice}</p>
          <button
            type="button"
            onClick={() => setAccessNotice(null)}
            className="font-label text-label-sm text-light-on-error-container hover:underline"
          >
            Dismiss
          </button>
        </div>
      ) : null}

      {activeMemberRoute === 'member-catalogue' ? (
        <MemberCataloguePage
          tenantId={currentTenant.id}
          onOpenBookDetail={(bookId) => {
            setSelectedBookId(bookId);
            navigateTo('book-detail');
          }}
        />
      ) : null}

      {activeMemberRoute === 'book-detail' ? (
        <BookDetailPage
          bookId={selectedBookId}
          tenantId={currentTenant.id}
          user={authUser}
          onBackToCatalogue={() => navigateTo('member-catalogue')}
          onManageInStaffCatalogue={() => navigateTo('catalogue-management')}
        />
      ) : null}

      {activeMemberRoute === 'my-loans' ? (
        <MyLoansPage
          onBrowseCatalogue={() => navigateTo('member-catalogue')}
          onOpenBookDetail={(bookId) => {
            setSelectedBookId(bookId);
            navigateTo('book-detail');
          }}
        />
      ) : null}
    </MemberShell>
  );
}
