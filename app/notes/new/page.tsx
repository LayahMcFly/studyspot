'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import { supabase } from '@/lib/supabase/client';
import MathText from '@/components/MathText';
import GraphView from '@/components/GraphView';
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

export default function NewPost() {
  const router = useRouter();
  const toast = useToast();
  const [msg, setMsg] = useState('');
  const [subject, setSubject] = useState('math');
  const [body, setBody] = useState('');
  const [eqTools, setEqTools] = useState(false);
  const [graphTool, setGraphTool] = useState(false);
  const [tableTool, setTableTool] = useState(false);
  const [expr, setExpr] = useState('y = x^2');
  const [xmin, setXmin] = useState('-5');
  const [xmax, setXmax] = useState('5');
  const [picked, setPicked] = useState('');
  const bodyRef = useRef<HTMLTextAreaElement>(null);

  const showTools = subject === 'math' || subject === 'science';
  const isScience = subject === 'science';
  const anyTool = showTools && (eqTools || graphTool || (isScience && tableTool));
  const graphSpec = `${expr.replace(/[\]\n]/g, '')}|${xmin},${xmax}`;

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
            Graph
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
