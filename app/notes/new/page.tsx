'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import { supabase } from '@/lib/supabase/client';
import MathText from '@/components/MathText';

const SUBJECTS = ['math', 'science', 'english', 'history', 'cs', 'languages', 'other'];

const SNIPPETS: { label: string; text: string; cursorBack: number }[] = [
  { label: 'x²', text: '$x^2$', cursorBack: 0 },
  { label: 'Fraction', text: '$\\frac{a}{b}$', cursorBack: 0 },
  { label: '√', text: '$\\sqrt{x}$', cursorBack: 0 },
  { label: 'π', text: '$\\pi$', cursorBack: 0 },
  { label: 'Σ Sum', text: '$\\sum_{i=1}^{n} i$', cursorBack: 0 },
  { label: '∫ Integral', text: '$\\int_{0}^{1} x\\,dx$', cursorBack: 0 },
  { label: 'H₂O', text: '$\\mathrm{H_2O}$', cursorBack: 0 },
  { label: 'Reaction', text: '$\\mathrm{2H_2 + O_2 \\rightarrow 2H_2O}$', cursorBack: 0 },
  { label: 'Big equation', text: '$$ $$', cursorBack: 3 },
];

export default function NewPost() {
  const router = useRouter();
  const [msg, setMsg] = useState('');
  const [subject, setSubject] = useState('math');
  const [body, setBody] = useState('');
  const [eqTools, setEqTools] = useState(false);
  const bodyRef = useRef<HTMLTextAreaElement>(null);

  const showTools = subject === 'math' || subject === 'science';

  function insert(text: string, cursorBack: number) {
    const el = bodyRef.current;
    const start = el?.selectionStart ?? body.length;
    const end = el?.selectionEnd ?? body.length;
    const next = body.slice(0, start) + text + body.slice(end);
    setBody(next);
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
          <legend className="px-1 text-sm font-semibold">{subject === 'math' ? 'Math' : 'Science'} tools</legend>
          <label className="flex cursor-pointer items-center gap-2 text-sm">
            <input type="checkbox" role="switch" checked={eqTools} onChange={(e) => setEqTools(e.target.checked)} />
            Equation helper and live preview
          </label>
          <label className="flex items-center gap-2 text-sm text-stone-400">
            <input type="checkbox" role="switch" disabled />
            Graph (coming soon)
          </label>
          {subject === 'science' && (
            <label className="flex items-center gap-2 text-sm text-stone-400">
              <input type="checkbox" role="switch" disabled />
              Periodic table (coming soon)
            </label>
          )}
          {eqTools && (
            <div className="flex flex-wrap gap-2">
              {SNIPPETS.map((s) => (
                <button type="button" key={s.label} onClick={() => insert(s.text, s.cursorBack)} className="rounded border px-2 py-1 text-sm hover:border-indigo-400">{s.label}</button>
              ))}
            </div>
          )}
        </fieldset>
      )}

      <textarea ref={bodyRef} name="body" rows={10} maxLength={20000} value={body} onChange={(e) => setBody(e.target.value)} placeholder="Write your note or question..." className="w-full rounded border p-2" />

      {showTools && eqTools && (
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
