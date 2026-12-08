import { fmt } from '@/lib/graph';

export type ChartType = 'scatter' | 'line' | 'bar';
export interface DataRow { label: string; x: number | null; y: number }
export interface DataSpec { type: ChartType; xLabel: string; yLabel: string; rows: DataRow[]; error: string | null }
export interface Tick { pos: number; text: string }
export interface Bar { x: number; y: number; w: number; h: number; label: string }
export interface Pt { px: number; py: number }
export interface Chart {
  width: number; height: number; spec: DataSpec;
  points: Pt[]; bars: Bar[]; xTicks: Tick[]; yTicks: Tick[];
  left: number; right: number; top: number; bottom: number; zeroY: number | null;
}

const TYPES = ['scatter', 'line', 'bar'];
const MAX_ROWS = 50;
const W = 400;
const H = 300;
const L = 46;
const R = 14;
const T = 14;
const B = 52;

export function parseDataSpec(spec: string): DataSpec {
  const parts = spec.split('|');
  const t = (parts[0] ?? '').trim();
  const type = (TYPES.includes(t) ? t : 'scatter') as ChartType;
  const xLabel = (parts[1] ?? 'x').trim().slice(0, 40) || 'x';
  const yLabel = (parts[2] ?? 'y').trim().slice(0, 40) || 'y';
  const rows: DataRow[] = [];
  let error: string | null = null;
  for (const raw of (parts[3] ?? '').split(';').slice(0, MAX_ROWS)) {
    const piece = raw.trim();
    if (!piece) continue;
    const comma = piece.lastIndexOf(',');
    if (comma < 0) { error = 'Each row needs an x value and a y value.'; continue; }
    const label = piece.slice(0, comma).trim();
    const y = parseFloat(piece.slice(comma + 1));
    if (!isFinite(y)) { error = 'Every y value must be a number.'; continue; }
    const xn = label !== '' && isFinite(Number(label)) ? Number(label) : null;
    rows.push({ label, x: xn, y });
  }
  if (!error && type !== 'bar' && rows.some((r) => r.x === null)) {
    error = 'Scatter and line charts need numbers in the first column. Use a bar chart for words.';
  }
  if (!error && rows.length === 0) error = 'Add at least one row of numbers.';
  return { type, xLabel, yLabel, rows, error };
}

export function buildChart(specText: string): Chart {
  const spec = parseDataSpec(specText);
  const chart: Chart = {
    width: W, height: H, spec, points: [], bars: [], xTicks: [], yTicks: [],
    left: L, right: W - R, top: T, bottom: H - B, zeroY: null,
  };
  if (spec.error || spec.rows.length === 0) return chart;
  const ys = spec.rows.map((r) => r.y);
  let ymin = Math.min(...ys);
  let ymax = Math.max(...ys);
  const isBar = spec.type === 'bar';
  if (isBar) { ymin = Math.min(0, ymin); ymax = Math.max(0, ymax); }
  if (ymax - ymin < 1e-9) { ymin -= 1; ymax += 1; }
  const tickMinY = ymin;
  const tickMaxY = ymax;
  const pad = (ymax - ymin) * 0.08;
  ymax += pad;
  if (!isBar || ymin < 0) ymin -= pad;
  const ty = (y: number) => H - B - ((y - ymin) / (ymax - ymin)) * (H - T - B);
  for (let i = 0; i <= 4; i++) {
    const v = tickMinY + ((tickMaxY - tickMinY) * i) / 4;
    chart.yTicks.push({ pos: ty(v), text: fmt(v) });
  }
  chart.zeroY = ymin <= 0 && ymax >= 0 ? ty(0) : null;
  if (isBar) {
    const n = spec.rows.length;
    const slot = (W - L - R) / n;
    const bw = slot * 0.7;
    spec.rows.forEach((r, i) => {
      const y0 = ty(0);
      const y1 = ty(r.y);
      chart.bars.push({ x: L + slot * i + (slot - bw) / 2, y: Math.min(y0, y1), w: bw, h: Math.abs(y1 - y0), label: r.label });
      chart.xTicks.push({ pos: L + slot * (i + 0.5), text: r.label.slice(0, 8) });
    });
    return chart;
  }
  const sorted = [...spec.rows].sort((a, b) => (a.x as number) - (b.x as number));
  const xs = sorted.map((r) => r.x as number);
  let xmin = xs[0];
  let xmax = xs[xs.length - 1];
  if (xmax - xmin < 1e-9) { xmin -= 1; xmax += 1; }
  const tickMinX = xmin;
  const tickMaxX = xmax;
  const xpad = (xmax - xmin) * 0.05;
  xmin -= xpad; xmax += xpad;
  const tx = (x: number) => L + ((x - xmin) / (xmax - xmin)) * (W - L - R);
  chart.points = sorted.map((r) => ({ px: tx(r.x as number), py: ty(r.y) }));
  for (let i = 0; i <= 4; i++) {
    const v = tickMinX + ((tickMaxX - tickMinX) * i) / 4;
    chart.xTicks.push({ pos: tx(v), text: fmt(v) });
  }
  return chart;
}
