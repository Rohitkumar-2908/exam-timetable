import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { COOKIE_NAME, verifyToken } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET() {
  const store = await cookies(); // async in Next 15+, harmless on Next 14
  const token = store.get(COOKIE_NAME)?.value;
  const session = await verifyToken(token);
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  return NextResponse.json({
    username: session.u,
    name: session.n || session.u,
    role: session.r || 'user',
  });
}
