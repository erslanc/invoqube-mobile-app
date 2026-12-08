import * as SecureStore from 'expo-secure-store';

// Base URL of the backend (nginx in front of Django), e.g. http://192.168.1.20.
// A phone cannot reach your computer's "localhost", so use its LAN IP in dev.
export const API_URL = (process.env.EXPO_PUBLIC_API_URL ?? '').replace(/\/$/, '');

const ACCESS_KEY = 'access_token';
const REFRESH_KEY = 'refresh_token';

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export async function getAccessToken() {
  return SecureStore.getItemAsync(ACCESS_KEY);
}

export async function saveTokens(access: string, refresh: string) {
  await SecureStore.setItemAsync(ACCESS_KEY, access);
  await SecureStore.setItemAsync(REFRESH_KEY, refresh);
}

export async function clearTokens() {
  await SecureStore.deleteItemAsync(ACCESS_KEY);
  await SecureStore.deleteItemAsync(REFRESH_KEY);
}

// Called when the refresh token is rejected, so the UI can return to login.
let onSessionExpired: () => void = () => {};
export function setSessionExpiredHandler(handler: () => void) {
  onSessionExpired = handler;
}

async function errorMessage(res: Response) {
  try {
    const body = await res.json();
    if (typeof body?.detail === 'string') return body.detail;
    // dj-rest-auth returns field errors as { field: [msg, ...] }.
    const first = Object.values(body ?? {}).flat()[0];
    if (typeof first === 'string') return first;
  } catch {
    // Body was not JSON.
  }
  return `Request failed (${res.status})`;
}

// The backend does not rotate refresh tokens, so only the access token changes.
async function refreshAccessToken(): Promise<string | null> {
  const refresh = await SecureStore.getItemAsync(REFRESH_KEY);
  if (!refresh) return null;
  const res = await fetch(`${API_URL}/api/auth/token/refresh/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ refresh }),
  });
  if (!res.ok) return null;
  const { access } = await res.json();
  await SecureStore.setItemAsync(ACCESS_KEY, access);
  return access;
}

async function send(path: string, init: RequestInit, token: string | null) {
  return fetch(`${API_URL}${path}`, {
    ...init,
    headers: {
      Accept: 'application/json',
      // FormData bodies (file uploads) set their own multipart Content-Type.
      ...(typeof init.body === 'string' ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...init.headers,
    },
  });
}

// Authenticated request. On 401 it refreshes the access token once and retries.
export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  let res = await send(path, init, await getAccessToken());
  if (res.status === 401) {
    const token = await refreshAccessToken();
    if (!token) {
      await clearTokens();
      onSessionExpired();
      throw new ApiError(401, 'Session expired. Please log in again.');
    }
    res = await send(path, init, token);
  }
  if (!res.ok) throw new ApiError(res.status, await errorMessage(res));
  return res.status === 204 ? (undefined as T) : res.json();
}

// Login and register both answer with a JWT pair (dj-rest-auth with USE_JWT).
async function authenticate(path: string, body: object) {
  const res = await send(path, { method: 'POST', body: JSON.stringify(body) }, null);
  if (!res.ok) throw new ApiError(res.status, await errorMessage(res));
  const { access, refresh } = await res.json();
  await saveTokens(access, refresh);
}

export function login(email: string, password: string) {
  return authenticate('/api/auth/login/', { email, password });
}

export function register(data: object) {
  return authenticate('/api/auth/register/', data);
}

// The signed-in user's id, read from the access token's user_id claim (simplejwt).
// The claim stays valid after the token expires, so no refresh is needed here.
export async function getUserId(): Promise<string | null> {
  const token = await getAccessToken();
  const payload = token?.split('.')[1];
  if (!payload) return null;
  const json = atob(payload.replace(/-/g, '+').replace(/_/g, '/'));
  return JSON.parse(json).user_id ?? null;
}

// Media URLs are relative when the backend has no WEBSITE_URL set.
export function mediaUrl(url: string) {
  return url.startsWith('/') ? `${API_URL}${url}` : url;
}

export function errorText(e: unknown) {
  return e instanceof Error ? e.message : String(e);
}
