import './globals.css';

export const metadata = {
  title: 'ExamPlanner - Exam Timetable Generator',
  description:
    'Automated conflict-free exam timetable generation using graph coloring with backtracking.',
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#16a34a',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
