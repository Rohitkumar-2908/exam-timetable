'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useData } from '@/components/DataProvider';

const LINKS = [
  { href: '/dashboard', label: 'Dashboard' },
  { href: '/subjects', label: 'Subjects & Students' },
  { href: '/generate', label: 'Generate Timetable' },
  { href: '/algorithm', label: 'How It Works' },
];

export default function Shell({ children }) {
  const pathname = usePathname();
  const { user } = useData();
  const displayName = user?.name || user?.username || 'User';
  const roleLabel = user?.role === 'admin' ? 'Admin' : 'Member';

  async function logout() {
    try {
      await fetch('/api/logout', { method: 'POST' });
    } finally {
      window.location.href = '/login';
    }
  }

  const nav = LINKS.map((l) => (
    <Link key={l.href} href={l.href} className={pathname === l.href ? 'active' : ''}>
      {l.label}
    </Link>
  ));

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-logo">EP</div>
          <div>
            <div className="brand-name">ExamPlanner</div>
            <div className="brand-sub">Graph coloring scheduler</div>
          </div>
        </div>
        <nav className="nav">{nav}</nav>
        <div className="user-box">
          <div className="user-line">
            <div className="avatar">{displayName.charAt(0)}</div>
            <div>
              <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>{displayName}</div>
              <div className="muted small">{roleLabel}</div>
            </div>
          </div>
          <button className="btn secondary small" onClick={logout}>Sign out</button>
        </div>
      </aside>

      <div style={{ flex: 1, minWidth: 0 }}>
        <div className="topbar-mobile">
          <div className="brand" style={{ margin: 0 }}>
            <div className="brand-logo">EP</div>
            <div className="brand-name">ExamPlanner</div>
          </div>
          <button className="btn secondary small" onClick={logout}>Sign out</button>
        </div>
        <div className="mobile-nav">{nav}</div>
        <main className="main">{children}</main>
      </div>
    </div>
  );
}
