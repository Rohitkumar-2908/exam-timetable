'use client';
import { useMemo, useRef, useState } from 'react';
import { useData } from '@/components/DataProvider';
import { parseStudents } from '@/lib/scheduler';
import { sampleSubjects } from '@/lib/sample';

const emptyForm = { id: null, code: '', name: '', students: '' };

function parseCSV(text) {
  // columns: code,name,students (students separated by spaces, ; or |)
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const out = [];
  lines.forEach((line, idx) => {
    const cells = [];
    let cur = '';
    let q = false;
    for (const ch of line) {
      if (ch === '"') q = !q;
      else if (ch === ',' && !q) { cells.push(cur); cur = ''; }
      else cur += ch;
    }
    cells.push(cur);
    if (idx === 0 && /^code$/i.test((cells[0] || '').trim())) return; // header
    const code = (cells[0] || '').trim().toUpperCase();
    const name = (cells[1] || '').trim();
    const students = parseStudents(cells.slice(2).join(' '));
    if (code) out.push({ code, name: name || code, students });
  });
  return out;
}

export default function SubjectsPage() {
  const { subjects, update, ready } = useData();
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');
  const [query, setQuery] = useState('');
  const fileRef = useRef(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return subjects;
    return subjects.filter(
      (s) => s.code.toLowerCase().includes(q) || s.name.toLowerCase().includes(q)
    );
  }, [subjects, query]);

  if (!ready) return <p className="muted">Loading...</p>;

  const invalidateResult = { result: null };

  function submit(e) {
    e.preventDefault();
    setError('');
    setMsg('');
    const code = form.code.trim().toUpperCase();
    const name = form.name.trim();
    const students = parseStudents(form.students);
    if (!code) return setError('Subject code is required.');
    if (code.length > 20) return setError('Subject code is too long (max 20).');
    if (!name) return setError('Subject name is required.');
    if (name.length > 80) return setError('Subject name is too long (max 80).');
    if (students.length === 0) return setError('Add at least one student roll number.');
    if (subjects.some((s) => s.code === code && s.id !== form.id)) {
      return setError(`A subject with code ${code} already exists.`);
    }
    if (form.id) {
      update((s) => ({
        subjects: s.subjects.map((x) => (x.id === form.id ? { ...x, code, name, students } : x)),
        ...invalidateResult,
      }));
      setMsg(`${code} updated.`);
    } else {
      const id = `s${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
      update((s) => ({ subjects: [...s.subjects, { id, code, name, students }], ...invalidateResult }));
      setMsg(`${code} added.`);
    }
    setForm(emptyForm);
  }

  function edit(s) {
    setForm({ id: s.id, code: s.code, name: s.name, students: s.students.join(' ') });
    setError('');
    setMsg('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function remove(s) {
    if (!window.confirm(`Delete ${s.code}?`)) return;
    update((st) => ({ subjects: st.subjects.filter((x) => x.id !== s.id), ...invalidateResult }));
    if (form.id === s.id) setForm(emptyForm);
  }

  function loadSample() {
    if (subjects.length && !window.confirm('Replace current subjects with sample data?')) return;
    update({ subjects: sampleSubjects(), ...invalidateResult });
    setMsg('Sample data loaded.');
    setError('');
  }

  function clearAll() {
    if (!window.confirm('Delete all subjects?')) return;
    update({ subjects: [], ...invalidateResult });
    setForm(emptyForm);
  }

  function onFile(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) return setError('File too large (max 2 MB).');
    const reader = new FileReader();
    reader.onload = () => {
      const rows = parseCSV(String(reader.result || ''));
      if (!rows.length) return setError('No valid rows found. Expected: code,name,students');
      update((s) => {
        const map = new Map(s.subjects.map((x) => [x.code, x]));
        rows.forEach((r, i) => {
          const ex = map.get(r.code);
          map.set(r.code, { id: ex?.id || `i${Date.now().toString(36)}${i}`, ...r });
        });
        return { subjects: Array.from(map.values()), ...invalidateResult };
      });
      setError('');
      setMsg(`Imported ${rows.length} subject${rows.length === 1 ? '' : 's'}.`);
    };
    reader.onerror = () => setError('Could not read the file.');
    reader.readAsText(file);
  }

  return (
    <>
      <div className="page-head">
        <h1>Subjects & Students</h1>
        <p>Each subject is a vertex. Subjects sharing a student are joined by an edge.</p>
      </div>

      <div className="card">
        <h2>{form.id ? 'Edit subject' : 'Add subject'}</h2>
        {error && <div className="alert error" role="alert">{error}</div>}
        {msg && <div className="alert ok">{msg}</div>}
        <form onSubmit={submit}>
          <div className="row">
            <div className="field" style={{ flex: '1 1 140px' }}>
              <label htmlFor="code">Subject code</label>
              <input id="code" type="text" maxLength={20} value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value })} placeholder="CS101" />
            </div>
            <div className="field" style={{ flex: '3 1 260px' }}>
              <label htmlFor="name">Subject name</label>
              <input id="name" type="text" maxLength={80} value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Programming Fundamentals" />
            </div>
          </div>
          <div className="field">
            <label htmlFor="students">Enrolled students (roll numbers separated by space, comma or new line)</label>
            <textarea id="students" value={form.students}
              onChange={(e) => setForm({ ...form, students: e.target.value })}
              placeholder="R001 R002 R003" />
          </div>
          <div className="btn-row">
            <button className="btn" type="submit">{form.id ? 'Save changes' : 'Add subject'}</button>
            {form.id && <button type="button" className="btn secondary" onClick={() => setForm(emptyForm)}>Cancel</button>}
          </div>
        </form>
      </div>

      <div className="card">
        <div className="row" style={{ alignItems: 'center', marginBottom: 14 }}>
          <div style={{ flex: '2 1 240px' }}>
            <h2 style={{ marginBottom: 0 }}>Subjects ({subjects.length})</h2>
          </div>
          <div style={{ flex: '2 1 200px' }}>
            <input type="text" placeholder="Search subjects..." value={query}
              onChange={(e) => setQuery(e.target.value)} aria-label="Search subjects" />
          </div>
        </div>
        <div className="btn-row no-print" style={{ marginBottom: 14 }}>
          <button className="btn secondary small" onClick={loadSample}>Load sample data</button>
          <button className="btn secondary small" onClick={() => fileRef.current?.click()}>Import CSV</button>
          <input ref={fileRef} type="file" accept=".csv,text/csv" onChange={onFile} style={{ display: 'none' }} />
          {subjects.length > 0 && <button className="btn danger small" onClick={clearAll}>Delete all</button>}
        </div>
        <p className="muted small">CSV format: <code>code,name,students</code> where students are separated by spaces (e.g. <code>CS101,Programming,R1 R2 R3</code>).</p>

        {filtered.length === 0 ? (
          <div className="empty">{subjects.length === 0 ? 'No subjects yet. Add one above or load the sample data.' : 'No subjects match your search.'}</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Code</th><th>Subject</th><th>Students</th><th></th></tr>
              </thead>
              <tbody>
                {filtered.map((s) => (
                  <tr key={s.id}>
                    <td><span className="chip">{s.code}</span></td>
                    <td>{s.name}</td>
                    <td>{s.students.length}</td>
                    <td style={{ whiteSpace: 'nowrap' }}>
                      <button className="btn secondary small" onClick={() => edit(s)}>Edit</button>{' '}
                      <button className="btn danger small" onClick={() => remove(s)}>Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
