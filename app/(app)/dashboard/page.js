'use client';
import Link from 'next/link';
import { useMemo } from 'react';
import { useData } from '@/components/DataProvider';
import { buildGraph, formatDate } from '@/lib/scheduler';

export default function Dashboard() {
  const { subjects, result, ready } = useData();

  const stats = useMemo(() => {
    const all = new Set();
    subjects.forEach((s) => s.students.forEach((x) => all.add(x)));
    const { edges } = buildGraph(subjects);
    return { students: all.size, conflicts: edges.length };
  }, [subjects]);

  if (!ready) return <p className="muted">Loading...</p>;

  const dates = result ? Array.from(new Set(result.schedule.map((s) => s.date))) : [];

  return (
    <>
      <div className="page-head">
        <h1>Dashboard</h1>
        <p>Overview of your examination data and the latest generated timetable.</p>
      </div>

      <div className="grid cols-4">
        <div className="card stat">
          <div className="label">Subjects</div>
          <div className="value">{subjects.length}</div>
          <div className="hint">vertices in the graph</div>
        </div>
        <div className="card stat">
          <div className="label">Students</div>
          <div className="value">{stats.students}</div>
          <div className="hint">unique enrolments</div>
        </div>
        <div className="card stat">
          <div className="label">Conflicts</div>
          <div className="value">{stats.conflicts}</div>
          <div className="hint">edges (shared students)</div>
        </div>
        <div className="card stat">
          <div className="label">Exam slots</div>
          <div className="value">{result ? result.k : '-'}</div>
          <div className="hint">{result ? (result.optimal ? 'minimum (optimal)' : 'best found') : 'not generated yet'}</div>
        </div>
      </div>

      <div className="grid cols-2" style={{ marginTop: 18 }}>
        <div className="card" style={{ marginTop: 0 }}>
          <h2>Get started</h2>
          <ol className="steps">
            <li><div><b>Add subjects and students.</b><div className="muted small">Enter manually, import a CSV, or load sample data.</div></div></li>
            <li><div><b>Choose exam settings.</b><div className="muted small">Start date, slots per day and weekend handling.</div></div></li>
            <li><div><b>Generate.</b><div className="muted small">Backtracking graph coloring finds the minimum slots.</div></div></li>
          </ol>
          <div className="btn-row" style={{ marginTop: 8 }}>
            <Link href="/subjects" className="btn secondary">Manage subjects</Link>
            <Link href="/generate" className="btn">Generate timetable</Link>
          </div>
        </div>

        <div className="card" style={{ marginTop: 0 }}>
          <h2>Latest timetable</h2>
          {result ? (
            <>
              <p className="muted">
                {result.subjects.length} subjects scheduled in <b>{result.k}</b> slots over{' '}
                <b>{dates.length}</b> day{dates.length === 1 ? '' : 's'}
                {dates.length > 0 && <> ({formatDate(dates[0])} to {formatDate(dates[dates.length - 1])})</>}.
              </p>
              <p>
                <span className="badge">{result.conflicts === 0 ? 'Verified: 0 clashes' : `${result.conflicts} clashes`}</span>{' '}
                <span className={result.optimal ? 'badge' : 'badge warn'}>{result.optimal ? 'Optimal' : 'Heuristic'}</span>
              </p>
              <p className="muted small">Generated {new Date(result.generatedAt).toLocaleString()}</p>
              <Link href="/generate" className="btn secondary small">View timetable</Link>
            </>
          ) : (
            <div className="empty">No timetable yet. Generate one to see it here.</div>
          )}
        </div>
      </div>
    </>
  );
}
