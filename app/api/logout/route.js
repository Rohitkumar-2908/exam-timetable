import { NextResponse } from 'next/server';
import { COOKIE_NAME, sessionCookieOptions } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function POST(req) {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOKIE_NAME, '', sessionCookieOptions(req, 0));
  return res;
}
