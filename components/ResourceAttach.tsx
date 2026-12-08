'use client';

import { useState } from 'react';
import { supabase } from '@/lib/supabase/client';
import { classifyUrl, safeFileName, validatePdf } from '@/lib/resources';
import { useToast } from '@/components/Toast';

export default function ResourceAttach({ postId, userId, onAdded }: { postId: string; userId: string; onAdded: () => void }) {
  const toast = useToast();
  const [msg, setMsg] = useState('');

  async function addLink(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    const c = classifyUrl(String(f.get('url')));
    if (!c) return setMsg('Please enter a valid http or https link.');
    const { error } = await supabase.from('resources').insert({
      post_id: postId,
      owner_id: userId,
      kind: c.kind,
      title: String(f.get('title')) || c.url,
      url: c.url,
    });
    setMsg(error ? error.message : '');
    if (!error) {
      toast('Resource added!');
      form.reset();
      onAdded();
    }
  }

  async function addPdf(e: React.ChangeEvent<HTMLInputElement>) {
    const input = e.target;
    const file = input.files?.[0];
    if (!file) return;
    const problem = validatePdf(file);
    if (problem) return setMsg(problem);
    const path = `${userId}/${Date.now()}-${safeFileName(file.name)}`;
    const up = await supabase.storage.from('pdfs').upload(path, file, { contentType: 'application/pdf' });
    if (up.error) return setMsg(up.error.message);
    const { error } = await supabase.from('resources').insert({
      post_id: postId,
      owner_id: userId,
      kind: 'pdf',
      title: file.name,
      storage_path: path,
    });
    setMsg(error ? error.message : '');
    if (!error) {
      toast('PDF uploaded!');
      input.value = '';
      onAdded();
    }
  }

  return (
    <div className="space-y-3 rounded border bg-white p-3">
      <h3 className="font-semibold">Add a resource</h3>
      <form onSubmit={addLink} className="flex flex-wrap gap-2">
        <input name="title" placeholder="Title (optional)" maxLength={140} className="rounded border p-2" />
        <input name="url" required placeholder="Paste a link or video URL" className="min-w-[16rem] flex-1 rounded border p-2" />
        <button className="rounded-lg bg-indigo-600 px-3 py-2 text-white">Add link</button>
      </form>
      <label className="block text-sm">Or upload a PDF (max 20MB)
        <input type="file" accept="application/pdf" onChange={addPdf} className="mt-1 block" />
      </label>
      {msg && <p role="status" className="text-sm">{msg}</p>}
    </div>
  );
}
