'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from '@/lib/supabase/client';
import { checkMessage } from '@/lib/moderation';
import ReportButton from '@/components/ReportButton';

interface Convo { id: string; others: string[]; otherIds: string[] }
interface Msg { id: string; sender_id: string; body: string; created_at: string }

export default function Chat({ userId }: { userId: string }) {
  const [convos, setConvos] = useState<Convo[]>([]);
  const [active, setActive] = useState<Convo | null>(null);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [note, setNote] = useState('');
  const bottom = useRef<HTMLDivElement>(null);

  const loadConvos = useCallback(async () => {
    const mine = await supabase.from('conversation_members').select('conversation_id').eq('user_id', userId);
    const ids = (mine.data ?? []).map((m) => m.conversation_id as string);
    if (ids.length === 0) return setConvos([]);
    const all = await supabase.from('conversation_members').select('conversation_id,user_id,profiles(username)').in('conversation_id', ids);
    const map = new Map<string, Convo>();
    ids.forEach((id) => map.set(id, { id, others: [], otherIds: [] }));
    (all.data as unknown as { conversation_id: string; user_id: string; profiles: { username: string } | null }[] ?? []).forEach((m) => {
      if (m.user_id !== userId) {
        map.get(m.conversation_id)?.others.push(m.profiles?.username ?? 'unknown');
        map.get(m.conversation_id)?.otherIds.push(m.user_id);
      }
    });
    setConvos([...map.values()]);
  }, [userId]);

  useEffect(() => { loadConvos(); }, [loadConvos]);

  useEffect(() => {
    if (!active) return;
    supabase.from('messages').select('id,sender_id,body,created_at').eq('conversation_id', active.id).order('created_at').limit(200)
      .then(({ data }) => setMsgs((data as Msg[]) ?? []));
    const channel = supabase.channel(`chat-${active.id}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: `conversation_id=eq.${active.id}` },
        (payload) => setMsgs((prev) => (prev.some((m) => m.id === payload.new.id) ? prev : [...prev, payload.new as Msg])))
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [active]);

  useEffect(() => { bottom.current?.scrollIntoView({ behavior: 'smooth' }); }, [msgs]);

  async function startChat(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const name = String(new FormData(form).get('username')).trim();
    const { data: p } = await supabase.from('profiles').select('id').eq('username', name).maybeSingle();
    if (!p) return setNote('No student with that username.');
    const { error } = await supabase.rpc('start_dm', { other: p.id });
    if (error) return setNote(error.message);
    form.reset();
    setNote('');
    loadConvos();
  }

  async function send(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!active) return;
    const form = e.currentTarget;
    const body = String(new FormData(form).get('body'));
    const problem = checkMessage(body);
    if (problem) return setNote(problem);
    const { error } = await supabase.from('messages').insert({ conversation_id: active.id, sender_id: userId, body: body.trim() });
    if (error) return setNote(error.message);
    setNote('');
    form.reset();
  }

  async function blockUser() {
    if (!active || active.otherIds.length === 0) return;
    const { error } = await supabase.from('blocks').insert(active.otherIds.map((id) => ({ blocker_id: userId, blocked_id: id })));
    setNote(error ? error.message : 'Blocked. They can no longer message you.');
  }

  return (
    <div className="grid gap-4 md:grid-cols-[14rem_1fr]">
      <aside className="space-y-3">
        <form onSubmit={startChat} className="flex gap-1">
          <input name="username" required placeholder="Username" aria-label="Username to message" className="w-full rounded border p-2" />
          <button className="rounded bg-indigo-600 px-2 text-white">Chat</button>
        </form>
        <ul className="space-y-1">
          {convos.map((c) => (
            <li key={c.id}>
              <button onClick={() => setActive(c)} className={`w-full rounded border p-2 text-left ${active?.id === c.id ? 'bg-indigo-50' : 'bg-white'}`}>
                @{c.others.join(', @') || 'just you'}
              </button>
            </li>
          ))}
        </ul>
      </aside>

      <section className="flex h-[28rem] flex-col rounded border bg-white">
        {!active ? (
          <p className="m-auto text-stone-500">Pick a chat or start a new one.</p>
        ) : (
          <>
            <div className="flex items-center justify-between border-b p-2">
              <strong>@{active.others.join(', @')}</strong>
              <button onClick={blockUser} className="text-xs text-red-600 underline">Block</button>
            </div>
            <div className="flex-1 space-y-2 overflow-y-auto p-3">
              {msgs.map((m) => (
                <div key={m.id} className={`max-w-[80%] rounded-lg p-2 ${m.sender_id === userId ? 'ml-auto bg-indigo-600 text-white' : 'bg-stone-100'}`}>
                  <p className="whitespace-pre-wrap break-words">{m.body}</p>
                  {m.sender_id !== userId && <ReportButton targetType="message" targetId={m.id} />}
                </div>
              ))}
              <div ref={bottom} />
            </div>
            <form onSubmit={send} className="flex gap-2 border-t p-2">
              <input name="body" aria-label="Message" maxLength={2000} autoComplete="off" placeholder="Ask or explain something..." className="flex-1 rounded border p-2" />
              <button className="rounded bg-indigo-600 px-3 text-white">Send</button>
            </form>
          </>
        )}
        {note && <p role="status" className="px-3 pb-2 text-sm">{note}</p>}
      </section>
    </div>
  );
}
