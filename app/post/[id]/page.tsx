'use client';

import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { supabase } from '@/lib/supabase/client';
import ResourceAttach from '@/components/ResourceAttach';
import ResourceList, { ResourceRow } from '@/components/ResourceList';

interface Post { id: string; author_id: string; type: string; subject: string; title: string; body: string; profiles: { username: string } | null }
interface Answer { id: string; author_id: string; body: string; is_accepted: boolean; profiles: { username: string } | null }

export default function PostPage() {
  const { id } = useParams<{ id: string }>();
  const [me, setMe] = useState<string | null>(null);
  const [post, setPost] = useState<Post | null>(null);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [resources, setResources] = useState<ResourceRow[]>([]);
  const [likes, setLikes] = useState(0);
  const [liked, setLiked] = useState(false);
  const [saved, setSaved] = useState(false);
  const [msg, setMsg] = useState('');

  const load = useCallback(async () => {
    const { data: u } = await supabase.auth.getUser();
    const uid = u.user?.id ?? null;
    setMe(uid);
    const p = await supabase.from('posts').select('id,author_id,type,subject,title,body,profiles!posts_author_id_fkey(username)').eq('id', id).single();
    setPost(p.data as unknown as Post);
    const a = await supabase.from('answers').select('id,author_id,body,is_accepted,profiles!answers_author_id_fkey(username)').eq('post_id', id).order('created_at');
    setAnswers((a.data as unknown as Answer[]) ?? []);
    const r = await supabase.from('resources').select('id,kind,title,url,storage_path').eq('post_id', id).order('created_at');
    setResources((r.data as ResourceRow[]) ?? []);
    const l = await supabase.from('post_likes').select('user_id').eq('post_id', id);
    setLikes(l.data?.length ?? 0);
    setLiked(!!l.data?.some((x) => x.user_id === uid));
    const s = await supabase.from('saves').select('user_id').eq('post_id', id).eq('user_id', uid ?? '');
    setSaved((s.data?.length ?? 0) > 0);
  }, [id]);

  useEffect(() => { load(); }, [load]);

  async function toggle(table: 'post_likes' | 'saves', on: boolean) {
    if (!me) return setMsg('Please log in first.');
    const q = on
      ? supabase.from(table).delete().eq('post_id', id).eq('user_id', me)
      : supabase.from(table).insert({ post_id: id, user_id: me });
    const { error } = await q;
    if (error) setMsg(error.message);
    load();
  }

  async function reply(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!me) return setMsg('Please log in first.');
    const form = e.currentTarget;
    const body = String(new FormData(form).get('body')).trim();
    if (!body) return;
    const { error } = await supabase.from('answers').insert({ post_id: id, author_id: me, body });
    if (error) return setMsg(error.message);
    form.reset();
    load();
  }

  async function accept(answerId: string) {
    const { error } = await supabase.rpc('accept_answer', { answer_id: answerId });
    if (error) setMsg(error.message);
    load();
  }

  if (!post) return <p>Loading...</p>;
  const isQuestion = post.type === 'question';

  return (
    <div className="space-y-5">
      <header>
        <p className="text-xs uppercase text-stone-500">{post.type} · {post.subject} · @{post.profiles?.username ?? 'unknown'}</p>
        <h1 className="text-2xl font-bold">{post.title}</h1>
        <p className="mt-2 whitespace-pre-wrap">{post.body}</p>
      </header>

      <div className="flex gap-2">
        <button onClick={() => toggle('post_likes', liked)} className="rounded border px-3 py-1">{liked ? 'Unlike' : 'Like'} ({likes})</button>
        <button onClick={() => toggle('saves', saved)} className="rounded border px-3 py-1">{saved ? 'Saved' : 'Save'}</button>
      </div>

      <ResourceList items={resources} />
      {me && me === post.author_id && <ResourceAttach postId={post.id} userId={me} onAdded={load} />}

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">{isQuestion ? 'Answers' : 'Comments'} ({answers.length})</h2>
        {answers.map((a) => (
          <div key={a.id} className={`rounded border bg-white p-3 ${a.is_accepted ? 'border-green-500' : ''}`}>
            <p className="text-xs text-stone-500">@{a.profiles?.username ?? 'unknown'} {a.is_accepted && '· Accepted answer'}</p>
            <p className="whitespace-pre-wrap">{a.body}</p>
            {isQuestion && me === post.author_id && !a.is_accepted && (
              <button onClick={() => accept(a.id)} className="mt-2 text-sm text-green-700 underline">Accept this answer</button>
            )}
          </div>
        ))}
        <form onSubmit={reply} className="space-y-2">
          <textarea name="body" rows={3} maxLength={10000} required placeholder={isQuestion ? 'Write an answer...' : 'Write a comment...'} className="w-full rounded border p-2" />
          <button className="rounded-lg bg-indigo-600 px-4 py-2 text-white">{isQuestion ? 'Post answer' : 'Post comment'}</button>
        </form>
      </section>
      {msg && <p role="status" className="text-sm">{msg}</p>}
    </div>
  );
}
