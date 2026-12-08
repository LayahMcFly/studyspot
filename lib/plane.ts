import { compile, type Fn } from '@/lib/graph';

export type PlaneMode = 'none' | 'line' | 'polygon';
export interface PlanePoint { x: number; y: number; name: string }
export interface PlaneFn { label: string; fn: Fn | null; error: string | null }
export interface PlaneSpec {
  xmin: number; xmax: number; ymin: number; ymax: number;
  mode: PlaneMode; points: PlanePoint[]; fns: PlaneFn[];
}

const MAX_POINTS = 30;

function pointName(i: number): string {
  const letter = String.fromCharCode(65 + (i % 26));
  const n = Math.floor(i / 26);
  return n === 0 ? letter : letter + n;
}

export function parsePlaneSpec(spec: string): PlaneSpec {
  const parts = spec.split('|');
  let [xmin, xmax, ymin, ymax] = [-10, 10, -10, 10];
  const r = (parts[0] ?? '').split(',').map((s) => parseFloat(s));
  if (r.length === 4 && r.every((n) => isFinite(n)) && r[0] < r[1] && r[2] < r[3] && r[1] - r[0] <= 10000 && r[3] - r[2] <= 10000) {
    [xmin, xmax, ymin, ymax] = r;
  }
  const m = (parts[1] ?? '').trim();
  const mode: PlaneMode = m === 'line' || m === 'polygon' ? m : 'none';
  const points: PlanePoint[] = [];
  for (const raw of (parts[2] ?? '').split(';')) {
    if (points.length >= MAX_POINTS) break;
    const bits = raw.split(',');
    if (bits.length !== 2) continue;
    const x = parseFloat(bits[0]);
    const y = parseFloat(bits[1]);
    if (isFinite(x) && isFinite(y)) points.push({ x, y, name: pointName(points.length) });
  }
  const fns: PlaneFn[] = (parts[3] ?? '').split(';').map((s) => s.trim()).filter(Boolean).slice(0, 4).map((label) => {
    try { return { label, fn: compile(label), error: null }; }
    catch (e) { return { label, fn: null, error: e instanceof Error ? e.message : 'Could not read this equation' }; }
  });
  return { xmin, xmax, ymin, ymax, mode, points, fns };
}
