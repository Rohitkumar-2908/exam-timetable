'use client';
import { useState } from 'react';

export default function LoginPage() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    setError('');
    if (!username.trim() || !password) {
      setError('Please enter your username and password.');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || 'Login failed. Please try again.');
        setLoading(false);
        return;
      }
      // Make sure the browser actually kept the session cookie before navigating.
      const check = await fetch('/api/session', { cache: 'no-store' });
      if (!check.ok) {
        setError(
          'Signed in, but your browser blocked the session cookie. Open the site at http://localhost:3000 (or over https) and make sure cookies are allowed.'
        );
        setLoading(false);
        return;
      }
      const params = new URLSearchParams(window.location.search);
      const next = params.get('next');
      const safe = next && next.startsWith('/') && !next.startsWith('//') ? next : '/dashboard';
      window.location.href = safe;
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
        <h1>Conflict-free exam timetables, in one click.</h1>
        <p>
          Subjects become vertices, shared students become edges, and a backtracking graph
          coloring algorithm finds the fewest exam slots possible.
        </p>
        <div className="feature">
          <div className="ico">1</div>
          <div><b>Minimum slots</b><span className="small">Chromatic number found by backtracking search.</span></div>
        </div>
        <div className="feature">
          <div className="ico">2</div>
          <div><b>Zero clashes</b><span className="small">Every schedule is verified automatically.</span></div>
        </div>
        <div className="feature">
          <div className="ico">3</div>
          <div><b>Export and print</b><span className="small">Download CSV or print the timetable.</span></div>
        </div>
      </section>

      <section className="login-side">
        <form className="login-card card" onSubmit={onSubmit} noValidate>
          <h2 style={{ fontSize: '1.5rem' }}>Welcome back</h2>
          <p className="muted">Sign in to manage exam timetables.</p>

          {error && <div className="alert error" role="alert">{error}</div>}

          <div className="field">
            <label htmlFor="username">Username</label>
            <input
              id="username"
              type="text"
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              maxLength={100}
              autoFocus
            />
          </div>
          <div className="field">
            <label htmlFor="password">Password</label>
            <div className="pw-wrap">
              <input
                id="password"
                type={show ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                maxLength={200}
              />
              <button type="button" onClick={() => setShow((s) => !s)}>
                {show ? 'Hide' : 'Show'}
              </button>
            </div>
          </div>
          <button className="btn" type="submit" disabled={loading} style={{ width: '100%' }}>
            {loading ? <><span className="spinner" /> Signing in...</> : 'Sign in'}
          </button>
          <p className="muted small" style={{ marginTop: 14, marginBottom: 6 }}>
            New here? <a href="/signup"><b>Create an account</b></a>
          </p>
          <p className="muted small" style={{ margin: 0 }}>
            Protected session: signed, HttpOnly cookie. Failed attempts are rate limited.
          </p>
        </form>
      </section>
    </div>
  );
}
