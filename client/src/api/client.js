let csrfToken = null;

export function setCsrfToken(token) {
  csrfToken = token || null;
}

export function getCsrfToken() {
  return csrfToken;
}

/**
 * Fetch a fresh CSRF token bound to the current session and cache it.
 *
 * The token lives in the server-side session, so it is lost whenever that
 * session is reset - most importantly on logout, which destroys the session.
 * The app refreshes it on startup and after login/logout, and the request
 * wrapper retries once with a new token if the server rejects an old one.
 */
export async function refreshCsrfToken() {
  const res = await fetch('/api/auth/csrf', { credentials: 'include' });
  const contentType = res.headers.get('content-type') || '';
  const payload = contentType.includes('application/json') ? await res.json() : null;
  csrfToken = (payload && payload.data && payload.data.csrfToken) || null;
  return csrfToken;
}

// Fallback messages used when the server response has no JSON error body
// (for example a proxy or crash returning HTML). Prefer the server's own
// message whenever it is available.
const STATUS_FALLBACK_MESSAGES = {
  500: 'The server ran into a problem while handling your request. Please try again.',
  502: 'The server returned an invalid response. Please try again.',
  503: 'The service is temporarily unavailable. Please try again in a moment.',
  504: 'The server took too long to respond. Please try again.'
};

function buildError(res, payload) {
  const serverMessage = payload && payload.error && payload.error.message;
  const err = new Error(serverMessage || STATUS_FALLBACK_MESSAGES[res.status] || `Request failed (${res.status})`);
  err.status = res.status;
  err.code = payload && payload.error ? payload.error.code : undefined;
  err.fields = payload && payload.error ? payload.error.fields : undefined;
  err.payload = payload || null;
  return err;
}

/**
 * Perform a single fetch and unwrap the { data } / { error } response envelope.
 * Throws a structured error (with .code) for non-2xx responses.
 */
async function performRequest(path, { method, body, headers }) {
  const opts = {
    method,
    credentials: 'include',
    headers: { ...headers }
  };

  if (body !== undefined && body !== null) {
    opts.headers['Content-Type'] = 'application/json';
    opts.body = JSON.stringify(body);
  }

  const m = method.toUpperCase();
  if (!['GET', 'HEAD', 'OPTIONS'].includes(m) && csrfToken) {
    opts.headers['X-CSRF-Token'] = csrfToken;
  }

  const res = await fetch(path, opts).catch(() => {
    const err = new Error('Unable to reach the server. Check your connection and try again.');
    err.code = 'NETWORK_ERROR';
    throw err;
  });
  const contentType = res.headers.get('content-type') || '';
  let payload = null;
  if (contentType.includes('application/json')) {
    payload = await res.json();
  }

  if (!res.ok) {
    throw buildError(res, payload);
  }

  return payload ? payload.data : null;
}

/**
 * Core fetch wrapper. Sends cookies, injects the CSRF header on state-changing
 * requests, and unwraps the { data } / { error } response envelope.
 *
 * If the server rejects a state-changing request because the cached CSRF token
 * is stale (e.g. the session was reset by a previous login/logout), the token
 * is refreshed once and the request retried. CSRF stays fully enforced - only
 * a fresh, server-issued token is used.
 */
async function request(path, { method = 'GET', body, headers = {} } = {}) {
  try {
    return await performRequest(path, { method, body, headers });
  } catch (err) {
    const isStateChanging = !['GET', 'HEAD', 'OPTIONS'].includes(method.toUpperCase());
    const isCsrfError = err && (err.code === 'CSRF_INVALID' || err.code === 'CSRF_MISSING');
    if (isStateChanging && isCsrfError) {
      await refreshCsrfToken();
      return performRequest(path, { method, body, headers });
    }
    throw err;
  }
}

export const api = {
  get: (path) => request(path, { method: 'GET' }),
  post: (path, body) => request(path, { method: 'POST', body }),
  del: (path) => request(path, { method: 'DELETE' })
};

/**
 * Multipart upload with progress. Uses XHR (fetch has no upload progress) and
 * sends the CSRF token in the X-CSRF-Token header, matching the server contract.
 */
export function uploadWithProgress(path, formData, onProgress) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', path, true);
    xhr.withCredentials = true;
    if (csrfToken) {
      xhr.setRequestHeader('X-CSRF-Token', csrfToken);
    }
    xhr.setRequestHeader('X-Requested-With', 'XMLHttpRequest');

    if (onProgress) {
      xhr.upload.addEventListener('progress', (e) => {
        if (e.lengthComputable) {
          onProgress(Math.round((e.loaded / e.total) * 100));
        }
      });
    }

    xhr.addEventListener('load', () => {
      let payload = null;
      try {
        payload = JSON.parse(xhr.responseText);
      } catch (e) {
        payload = null;
      }
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve(payload ? payload.data : null);
      } else {
        const err = new Error(
          (payload && payload.error && payload.error.message) || `Upload failed (${xhr.status})`
        );
        err.status = xhr.status;
        err.fields = payload && payload.error ? payload.error.fields : undefined;
        err.payload = payload;
        reject(err);
      }
    });

    xhr.addEventListener('error', () => {
      reject(new Error('A network error interrupted the upload. Please try again.'));
    });

    xhr.send(formData);
  });
}

export function buildQuery(params) {
  const search = new URLSearchParams();
  Object.entries(params || {}).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      search.append(key, value);
    }
  });
  const qs = search.toString();
  return qs ? `?${qs}` : '';
}
