import type { User } from './types';

const BASE_URL = (import.meta.env.VITE_API_URL as string | undefined) ?? '/api';

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    public details?: Record<string, string[] | undefined>,
  ) {
    super(code);
  }
}

let accessToken: string | null = null;
let refreshing: Promise<Session | null> | null = null;
let onSessionLost: (() => void) | null = null;

export interface Session {
  accessToken: string;
  user: User;
}

export const setAccessToken = (token: string | null) => {
  accessToken = token;
};
export const onUnauthorized = (fn: () => void) => {
  onSessionLost = fn;
};

// ---- Slow-request tracking (the free API instance can take ~1 min to wake up) ----
const SLOW_AFTER_MS = 3000;
let slowCount = 0;
const slowListeners = new Set<() => void>();
const setSlow = (delta: number) => {
  slowCount += delta;
  slowListeners.forEach((l) => l());
};
export const slowRequests = {
  subscribe(listener: () => void) {
    slowListeners.add(listener);
    return () => slowListeners.delete(listener);
  },
  isSlow: () => slowCount > 0,
};

async function raw<T>(path: string, init: RequestInit = {}, auth = true): Promise<T> {
  let flagged = false;
  const timer = setTimeout(() => {
    flagged = true;
    setSlow(1);
  }, SLOW_AFTER_MS);
  try {
    return await send<T>(path, init, auth);
  } finally {
    clearTimeout(timer);
    if (flagged) setSlow(-1);
  }
}

async function send<T>(path: string, init: RequestInit, auth: boolean): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json');
  if (auth && accessToken) headers.set('Authorization', `Bearer ${accessToken}`);
  const res = await fetch(`${BASE_URL}${path}`, { ...init, headers, credentials: 'include' });
  if (res.status === 204) return undefined as T;
  if (res.ok && (headers.get('Accept') === 'application/pdf' || headers.get('Accept') === 'text/calendar')) return (await res.blob()) as T;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = (data as { error?: { code?: string; details?: Record<string, string[]> } }).error;
    throw new ApiError(res.status, err?.code ?? 'UNKNOWN_ERROR', err?.details);
  }
  return data as T;
}

/** Uses the httpOnly refresh cookie to obtain a new access token (deduplicated). */
export function refreshSession(): Promise<Session | null> {
  refreshing ??= raw<Session>('/auth/refresh', { method: 'POST' }, false)
    .then((s) => {
      setAccessToken(s.accessToken);
      return s;
    })
    .catch(() => {
      setAccessToken(null);
      return null;
    })
    .finally(() => {
      refreshing = null;
    });
  return refreshing;
}

export async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  try {
    return await raw<T>(path, init);
  } catch (err) {
    const isAuthFlow = /^\/auth\/(login|register|refresh|logout|forgot-password|reset-password)/.test(path);
    if (err instanceof ApiError && err.status === 401 && !isAuthFlow) {
      const session = await refreshSession();
      if (session) return raw<T>(path, init);
      onSessionLost?.();
    }
    throw err;
  }
}

const json = (body: unknown) => JSON.stringify(body);

export const api = {
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, body?: unknown) => request<T>(path, { method: 'POST', body: body ? json(body) : undefined }),
  put: <T>(path: string, body: unknown) => request<T>(path, { method: 'PUT', body: json(body) }),
  patch: <T>(path: string, body: unknown) => request<T>(path, { method: 'PATCH', body: json(body) }),
  delete: <T = void>(path: string, body?: unknown) => request<T>(path, { method: 'DELETE', body: body ? json(body) : undefined }),
  /** Downloads a PDF with the session (the files are private). */
  pdf: (path: string) => request<Blob>(path, { headers: { Accept: 'application/pdf' } }),
  /** Downloads a calendar file (.ics) with the session. */
  ics: (path: string) => request<Blob>(path, { headers: { Accept: 'text/calendar' } }),
  /** Uploads a PDF as the raw request body. */
  uploadPdf: <T>(path: string, file: Blob) => request<T>(path, { method: 'POST', body: file, headers: { 'Content-Type': 'application/pdf' } }),
  /** Uploads an image as the raw request body. */
  uploadImage: <T>(path: string, file: Blob) => request<T>(path, { method: 'PUT', body: file, headers: { 'Content-Type': file.type || 'image/jpeg' } }),
};

/** Absolute URL of an API path (for <img src>, e.g. profile photos). */
export const apiUrl = (path: string) => `${BASE_URL}${path}`;
