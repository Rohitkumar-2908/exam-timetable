const os = require('os');

/** @type {import('next').NextConfig} */
const isDev = process.env.NODE_ENV !== 'production';

const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ''}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join('; ');

const securityHeaders = [
  { key: 'Content-Security-Policy', value: csp },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
];

// Next 15+/16 blocks dev scripts (HMR, client chunks) when the site is opened from a host other
// than localhost, e.g. http://192.168.x.x:3000. That leaves the page without JavaScript, so the
// login form does nothing. Allow this machine's own addresses during development.
let nextMajor = 14;
try {
  nextMajor = parseInt(require('next/package.json').version.split('.')[0], 10);
} catch (e) {
  /* keep default */
}
const devOrigins = [];
if (isDev && nextMajor >= 15) {
  devOrigins.push('localhost', '127.0.0.1');
  for (const list of Object.values(os.networkInterfaces())) {
    for (const ni of list || []) if (ni.family === 'IPv4' || ni.family === 4) devOrigins.push(ni.address);
  }
  // Optional extra hosts: ALLOWED_DEV_ORIGINS=my-pc.local,10.0.0.5
  (process.env.ALLOWED_DEV_ORIGINS || '')
    .split(',')
    .map((h) => h.trim())
    .filter(Boolean)
    .forEach((h) => devOrigins.push(h));
}

const nextConfig = {
  ...(devOrigins.length ? { allowedDevOrigins: devOrigins } : {}),
  reactStrictMode: true,
  poweredByHeader: false,
  async headers() {
    return [{ source: '/:path*', headers: securityHeaders }];
  },
};

module.exports = nextConfig;
