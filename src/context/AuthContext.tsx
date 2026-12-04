import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { AuthContext, type AdminUser, type AuthContextValue, type LoginResult } from './auth-context';
import { DEFAULT_ADMIN, IS_DEMO_MODE, STORAGE_KEYS } from '../config/constants';
import { apiFetch, ApiError, getAuthToken, setAuthToken } from '../lib/api';
import { getDemoRole } from '../demo/mockApi';
import { readStorage, writeStorage } from '../lib/storage';
import { sha256Hex } from '../lib/hash';
import { createId } from '../lib/id';

interface StoredCredentials {
  email: string;
  name: string;
  salt: string;
  passwordHash: string;
  isDefault: boolean;
}

interface Session {
  email: string;
  name: string;
  loggedInAt: string;
}

const MAX_ATTEMPTS = 5;
const LOCKOUT_MS = 30_000;

const hashPassword = (password: string, salt: string) => sha256Hex(`${salt}:${password}`);

function readSession(): Session | null {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEYS.session) ?? localStorage.getItem(STORAGE_KEYS.session);
    return raw ? (JSON.parse(raw) as Session) : null;
  } catch {
    return null;
  }
}

function saveSession(session: Session | null, remember = false) {
  try {
    sessionStorage.removeItem(STORAGE_KEYS.session);
    localStorage.removeItem(STORAGE_KEYS.session);
    if (session) (remember ? localStorage : sessionStorage).setItem(STORAGE_KEYS.session, JSON.stringify(session));
  } catch {
    // Storage blocked
  }
}

async function loadLocalCredentials(): Promise<StoredCredentials> {
  const saved = readStorage<StoredCredentials | null>(STORAGE_KEYS.credentials, null);
  if (saved?.passwordHash && saved.salt) return saved;
  const salt = createId();
  const created: StoredCredentials = {
    email: DEFAULT_ADMIN.email,
    name: DEFAULT_ADMIN.name,
    salt,
    passwordHash: await hashPassword(DEFAULT_ADMIN.password, salt),
    isDefault: true,
  };
  writeStorage(STORAGE_KEYS.credentials, created);
  return created;
}

interface ApiUser {
  id: string;
  email: string;
  name: string;
  role: 'admin' | 'staff';
  mustChangePassword: boolean;
}

function readInitialDemoSession(): Session | null {
  if (!IS_DEMO_MODE) return readSession();
  if (!getAuthToken()) {
    setAuthToken('demo-jwt-token', true);
  }
  const role = getDemoRole();
  return {
    email: DEFAULT_ADMIN.email,
    name: role === 'admin' ? 'Demo Admin' : 'Demo Staff',
    loggedInAt: new Date().toISOString(),
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(readInitialDemoSession);
  const [usingDefaultPassword, setUsingDefaultPassword] = useState<boolean>(
    () => (IS_DEMO_MODE ? false : readStorage<StoredCredentials | null>(STORAGE_KEYS.credentials, null)?.isDefault ?? false),
  );
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [lockedUntil, setLockedUntil] = useState(0);

  // Sync demo role switches from DemoBanner without requiring re-login.
  useEffect(() => {
    if (!IS_DEMO_MODE) return;
    const onRoleChange = () => {
      const role = getDemoRole();
      setSession((prev) =>
        prev
          ? { ...prev, name: role === 'admin' ? 'Demo Admin' : 'Demo Staff' }
          : readInitialDemoSession(),
      );
    };
    window.addEventListener('quotepro:demo-role-changed', onRoleChange);
    return () => window.removeEventListener('quotepro:demo-role-changed', onRoleChange);
  }, []);

  // Verify existing JWT session on mount.
  useEffect(() => {
    const token = getAuthToken();
    if (!token) return;
    apiFetch<{ user: ApiUser }>('/auth/me')
      .then(({ user }) => {
        const next: Session = { email: user.email, name: user.name, loggedInAt: new Date().toISOString() };
        setSession(next);
        setUsingDefaultPassword(user.mustChangePassword);
      })
      .catch((err) => {
        if (err instanceof ApiError && err.status === 401) {
          setAuthToken(null);
          saveSession(null);
          setSession(null);
        }
      });
  }, []);

  const login = useCallback(
    async (email: string, password: string, remember: boolean): Promise<LoginResult> => {
      const now = Date.now();
      if (now < lockedUntil) {
        const seconds = Math.ceil((lockedUntil - now) / 1000);
        return { ok: false, error: `Too many attempts. Try again in ${seconds} seconds.` };
      }

      try {
        const res = await apiFetch<{ token: string; user: ApiUser }>('/auth/login', {
          method: 'POST',
          body: JSON.stringify({ email: email.trim(), password }),
        });
        setAuthToken(res.token, remember);
        const next: Session = { email: res.user.email, name: res.user.name, loggedInAt: new Date().toISOString() };
        saveSession(next, remember);
        setSession(next);
        setFailedAttempts(0);
        setUsingDefaultPassword(res.user.mustChangePassword);
        window.dispatchEvent(new Event('quotepro:auth-changed'));
        return { ok: true };
      } catch (err) {
        if (err instanceof ApiError) {
          return { ok: false, error: err.message };
        }
        // Offline / no-backend fallback
        const creds = await loadLocalCredentials();
        const emailMatches = email.trim().toLowerCase() === creds.email.toLowerCase();
        const passwordMatches = (await hashPassword(password, creds.salt)) === creds.passwordHash;
        if (!emailMatches || !passwordMatches) {
          const attempts = failedAttempts + 1;
          if (attempts >= MAX_ATTEMPTS) {
            setFailedAttempts(0);
            setLockedUntil(now + LOCKOUT_MS);
            return { ok: false, error: 'Too many attempts. Try again in 30 seconds.' };
          }
          setFailedAttempts(attempts);
          return { ok: false, error: 'Incorrect email or password.' };
        }
        const next: Session = { email: creds.email, name: creds.name, loggedInAt: new Date().toISOString() };
        saveSession(next, remember);
        setSession(next);
        setFailedAttempts(0);
        setUsingDefaultPassword(creds.isDefault);
        return { ok: true };
      }
    },
    [failedAttempts, lockedUntil],
  );

  const logout = useCallback(() => {
    setAuthToken(null);
    saveSession(null);
    setSession(null);
    window.dispatchEvent(new Event('quotepro:auth-changed'));
  }, []);

  const changePassword = useCallback(async (currentPassword: string, newPassword: string): Promise<LoginResult> => {
    const token = getAuthToken();
    if (token) {
      try {
        const res = await apiFetch<{ user: ApiUser }>('/auth/change-password', {
          method: 'POST',
          body: JSON.stringify({ currentPassword, newPassword }),
        });
        setUsingDefaultPassword(res.user.mustChangePassword);
        return { ok: true };
      } catch (err) {
        if (err instanceof ApiError) {
          return { ok: false, error: err.message };
        }
      }
    }

    const creds = await loadLocalCredentials();
    if ((await hashPassword(currentPassword, creds.salt)) !== creds.passwordHash) {
      return { ok: false, error: 'Current password is incorrect.' };
    }
    const salt = createId();
    writeStorage(STORAGE_KEYS.credentials, {
      ...creds,
      salt,
      passwordHash: await hashPassword(newPassword, salt),
      isDefault: false,
    } satisfies StoredCredentials);
    setUsingDefaultPassword(false);
    return { ok: true };
  }, []);

  const value = useMemo<AuthContextValue>(() => {
    const user: AdminUser | null = session ? { email: session.email, name: session.name } : null;
    return { user, isAuthenticated: !!user, usingDefaultPassword, login, logout, changePassword };
  }, [session, usingDefaultPassword, login, logout, changePassword]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
