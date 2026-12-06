'use client';

import { useState } from 'react';
import { supabase } from '@/lib/supabase/client';
import { classifyUrl } from '@/lib/resources';

export interface ResourceRow {
  id: string;
  kind: 'link' | 'video' | 'pdf';
  title: string;
  url: string | null;
  storage_path: string | null;
}

export default function ResourceList({ items }: { items: ResourceRow[] }) {
  const [msg, setMsg] = useState('');

  async function openPdf(path: string) {
    const { data, error } = await supabase.storage.from('pdfs').createSignedUrl(path, 3600);
    if (error || !data) return setMsg('Could not open that PDF.');
    window.open(data.signedUrl, '_blank', 'noopener,noreferrer');
  }

  if (items.length === 0) return null;

  return (
    <ul className="space-y-3">
      {items.map((r) => {
        const c = r.url ? classifyUrl(r.url) : null;
        return (
          <li key={r.id} className="rounded border bg-white p-3">
            <p className="text-xs uppercase text-stone-500">{r.kind}</p>
            <p className="font-medium">{r.title}</p>
            {r.kind === 'video' && c?.embedUrl && (
              <iframe src={c.embedUrl} title={r.title} className="mt-2 aspect-video w-full rounded"
                sandbox="allow-scripts allow-same-origin allow-presentation" allowFullScreen />
            )}
            {r.kind === 'pdf' && r.storage_path && (
              <button onClick={() => openPdf(r.storage_path!)} className="text-indigo-600 underline">Open PDF</button>
            )}
            {r.url && r.kind !== 'video' && c && (
              <a href={c.url} target="_blank" rel="noopener noreferrer nofollow" className="text-indigo-600 underline">
                Open link ({new URL(c.url).hostname})
              </a>
            )}
          </li>
        );
      })}
      {msg && <p role="status" className="text-sm">{msg}</p>}
    </ul>
  );
}
