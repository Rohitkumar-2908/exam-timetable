import { NextResponse } from 'next/server';
import {
  COOKIE_NAME,
  createToken,
  sessionCookieOptions,
  sameOrigin,
  clientIp,
} from '@/lib/auth';
import { createUser, getUser, hashPassword, storageMode } from '@/lib/users';
import { validateName, validateUsername, validatePassword } from '@/lib/validate';

export const dynamic = 'force-dynamic';

// Limit account creation per IP (in-memory, per server instance)
const signups = new Map();
const WINDOW_MS = 60 * 60 * 1000;
const MAX_SIGNUPS = 5;

function limited(ip) {
  const now = Date.now();
  const rec = signups.get(ip);
  return !!rec && now - rec.first <= WINDOW_MS && rec.count >= MAX_SIGNUPS;
}
function register(ip) {
  const now = Date.now();
  const rec = signups.get(ip);
  if (!rec || now - rec.first > WINDOW_MS) signups.set(ip, { count: 1, first: now });
  else rec.count += 1;
  if (signups.size > 5000) {
    for (const [k, v] of signups) if (now - v.first > WINDOW_MS) signups.delete(k);
  }
}

// Lets the sign-up page know whether account storage is available.
export async function GET() {
  const mode = storageMode();
  return NextResponse.json({ enabled: mode !== 'none', mode });
}

export async function POST(req) {
  if (!sameOrigin(req)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }
  if (storageMode() === 'none') {
    return NextResponse.json(
      {
        error:
          'Account sign-up is not enabled on this server yet. The site owner must connect a Redis database (see README).',
      },
      { status: 503 }
    );
  }

  const ip = clientIp(req);
  if (limited(ip)) {
    return NextResponse.json(
      { error: 'Too many accounts created from this network. Try again later.' },
      { status: 429 }
    );
  }

  let body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 });
  }

  const name = typeof body?.name === 'string' ? body.name.trim().replace(/\s+/g, ' ') : '';
  const username = typeof body?.username === 'string' ? body.username.trim() : '';
  const password = typeof body?.password === 'string' ? body.password : '';

  const problem =
    validateName(name) || validateUsername(username) || validatePassword(password, username);
  if (problem) return NextResponse.json({ error: problem }, { status: 400 });

  const adminName = (process.env.ADMIN_USERNAME || 'admin').toLowerCase();
  if (username.toLowerCase() === adminName) {
    return NextResponse.json({ error: 'That username is already taken.' }, { status: 409 });
  }

  try {
    if (await getUser(username)) {
      return NextResponse.json({ error: 'That username is already taken.' }, { status: 409 });
    }
    const passwordHash = await hashPassword(password);
    const created = await createUser({
      username,
      name,
      passwordHash,
      createdAt: new Date().toISOString(),
    });
    if (!created) {
      return NextResponse.json({ error: 'That username is already taken.' }, { status: 409 });
    }
  } catch {
    return NextResponse.json(
      { error: 'Could not create the account right now. Please try again.' },
      { status: 503 }
    );
  }

  register(ip);
  const token = await createToken(username, name, 'user');
  const res = NextResponse.json({ ok: true }, { status: 201 });
  res.cookies.set(COOKIE_NAME, token, sessionCookieOptions(req));
  return res;
}
