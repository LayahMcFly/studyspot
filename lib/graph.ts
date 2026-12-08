export type Fn = (x: number) => number;

type Tok = { t: 'num'; v: number } | { t: 'id'; v: string } | { t: 'op'; v: string };

const FUNCS: Record<string, (a: number) => number> = {
  sin: Math.sin, cos: Math.cos, tan: Math.tan,
  asin: Math.asin, acos: Math.acos, atan: Math.atan,
  sqrt: Math.sqrt, abs: Math.abs, ln: Math.log, log: Math.log10,
  exp: Math.exp, floor: Math.floor, ceil: Math.ceil,
};
const CONSTS: Record<string, number> = { pi: Math.PI, e: Math.E };

const MAX_LEN = 200;

function tokenize(src: string): Tok[] {
  const out: Tok[] = [];
  let i = 0;
  while (i < src.length) {
    const c = src[i];
    if (c === ' ' || c === '\t') { i++; continue; }
    const num = /^(\d+\.?\d*|\.\d+)/.exec(src.slice(i));
    if (num) { out.push({ t: 'num', v: parseFloat(num[0]) }); i += num[0].length; continue; }
    const id = /^[a-zA-Z\u03c0]+/.exec(src.slice(i));
    if (id) { out.push({ t: 'id', v: id[0].toLowerCase() }); i += id[0].length; continue; }
    if ('+-*/^()'.includes(c)) { out.push({ t: 'op', v: c }); i++; continue; }
    throw new Error('Unexpected character "' + c + '"');
  }
  return out;
}

export function compile(input: string): Fn {
  let s = input.trim();
  if (s.length === 0) throw new Error('Type an equation, like y = x^2');
  if (s.length > MAX_LEN) throw new Error('That equation is too long');
  s = s.replace(/^(y|f\(x\))\s*=\s*/i, '');
  const toks = tokenize(s);
  let pos = 0;
  let depth = 0;

  const peek = () => toks[pos];
  const isOp = (v: string) => { const k = toks[pos]; return !!k && k.t === 'op' && k.v === v; };

  function expr(): Fn {
    let left = term();
    while (isOp('+') || isOp('-')) {
      const op = (toks[pos++] as { v: string }).v;
      const l = left; const r = term();
      left = op === '+' ? (x) => l(x) + r(x) : (x) => l(x) - r(x);
    }
    return left;
  }

  function startsFactor(): boolean {
    const k = peek();
    if (!k) return false;
    return k.t === 'num' || k.t === 'id' || (k.t === 'op' && k.v === '(');
  }

  function term(): Fn {
    let left = unary();
    for (;;) {
      if (isOp('*') || isOp('/')) {
        const op = (toks[pos++] as { v: string }).v;
        const l = left; const r = unary();
        left = op === '*' ? (x) => l(x) * r(x) : (x) => l(x) / r(x);
      } else if (startsFactor()) {
        const l = left; const r = unary();
        left = (x) => l(x) * r(x);
      } else break;
    }
    return left;
  }

  function unary(): Fn {
    if (isOp('-')) { pos++; const f = unary(); return (x) => -f(x); }
    if (isOp('+')) { pos++; return unary(); }
    return power();
  }

  function power(): Fn {
    const base = atom();
    if (isOp('^')) {
      pos++;
      const exp = unary();
      return (x) => Math.pow(base(x), exp(x));
    }
    return base;
  }

  function atom(): Fn {
    const k = toks[pos];
    if (!k) throw new Error('The equation ends too soon');
    if (k.t === 'num') { pos++; const v = k.v; return () => v; }
    if (k.t === 'id') {
      pos++;
      const name = k.v === '\u03c0' ? 'pi' : k.v;
      if (name === 'x') return (x) => x;
      if (name in CONSTS) { const v = CONSTS[name]; return () => v; }
      if (name in FUNCS) {
        if (!isOp('(')) throw new Error(name + ' needs brackets, like ' + name + '(x)');
        pos++;
        if (++depth > 30) throw new Error('Too many brackets');
        const inner = expr();
        if (!isOp(')')) throw new Error('Missing )');
        pos++; depth--;
        const fn = FUNCS[name];
        return (x) => fn(inner(x));
      }
      throw new Error('Unknown name "' + k.v + '". Use x, pi, e, or a function like sin(x)');
    }
    if (k.v === '(') {
      pos++;
      if (++depth > 30) throw new Error('Too many brackets');
      const inner = expr();
      if (!isOp(')')) throw new Error('Missing )');
      pos++; depth--;
      return inner;
    }
    throw new Error('Unexpected "' + k.v + '"');
  }

  const f = expr();
  if (pos < toks.length) throw new Error('Could not read the equation near "' + String((toks[pos] as { v: string | number }).v) + '"');
  return f;
}

export interface GraphLine { label: string; fn: Fn | null; error: string | null }
export interface GraphSpec { lines: GraphLine[]; xmin: number; xmax: number }

export function parseGraphSpec(spec: string): GraphSpec {
  let xmin = -10;
  let xmax = 10;
  let body = spec;
  const bar = spec.lastIndexOf('|');
  if (bar >= 0) {
    body = spec.slice(0, bar);
    const parts = spec.slice(bar + 1).split(',').map((p) => parseFloat(p));
    if (parts.length === 2 && isFinite(parts[0]) && isFinite(parts[1]) && parts[0] < parts[1] && parts[1] - parts[0] <= 2000) {
      xmin = parts[0]; xmax = parts[1];
    }
  }
  const pieces = body.split(';').map((p) => p.trim()).filter(Boolean).slice(0, 4);
  const lines = pieces.map((label) => {
    try { return { label, fn: compile(label), error: null }; }
    catch (e) { return { label, fn: null, error: e instanceof Error ? e.message : 'Could not read this equation' }; }
  });
  return { lines, xmin, xmax };
}

export interface PlotLine { label: string; segments: string[]; color: string }
export interface Plot {
  width: number; height: number; ymin: number; ymax: number; xmin: number; xmax: number;
  xAxisY: number | null; yAxisX: number | null; lines: PlotLine[]; errors: string[];
  tx: (x: number) => number; ty: (y: number) => number;
}

const COLORS = ['#4f46e5', '#dc2626', '#059669', '#d97706'];
const W = 400;
const H = 300;
const PAD = 30;
const SAMPLES = 400;

export function buildPlot(specText: string): Plot {
  const spec = parseGraphSpec(specText);
  const { xmin, xmax } = spec;
  const errors = spec.lines.filter((l) => l.error).map((l) => l.label + ': ' + l.error);
  const good = spec.lines.filter((l) => l.fn);
  const all: number[] = [];
  const sampled = good.map((l) => {
    const ys: number[] = [];
    for (let i = 0; i <= SAMPLES; i++) {
      const x = xmin + ((xmax - xmin) * i) / SAMPLES;
      let y = NaN;
      try { y = (l.fn as Fn)(x); } catch { y = NaN; }
      ys.push(y);
      if (isFinite(y) && Math.abs(y) < 1e9) all.push(y);
    }
    return ys;
  });
  let ymin = -10;
  let ymax = 10;
  if (all.length > 1) {
    all.sort((a, b) => a - b);
    const lo = all[Math.floor(all.length * 0.03)];
    const hi = all[Math.min(all.length - 1, Math.ceil(all.length * 0.97) - 1)];
    ymin = lo; ymax = hi;
    if (ymax - ymin < 1e-9) { ymin -= 1; ymax += 1; }
    const pad = (ymax - ymin) * 0.1;
    ymin -= pad; ymax += pad;
  }
  const tx = (x: number) => PAD + ((x - xmin) / (xmax - xmin)) * (W - 2 * PAD);
  const ty = (y: number) => H - PAD - ((y - ymin) / (ymax - ymin)) * (H - 2 * PAD);
  const range = ymax - ymin;
  const lines: PlotLine[] = good.map((l, idx) => {
    const segments: string[] = [];
    let cur = '';
    sampled[idx].forEach((y, i) => {
      const x = xmin + ((xmax - xmin) * i) / SAMPLES;
      const ok = isFinite(y) && y > ymin - range && y < ymax + range;
      if (!ok) { if (cur) segments.push(cur); cur = ''; return; }
      const px = tx(x).toFixed(1);
      const py = Math.max(-2000, Math.min(2000, ty(y))).toFixed(1);
      cur += (cur ? ' L ' : 'M ') + px + ' ' + py;
    });
    if (cur) segments.push(cur);
    return { label: l.label, segments, color: COLORS[idx % COLORS.length] };
  });
  return {
    width: W, height: H, ymin, ymax, xmin, xmax,
    xAxisY: ymin <= 0 && ymax >= 0 ? ty(0) : null,
    yAxisX: xmin <= 0 && xmax >= 0 ? tx(0) : null,
    lines, errors, tx, ty,
  };
}

export function fmt(n: number): string {
  if (Math.abs(n) >= 1000 || (Math.abs(n) < 0.01 && n !== 0)) return n.toExponential(1);
  return String(Math.round(n * 100) / 100);
}
