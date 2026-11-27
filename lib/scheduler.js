// Graph-coloring exam timetable scheduler.
// Vertices = subjects, edges = at least one common student.
// Minimum slots = chromatic number, found with backtracking (DSATUR-style ordering).

export function parseStudents(text) {
  if (Array.isArray(text)) text = text.join(' ');
  const seen = new Set();
  String(text || '')
    .split(/[\s,;|\n\r\t]+/)
    .map((s) => s.trim().toUpperCase())
    .filter(Boolean)
    .forEach((s) => seen.add(s));
  return Array.from(seen);
}

export function buildGraph(subjects) {
  const n = subjects.length;
  const sets = subjects.map((s) => new Set(s.students));
  const adj = Array.from({ length: n }, () => []);
  const edges = [];
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      let common = 0;
      const [small, large] =
        sets[i].size <= sets[j].size ? [sets[i], sets[j]] : [sets[j], sets[i]];
      for (const st of small) if (large.has(st)) common++;
      if (common > 0) {
        adj[i].push(j);
        adj[j].push(i);
        edges.push({ a: i, b: j, common });
      }
    }
  }
  return { n, adj, edges };
}

// Greedy DSATUR heuristic: gives an upper bound and a fallback colouring.
export function dsatur(adj) {
  const n = adj.length;
  const colors = new Array(n).fill(-1);
  const neighColors = Array.from({ length: n }, () => new Set());
  for (let step = 0; step < n; step++) {
    let best = -1;
    for (let v = 0; v < n; v++) {
      if (colors[v] !== -1) continue;
      if (
        best === -1 ||
        neighColors[v].size > neighColors[best].size ||
        (neighColors[v].size === neighColors[best].size && adj[v].length > adj[best].length)
      ) {
        best = v;
      }
    }
    let c = 0;
    while (neighColors[best].has(c)) c++;
    colors[best] = c;
    for (const u of adj[best]) neighColors[u].add(c);
  }
  return colors;
}

// Greedy clique = lower bound on the chromatic number.
export function cliqueLowerBound(adj) {
  const n = adj.length;
  if (n === 0) return 0;
  const adjSet = adj.map((a) => new Set(a));
  const order = Array.from({ length: n }, (_, i) => i).sort((a, b) => adj[b].length - adj[a].length);
  let best = 1;
  for (const start of order) {
    const clique = [start];
    const candidates = order.filter((v) => v !== start && adjSet[start].has(v));
    for (const v of candidates) {
      if (clique.every((u) => adjSet[u].has(v))) clique.push(v);
    }
    if (clique.length > best) best = clique.length;
  }
  return best;
}

export function verifyColoring(adj, colors) {
  let conflicts = 0;
  for (let v = 0; v < adj.length; v++) {
    if (colors[v] < 0) conflicts++;
    for (const u of adj[v]) if (u > v && colors[u] === colors[v]) conflicts++;
  }
  return conflicts;
}

// Backtracking m-colouring: try k = lowerBound, lowerBound+1, ... until it succeeds.
export function colorGraph(adj, opts = {}) {
  const n = adj.length;
  const stepLimit = opts.stepLimit ?? 3_000_000;
  if (n === 0) {
    return { colors: [], k: 0, steps: 0, optimal: true, lowerBound: 0, greedyK: 0 };
  }

  const greedy = dsatur(adj);
  const greedyK = Math.max(...greedy) + 1;
  const lowerBound = cliqueLowerBound(adj);
  let steps = 0;
  let aborted = false;

  const tryK = (k) => {
    const colors = new Array(n).fill(-1);
    const cnt = Array.from({ length: n }, () => new Array(k).fill(0));

    const rec = (colored, maxUsed) => {
      if (colored === n) return true;
      if (++steps > stepLimit) {
        aborted = true;
        return false;
      }
      // choose the uncoloured vertex with fewest available colours (most constrained)
      const limit = Math.min(k - 1, maxUsed + 1); // symmetry breaking
      let best = -1;
      let bestAvail = Infinity;
      let bestDeg = -1;
      for (let v = 0; v < n; v++) {
        if (colors[v] !== -1) continue;
        let avail = 0;
        for (let c = 0; c <= limit; c++) if (cnt[v][c] === 0) avail++;
        if (avail === 0) return false; // dead end, backtrack
        if (avail < bestAvail || (avail === bestAvail && adj[v].length > bestDeg)) {
          best = v;
          bestAvail = avail;
          bestDeg = adj[v].length;
        }
      }
      for (let c = 0; c <= limit; c++) {
        if (cnt[best][c] !== 0) continue;
        colors[best] = c;
        for (const u of adj[best]) cnt[u][c]++;
        if (rec(colored + 1, Math.max(maxUsed, c))) return true;
        for (const u of adj[best]) cnt[u][c]--;
        colors[best] = -1;
        if (aborted) return false;
      }
      return false;
    };

    return rec(0, -1) ? colors : null;
  };

  for (let k = lowerBound; k < greedyK; k++) {
    const found = tryK(k);
    if (found) {
      return { colors: found, k, steps, optimal: true, lowerBound, greedyK };
    }
    if (aborted) {
      return { colors: greedy, k: greedyK, steps, optimal: false, lowerBound, greedyK };
    }
  }
  // every smaller k was refuted, so the greedy colouring is optimal
  return { colors: greedy, k: greedyK, steps, optimal: true, lowerBound, greedyK };
}

export const SLOT_TIMES = [
  '09:00 AM - 12:00 PM',
  '02:00 PM - 05:00 PM',
  '07:00 AM - 10:00 AM',
  '12:30 PM - 03:30 PM',
];

function pad(n) {
  return String(n).padStart(2, '0');
}
export function toISO(d) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
export function parseISO(s) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || '');
  if (!m) return null;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return Number.isNaN(d.getTime()) ? null : d;
}
export function formatDate(iso) {
  const d = parseISO(iso);
  if (!d) return iso;
  return d.toLocaleDateString('en-GB', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

// Map colour classes (slots) onto real calendar dates and time windows.
export function buildSchedule(subjects, colors, k, settings) {
  const per = Math.min(Math.max(parseInt(settings.slotsPerDay, 10) || 1, 1), 4);
  const skip = !!settings.skipWeekends;
  let d = parseISO(settings.startDate) || new Date();
  d = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const isOff = (x) => skip && (x.getDay() === 0 || x.getDay() === 6);
  while (isOff(d)) d.setDate(d.getDate() + 1);

  const days = Math.ceil(k / per);
  const dates = [];
  for (let i = 0; i < days; i++) {
    dates.push(toISO(d));
    d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1);
    while (isOff(d)) d.setDate(d.getDate() + 1);
  }

  const slots = [];
  for (let i = 0; i < k; i++) {
    slots.push({
      index: i,
      date: dates[Math.floor(i / per)],
      time: SLOT_TIMES[i % per],
      subjects: [],
    });
  }
  subjects.forEach((s, idx) => {
    const slot = slots[colors[idx]];
    if (slot) slot.subjects.push(idx);
  });
  return slots;
}
