export const metadata = { title: 'How It Works - ExamPlanner' };

export default function AlgorithmPage() {
  return (
    <>
      <div className="page-head">
        <h1>How It Works</h1>
        <p>Exam scheduling modelled as a graph coloring problem.</p>
      </div>

      <div className="grid cols-2">
        <div className="card" style={{ marginTop: 0 }}>
          <h2>The model</h2>
          <ul style={{ paddingLeft: 18, margin: 0 }}>
            <li><b>Vertex</b>: one subject.</li>
            <li><b>Edge</b>: two subjects share at least one student, so they cannot be in the same slot.</li>
            <li><b>Color</b>: an exam slot. A proper coloring means a clash-free timetable.</li>
            <li><b>Chromatic number</b>: the smallest number of colors, which is the minimum number of slots.</li>
          </ul>
        </div>
        <div className="card" style={{ marginTop: 0 }}>
          <h2>Algorithm steps</h2>
          <ol className="steps">
            <li><div>Build the conflict graph from student enrolments.</div></li>
            <li><div>Find a lower bound with a greedy clique, and an upper bound with the DSATUR heuristic.</div></li>
            <li><div>For k from the lower bound upward, try to color the graph with k colors using backtracking.</div></li>
            <li><div>The first k that succeeds is the minimum number of slots. All smaller values were proven impossible.</div></li>
            <li><div>Map slots to dates and times, then verify there are zero conflicts.</div></li>
          </ol>
        </div>
      </div>

      <div className="card">
        <h2>Backtracking with pruning</h2>
        <p className="muted">
          At each step the most constrained subject (fewest legal slots) is chosen next. If any subject has
          no legal slot left, the search backs up immediately. Colors are introduced in order to avoid
          exploring equivalent permutations (symmetry breaking).
        </p>
        <pre className="code">{`function colorWithK(k):
    choose uncolored vertex v with fewest available colors
    if some vertex has 0 available colors: return false   // prune
    for each color c in 0 .. min(k-1, maxUsed+1):
        if no neighbour of v has color c:
            assign v = c
            if colorWithK(k) succeeds: return true
            undo v
    return false

for k = lowerBound .. upperBound-1:
    if colorWithK(k): return k            // minimum slots`}</pre>
        <p className="muted small" style={{ marginTop: 12, marginBottom: 0 }}>
          Graph coloring is NP-hard, so a step limit (3 million) guards very large inputs. If it is reached,
          the app returns the best DSATUR coloring and labels it as a heuristic result.
        </p>
      </div>

      <div className="card">
        <h2>Security features</h2>
        <ul style={{ paddingLeft: 18, margin: 0 }}>
          <li>Signed JWT session stored in an HttpOnly, SameSite=Strict, Secure cookie.</li>
          <li>Every page and API route is protected by middleware; unauthenticated users go to login.</li>
          <li>Constant-time credential comparison and rate limiting of failed logins.</li>
          <li>Security headers: Content-Security-Policy, HSTS, X-Frame-Options, nosniff and more.</li>
          <li>Input validation and same-origin checks on the login API.</li>
        </ul>
      </div>
    </>
  );
}
