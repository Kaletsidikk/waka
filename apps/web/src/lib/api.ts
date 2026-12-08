const API_URL = '/api';
const TOKEN_STORAGE_KEY = 'waka_session_token';

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

export function setSessionToken(token: string | null) {
  if (typeof window === 'undefined') return;
  if (token) {
    window.sessionStorage.setItem(TOKEN_STORAGE_KEY, token);
  } else {
    window.sessionStorage.removeItem(TOKEN_STORAGE_KEY);
  }
}

export function getSessionToken(): string | null {
  if (typeof window === 'undefined') return null;
  return window.sessionStorage.getItem(TOKEN_STORAGE_KEY);
}

export function getAuthHeaders(): Record<string, string> {
  const token = getSessionToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const method = (options.method || 'GET').toUpperCase();
  const maxAttempts = method === 'GET' ? 2 : 1;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const res = await fetch(`${API_URL}${path}`, {
      cache: 'no-store',
      ...options,
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeaders(),
        ...(options.headers || {}),
      },
    });

    const text = await res.text();
    let data: Record<string, unknown> | null = null;
    if (text) {
      try {
        data = JSON.parse(text) as Record<string, unknown>;
      } catch {
        data = null;
      }
    }

    if (
      attempt < maxAttempts &&
      (res.status === 502 || res.status === 503 || res.status === 504)
    ) {
      await new Promise((resolve) => setTimeout(resolve, 2000));
      continue;
    }

    if (!res.ok) {
      const rawMessage = data && (data.message || data.error);
      const fallback =
        res.status >= 500
          ? 'Server is starting up or temporarily unavailable. Please refresh in a moment.'
          : `Request failed with status ${res.status}`;
      const message = rawMessage
        ? Array.isArray(rawMessage)
          ? rawMessage.join(', ')
          : String(rawMessage)
        : fallback;
      throw new ApiError(res.status, message);
    }

    if (text && data === null) {
      throw new ApiError(502, 'Server returned an unexpected response. Please try again.');
    }

    return data as T;
  }

  throw new ApiError(503, 'Service unavailable');
}
