'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import { supabase } from '@/lib/supabase/client';
import MathText from '@/components/MathText';
import GraphView from '@/components/GraphView';
import DataChart from '@/components/DataChart';
import PlaneBoard from '@/components/PlaneBoard';
import PeriodicTable from '@/components/PeriodicTable';
import ElementCard from '@/components/ElementCard';
import { useToast } from '@/components/Toast';

const SUBJECTS = ['math', 'science', 'english', 'history', 'cs', 'languages', 'other'];

const SNIPPETS: { label: string; text: string; cursorBack: number }[] = [
  { label: 'x\u00b2', text: '$x^2$', cursorBack: 0 },
  { label: 'Fraction', text: '$\\frac{a}{b}$', cursorBack: 0 },
  { label: '\u221a', text: '$\\sqrt{x}$', cursorBack: 0 },
  { label: '\u03c0', text: '$\\pi$', cursorBack: 0 },
  { label: '\u03a3 Sum', text: '$\\sum_{i=1}^{n} i$', cursorBack: 0 },
  { label: '\u222b Integral', text: '$\\int_{0}^{1} x\\,dx$', cursorBack: 0 },
  { label: 'H\u2082O', text: '$\\mathrm{H_2O}$', cursorBack: 0 },
  { label: 'Reaction', text: '$\\mathrm{2H_2 + O_2 \\rightarrow 2H_2O}$', cursorBack: 0 },
  { label: 'Big equation', text: '$$ $$', cursorBack: 3 },
];

const EXAMPLES: { label: string; expr: string; xmin: string; xmax: string }[] = [
  { label: 'Line', expr: 'y = 2x + 1', xmin: '-5', xmax: '5' },
  { label: 'Parabola', expr: 'y = x^2 - 4', xmin: '-5', xmax: '5' },
  { label: 'Cubic', expr: 'y = x^3 - 3x', xmin: '-3', xmax: '3' },
  { label: 'Sine and cosine', expr: 'y = sin(x); y = cos(x)', xmin: '-6.3', xmax: '6.3' },
  { label: 'Absolute value', expr: 'y = abs(x)', xmin: '-5', xmax: '5' },
  { label: 'Square root', expr: 'y = sqrt(x)', xmin: '0', xmax: '16' },
  { label: 'Exponential', expr: 'y = e^x', xmin: '-3', xmax: '3' },
  { label: 'Reciprocal', expr: 'y = 1/x', xmin: '-5', xmax: '5' },
  { label: 'Logarithm', expr: 'y = ln(x)', xmin: '0.1', xmax: '10' },
];

type Row = { x: string; y: string };

const DATA_EXAMPLES: { label: string; type: string; xLabel: string; yLabel: string; rows: [string, string][] }[] = [
  { label: 'Distance over time', type: 'line', xLabel: 'Time (s)', yLabel: 'Distance (m)', rows: [['0', '0'], ['1', '3'], ['2', '6'], ['3', '9'], ['4', '12']] },
  { label: 'Test scores', type: 'scatter', xLabel: 'Hours studied', yLabel: 'Score', rows: [['1', '55'], ['2', '62'], ['3', '70'], ['4', '78'], ['5', '85'], ['6', '88']] },
  { label: 'Plant growth', type: 'bar', xLabel: 'Week', yLabel: 'Height (cm)', rows: [['Week 1', '2'], ['Week 2', '5'], ['Week 3', '9'], ['Week 4', '14']] },
  { label: 'Temperature', type: 'line', xLabel: 'Hour', yLabel: 'Temperature (C)', rows: [['6', '12'], ['9', '16'], ['12', '21'], ['15', '24'], ['18', '19'], ['21', '14']] },
  { label: 'Favorite subjects', type: 'bar', xLabel: 'Subject', yLabel: 'Votes', rows: [['Math', '8'], ['Science', '12'], ['English', '6'], ['History', '4']] },
];

const PLANE_EXAMPLES: { label: string; range: [string, string, string, string]; mode: string; pts: [string, string][]; fns: string }[] = [
  { label: 'Four quadrants', range: ['-5', '5', '-5', '5'], mode: 'none', pts: [['3', '2'], ['-2', '4'], ['-3', '-3'], ['2', '-4']], fns: '' },
  { label: 'Triangle', range: ['-1', '5', '-1', '4'], mode: 'polygon', pts: [['0', '0'], ['4', '0'], ['2', '3']], fns: '' },
  { label: 'Rectangle', range: ['0', '6', '0', '5'], mode: 'polygon', pts: [['1', '1'], ['5', '1'], ['5', '4'], ['1', '4']], fns: '' },
  { label: 'Line through points', range: ['-4', '4', '-4', '6'], mode: 'line', pts: [['-2', '-1'], ['0', '1'], ['2', '3']], fns: '' },
  { label: 'Parabola with points', range: ['-4', '4', '-2', '10'], mode: 'none', pts: [['-2', '4'], ['0', '0'], ['2', '4']], fns: 'y = x^2' },
];

const clean = (s: string) => s.replace(/[|;,\][\n]/g, '').trim();
const cleanFns = (s: string) => s.replace(/[|\][\n]/g, '').trim();

export default function NewPost() {
  const router = useRouter();
  const toast = useToast();
  const [msg, setMsg] = useState('');
  const [subject, setSubject] = useState('math');
  const [body, setBody] = useState('');
  const [eqTools, setEqTools] = useState(false);
  const [graphTool, setGraphTool] = useState(false);
  const [dataTool, setDataTool] = useState(false);
  const [planeTool, setPlaneTool] = useState(false);
  const [tableTool, setTableTool] = useState(false);
  const [expr, setExpr] = useState('y = x^2');
  const [xmin, setXmin] = useState('-5');
  const [xmax, setXmax] = useState('5');
  const [chartType, setChartType] = useState('line');
  const [xLabel, setXLabel] = useState('Time (s)');
  const [yLabel, setYLabel] = useState('Distance (m)');
  const [rows, setRows] = useState<Row[]>([{ x: '0', y: '0' }, { x: '1', y: '3' }, { x: '2', y: '6' }]);
  const [range, setRange] = useState({ xmin: '-5', xmax: '5', ymin: '-5', ymax: '5' });
  const [planeMode, setPlaneMode] = useState('none');
  const [planePts, setPlanePts] = useState<Row[]>([{ x: '2', y: '3' }, { x: '-3', y: '1' }]);
  const [planeFns, setPlaneFns] = useState('');
  const [picked, setPicked] = useState('');
  const bodyRef = useRef<HTMLTextAreaElement>(null);

  const showTools = subject === 'math' || subject === 'science';
  const isScience = subject === 'science';
  const anyTool = showTools && (eqTools || graphTool || dataTool || planeTool || (isScience && tableTool));
  const graphSpec = `${expr.replace(/[\]\n]/g, '')}|${xmin},${xmax}`;
  const dataSpec = `${chartType}|${clean(xLabel)}|${clean(yLabel)}|${rows
    .filter((r) => r.x.trim() !== '' && r.y.trim() !== '')
    .map((r) => `${clean(r.x)},${clean(r.y)}`)
    .join(';')}`;
  const planeSpec = `${[range.xmin, range.xmax, range.ymin, range.ymax].map(clean).join(',')}|${planeMode}|${planePts
    .filter((r) => r.x.trim() !== '' && r.y.trim() !== '')
    .map((r) => `${clean(r.x)},${clean(r.y)}`)
    .join(';')}|${cleanFns(planeFns)}`;

  function setCell(i: number, key: 'x' | 'y', value: string) {
    setRows(rows.map((r, j) => (j === i ? { ...r, [key]: value } : r)));
  }

  function setPlaneCell(i: number, key: 'x' | 'y', value: string) {
    setPlanePts(planePts.map((r, j) => (j === i ? { ...r, [key]: value } : r)));
  }

  function insert(text: string, cursorBack = 0) {
    const el = bodyRef.current;
    const start = el?.selectionStart ?? body.length;
    const end = el?.selectionEnd ?? body.length;
    setBody(body.slice(0, start) + text + body.slice(end));
    const pos = start + text.length - cursorBack;
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(pos, pos);
    });
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const { data } = await supabase.auth.getUser();
    if (!data.user) return setMsg('Please log in first.');
    const { data: created, error } = await supabase.from('posts').insert({
      author_id: data.user.id,
      type: String(f.get('type')),
      subject: String(f.get('subject')),
      title: String(f.get('title')),
      body: String(f.get('body')),
      visibility: String(f.get('visibility')),
    }).select('id').single();
    if (error) return setMsg(error.message);
    toast('Post published!');
    setMsg('Posted! Opening your post...');
    router.push(created?.id ? `/post/${created.id}` : '/feed');
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <Link href="/feed" className="text-sm text-indigo-600 underline">&larr; Back to feed</Link>
      <h1 className="text-2xl font-bold">New post</h1>
      <select name="type" aria-label="Type" className="rounded border p-2">
        <option value="note">Note</option>
        <option value="question">Question</option>
        <option value="resource">Resource</option>
      </select>
      <select name="subject" aria-label="Subject" value={subject} onChange={(e) => setSubject(e.target.value)} className="ml-2 rounded border p-2">
        {SUBJECTS.map((s) => <option key={s} value={s}>{s}</option>)}
      </select>
      <label className="ml-2 inline-block text-sm">Who can see this?
        <select name="visibility" aria-label="Who can see this" className="ml-2 rounded border p-2">
          <option value="public">Everyone on StudySpot</option>
          <option value="private">Only me</option>
        </select>
      </label>
      <p className="text-xs text-gray-500">Everyone: shows in the feed for all StudySpot members. Only me: just you can see it. Sharing with just your school is coming later.</p>
      <input name="title" required minLength={3} maxLength={140} placeholder="Title" className="w-full rounded border p-2" />

      {showTools && (
        <fieldset className="space-y-3 rounded border bg-white p-3">
          <legend className="px-1 text-sm font-semibold">{isScience ? 'Science' : 'Math'} tools</legend>
          <label className="flex cursor-pointer items-center gap-2 text-sm">
            <input type="checkbox" role="switch" checked={eqTools} onChange={(e) => setEqTools(e.target.checked)} />
            Equation helper
          </label>
          {eqTools && (
            <div className="flex flex-wrap gap-2">
              {SNIPPETS.map((s) => (
                <button type="button" key={s.label} onClick={() => insert(s.text, s.cursorBack)} className="rounded border px-2 py-1 text-sm hover:border-indigo-400">{s.label}</button>
              ))}
            </div>
          )}

          <label className="flex cursor-pointer items-center gap-2 text-sm">
            <input type="checkbox" role="switch" checked={graphTool} onChange={(e) => setGraphTool(e.target.checked)} />
            Graph an equation
          </label>
          {graphTool && (
            <div className="space-y-2 rounded border bg-stone-50 p-3">
              <p className="text-xs text-stone-600">Pick an example or type your own. Use x, + - * / ^, brackets, pi, e, and sin, cos, tan, sqrt, abs, ln, log, exp. Separate up to 4 equations with a semicolon.</p>
              <div className="flex flex-wrap gap-2">
                {EXAMPLES.map((x) => (
                  <button type="button" key={x.label} onClick={() => { setExpr(x.expr); setXmin(x.xmin); setXmax(x.xmax); }} className="rounded border bg-white px-2 py-1 text-sm hover:border-indigo-400">{x.label}</button>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <input aria-label="Equation" value={expr} onChange={(e) => setExpr(e.target.value)} maxLength={150} className="min-w-0 flex-1 rounded border p-2" />
                <label>x from <input aria-label="x minimum" value={xmin} onChange={(e) => setXmin(e.target.value)} className="w-16 rounded border p-1" /></label>
                <label>to <input aria-label="x maximum" value={xmax} onChange={(e) => setXmax(e.target.value)} className="w-16 rounded border p-1" /></label>
              </div>
              <GraphView spec={graphSpec} />
              <button type="button" onClick={() => insert(`\n[[graph:${graphSpec}]]\n`)} className="rounded-lg bg-indigo-600 px-3 py-1 text-sm text-white">Add this graph to my post</button>
            </div>
          )}

          <label className="flex cursor-pointer items-center gap-2 text-sm">
            <input type="checkbox" role="switch" checked={planeTool} onChange={(e) => setPlaneTool(e.target.checked)} />
            Coordinate plane (plot points)
          </label>
          {planeTool && (
            <div className="space-y-2 rounded border bg-stone-50 p-3">
              <p className="text-xs text-stone-600">Plot labelled points on a grid, join them with lines or turn them into a shape, and add curves like y = x^2. Pick an example or fill in your own.</p>
              <div className="flex flex-wrap gap-2">
                {PLANE_EXAMPLES.map((d) => (
                  <button type="button" key={d.label} onClick={() => { setRange({ xmin: d.range[0], xmax: d.range[1], ymin: d.range[2], ymax: d.range[3] }); setPlaneMode(d.mode); setPlanePts(d.pts.map(([x, y]) => ({ x, y }))); setPlaneFns(d.fns); }} className="rounded border bg-white px-2 py-1 text-sm hover:border-indigo-400">{d.label}</button>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <label>x from <input aria-label="x minimum" value={range.xmin} onChange={(e) => setRange({ ...range, xmin: e.target.value })} className="w-14 rounded border p-1" /></label>
                <label>to <input aria-label="x maximum" value={range.xmax} onChange={(e) => setRange({ ...range, xmax: e.target.value })} className="w-14 rounded border p-1" /></label>
                <label>y from <input aria-label="y minimum" value={range.ymin} onChange={(e) => setRange({ ...range, ymin: e.target.value })} className="w-14 rounded border p-1" /></label>
                <label>to <input aria-label="y maximum" value={range.ymax} onChange={(e) => setRange({ ...range, ymax: e.target.value })} className="w-14 rounded border p-1" /></label>
              </div>
              <label className="block text-sm">What to draw
                <select value={planeMode} onChange={(e) => setPlaneMode(e.target.value)} className="ml-2 rounded border p-1">
                  <option value="none">Just the points</option>
                  <option value="line">Join the points with lines</option>
                  <option value="polygon">Make a shape (3 or more points)</option>
                </select>
              </label>
              <table className="text-sm">
                <thead>
                  <tr><th className="p-1 text-left">x</th><th className="p-1 text-left">y</th><th /></tr>
                </thead>
                <tbody>
                  {planePts.map((r, i) => (
                    <tr key={i}>
                      <td className="p-1"><input aria-label={`Point ${i + 1} x`} value={r.x} onChange={(e) => setPlaneCell(i, 'x', e.target.value)} maxLength={12} className="w-20 rounded border p-1" /></td>
                      <td className="p-1"><input aria-label={`Point ${i + 1} y`} value={r.y} onChange={(e) => setPlaneCell(i, 'y', e.target.value)} maxLength={12} className="w-20 rounded border p-1" /></td>
                      <td className="p-1"><button type="button" aria-label={`Remove point ${i + 1}`} onClick={() => setPlanePts(planePts.filter((_, j) => j !== i))} className="px-2 text-red-700">&times;</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <button type="button" disabled={planePts.length >= 30} onClick={() => setPlanePts([...planePts, { x: '', y: '' }])} className="rounded border bg-white px-2 py-1 text-sm hover:border-indigo-400 disabled:opacity-50">Add point</button>
              <label className="block text-sm">Curves (optional, separate with a semicolon)
                <input aria-label="Curves" value={planeFns} onChange={(e) => setPlaneFns(e.target.value)} maxLength={150} placeholder="y = x^2" className="mt-1 w-full rounded border p-2" />
              </label>
              <PlaneBoard spec={planeSpec} />
              <button type="button" onClick={() => insert(`\n[[plane:${planeSpec}]]\n`)} className="rounded-lg bg-indigo-600 px-3 py-1 text-sm text-white">Add this plane to my post</button>
            </div>
          )}

          <label className="flex cursor-pointer items-center gap-2 text-sm">
            <input type="checkbox" role="switch" checked={dataTool} onChange={(e) => setDataTool(e.target.checked)} />
            Data chart (table of x and y numbers)
          </label>
          {dataTool && (
            <div className="space-y-2 rounded border bg-stone-50 p-3">
              <p className="text-xs text-stone-600">Each row is one data point. Scatter and line charts need numbers in the first column. Bar charts can use words, like Week 1.</p>
              <div className="flex flex-wrap gap-2">
                {DATA_EXAMPLES.map((d) => (
                  <button type="button" key={d.label} onClick={() => { setChartType(d.type); setXLabel(d.xLabel); setYLabel(d.yLabel); setRows(d.rows.map(([x, y]) => ({ x, y }))); }} className="rounded border bg-white px-2 py-1 text-sm hover:border-indigo-400">{d.label}</button>
                ))}
              </div>
              <label className="block text-sm">Chart type
                <select value={chartType} onChange={(e) => setChartType(e.target.value)} className="ml-2 rounded border p-1">
                  <option value="scatter">Scatter (dots)</option>
                  <option value="line">Line</option>
                  <option value="bar">Bar</option>
                </select>
              </label>
              <table className="text-sm">
                <thead>
                  <tr>
                    <th className="p-1"><input aria-label="Name of the first column" value={xLabel} onChange={(e) => setXLabel(e.target.value)} maxLength={40} className="w-36 rounded border p-1 font-semibold" /></th>
                    <th className="p-1"><input aria-label="Name of the second column" value={yLabel} onChange={(e) => setYLabel(e.target.value)} maxLength={40} className="w-36 rounded border p-1 font-semibold" /></th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r, i) => (
                    <tr key={i}>
                      <td className="p-1"><input aria-label={`Row ${i + 1} first column`} value={r.x} onChange={(e) => setCell(i, 'x', e.target.value)} maxLength={30} className="w-36 rounded border p-1" /></td>
                      <td className="p-1"><input aria-label={`Row ${i + 1} second column`} value={r.y} onChange={(e) => setCell(i, 'y', e.target.value)} maxLength={30} className="w-36 rounded border p-1" /></td>
                      <td className="p-1"><button type="button" aria-label={`Remove row ${i + 1}`} onClick={() => setRows(rows.filter((_, j) => j !== i))} className="px-2 text-red-700">&times;</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <button type="button" disabled={rows.length >= 30} onClick={() => setRows([...rows, { x: '', y: '' }])} className="rounded border bg-white px-2 py-1 text-sm hover:border-indigo-400 disabled:opacity-50">Add row</button>
              <DataChart spec={dataSpec} />
              <button type="button" onClick={() => insert(`\n[[data:${dataSpec}]]\n`)} className="rounded-lg bg-indigo-600 px-3 py-1 text-sm text-white">Add this chart to my post</button>
            </div>
          )}

          {isScience && (
            <>
              <label className="flex cursor-pointer items-center gap-2 text-sm">
                <input type="checkbox" role="switch" checked={tableTool} onChange={(e) => setTableTool(e.target.checked)} />
                Periodic table
              </label>
              {tableTool && (
                <div className="space-y-2 rounded border bg-stone-50 p-3">
                  <p className="text-xs text-stone-600">Tap an element to see it, then add its card to your post.</p>
                  <PeriodicTable selected={picked} onPick={setPicked} />
                  {picked && (
                    <div className="flex flex-wrap items-center gap-3">
                      <ElementCard symbol={picked} />
                      <button type="button" onClick={() => insert(`[[element:${picked}]]`)} className="rounded-lg bg-indigo-600 px-3 py-1 text-sm text-white">Add {picked} to my post</button>
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </fieldset>
      )}

      <textarea ref={bodyRef} name="body" rows={10} maxLength={20000} value={body} onChange={(e) => setBody(e.target.value)} placeholder="Write your note or question..." className="w-full rounded border p-2" />

      {anyTool && (
        <div className="rounded border bg-stone-50 p-3">
          <p className="mb-1 text-xs uppercase text-stone-500">Preview</p>
          <p className="whitespace-pre-wrap">{body.trim() ? <MathText text={body} /> : <span className="text-stone-400">Your post will show here as you type.</span>}</p>
        </div>
      )}

      <div className="flex items-center gap-3">
        <button className="rounded-lg bg-indigo-600 px-4 py-2 text-white">Post</button>
        <Link href="/feed" className="rounded-lg border px-4 py-2">Cancel</Link>
      </div>
      {msg && <p role="status" className="text-sm">{msg}</p>}
    </form>
  );
}
