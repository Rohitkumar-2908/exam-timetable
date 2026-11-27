// Server-only user storage + password hashing (Node runtime, not used by middleware).
import { scrypt as _scrypt, randomBytes, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const scrypt = promisify(_scrypt);

/* ---------------- Password hashing (scrypt + random salt) ---------------- */

export async function hashPassword(password) {
  const salt = randomBytes(16);
  const hash = await scrypt(password, salt, 64);
  return `s1$${salt.toString('hex')}$${hash.toString('hex')}`;
}

export async function verifyPassword(password, stored) {
  try {
    const [v, saltHex, hashHex] = String(stored).split('$');
    if (v !== 's1' || !saltHex || !hashHex) return false;
    const expected = Buffer.from(hashHex, 'hex');
    const actual = await scrypt(password, Buffer.from(saltHex, 'hex'), expected.length);
    return timingSafeEqual(actual, expected);
  } catch {
    return false;
  }
}

let dummyHash;
// Used when a username does not exist, so timing does not reveal valid usernames.
export async function dummyVerify(password) {
  if (!dummyHash) dummyHash = await hashPassword('not-a-real-password');
  await verifyPassword(password, dummyHash);
  return false;
}

/* ---------------- Storage: Upstash/Vercel KV (REST) or local file ---------------- */

const REST_URL = () => process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || '';
const REST_TOKEN = () => process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN || '';

export function storageMode() {
  if (REST_URL() && REST_TOKEN()) return 'redis';
  // Vercel's filesystem is read-only/ephemeral, so accounts would silently disappear.
  if (process.env.VERCEL) return 'none';
  return 'file';
}

async function redis(cmd) {
  const res = await fetch(REST_URL(), {
    method: 'POST',
    headers: { Authorization: `Bearer ${REST_TOKEN()}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(cmd),
    cache: 'no-store',
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.error) throw new Error(data.error || `Storage error ${res.status}`);
  return data.result;
}

const filePath = () => process.env.ETT_USERS_FILE || path.join(os.tmpdir(), 'ett-users.json');

async function readFileDb() {
  try {
    return JSON.parse(await fs.readFile(filePath(), 'utf8'));
  } catch {
    return {};
  }
}

let fileLock = Promise.resolve();

const keyOf = (username) => `ett:user:${String(username).trim().toLowerCase()}`;

export async function getUser(username) {
  const key = keyOf(username);
  const mode = storageMode();
  if (mode === 'redis') {
    const raw = await redis(['GET', key]);
    return raw ? JSON.parse(raw) : null;
  }
  if (mode === 'file') {
    const db = await readFileDb();
    return db[key] || null;
  }
  return null;
}

// Returns true if created, false if the username already exists.
export async function createUser(user) {
  const key = keyOf(user.username);
  const mode = storageMode();
  if (mode === 'redis') {
    const r = await redis(['SET', key, JSON.stringify(user), 'NX']);
    return r === 'OK';
  }
  if (mode === 'file') {
    let created = false;
    fileLock = fileLock.then(async () => {
      const db = await readFileDb();
      if (db[key]) return;
      db[key] = user;
      await fs.writeFile(filePath(), JSON.stringify(db), { mode: 0o600 });
      created = true;
    });
    await fileLock;
    return created;
  }
  throw new Error('Account storage is not configured.');
}
