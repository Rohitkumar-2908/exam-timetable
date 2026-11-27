'use client';
import { useEffect, useState } from 'react';
import { passwordChecks, validateName, validateUsername, validatePassword } from '@/lib/validate';

export default function SignupPage() {
  const [form, setForm] = useState({ name: '', username: '', password: '', confirm: '' });
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [enabled, setEnabled] = useState(true);

  useEffect(() => {
    fetch('/api/signup')
      .then((r) => r.json())
      .then((d) => setEnabled(!!d.enabled))
      .catch(() => {});
  }, []);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const checks = passwordChecks(form.password, form.username);
  const score = checks.filter((c) => c.ok).length;
  const strength = form.password ? (score <= 2 ? 'Weak' : score <= 4 ? 'Fair' : 'Strong') : '';

  async function onSubmit(e) {
    e.preventDefault();
    setError('');
    const problem =
      validateName(form.name) ||
      validateUsername(form.username) ||
      validatePassword(form.password, form.username) ||
      (form.password !== form.confirm ? 'Passwords do not match.' : '');
    if (problem) return setError(problem);

    setLoading(true);
    try {
      const res = await fetch('/api/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: form.name,
          username: form.username,
          password: form.password,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || 'Could not create the account.');
        setLoading(false);
        return;
      }
      const check = await fetch('/api/session', { cache: 'no-store' });
      if (!check.ok) {
        setError(
          'Account created, but your browser blocked the session cookie. Open the site at http://localhost:3000 (or over https), then sign in.'
        );
        setLoading(false);
        return;
      }
      window.location.href = '/dashboard';
    } catch {
      setError('Network error. Please check your connection.');
      setLoading(false);
    }
  }

  return (
    <div className="login-page">
      <section className="login-hero">
        <div className="brand">
          <div className="brand-logo">EP</div>
          <div>
            <div className="brand-name">ExamPlanner</div>
            <div className="brand-sub">Graph-coloring timetable generator</div>
          </div>
        </div>
        <h1>Create your account.</h1>
        <p>
          Keep your own subjects and timetables, and generate clash-free exam schedules with the
          fewest possible slots.
        </p>
        <div className="feature">
          <div className="ico">1</div>
          <div><b>Private workspace</b><span className="small">Your data is separate from other accounts.</span></div>
        </div>
        <div className="feature">
          <div className="ico">2</div>
          <div><b>Securely stored</b><span className="small">Passwords are salted and hashed, never saved in plain text.</span></div>
        </div>
      </section>

      <section className="login-side">
        <form className="login-card card" onSubmit={onSubmit} noValidate>
          <h2 style={{ fontSize: '1.5rem' }}>Create account</h2>
          <p className="muted">It only takes a minute.</p>

          {!enabled && (
            <div className="alert warn">
              Sign-up is not enabled on this server yet. The site owner needs to connect a Redis
              database. You can still sign in with an existing account.
            </div>
          )}
          {error && <div className="alert error" role="alert">{error}</div>}

          <div className="field">
            <label htmlFor="name">Full name</label>
            <input id="name" type="text" autoComplete="name" maxLength={60}
              value={form.name} onChange={set('name')} autoFocus />
          </div>
          <div className="field">
            <label htmlFor="username">Username</label>
            <input id="username" type="text" autoComplete="username" maxLength={30}
              value={form.username} onChange={set('username')} />
          </div>
          <div className="field">
            <label htmlFor="password">Password</label>
            <div className="pw-wrap">
              <input id="password" type={show ? 'text' : 'password'} autoComplete="new-password"
                maxLength={100} value={form.password} onChange={set('password')} />
              <button type="button" onClick={() => setShow((s) => !s)}>{show ? 'Hide' : 'Show'}</button>
            </div>
            {form.password && (
              <div className="pw-meter">
                <div className="pw-bar"><i style={{ width: `${(score / 5) * 100}%` }} className={strength.toLowerCase()} /></div>
                <span className="small muted">{strength}</span>
              </div>
            )}
            <ul className="pw-rules">
              {checks.map((c) => (
                <li key={c.label} className={c.ok ? 'ok' : ''}>{c.ok ? '✓' : '○'} {c.label}</li>
              ))}
            </ul>
          </div>
          <div className="field">
            <label htmlFor="confirm">Confirm password</label>
            <input id="confirm" type={show ? 'text' : 'password'} autoComplete="new-password"
              maxLength={100} value={form.confirm} onChange={set('confirm')} />
          </div>

          <button className="btn" type="submit" disabled={loading || !enabled} style={{ width: '100%' }}>
            {loading ? <><span className="spinner" /> Creating account...</> : 'Create account'}
          </button>
          <p className="muted small" style={{ marginTop: 14, marginBottom: 0 }}>
            Already have an account? <a href="/login"><b>Sign in</b></a>
          </p>
        </form>
      </section>
    </div>
  );
}
