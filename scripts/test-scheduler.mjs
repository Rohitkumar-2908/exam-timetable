// Tests for the graph-coloring scheduler. Run: npm test
import assert from 'node:assert/strict';
import { copyFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

// lib/scheduler.js is an ES module inside a CommonJS package; load it via a temp .mjs copy.
const here = dirname(fileURLToPath(import.meta.url));
const tmp = mkdtempSync(join(tmpdir(), 'sched-'));
copyFileSync(join(here, '../lib/scheduler.js'), join(tmp, 'scheduler.mjs'));
const { parseStudents, buildGraph, colorGraph, verifyColoring, buildSchedule } = await import(
  pathToFileURL(join(tmp, 'scheduler.mjs')).href
);

let passed = 0;
const test = (name, fn) => {
  fn();
  passed++;
  console.log('ok -', name);
};

const mk = (arr) => arr.map(([code, st]) => ({ code, name: code, students: parseStudents(st) }));

test('parseStudents dedupes and normalises', () => {
  assert.deepEqual(parseStudents('r1, r2\nR1;r3'), ['R1', 'R2', 'R3']);
});

test('empty graph', () => {
  const r = colorGraph([]);
  assert.equal(r.k, 0);
});

test('no conflicts needs one slot', () => {
  const subs = mk([['A', 'a1 a2'], ['B', 'b1'], ['C', 'c1']]);
  const { adj } = buildGraph(subs);
  const r = colorGraph(adj);
  assert.equal(r.k, 1);
  assert.equal(verifyColoring(adj, r.colors), 0);
});

test('triangle needs three slots', () => {
  const subs = mk([['A', 'x y'], ['B', 'x z'], ['C', 'y z']]);
  const { adj } = buildGraph(subs);
  const r = colorGraph(adj);
  assert.equal(r.k, 3);
  assert.ok(r.optimal);
  assert.equal(verifyColoring(adj, r.colors), 0);
});

test('odd cycle C5 has chromatic number 3 (greedy cliques give 2)', () => {
  const subs = mk([
    ['A', 's1 s5'], ['B', 's1 s2'], ['C', 's2 s3'], ['D', 's3 s4'], ['E', 's4 s5'],
  ]);
  const { adj } = buildGraph(subs);
  const r = colorGraph(adj);
  assert.equal(r.lowerBound, 2);
  assert.equal(r.k, 3);
  assert.ok(r.optimal);
  assert.equal(verifyColoring(adj, r.colors), 0);
});

test('even cycle C6 is bipartite -> 2 slots', () => {
  const subs = mk([
    ['A', 's1 s6'], ['B', 's1 s2'], ['C', 's2 s3'], ['D', 's3 s4'], ['E', 's4 s5'], ['F', 's5 s6'],
  ]);
  const { adj } = buildGraph(subs);
  const r = colorGraph(adj);
  assert.equal(r.k, 2);
  assert.equal(verifyColoring(adj, r.colors), 0);
});

test('Petersen graph has chromatic number 3', () => {
  const edges = [];
  for (let i = 0; i < 5; i++) {
    edges.push([i, (i + 1) % 5]);
    edges.push([5 + i, 5 + ((i + 2) % 5)]);
    edges.push([i, 5 + i]);
  }
  const adj = Array.from({ length: 10 }, () => []);
  edges.forEach(([a, b]) => { adj[a].push(b); adj[b].push(a); });
  const r = colorGraph(adj);
  assert.equal(r.k, 3);
  assert.ok(r.optimal);
  assert.equal(verifyColoring(adj, r.colors), 0);
});

test('random graphs: valid colouring and never worse than greedy', () => {
  let seed = 42;
  const rnd = () => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296);
  for (let t = 0; t < 30; t++) {
    const n = 5 + Math.floor(rnd() * 20);
    const adj = Array.from({ length: n }, () => []);
    for (let i = 0; i < n; i++)
      for (let j = i + 1; j < n; j++)
        if (rnd() < 0.3) { adj[i].push(j); adj[j].push(i); }
    const r = colorGraph(adj);
    assert.equal(verifyColoring(adj, r.colors), 0);
    assert.ok(r.k <= r.greedyK && r.k >= r.lowerBound);
  }
});

test('schedule maps slots to dates and skips weekends', () => {
  const subs = mk([['A', 'x'], ['B', 'x'], ['C', 'x']]);
  const { adj } = buildGraph(subs);
  const r = colorGraph(adj);
  // 2026-11-27 is a Friday
  const sch = buildSchedule(subs, r.colors, r.k, { startDate: '2026-11-27', slotsPerDay: 1, skipWeekends: true });
  assert.deepEqual(sch.map((s) => s.date), ['2026-11-27', '2026-11-30', '2026-12-01']);
  assert.equal(sch.reduce((n, s) => n + s.subjects.length, 0), 3);
});

console.log(`\n${passed} tests passed`);
