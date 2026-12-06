'use client';

import { useState } from 'react';
import { supabase } from '@/lib/supabase/client';
import { REPORT_REASONS, ReportReason, ReportTarget } from '@/lib/moderation';

export default function ReportButton({ targetType, targetId }: { targetType: ReportTarget; targetId: string }) {
  const [open, setOpen] = useState(false);
  const [msg, setMsg] = useState('');

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const { data } = await supabase.auth.getUser();
    if (!data.user) return setMsg('Please log in first.');
    const { error } = await supabase.from('reports').insert({
      reporter_id: data.user.id,
      target_type: targetType,
      target_id: targetId,
      reason: String(f.get('reason')) as ReportReason,
      details: String(f.get('details') || '').slice(0, 1000) || null,
    });
    setMsg(error ? error.message : 'Thanks. A moderator will take a look.');
    if (!error) setOpen(false);
  }

  return (
    <span className="inline-block">
      <button onClick={() => setOpen(!open)} className="text-xs text-stone-500 underline">Report</button>
      {open && (
        <form onSubmit={submit} className="mt-1 space-y-1 rounded border bg-white p-2 text-sm">
          <select name="reason" aria-label="Reason" className="w-full rounded border p-1">
            {REPORT_REASONS.map((r) => <option key={r} value={r}>{r}</option>)}
          </select>
          <textarea name="details" maxLength={1000} rows={2} placeholder="Anything else? (optional)" className="w-full rounded border p-1" />
          <button className="rounded bg-red-600 px-2 py-1 text-white">Send report</button>
        </form>
      )}
      {msg && <span role="status" className="ml-2 text-xs">{msg}</span>}
    </span>
  );
}
