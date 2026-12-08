import { buildPlot, fmt } from '@/lib/graph';

export default function GraphView({ spec }: { spec: string }) {
  const p = buildPlot(spec);
  const left = p.tx(p.xmin);
  const right = p.tx(p.xmax);
  const top = p.ty(p.ymax);
  const bottom = p.ty(p.ymin);
  const names = p.lines.map((l) => l.label).join(', ');
  return (
    <span className="my-2 block max-w-md">
      <svg viewBox={`0 0 ${p.width} ${p.height}`} role="img" aria-label={`Graph of ${names || 'nothing yet'}`} className="w-full rounded border bg-white">
        <defs>
          <clipPath id="graph-clip"><rect x={left} y={top} width={right - left} height={bottom - top} /></clipPath>
        </defs>
        <rect x={left} y={top} width={right - left} height={bottom - top} fill="none" stroke="#d6d3d1" />
        {p.xAxisY !== null && <line x1={left} x2={right} y1={p.xAxisY} y2={p.xAxisY} stroke="#78716c" strokeWidth={1} />}
        {p.yAxisX !== null && <line x1={p.yAxisX} x2={p.yAxisX} y1={top} y2={bottom} stroke="#78716c" strokeWidth={1} />}
        {p.lines.map((l) => l.segments.map((d, i) => (
          <path key={l.label + i} d={d} fill="none" stroke={l.color} strokeWidth={2} clipPath="url(#graph-clip)" />
        )))}
        <g fontSize="10" fill="#57534e">
          <text x={left} y={bottom + 14} textAnchor="middle">{fmt(p.xmin)}</text>
          <text x={right} y={bottom + 14} textAnchor="middle">{fmt(p.xmax)}</text>
          <text x={left - 4} y={bottom} textAnchor="end">{fmt(p.ymin)}</text>
          <text x={left - 4} y={top + 8} textAnchor="end">{fmt(p.ymax)}</text>
        </g>
      </svg>
      <span className="mt-1 flex flex-wrap gap-3 text-xs">
        {p.lines.map((l) => (
          <span key={l.label} className="flex items-center gap-1"><span className="inline-block h-2 w-4 rounded" style={{ background: l.color }} />{l.label}</span>
        ))}
      </span>
      {p.errors.map((e) => <span key={e} className="block text-xs text-red-600">{e}</span>)}
      {p.lines.length === 0 && p.errors.length === 0 && <span className="block text-xs text-stone-500">Type an equation to see its graph.</span>}
    </span>
  );
}
