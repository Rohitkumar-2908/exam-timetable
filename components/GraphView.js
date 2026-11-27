'use client';
import { useMemo } from 'react';
import { buildGraph } from '@/lib/scheduler';

export const PALETTE = [
  '#bbf7d0', '#fde68a', '#bfdbfe', '#fbcfe8', '#ddd6fe', '#fed7aa',
  '#a7f3d0', '#fecaca', '#c7d2fe', '#fef08a', '#99f6e4', '#e9d5a1',
];
export const slotColor = (i) => PALETTE[i % PALETTE.length];

export default function GraphView({ subjects, colors }) {
  const { edges } = useMemo(() => buildGraph(subjects), [subjects]);
  const n = subjects.length;
  const W = 640;
  const H = 520;
  const cx = W / 2;
  const cy = H / 2;
  const r = Math.min(W, H) / 2 - 56;
  const nodeR = n > 30 ? 16 : n > 18 ? 20 : 25;

  const pos = subjects.map((_, i) => {
    const a = (2 * Math.PI * i) / Math.max(n, 1) - Math.PI / 2;
    return { x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) };
  });

  const maxColor = colors.length ? Math.max(...colors) : -1;

  return (
    <div>
      <div className="graph-box">
        <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label="Subject conflict graph">
          {edges.map((e, i) => (
            <line
              key={i}
              x1={pos[e.a].x}
              y1={pos[e.a].y}
              x2={pos[e.b].x}
              y2={pos[e.b].y}
              stroke="#86efac"
              strokeWidth="1.5"
              opacity="0.8"
            />
          ))}
          {subjects.map((s, i) => (
            <g key={s.id || i}>
              <title>{`${s.code} - ${s.name} (Slot ${colors[i] + 1})`}</title>
              <circle
                cx={pos[i].x}
                cy={pos[i].y}
                r={nodeR}
                fill={slotColor(colors[i])}
                stroke="#16a34a"
                strokeWidth="2"
              />
              <text
                x={pos[i].x}
                y={pos[i].y + 4}
                textAnchor="middle"
                fontSize={n > 30 ? 8 : 10}
                fontWeight="700"
                fill="#1f3a2b"
              >
                {s.code.length > 7 ? s.code.slice(0, 7) : s.code}
              </text>
            </g>
          ))}
        </svg>
      </div>
      <div className="legend">
        {Array.from({ length: maxColor + 1 }, (_, i) => (
          <span key={i}>
            <i style={{ background: slotColor(i) }} /> Slot {i + 1}
          </span>
        ))}
      </div>
    </div>
  );
}
