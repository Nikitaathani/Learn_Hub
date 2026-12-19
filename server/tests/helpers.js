'use strict';

/**
 * Minimal HTTP test client with a cookie jar, used by the API test suite.
 * Wraps the global fetch available in Node 22.
 */
class TestClient {
  constructor(baseUrl) {
    this.baseUrl = baseUrl;
    this.cookies = new Map();
    this.csrfToken = null;
  }

  cookieHeader() {
    if (this.cookies.size === 0) return '';
    return [...this.cookies.entries()].map(([name, value]) => `${name}=${value}`).join('; ');
  }

  storeCookies(res) {
    let setCookies = [];
    if (typeof res.headers.getSetCookie === 'function') {
      setCookies = res.headers.getSetCookie();
    } else {
      const raw = res.headers.get('set-cookie');
      if (raw) setCookies = [raw];
    }

    for (const cookie of setCookies) {
      const pair = cookie.split(';')[0];
      const eq = pair.indexOf('=');
      if (eq <= 0) continue;
      const name = pair.slice(0, eq).trim();
      const value = pair.slice(eq + 1).trim();
      if (!value || /expires=Thu, 01 Jan 1970/i.test(cookie)) {
        this.cookies.delete(name);
      } else {
        this.cookies.set(name, value);
      }
    }
  }

  async request(method, path, { json, formData, headers = {} } = {}) {
    const opts = { method, headers: { ...headers }, redirect: 'manual' };

    const cookie = this.cookieHeader();
    if (cookie) opts.headers.Cookie = cookie;

    if (json !== undefined) {
      opts.headers['Content-Type'] = 'application/json';
      opts.body = JSON.stringify(json);
    } else if (formData !== undefined) {
      opts.body = formData;
    }

    const res = await fetch(this.baseUrl + path, opts);
    this.storeCookies(res);

    const text = await res.text();
    let body = null;
    try {
      body = text ? JSON.parse(text) : null;
    } catch (err) {
      body = null;
    }

    return { status: res.status, headers: res.headers, text, body };
  }

  async getCsrf() {
    const res = await this.request('GET', '/api/auth/csrf');
    this.csrfToken = res.body && res.body.data ? res.body.data.csrfToken : null;
    return this.csrfToken;
  }

  get(path) {
    return this.request('GET', path);
  }

  postJson(path, body, { withCsrf = true } = {}) {
    const headers = {};
    if (withCsrf && this.csrfToken) headers['X-CSRF-Token'] = this.csrfToken;
    return this.request('POST', path, { json: body === undefined ? {} : body, headers });
  }

  postForm(path, formData, { withCsrf = true } = {}) {
    const headers = {};
    if (withCsrf && this.csrfToken) headers['X-CSRF-Token'] = this.csrfToken;
    return this.request('POST', path, { formData, headers });
  }
}

/**
 * Build a multipart body with a file that passes the magic-byte checks.
 * kind is 'pdf' or 'docx'.
 */
function buildUploadBody(kind, fields) {
  const fd = new FormData();
  for (const [key, value] of Object.entries(fields)) {
    fd.append(key, String(value));
  }

  if (kind === 'pdf') {
    const bytes = Buffer.from('%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\ntrailer\n<< /Root 1 0 R >>\n%%EOF\n');
    fd.append('file', new Blob([bytes], { type: 'application/pdf' }), 'notes.pdf');
  } else {
    const bytes = Buffer.concat([
      Buffer.from([0x50, 0x4b, 0x03, 0x04, 0x14, 0x00, 0x06, 0x00]),
      Buffer.alloc(24, 0x00)
    ]);
    fd.append(
      'file',
      new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }),
      'notes.docx'
    );
  }
  return fd;
}

module.exports = { TestClient, buildUploadBody };
