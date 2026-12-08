import { buildChart } from '@/lib/dataChart';

export default function DataChart({ spec }: { spec: string }) {
  const c = buildChart(spec);
  const { xLabel, yLabel, rows, type, error } = c.spec;
  return (
    <span className="my-2 block max-w-md">
      {error ? (
        <span className="block rounded border border-red-200 bg-red-50 p-2 text-xs text-red-700">{error}</span>
      ) : (
        <>
          <svg viewBox={`0 0 ${c.width} ${c.height}`} role="img" aria-label={`${type} chart of ${yLabel} against ${xLabel}`} className="w-full rounded border bg-white">
            {c.yTicks.map((t, i) => (
              <g key={i}>
                <line x1={c.left} x2={c.right} y1={t.pos} y2={t.pos} stroke="#e7e5e4" />
                <text x={c.left - 4} y={t.pos + 3} fontSize="10" textAnchor="end" fill="#57534e">{t.text}</text>
              </g>
            ))}
            <line x1={c.left} x2={c.left} y1={c.top} y2={c.bottom} stroke="#78716c" />
            <line x1={c.left} x2={c.right} y1={c.zeroY ?? c.bottom} y2={c.zeroY ?? c.bottom} stroke="#78716c" />
            {c.bars.map((b, i) => <rect key={i} x={b.x} y={b.y} width={b.w} height={b.h} fill="#4f46e5" />)}
            {type === 'line' && c.points.length > 1 && (
              <polyline fill="none" stroke="#4f46e5" strokeWidth={2} points={c.points.map((p) => `${p.px.toFixed(1)},${p.py.toFixed(1)}`).join(' ')} />
            )}
            {type !== 'bar' && c.points.map((p, i) => <circle key={i} cx={p.px} cy={p.py} r={4} fill="#4f46e5" />)}
            {c.xTicks.map((t, i) => (
              <text key={i} x={t.pos} y={c.bottom + 14} fontSize="10" textAnchor="middle" fill="#57534e">{t.text}</text>
            ))}
            <text x={(c.left + c.right) / 2} y={c.height - 8} fontSize="11" textAnchor="middle" fill="#292524">{xLabel}</text>
            <text transform={`translate(12 ${(c.top + c.bottom) / 2}) rotate(-90)`} fontSize="11" textAnchor="middle" fill="#292524">{yLabel}</text>
          </svg>
          <span className="mt-2 table w-full border-collapse text-xs">
            <span className="table-row font-semibold">
              <span className="table-cell border-b px-2 py-1">{xLabel}</span>
              <span className="table-cell border-b px-2 py-1">{yLabel}</span>
            </span>
            {rows.map((r, i) => (
              <span key={i} className="table-row">
                <span className="table-cell border-b px-2 py-1">{r.label}</span>
                <span className="table-cell border-b px-2 py-1">{r.y}</span>
              </span>
            ))}
          </span>
        </>
      )}
    </span>
  );
}
