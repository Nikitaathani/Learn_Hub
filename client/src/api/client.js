let csrfToken = null;

export function setCsrfToken(token) {
  csrfToken = token || null;
}

export function getCsrfToken() {
  return csrfToken;
}

function buildError(res, payload) {
  const err = new Error(
    (payload && payload.error && payload.error.message) || `Request failed (${res.status})`
  );
  err.status = res.status;
  err.code = payload && payload.error ? payload.error.code : undefined;
  err.fields = payload && payload.error ? payload.error.fields : undefined;
  err.payload = payload || null;
  return err;
}

/**
 * Core fetch wrapper. Sends cookies, injects the CSRF header on state-changing
 * requests, and unwraps the { data } / { error } response envelope.
 */
async function request(path, { method = 'GET', body, headers = {} } = {}) {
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

  const res = await fetch(path, opts);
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
