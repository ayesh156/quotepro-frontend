import { IS_DEMO_MODE, STORAGE_KEYS } from '../config/constants';

const RAW_BASE = (import.meta.env.VITE_API_URL as string | undefined)?.trim() || 'http://localhost:4000/api';
export const API_BASE = RAW_BASE.replace(/\/+$/, '');

export function getAuthToken(): string | null {
  try {
    return sessionStorage.getItem(STORAGE_KEYS.token) ?? localStorage.getItem(STORAGE_KEYS.token);
  } catch {
    return null;
  }
}

export function setAuthToken(token: string | null, remember = false): void {
  try {
    sessionStorage.removeItem(STORAGE_KEYS.token);
    localStorage.removeItem(STORAGE_KEYS.token);
    if (token) {
      (remember ? localStorage : sessionStorage).setItem(STORAGE_KEYS.token, token);
    }
  } catch {
    // ignore storage errors
  }
}

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly details?: Record<string, string>,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

async function parseError(res: Response): Promise<ApiError> {
  try {
    const data = (await res.json()) as { error?: string; message?: string; details?: Record<string, string> };
    return new ApiError(res.status, data.error || data.message || `Request failed (${res.status})`, data.details);
  } catch {
    return new ApiError(res.status, `Request failed (${res.status})`);
  }
}

export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  if (IS_DEMO_MODE) {
    const { handleDemoApiRequest } = await import('../demo/mockApi');
    return handleDemoApiRequest<T>(path, init);
  }

  const token = getAuthToken();
  const headers = new Headers(init.headers);
  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const res = await fetch(`${API_BASE}${path.startsWith('/') ? path : `/${path}`}`, {
    ...init,
    headers,
    credentials: 'include',
  });

  if (!res.ok) {
    throw await parseError(res);
  }
  if (res.status === 204) {
    return undefined as T;
  }
  return (await res.json()) as T;
}

/**
 * Fetches a PDF from an authenticated backend endpoint and triggers an immediate browser download.
 * In Demo Mode, triggers the browser print / Save-as-PDF dialog cleanly instead of hitting a backend.
 */
export async function downloadPdfFile(endpointPath: string, filename: string): Promise<void> {
  if (IS_DEMO_MODE) {
    window.print();
    return;
  }

  const token = getAuthToken();
  const headers = new Headers();
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const res = await fetch(`${API_BASE}${endpointPath.startsWith('/') ? endpointPath : `/${endpointPath}`}`, {
    method: 'GET',
    headers,
    credentials: 'include',
  });

  if (!res.ok) {
    throw await parseError(res);
  }

  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  try {
    const link = document.createElement('a');
    link.href = url;
    link.download = filename.endsWith('.pdf') ? filename : `${filename}.pdf`;
    document.body.appendChild(link);
    link.click();
    link.remove();
  } finally {
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
