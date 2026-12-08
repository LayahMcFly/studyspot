'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase/client';

interface Post {
  id: string;
  type: string;
  subject: string;
  title: string;
  body: string;
  created_at: string;
  profiles: { username: string } | null;
}

const SUBJECTS = ['all', 'math', 'science', 'english', 'history', 'cs', 'languages', 'other'];

export default function Feed() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [subject, setSubject] = useState('all');
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let q = supabase
      .from('posts')
      .select('id,type,subject,title,body,created_at,profiles!posts_author_id_fkey(username)')
      .order('created_at', { ascending: false })
      .limit(50);
    if (subject !== 'all') q = q.eq('subject', subject);
    if (search.trim()) q = q.ilike('title', `%${search.trim().replace(/[%_]/g, '')}%`);
    q.then(({ data, error: err }) => {
      setError(err ? err.message : '');
      setPosts((data as unknown as Post[]) ?? []);
    });
  }, [subject, search]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Feed</h1>
        <div className="flex gap-2">
          <Link href="/messages" className="rounded-lg border px-4 py-2">Chat</Link>
          <Link href="/notes/new" className="rounded-lg bg-indigo-600 px-4 py-2 text-white">New post</Link>
        </div>
      </div>
      <input aria-label="Search" placeholder="Search titles" value={search} onChange={(e) => setSearch(e.target.value)} className="w-full rounded border p-2" />
      <div className="flex flex-wrap gap-2">
        {SUBJECTS.map((s) => (
          <button key={s} onClick={() => setSubject(s)}
            className={`rounded-full border px-3 py-1 text-sm ${subject === s ? 'bg-indigo-600 text-white' : ''}`}>{s}</button>
        ))}
      </div>
      {error && <p role="alert" className="text-sm text-red-600">Could not load posts: {error}</p>}
      {posts.map((p) => (
        <Link key={p.id} href={`/post/${p.id}`} className="block">
          <article className="rounded border bg-white p-4 hover:border-indigo-400">
            <p className="text-xs uppercase text-stone-500">{p.type} - {p.subject} - @{p.profiles?.username ?? 'unknown'}</p>
            <h2 className="text-lg font-semibold">{p.title}</h2>
            <p className="line-clamp-3 whitespace-pre-wrap text-stone-700">{p.body}</p>
          </article>
        </Link>
      ))}
      {posts.length === 0 && !error && <p className="text-stone-500">No posts yet. Be the first!</p>}
    </div>
  );
}
