import { SignJWT, jwtVerify } from 'jose';

export const COOKIE_NAME = 'ett_session';
export const SESSION_SECONDS = 60 * 60 * 8; // 8 hours

function secretKey() {
  const s =
    process.env.AUTH_SECRET ||
    'dev-only-insecure-secret-please-set-AUTH_SECRET-in-production';
  return new TextEncoder().encode(s);
}

export async function createToken(username, name = '', role = 'user') {
  return new SignJWT({ u: username, n: name, r: role })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_SECONDS}s`)
    .sign(secretKey());
}

export async function verifyToken(token) {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secretKey(), { algorithms: ['HS256'] });
    return payload;
  } catch {
    return null;
  }
}

export async function sha256Hex(text) {
  const data = new TextEncoder().encode(String(text));
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

// Constant-time comparison of two equal-purpose strings
export function safeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

// Is the request really HTTPS? (Vercel and other proxies set x-forwarded-proto.)
export function isHttps(req) {
  const proto = (req.headers.get('x-forwarded-proto') || '').split(',')[0].trim().toLowerCase();
  if (proto) return proto === 'https';
  try {
    return new URL(req.url).protocol === 'https:';
  } catch {
    return false;
  }
}

// "Secure" is only set when the page is served over HTTPS, otherwise browsers silently
// discard the cookie (which would make login look like it does nothing on http://).
export function sessionCookieOptions(req, maxAge = SESSION_SECONDS) {
  return {
    httpOnly: true,
    secure: isHttps(req),
    sameSite: 'lax',
    path: '/',
    maxAge,
  };
}

// Same-origin check used by the state-changing auth routes.
export function sameOrigin(req) {
  const site = req.headers.get('sec-fetch-site');
  if (site === 'same-origin' || site === 'none') return true;
  const origin = req.headers.get('origin');
  if (!origin) return true;
  let originHost;
  try {
    originHost = new URL(origin).host;
  } catch {
    return false;
  }
  const hosts = [req.headers.get('host'), req.headers.get('x-forwarded-host')]
    .filter(Boolean)
    .flatMap((h) => h.split(',').map((x) => x.trim()));
  return hosts.includes(originHost);
}

export function clientIp(req) {
  const fwd = req.headers.get('x-forwarded-for');
  if (fwd) return fwd.split(',')[0].trim();
  return req.headers.get('x-real-ip') || 'unknown';
}
