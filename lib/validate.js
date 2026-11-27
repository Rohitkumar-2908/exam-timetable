// Shared (client + server) validation rules for accounts.

export const USERNAME_RE = /^[a-zA-Z0-9_.-]{3,30}$/;

export function validateName(name) {
  const n = String(name ?? '').trim();
  if (n.length < 2) return 'Enter your full name (at least 2 characters).';
  if (n.length > 60) return 'Name is too long (max 60 characters).';
  if (/[<>]/.test(n)) return 'Name contains invalid characters.';
  return '';
}

export function validateUsername(username) {
  const u = String(username ?? '').trim();
  if (!USERNAME_RE.test(u)) {
    return 'Username must be 3-30 characters: letters, numbers, dot, dash or underscore.';
  }
  return '';
}

export function passwordChecks(password, username = '') {
  const p = String(password ?? '');
  const u = String(username ?? '').trim().toLowerCase();
  return [
    { ok: p.length >= 8, label: 'At least 8 characters' },
    { ok: /[a-z]/.test(p), label: 'A lowercase letter' },
    { ok: /[A-Z]/.test(p), label: 'An uppercase letter' },
    { ok: /\d/.test(p), label: 'A number' },
    { ok: !u || !p.toLowerCase().includes(u), label: 'Does not contain your username' },
  ];
}

export function validatePassword(password, username = '') {
  const p = String(password ?? '');
  if (p.length > 100) return 'Password is too long (max 100 characters).';
  const failed = passwordChecks(p, username).find((c) => !c.ok);
  return failed ? `Password requirement not met: ${failed.label.toLowerCase()}.` : '';
}
