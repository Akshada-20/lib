import { ArrowRight, Eye, EyeOff, KeyRound, Library } from 'lucide-react';
import { type FormEvent, useEffect, useState } from 'react';
import { apiFetch } from '../lib/api';
import type { AuthUser, Tenant, UserRole } from '../types';

interface LoginPageProps {
  tenants: Tenant[];
  selectedTenantId: string;
  onTenantChange: (tenantId: string) => void;
  initialized: boolean;
  onInitialized: () => void;
  sessionMessage?: string | null;
  onLoginSuccess: (token: string, user: AuthUser, tenant: Tenant) => void;
  onBrowseCatalogue: () => void;
}

const DEFAULT_IDENTIFIERS: Record<string, Record<UserRole, string>> = {
  'tnt-grantha-central': {
    librarian: 'meera.iyer@library.edu.in',
    member: 'MEM-2026-0418',
    admin: 'admin.office@library.edu.in',
  },
  'tnt-deccan-tech': {
    librarian: 'arjun.menon@deccan.edu.in',
    member: 'DEC-2026-0102',
    admin: 'admin@deccan.edu.in',
  },
};

export function LoginPage({
  tenants,
  selectedTenantId,
  onTenantChange,
  initialized,
  onInitialized,
  sessionMessage,
  onLoginSuccess,
  onBrowseCatalogue,
}: LoginPageProps) {
  const [role, setRole] = useState<UserRole>('librarian');
  const [identifier, setIdentifier] = useState(
    DEFAULT_IDENTIFIERS[selectedTenantId]?.librarian || 'meera.iyer@library.edu.in'
  );
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [setupPassphrase, setSetupPassphrase] = useState('');
  const [setupConfirm, setSetupConfirm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(sessionMessage || null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setIdentifier(DEFAULT_IDENTIFIERS[selectedTenantId]?.[role] || '');
    setError(null);
  }, [selectedTenantId, role]);

  useEffect(() => {
    if (sessionMessage) setInfoMsg(sessionMessage);
  }, [sessionMessage]);

  const handleBootstrap = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (setupPassphrase.trim().length < 6) {
      setError('Choose a workspace passphrase of at least 6 characters.');
      return;
    }
    if (setupPassphrase !== setupConfirm) {
      setError('Passphrases do not match.');
      return;
    }
    setSubmitting(true);
    try {
      await apiFetch<{ initialized: boolean }>('/api/auth/bootstrap', {
        method: 'POST',
        body: JSON.stringify({ passphrase: setupPassphrase.trim() }),
      });
      setPassword(setupPassphrase.trim());
      setInfoMsg('Workspace passphrase saved. Signing you in...');
      onInitialized();

      const loginRes = await apiFetch<{ token: string; user: AuthUser; tenant: Tenant }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          identifier: identifier.trim(),
          password: setupPassphrase.trim(),
          role,
          tenantId: selectedTenantId,
        }),
      });
      onLoginSuccess(loginRes.token, loginRes.user, loginRes.tenant);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to initialize workspace.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMsg(null);
    if (!identifier.trim() || !password) {
      setError('Enter your institutional ID and password to continue.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiFetch<{ token: string; user: AuthUser; tenant: Tenant }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          identifier: identifier.trim(),
          password,
          role,
          tenantId: selectedTenantId,
        }),
      });
      onLoginSuccess(res.token, res.user, res.tenant);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-gutter-lg bg-light-surface-container-low">
      <main className="w-full max-w-md flex flex-col gap-gutter-lg">
        {/* Brand Header */}
        <div className="flex flex-col items-center text-center gap-gutter-sm">
          <div className="w-12 h-12 rounded-md bg-light-primary text-light-on-primary flex items-center justify-center">
            <Library className="w-6 h-6" aria-hidden="true" />
          </div>
          <h1 className="font-headline text-headline-lg text-light-on-surface">Grantha Library</h1>
          <p className="font-body text-body-md text-light-on-surface-variant">
            Central Academic Library · Sign in to your workspace
          </p>
        </div>

        {/* Auth Card */}
        <article className="bg-light-surface-container-lowest rounded-md border border-light-outline-variant/40 p-gutter-xl shadow-card flex flex-col gap-gutter-lg">
          {/* Library Tenant Selector */}
          {tenants.length > 1 ? (
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md text-light-on-surface">Library institution</span>
              <select
                value={selectedTenantId}
                onChange={(e) => onTenantChange(e.target.value)}
                className="w-full rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 font-body text-body-md text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
              >
                {tenants.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </label>
          ) : null}

          {/* Role Selector */}
          <div className="flex flex-col gap-1.5">
            <span className="font-label text-label-md text-light-on-surface">Sign in as</span>
            <div role="tablist" aria-label="Select role" className="grid grid-cols-3 p-1 rounded bg-light-surface-container-high gap-1">
              {(['librarian', 'member', 'admin'] as UserRole[]).map((r) => {
                const selected = role === r;
                const label = r === 'librarian' ? 'Librarian' : r === 'member' ? 'Member' : 'Admin';
                return (
                  <button
                    key={r}
                    role="tab"
                    type="button"
                    aria-selected={selected}
                    onClick={() => setRole(r)}
                    className={`whitespace-nowrap px-3 py-2 rounded font-label text-label-md transition-colors duration-150 ${
                      selected
                        ? 'bg-light-surface-container-lowest text-light-on-surface shadow-sm'
                        : 'text-light-on-surface-variant hover:text-light-on-surface'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          {infoMsg ? (
            <p role="status" className="font-body text-body-sm text-on-success-container bg-success-container px-3 py-2 rounded">
              {infoMsg}
            </p>
          ) : null}

          {!initialized ? (
            <form onSubmit={handleBootstrap} className="flex flex-col gap-gutter-md" noValidate>
              <div className="rounded bg-light-surface-container-low border border-light-outline-variant/50 p-3 flex flex-col gap-1">
                <div className="flex items-center gap-1.5 font-title text-title-md text-light-on-surface">
                  <KeyRound className="w-4 h-4 text-light-primary" aria-hidden="true" />
                  <span>First-run workspace setup</span>
                </div>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  Set an initial workspace passphrase (minimum 6 characters) to activate Librarian, Member, and Admin accounts.
                </p>
              </div>

              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md text-light-on-surface">Starting account</span>
                <input
                  type="text"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  className="w-full rounded border border-light-outline-variant bg-light-surface-container-lowest px-3.5 py-2.5 font-mono text-mono-md text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md text-light-on-surface">Create workspace passphrase</span>
                <input
                  type="password"
                  value={setupPassphrase}
                  onChange={(e) => setSetupPassphrase(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full rounded border border-light-outline-variant bg-light-surface-container-lowest px-3.5 py-2.5 font-body text-body-md text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md text-light-on-surface">Confirm passphrase</span>
                <input
                  type="password"
                  value={setupConfirm}
                  onChange={(e) => setSetupConfirm(e.target.value)}
                  placeholder="Re-enter passphrase"
                  className="w-full rounded border border-light-outline-variant bg-light-surface-container-lowest px-3.5 py-2.5 font-body text-body-md text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none"
                />
              </label>

              {error ? (
                <p role="alert" className="font-body text-body-sm text-light-error bg-light-error-container px-3 py-2 rounded">
                  {error}
                </p>
              ) : null}

              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-gutter-sm px-5 py-3 rounded bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary transition-colors duration-150"
              >
                <span>{submitting ? 'Initializing...' : 'Activate Workspace & Sign In'}</span>
              </button>
            </form>
          ) : (
            <form onSubmit={handleLogin} className="flex flex-col gap-gutter-md" noValidate>
              <label className="flex flex-col gap-1.5">
                <span className="font-label text-label-md text-light-on-surface">Institutional ID or email</span>
                <input
                  type="text"
                  value={identifier}
                  onChange={(e) => {
                    setIdentifier(e.target.value);
                    if (error) setError(null);
                  }}
                  required
                  placeholder="e.g. meera.iyer@library.edu.in"
                  className="w-full rounded border border-light-outline-variant bg-light-surface-container-lowest px-3.5 py-2.5 font-body text-body-md text-light-on-surface placeholder:text-light-outline focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none transition-colors duration-150"
                />
              </label>

              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <label htmlFor="login-password" className="font-label text-label-md text-light-on-surface">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setInfoMsg('Contact your Library Administrator in Admin Settings to reset an institutional account.')
                    }
                    className="font-label text-label-sm text-light-primary hover:underline"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative flex items-center">
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (error) setError(null);
                    }}
                    required
                    placeholder="Enter workspace password"
                    className="w-full rounded border border-light-outline-variant bg-light-surface-container-lowest pl-3.5 pr-10 py-2.5 font-body text-body-md text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary focus:outline-none transition-colors duration-150"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 text-light-outline hover:text-light-on-surface"
                  >
                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
              </div>

              {error ? (
                <p role="alert" className="font-body text-body-sm text-light-error bg-light-error-container px-3 py-2 rounded">
                  {error}
                </p>
              ) : null}

              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-gutter-sm px-5 py-3 rounded bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary transition-colors duration-150"
              >
                <span>{submitting ? 'Signing In...' : 'Sign In'}</span>
              </button>
            </form>
          )}

          <div className="pt-gutter-md border-t border-light-outline-variant/60 flex items-center justify-between">
            <span className="font-body text-body-sm text-light-on-surface-variant">Looking for a book?</span>
            <button
              type="button"
              onClick={onBrowseCatalogue}
              className="inline-flex items-center gap-1 font-label text-label-md text-light-primary hover:underline"
            >
              <span>Browse Catalogue</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </article>
      </main>
    </div>
  );
}
