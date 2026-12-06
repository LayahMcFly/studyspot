'use client';

import { useState } from 'react';
import { supabase } from '@/lib/supabase/client';

const SUBJECTS = ['math', 'science', 'english', 'history', 'cs', 'languages', 'other'];

export default function NewPost() {
  const [msg, setMsg] = useState('');

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const { data } = await supabase.auth.getUser();
    if (!data.user) return setMsg('Please log in first.');
    const { error } = await supabase.from('posts').insert({
      author_id: data.user.id,
      type: String(f.get('type')),
      subject: String(f.get('subject')),
      title: String(f.get('title')),
      body: String(f.get('body')),
      visibility: String(f.get('visibility')),
    });
    setMsg(error ? error.message : 'Posted!');
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <h1 className="text-2xl font-bold">New post</h1>
      <select name="type" aria-label="Type" className="rounded border p-2">
        <option value="note">Note</option>
        <option value="question">Question</option>
        <option value="resource">Resource</option>
      </select>
      <select name="subject" aria-label="Subject" className="ml-2 rounded border p-2">
        {SUBJECTS.map((s) => <option key={s} value={s}>{s}</option>)}
      </select>
      <select name="visibility" aria-label="Visibility" className="ml-2 rounded border p-2">
        <option value="public">Public</option>
        <option value="school">School</option>
        <option value="private">Private</option>
      </select>
      <input name="title" required minLength={3} maxLength={140} placeholder="Title" className="w-full rounded border p-2" />
      <textarea name="body" rows={10} maxLength={20000} placeholder="Write your note or question..." className="w-full rounded border p-2" />
      <button className="rounded-lg bg-indigo-600 px-4 py-2 text-white">Post</button>
      {msg && <p role="status" className="text-sm">{msg}</p>}
    </form>
  );
}
