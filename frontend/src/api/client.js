export class ApiError extends Error {
  constructor(status, message, data = null) {
    super(message);
    this.status = status;
    this.data = data;
  }
}

const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

let inMemoryToken = null;
let refreshHandler = null;

export function setInMemoryAccessToken(token) {
  inMemoryToken = token || null;
}

export function registerRefreshHandler(fn) {
  refreshHandler = fn;
}

/**
 * Hardened fetch wrapper: sends credentials for httpOnly cookies, injects Bearer token
 * from memory (never localStorage), and auto-refreshes expired access tokens once.
 */
export async function apiRequest(path, options = {}, { skipAuthRefresh = false } = {}) {
  const { method = 'GET', body, headers = {}, isFormData = false } = options;

  const finalHeaders = { ...headers };
  if (inMemoryToken && !finalHeaders.Authorization) {
    finalHeaders.Authorization = `Bearer ${inMemoryToken}`;
  }
  if (body !== undefined && !isFormData && !finalHeaders['Content-Type']) {
    finalHeaders['Content-Type'] = 'application/json';
  }

  const targetUrl = path.startsWith('http') ? path : `${API_BASE}${path}`;
  const res = await fetch(targetUrl, {
    method,
    credentials: 'include',
    headers: finalHeaders,
    body: body === undefined ? undefined : isFormData ? body : JSON.stringify(body),
  });

  if (
    res.status === 401 &&
    !skipAuthRefresh &&
    refreshHandler &&
    !path.startsWith('/api/auth/refresh') &&
    !path.startsWith('/api/auth/login')
  ) {
    const newToken = await refreshHandler();
    if (newToken) {
      return apiRequest(path, options, { skipAuthRefresh: true });
    }
  }

  const contentType = res.headers.get('content-type') || '';
  let json = null;
  if (contentType.includes('application/json')) {
    try {
      json = await res.json();
    } catch {
      json = null;
    }
  }

  if (!res.ok) {
    const fallbackMsg =
      res.status >= 500 && !json
        ? 'Backend server is not reachable on port 5001. Start backend: cd backend && npm run dev'
        : 'Request failed';
    throw new ApiError(res.status, json?.error || fallbackMsg, json);
  }

  return json;
}
