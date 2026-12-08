'use client';

import { useState } from 'react';
import { supabase } from '@/lib/supabase/client';
import { classifyUrl } from '@/lib/resources';
import ConfirmDialog from '@/components/ConfirmDialog';
import { useToast } from '@/components/Toast';

export interface ResourceRow {
  id: string;
  kind: 'link' | 'video' | 'pdf';
  title: string;
  url: string | null;
  storage_path: string | null;
  owner_id?: string | null;
}

interface Props {
  items: ResourceRow[];
  userId?: string | null;
  onDeleted?: () => void;
}

export default function ResourceList({ items, userId = null, onDeleted }: Props) {
  const toast = useToast();
  const [msg, setMsg] = useState('');
  const [target, setTarget] = useState<ResourceRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  async function openPdf(path: string) {
    const { data, error } = await supabase.storage.from('pdfs').createSignedUrl(path, 3600);
    if (error || !data) return setMsg('Could not open that PDF.');
    window.open(data.signedUrl, '_blank', 'noopener,noreferrer');
  }

  async function removeResource() {
    if (!target) return;
    setDeleting(true);
    setMsg('');
    const { error } = await supabase.from('resources').delete().eq('id', target.id);
    if (error) {
      setDeleting(false);
      setTarget(null);
      return setMsg(`Could not delete: ${error.message}`);
    }
    if (target.storage_path) await supabase.storage.from('pdfs').remove([target.storage_path]);
    setDeleting(false);
    setTarget(null);
    toast('Resource deleted.');
    onDeleted?.();
  }

  if (items.length === 0) return null;

  return (
    <>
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
              {userId && r.owner_id === userId && (
                <button onClick={() => setTarget(r)} className="ml-3 text-sm text-red-700 underline">Delete resource</button>
              )}
            </li>
          );
        })}
        {msg && <p role="status" className="text-sm">{msg}</p>}
      </ul>
      <ConfirmDialog
        open={target !== null}
        title="Delete this resource?"
        message="It will be removed from the post for everyone. It cannot be undone."
        yesLabel="Yes, delete"
        noLabel="No"
        busy={deleting}
        onYes={removeResource}
        onNo={() => setTarget(null)}
      />
    </>
  );
}
