'use client';
import { useEffect, useMemo, useState } from 'react';
import { useData } from '@/components/DataProvider';
import GraphView, { slotColor } from '@/components/GraphView';
import {
  buildGraph,
  colorGraph,
  verifyColoring,
  buildSchedule,
  formatDate,
  toISO,
  SLOT_TIMES,
} from '@/lib/scheduler';

function csvCell(v) {
  const s = String(v ?? '');
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export default function GeneratePage() {
  const { subjects, settings, result, update, ready } = useData();
  const [running, setRunning] = useState(false);
  const [error, setError] = useState('');
  const [roll, setRoll] = useState('');

  useEffect(() => {
    if (ready && !settings.startDate) {
      const d = new Date();
      d.setDate(d.getDate() + 7);
      update((s) => ({ settings: { ...s.settings, startDate: toISO(d) } }));
    }
  }, [ready, settings.startDate, update]);

  const snapshot = result?.subjects || [];
  const stale = useMemo(() => {
    if (!result) return false;
    if (result.subjects.length !== subjects.length) return true;
    return result.subjects.some((s, i) => {
      const c = subjects[i];
      return !c || c.code !== s.code || c.students.length !== s.students.length;
    });
  }, [result, subjects]);

  const lookup = useMemo(() => {
    const r = roll.trim().toUpperCase();
    if (!r || !result) return null;
    const rows = [];
    result.subjects.forEach((s, i) => {
      if (s.students.includes(r)) {
        const slot = result.schedule[result.colors[i]];
        rows.push({ code: s.code, name: s.name, date: slot.date, time: slot.time, slot: slot.index + 1 });
      }
    });
    rows.sort((a, b) => (a.date + a.slot).localeCompare(b.date + b.slot));
    return rows;
  }, [roll, result]);

  if (!ready) return <p className="muted">Loading...</p>;

  function setSetting(patch) {
    update((s) => ({ settings: { ...s.settings, ...patch } }));
  }

  function run() {
    setError('');
    if (subjects.length < 2) {
      setError('Add at least two subjects before generating a timetable.');
      return;
    }
    setRunning(true);
    setTimeout(() => {
      try {
        const t0 = performance.now();
        const snap = subjects.map((s) => ({ id: s.id, code: s.code, name: s.name, students: s.students }));
        const { adj, edges } = buildGraph(snap);
        const res = colorGraph(adj);
        const conflicts = verifyColoring(adj, res.colors);
        const schedule = buildSchedule(snap, res.colors, res.k, settings);
        update({
          result: {
            ...res,
            conflicts,
            edgeCount: edges.length,
            schedule,
            subjects: snap,
            settings: { ...settings },
            ms: Math.round(performance.now() - t0),
            generatedAt: new Date().toISOString(),
          },
        });
      } catch (e) {
        setError('Something went wrong while generating the timetable. Please check your data.');
      } finally {
        setRunning(false);
      }
    }, 30);
  }

  function exportCSV() {
    if (!result) return;
    const rows = [['Slot', 'Date', 'Time', 'Code', 'Subject', 'Students']];
    result.schedule.forEach((sl) => {
      sl.subjects.forEach((i) => {
        const s = result.subjects[i];
        rows.push([sl.index + 1, sl.date, sl.time, s.code, s.name, s.students.length]);
      });
    });
    const csv = rows.map((r) => r.map(csvCell).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'exam-timetable.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  const dates = result ? Array.from(new Set(result.schedule.map((s) => s.date))) : [];

  return (
    <>
      <div className="page-head">
        <h1>Generate Timetable</h1>
        <p>Set the exam window and run the backtracking graph coloring algorithm.</p>
      </div>

      <div className="card no-print">
        <h2>Exam settings</h2>
        <div className="row">
          <div className="field">
            <label htmlFor="start">Start date</label>
            <input id="start" type="date" value={settings.startDate}
              onChange={(e) => setSetting({ startDate: e.target.value })} />
          </div>
          <div className="field">
            <label htmlFor="per">Exam slots per day</label>
            <select id="per" value={settings.slotsPerDay}
              onChange={(e) => setSetting({ slotsPerDay: Number(e.target.value) })}>
              {[1, 2, 3, 4].map((n) => (
                <option key={n} value={n}>{n} slot{n > 1 ? 's' : ''} per day ({SLOT_TIMES.slice(0, n).map((t) => t.split(' - ')[0]).join(', ')})</option>
              ))}
            </select>
          </div>
        </div>
        <div className="field">
          <label className="check">
            <input type="checkbox" checked={settings.skipWeekends}
              onChange={(e) => setSetting({ skipWeekends: e.target.checked })} />
            Skip Saturdays and Sundays
          </label>
        </div>
        {error && <div className="alert error" role="alert">{error}</div>}
        <div className="btn-row">
          <button className="btn" onClick={run} disabled={running}>
            {running ? <><span className="spinner" /> Generating...</> : 'Generate timetable'}
          </button>
        </div>
        <p className="muted small" style={{ marginTop: 10, marginBottom: 0 }}>
          {subjects.length} subject{subjects.length === 1 ? '' : 's'} loaded.
        </p>
      </div>

      {result && (
        <>
          {stale && (
            <div className="alert warn" style={{ marginTop: 18 }}>
              Your subjects changed after this timetable was generated. Generate again to update it.
            </div>
          )}

          <div className="grid cols-4" style={{ marginTop: 18 }}>
            <div className="card stat"><div className="label">Slots used</div><div className="value">{result.k}</div>
              <div className="hint">{result.optimal ? 'minimum possible' : 'best found'}</div></div>
            <div className="card stat"><div className="label">Lower bound</div><div className="value">{result.lowerBound}</div>
              <div className="hint">largest clique found</div></div>
            <div className="card stat"><div className="label">Conflicts (edges)</div><div className="value">{result.edgeCount}</div>
              <div className="hint">{result.subjects.length} subjects</div></div>
            <div className="card stat"><div className="label">Backtracking steps</div><div className="value">{result.steps.toLocaleString()}</div>
              <div className="hint">{result.ms} ms</div></div>
          </div>

          <div className="card" style={{ marginTop: 18 }}>
            <div className="row" style={{ alignItems: 'center' }}>
              <div style={{ flex: '3 1 260px' }}>
                <h2 style={{ marginBottom: 4 }}>Examination timetable</h2>
                <div>
                  <span className="badge">{result.conflicts === 0 ? 'Verified: no student has two exams in one slot' : `${result.conflicts} clashes detected`}</span>{' '}
                  <span className={result.optimal ? 'badge' : 'badge warn'}>
                    {result.optimal ? 'Optimal' : 'Search limit reached - heuristic result'}
                  </span>
                </div>
              </div>
              <div className="btn-row no-print" style={{ flex: '1 1 200px', justifyContent: 'flex-end' }}>
                <button className="btn secondary small" onClick={exportCSV}>Export CSV</button>
                <button className="btn secondary small" onClick={() => window.print()}>Print</button>
              </div>
            </div>

            <div style={{ marginTop: 16 }}>
              {dates.map((d) => (
                <div className="day-block" key={d}>
                  <div className="day-title"><span className="day-dot" />{formatDate(d)}</div>
                  <div className="table-wrap">
                    <table>
                      <thead><tr><th style={{ width: 90 }}>Slot</th><th style={{ width: 180 }}>Time</th><th>Subjects</th></tr></thead>
                      <tbody>
                        {result.schedule.filter((s) => s.date === d).map((sl) => (
                          <tr key={sl.index}>
                            <td><span className="chip" style={{ background: slotColor(sl.index) }}>Slot {sl.index + 1}</span></td>
                            <td>{sl.time}</td>
                            <td>
                              <div className="chips">
                                {sl.subjects.map((i) => (
                                  <span className="chip" key={i} title={result.subjects[i].name}>
                                    {result.subjects[i].code} - {result.subjects[i].name}
                                  </span>
                                ))}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="grid cols-2" style={{ marginTop: 18 }}>
            <div className="card" style={{ marginTop: 0 }}>
              <h2>Conflict graph</h2>
              <p className="muted small">Each colour is an exam slot. Joined subjects never share a colour.</p>
              <GraphView subjects={snapshot} colors={result.colors} />
            </div>
            <div className="card no-print" style={{ marginTop: 0 }}>
              <h2>Student lookup</h2>
              <p className="muted small">Enter a roll number to see that student&apos;s exam dates.</p>
              <input type="text" value={roll} onChange={(e) => setRoll(e.target.value)}
                placeholder="e.g. R001" aria-label="Roll number" maxLength={40} />
              <div style={{ marginTop: 14 }}>
                {lookup === null ? null : lookup.length === 0 ? (
                  <div className="alert warn">No exams found for this roll number.</div>
                ) : (
                  <div className="table-wrap">
                    <table>
                      <thead><tr><th>Date</th><th>Time</th><th>Subject</th></tr></thead>
                      <tbody>
                        {lookup.map((r) => (
                          <tr key={r.code}>
                            <td>{formatDate(r.date)}</td><td>{r.time}</td>
                            <td><span className="chip">{r.code}</span> {r.name}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </>
  );
}
