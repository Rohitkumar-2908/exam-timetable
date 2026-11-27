// Sample data: 10 subjects with overlapping student groups.
const range = (prefix, from, to) => {
  const out = [];
  for (let i = from; i <= to; i++) out.push(`${prefix}${String(i).padStart(3, '0')}`);
  return out;
};

export function sampleSubjects() {
  return [
    { code: 'CS101', name: 'Programming Fundamentals', students: range('R', 1, 30) },
    { code: 'MA101', name: 'Engineering Mathematics', students: range('R', 20, 50) },
    { code: 'PH101', name: 'Engineering Physics', students: range('R', 45, 70) },
    { code: 'CS201', name: 'Data Structures', students: range('R', 1, 15).concat(range('R', 71, 85)) },
    { code: 'CS202', name: 'Discrete Mathematics', students: range('R', 10, 25).concat(range('R', 86, 95)) },
    { code: 'EC101', name: 'Basic Electronics', students: range('R', 60, 80) },
    { code: 'EN101', name: 'Technical English', students: range('R', 96, 120) },
    { code: 'CS301', name: 'Database Systems', students: range('R', 71, 85).concat(range('R', 121, 130)) },
    { code: 'CS302', name: 'Operating Systems', students: range('R', 121, 140) },
    { code: 'ME101', name: 'Engineering Graphics', students: range('R', 100, 118) },
  ].map((s, i) => ({ id: `s${i + 1}`, ...s }));
}
