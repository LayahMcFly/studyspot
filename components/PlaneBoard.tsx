'use client';

import { useEffect, useId, useState } from 'react';
import { parsePlaneSpec } from '@/lib/plane';

const COLOR = '#4f46e5';
const FN_COLORS = ['#dc2626', '#059669', '#d97706', '#7c3aed'];

export default function PlaneBoard({ spec }: { spec: string }) {
  const rawId = useId();
  const boxId = 'jxg-' + rawId.replace(/[^a-zA-Z0-9]/g, '');
  const [failed, setFailed] = useState(false);
  const plane = parsePlaneSpec(spec);
  const ratio = Math.min(2, Math.max(0.5, (plane.xmax - plane.xmin) / (plane.ymax - plane.ymin)));

  useEffect(() => {
    let cancelled = false;
    let cleanup = () => {};
    (async () => {
      try {
        const mod: any = await import('jsxgraph');
        const JXG = mod.default ?? mod;
        if (cancelled) return;
        const p = parsePlaneSpec(spec);
        const board = JXG.JSXGraph.initBoard(boxId, {
          boundingbox: [p.xmin, p.ymax, p.xmax, p.ymin],
          axis: true,
          grid: true,
          showNavigation: false,
          showInfobox: false,
          pan: { enabled: false },
          zoom: { enabled: false },
        });
        cleanup = () => {
          try { JXG.JSXGraph.freeBoard(board); } catch { /* already removed */ }
        };
        p.fns.forEach((f, i) => {
          if (!f.fn) return;
          const fn = f.fn;
          board.create('functiongraph', [(x: number) => fn(x)], { strokeColor: FN_COLORS[i % FN_COLORS.length], strokeWidth: 2, fixed: true });
        });
        const pts = p.points.map((pt) => board.create('point', [pt.x, pt.y], { name: pt.name, fixed: true, size: 3, strokeColor: COLOR, fillColor: COLOR }));
        if (p.mode === 'line') {
          for (let i = 0; i + 1 < pts.length; i++) {
            board.create('segment', [pts[i], pts[i + 1]], { fixed: true, strokeColor: COLOR, strokeWidth: 2, withLabel: false });
          }
        }
        if (p.mode === 'polygon' && pts.length >= 3) {
          board.create('polygon', pts, {
            fillColor: COLOR,
            fillOpacity: 0.12,
            withLabel: false,
            hasInnerPoints: false,
            borders: { strokeColor: COLOR, strokeWidth: 2, fixed: true, withLabel: false },
          });
        }
        if (cancelled) cleanup();
      } catch {
        if (!cancelled) setFailed(true);
      }
    })();
    return () => {
      cancelled = true;
      cleanup();
    };
  }, [spec, boxId]);

  return (
    <span className="my-2 block max-w-md">
      <span id={boxId} className="block w-full rounded border bg-white" style={{ aspectRatio: String(ratio), position: 'relative' }} />
      {failed && <span className="block text-xs text-red-600">The graph could not load. The points are listed below.</span>}
      {plane.points.length > 0 && (
        <span className="mt-1 block text-xs text-stone-600">
          Points: {plane.points.map((pt) => `${pt.name} (${pt.x}, ${pt.y})`).join(', ')}
        </span>
      )}
      {plane.fns.map((f) => (
        <span key={f.label} className={`block text-xs ${f.error ? 'text-red-600' : 'text-stone-600'}`}>
          {f.error ? `${f.label}: ${f.error}` : f.label}
        </span>
      ))}
    </span>
  );
}
