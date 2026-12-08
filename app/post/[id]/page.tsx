'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase/client';
import ResourceAttach from '@/components/ResourceAttach';
import ResourceList, { ResourceRow } from '@/components/ResourceList';
import MathText from '@/components/MathText';
import ConfirmDialog from '@/components/ConfirmDialog';
import { useToast } from '@/components/Toast';

interface Post { id: string; author_id: string; type: string; subject: string; title: string; body: string; profiles: { username: string } | null }
interface Answer { id: string; author_id: string; body: string; is_accepted: boolean; accepted_at: string | null; profiles: { username: string } | null }

const UNDO_DAYS = 7;

function daysLeft(acceptedAt: string | null): number {
  if (!acceptedAt) return 0;
  const ms = new Date(acceptedAt).getTime() + UNDO_DAYS * 86400000 - Date.now();
  return Math.max(0, Math.ceil(ms / 86400000));
}

export default function PostPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const toast = useToast();
  const [me, setMe] = useState<string | null>(null);
  const [post, setPost] = useState<Post | null>(null);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [resources, setResources] = useState<ResourceRow[]>([]);
  const [likes, setLikes] = useState(0);
  const [liked, setLiked] = useState(false);
  const [saved, setSaved] = useState(false);
  const [msg, setMsg] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [answerToDelete, setAnswerToDelete] = useState<string | null>(null);
  const [deletingAnswer, setDeletingAnswer] = useState(false);

  const load = useCallback(async () => {
    const { data: u } = await supabase.auth.getUser();
    const uid = u.user?.id ?? null;
    setMe(uid);
    const p = await supabase.from('posts').select('id,author_id,type,subject,title,body,profiles!posts_author_id_fkey(username)').eq('id', id).single();
    setPost(p.data as unknown as Post);
    const a = await supabase.from('answers').select('id,author_id,body,is_accepted,accepted_at,profiles!answers_author_id_fkey(username)').eq('post_id', id).order('created_at');
    setAnswers((a.data as unknown as Answer[]) ?? []);
    const r = await supabase.from('resources').select('id,kind,title,url,storage_path,owner_id').eq('post_id', id).order('created_at');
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
    toast(post?.type === 'question' ? 'Answer posted!' : 'Comment posted!');
    form.reset();
    load();
  }

  async function accept(answerId: string) {
    setMsg('');
    const { error } = await supabase.rpc('accept_answer', { answer_id: answerId });
    if (error) setMsg(error.message);
    else toast('Answer accepted!');
    load();
  }

  async function undoAccept(answerId: string) {
    setMsg('');
    const { error } = await supabase.rpc('unaccept_answer', { answer_id: answerId });
    if (error) setMsg(error.message);
    else toast('Accepted answer undone.');
    load();
  }

  async function deletePost() {
    setDeleting(true);
    setMsg('');
    const { error } = await supabase.from('posts').delete().eq('id', id);
    setDeleting(false);
    setConfirmOpen(false);
    if (error) return setMsg(`Could not delete: ${error.message}`);
    toast('Post deleted.');
    router.push('/feed');
    router.refresh();
  }

  async function deleteAnswer() {
    if (!answerToDelete) return;
    setDeletingAnswer(true);
    setMsg('');
    const { error } = await supabase.from('answers').delete().eq('id', answerToDelete);
    setDeletingAnswer(false);
    setAnswerToDelete(null);
    if (error) setMsg(`Could not delete: ${error.message}`);
    else toast(post?.type === 'question' ? 'Answer deleted.' : 'Comment deleted.');
    load();
  }

  if (!post) return <p>Loading...</p>;
  const isQuestion = post.type === 'question';
  const noun = isQuestion ? 'answer' : 'comment';

  return (
    <div className="space-y-5">
      <Link href="/feed" className="text-sm text-indigo-600 underline">&larr; Back to feed</Link>
      <header>
        <p className="text-xs uppercase text-stone-500">{post.type} · {post.subject} · @{post.profiles?.username ?? 'unknown'}</p>
        <h1 className="text-2xl font-bold">{post.title}</h1>
        <p className="mt-2 whitespace-pre-wrap"><MathText text={post.body} /></p>
      </header>

      <div className="flex flex-wrap gap-2">
        <button onClick={() => toggle('post_likes', liked)} className="rounded border px-3 py-1">{liked ? 'Unlike' : 'Like'} ({likes})</button>
        <button onClick={() => toggle('saves', saved)} className="rounded border px-3 py-1">{saved ? 'Saved' : 'Save'}</button>
        {me && me === post.author_id && (
          <button onClick={() => setConfirmOpen(true)} className="rounded border border-red-300 px-3 py-1 text-red-700">Delete post</button>
        )}
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="Delete this post?"
        message="This also removes its answers, comments and attachments. It cannot be undone."
        yesLabel="Yes, delete"
        noLabel="No"
        busy={deleting}
        onYes={deletePost}
        onNo={() => setConfirmOpen(false)}
      />

      <ConfirmDialog
        open={answerToDelete !== null}
        title={`Delete this ${noun}?`}
        message="It will be removed for everyone. It cannot be undone."
        yesLabel="Yes, delete"
        noLabel="No"
        busy={deletingAnswer}
        onYes={deleteAnswer}
        onNo={() => setAnswerToDelete(null)}
      />

      <ResourceList items={resources} userId={me} onDeleted={load} />
      {me && me === post.author_id && <ResourceAttach postId={post.id} userId={me} onAdded={load} />}

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">{isQuestion ? 'Answers' : 'Comments'} ({answers.length})</h2>
        {answers.map((a) => {
          const left = daysLeft(a.accepted_at);
          return (
            <div key={a.id} className={`rounded border bg-white p-3 ${a.is_accepted ? 'border-green-500' : ''}`}>
              <p className="text-xs text-stone-500">@{a.profiles?.username ?? 'unknown'} {a.is_accepted && '· Accepted answer'}</p>
              <p className="whitespace-pre-wrap"><MathText text={a.body} /></p>
              {me === a.author_id && (
                <button onClick={() => setAnswerToDelete(a.id)} className="mt-2 text-sm text-red-700 underline">Delete my {noun}</button>
              )}
              {isQuestion && me === post.author_id && !a.is_accepted && (
                <button onClick={() => accept(a.id)} className="mt-2 block text-sm text-green-700 underline">Accept this answer</button>
              )}
              {isQuestion && me === post.author_id && a.is_accepted && (
                left > 0 ? (
                  <p className="mt-2 text-sm text-stone-600">
                    You can undo this for {left} more {left === 1 ? 'day' : 'days'}.{' '}
                    <button onClick={() => undoAccept(a.id)} className="text-red-700 underline">Undo accepted answer</button>
                  </p>
                ) : (
                  <p className="mt-2 text-sm text-stone-500">This answer is locked in (the 7-day undo window has ended).</p>
                )
              )}
            </div>
          );
        })}
        <form onSubmit={reply} className="space-y-2">
          <textarea name="body" rows={3} maxLength={10000} required placeholder={isQuestion ? 'Write an answer... (math: $x^2$)' : 'Write a comment... (math: $x^2$)'} className="w-full rounded border p-2" />
          <button className="rounded-lg bg-indigo-600 px-4 py-2 text-white">{isQuestion ? 'Post answer' : 'Post comment'}</button>
        </form>
      </section>
      {msg && <p role="status" className="text-sm">{msg}</p>}
    </div>
  );
}
