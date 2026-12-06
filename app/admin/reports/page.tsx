'use client';

import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase/client';

interface Report {
  id: string;
  target_type: string;
  target_id: string;
  reason: string;
  details: string | null;
  status: string;
  created_at: string;
}

export default function AdminReports() {
  const [allowed, setAllowed] = useState<boolean | null>(null);
  const [rows, setRows] = useState<Report[]>([]);

  const load = useCallback(async () => {
    const { data: u } = await supabase.auth.getUser();
    if (!u.user) return setAllowed(false);
    const me = await supabase.from('profiles').select('is_moderator').eq('id', u.user.id).single();
    const ok = !!me.data?.is_moderator;
    setAllowed(ok);
    if (!ok) return;
    const r = await supabase.from('reports').select('*').eq('status', 'open').order('created_at');
    setRows((r.data as Report[]) ?? []);
  }, []);

  useEffect(() => { load(); }, [load]);

  async function resolve(id: string) {
    await supabase.from('reports').update({ status: 'resolved' }).eq('id', id);
    load();
  }

  if (allowed === null) return <p>Loading...</p>;
  if (!allowed) return <p>Moderators only.</p>;

  return (
    <div className="space-y-3">
      <h1 className="text-2xl font-bold">Open reports ({rows.length})</h1>
      {rows.map((r) => (
        <div key={r.id} className="rounded border bg-white p-3">
          <p className="text-xs uppercase text-stone-500">{r.target_type} - {r.reason} - {new Date(r.created_at).toLocaleString()}</p>
          <p className="break-all text-sm">Target ID: {r.target_id}</p>
          {r.details && <p className="mt-1">{r.details}</p>}
          <button onClick={() => resolve(r.id)} className="mt-2 rounded bg-green-600 px-3 py-1 text-white">Mark resolved</button>
        </div>
      ))}
      {rows.length === 0 && <p className="text-stone-500">Nothing to review.</p>}
    </div>
  );
}
