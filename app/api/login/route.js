import { NextResponse } from 'next/server';
import {
  COOKIE_NAME,
  createToken,
  sessionCookieOptions,
  sha256Hex,
  safeEqual,
  sameOrigin,
  clientIp,
} from '@/lib/auth';
import { getUser, verifyPassword, dummyVerify, storageMode } from '@/lib/users';

export const dynamic = 'force-dynamic';

// Simple in-memory brute-force protection (per server instance)
const attempts = new Map();
const WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 5;

function isLimited(ip) {
  const now = Date.now();
  const rec = attempts.get(ip);
  if (!rec || now - rec.first > WINDOW_MS) return false;
  return rec.count >= MAX_ATTEMPTS;
}

function registerFailure(ip) {
  const now = Date.now();
  const rec = attempts.get(ip);
  if (!rec || now - rec.first > WINDOW_MS) {
    attempts.set(ip, { count: 1, first: now });
  } else {
    rec.count += 1;
  }
  if (attempts.size > 5000) {
    for (const [k, v] of attempts) {
      if (now - v.first > WINDOW_MS) attempts.delete(k);
    }
  }
}

async function checkAdmin(username, password) {
  const expectedUser = process.env.ADMIN_USERNAME || 'admin';
  if (username.toLowerCase() !== expectedUser.toLowerCase()) return null;
  const passHash = await sha256Hex(password);
  const expectedPassHash = process.env.ADMIN_PASSWORD_HASH
    ? process.env.ADMIN_PASSWORD_HASH.trim().toLowerCase()
    : await sha256Hex(process.env.ADMIN_PASSWORD || 'Admin@123');
  return safeEqual(passHash, expectedPassHash)
    ? { username: expectedUser, name: expectedUser, role: 'admin' }
    : false;
}

export async function POST(req) {
  if (!sameOrigin(req)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const ip = clientIp(req);
  if (isLimited(ip)) {
    return NextResponse.json(
      { error: 'Too many failed attempts. Please try again in 15 minutes.' },
      { status: 429 }
    );
  }

  let body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 });
  }

  const username = typeof body?.username === 'string' ? body.username.trim() : '';
  const password = typeof body?.password === 'string' ? body.password : '';
  if (!username || !password || username.length > 100 || password.length > 200) {
    return NextResponse.json({ error: 'Enter a valid username and password.' }, { status: 400 });
  }

  let session = null;
  try {
    const admin = await checkAdmin(username, password);
    if (admin) {
      session = admin;
    } else if (admin === null) {
      // regular account
      const user = storageMode() === 'none' ? null : await getUser(username);
      if (user) {
        if (await verifyPassword(password, user.passwordHash)) {
          session = { username: user.username, name: user.name, role: 'user' };
        }
      } else {
        await dummyVerify(password); // equalise timing
      }
    }
  } catch {
    return NextResponse.json(
      { error: 'Sign-in is temporarily unavailable. Please try again.' },
      { status: 503 }
    );
  }

  if (!session) {
    registerFailure(ip);
    // small delay slows automated guessing
    await new Promise((r) => setTimeout(r, 400));
    return NextResponse.json({ error: 'Incorrect username or password.' }, { status: 401 });
  }

  attempts.delete(ip);
  const token = await createToken(session.username, session.name, session.role);
  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOKIE_NAME, token, sessionCookieOptions(req));
  return res;
}
