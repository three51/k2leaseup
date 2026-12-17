// k2leaseup.com password gate.
// Every request goes through this Worker first (run_worker_first in wrangler.toml).
// Without a valid access cookie, visitors only get the login page and the few files it needs.
// The password is the SITE_PASSWORD secret, set in the Cloudflare dashboard, never in this repo.

const COOKIE = 'k2_access';
const MAX_AGE = 60 * 60 * 24 * 30; // stay signed in for 30 days
const LOGIN = '/login'; // Cloudflare serves login.html at /login
const PUBLIC = new Set([
  '/login',
  '/login.html',
  '/assets/login-bg.jpg',
  '/assets/k2-logo.png',
  '/assets/mts-logo.svg',
  '/assets/logos/fieldsync-color.png',
  '/assets/towerfit-icon.svg'
]);

const enc = new TextEncoder();

async function accessToken(secret) {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode('k2leaseup-access-v1'));
  return [...new Uint8Array(sig)].map(b => b.toString(16).padStart(2, '0')).join('');
}

function cookie(req, name) {
  for (const part of (req.headers.get('Cookie') || '').split(/;\s*/)) {
    const i = part.indexOf('=');
    if (i > 0 && part.slice(0, i) === name) return part.slice(i + 1);
  }
  return '';
}

function same(a, b) { // constant-time comparison
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

function safeNext(v) {
  const s = String(v || '/');
  return s.startsWith('/') && !s.startsWith('//') && !s.startsWith('/__') ? s : '/';
}

function noindex(res, extra = {}) {
  const h = new Headers(res.headers);
  h.set('X-Robots-Tag', 'noindex, nofollow');
  for (const [k, v] of Object.entries(extra)) h.set(k, v);
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers: h });
}

function redirect(location, setCookie) {
  const headers = { Location: location, 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' };
  if (setCookie) headers['Set-Cookie'] = setCookie;
  return new Response(null, { status: 303, headers });
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const secret = env.SITE_PASSWORD;
    if (!secret) return new Response('The site password is not set up yet (SITE_PASSWORD).', { status: 503 });
    const token = await accessToken(secret);
    const authed = same(cookie(req, COOKIE), token);

    if (url.pathname === '/__login' && req.method === 'POST') {
      const form = await req.formData();
      const next = safeNext(form.get('next'));
      if (same(String(form.get('password') || ''), secret)) {
        return redirect(next, `${COOKIE}=${token}; Path=/; Max-Age=${MAX_AGE}; HttpOnly; Secure; SameSite=Lax`);
      }
      return redirect(LOGIN + '?e=1&next=' + encodeURIComponent(next));
    }

    if (url.pathname === '/__logout') {
      return redirect(LOGIN, `${COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax`);
    }

    if ((url.pathname === LOGIN || url.pathname === '/login.html') && authed) return redirect('/');

    if (authed) return noindex(await env.ASSETS.fetch(req), { 'Cache-Control': 'private, max-age=300' });
    if (PUBLIC.has(url.pathname)) return noindex(await env.ASSETS.fetch(req));

    if (req.method === 'GET' && (req.headers.get('Accept') || '').includes('text/html')) {
      return redirect(LOGIN + '?next=' + encodeURIComponent(url.pathname + url.search));
    }
    return new Response('Sign in required', { status: 401, headers: { 'X-Robots-Tag': 'noindex, nofollow' } });
  }
};
