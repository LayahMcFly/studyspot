'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { supabase } from '@/lib/supabase/client';

const SUBJECTS = ['math', 'science', 'english', 'history', 'cs', 'languages', 'other'];

export default function NewPost() {
  const router = useRouter();
  const [msg, setMsg] = useState('');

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
      <select name="subject" aria-label="Subject" className="ml-2 rounded border p-2">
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
      <textarea name="body" rows={10} maxLength={20000} placeholder="Write your note or question..." className="w-full rounded border p-2" />
      <div className="flex items-center gap-3">
        <button className="rounded-lg bg-indigo-600 px-4 py-2 text-white">Post</button>
        <Link href="/feed" className="rounded-lg border px-4 py-2">Cancel</Link>
      </div>
      {msg && <p role="status" className="text-sm">{msg}</p>}
    </form>
  );
}
