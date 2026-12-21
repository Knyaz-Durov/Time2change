import { decodeAppData } from './app-storage';
import type { AppData } from '@/domain/types';

export type Session = { origin: string; accountId: string; username: string; token: string };
export type Credentials = { username: string; password: string };
export type AuthMode = 'login' | 'register';
export type RemoteSnapshot = { revision: number; data: AppData | null };

function configuredOrigin(value: string | undefined): string | null {
  try {
    const url = new URL(value?.trim() ?? '');
    const loopback = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
    if (url.protocol !== 'https:' && !(url.protocol === 'http:' && loopback && __DEV__)) return null;
    if (url.username || url.password || url.search || url.hash || url.pathname !== '/') return null;
    return url.origin;
  } catch {
    return null;
  }
}

export const apiOrigin = configuredOrigin(process.env.EXPO_PUBLIC_API_URL);

export function canonicalUsername(value: string): string {
  return value.trim().normalize('NFC').toLowerCase().normalize('NFC');
}

export function validUsername(value: string): boolean {
  const size = Array.from(value).length;
  return size >= 3 && size <= 32 && /^[\p{Script=Latin}\p{Script=Cyrillic}0-9._-]+$/u.test(value)
    && /[\p{L}0-9]/u.test(value);
}

export function validPassword(value: string): boolean {
  const size = Array.from(value).length;
  return size >= 8 && size <= 128;
}

export class AccountApiError extends Error {
  constructor(readonly status: number) {
    super(`Account request failed (${status})`);
  }
}

async function request(
  origin: string,
  pathname: string,
  method: string,
  token?: string,
  body?: unknown,
  { signal, timeoutMs = 12000 }: { signal?: AbortSignal; timeoutMs?: number } = {},
): Promise<unknown> {
  const controller = new AbortController();
  const abort = () => controller.abort();
  if (signal?.aborted) abort();
  signal?.addEventListener('abort', abort);
  const timeout = setTimeout(abort, timeoutMs);
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  try {
    const response = await fetch(`${origin}/api/v1${pathname}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: controller.signal,
      redirect: 'error',
    });
    if (!response.ok) throw new AccountApiError(response.status);
    return response.status === 204 ? undefined : await response.json();
  } finally {
    clearTimeout(timeout);
    signal?.removeEventListener('abort', abort);
  }
}

export function postAccountRequest(
  session: Session, pathname: string, body: unknown, options?: { signal?: AbortSignal; timeoutMs?: number },
): Promise<unknown> {
  if (!isSession(session)) throw new AccountApiError(401);
  return request(session.origin, pathname, 'POST', session.token, body, options);
}

export function isSession(value: unknown): value is Session {
  if (!value || typeof value !== 'object') return false;
  const { origin, accountId, username, token } = value as Partial<Session>;
  return typeof origin === 'string' && origin === apiOrigin
    && typeof accountId === 'string' && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(accountId)
    && typeof username === 'string' && validUsername(username)
    && typeof token === 'string' && /^[a-zA-Z0-9_-]{32,128}$/.test(token);
}

export async function authenticate(mode: AuthMode, credentials: Credentials): Promise<Session> {
  if (!apiOrigin) throw new Error('Account server is not configured');
  const result = await request(apiOrigin, `/auth/${mode}`, 'POST', undefined, credentials);
  if (!result || typeof result !== 'object') throw new Error('Invalid account response');
  const session: unknown = { ...result, origin: apiOrigin };
  if (!isSession(session)) throw new Error('Invalid account response');
  return session;
}

export async function revokeSession(session: Session): Promise<void> {
  await request(session.origin, '/auth/logout', 'POST', session.token);
}

function readRevision(value: unknown): number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 0) throw new Error('Invalid sync revision');
  return value;
}

export async function pullSnapshot(session: Session): Promise<RemoteSnapshot> {
  const result = await request(session.origin, '/sync', 'GET', session.token) as Partial<RemoteSnapshot> | null;
  const revision = readRevision(result?.revision);
  if ((revision === 0) !== (result?.data === null) || (result?.data !== null && !result?.data)) {
    throw new Error('Invalid sync snapshot');
  }
  if (result?.data && (!Array.isArray(result.data.dishes) || !result.data.profile)) {
    throw new Error('Invalid diary snapshot');
  }
  return { revision, data: result?.data === null ? null : decodeAppData(JSON.stringify(result?.data)) };
}

export async function pushSnapshot(session: Session, baseRevision: number, data: AppData): Promise<number> {
  const result = await request(session.origin, '/sync', 'PUT', session.token, { baseRevision, data }) as { revision?: unknown } | null;
  const revision = readRevision(result?.revision);
  if (revision !== baseRevision + 1) throw new Error('Unexpected sync revision');
  return revision;
}
