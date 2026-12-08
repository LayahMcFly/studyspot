'use client';

import { useEffect } from 'react';

interface Props {
  open: boolean;
  title: string;
  message: string;
  yesLabel?: string;
  noLabel?: string;
  busy?: boolean;
  onYes: () => void;
  onNo: () => void;
}

export default function ConfirmDialog({ open, title, message, yesLabel = 'Yes', noLabel = 'No', busy = false, onYes, onNo }: Props) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onNo(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onNo]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={onNo}>
      <div role="dialog" aria-modal="true" aria-labelledby="confirm-title" className="w-full max-w-sm rounded-xl bg-white p-5 shadow-xl" onClick={(e) => e.stopPropagation()}>
        <h2 id="confirm-title" className="text-lg font-semibold">{title}</h2>
        <p className="mt-2 text-sm text-stone-700">{message}</p>
        <div className="mt-4 flex justify-end gap-2">
          <button autoFocus onClick={onNo} disabled={busy} className="rounded-lg border px-4 py-2">{noLabel}</button>
          <button onClick={onYes} disabled={busy} className="rounded-lg bg-red-600 px-4 py-2 text-white disabled:opacity-60">{busy ? 'Deleting...' : yesLabel}</button>
        </div>
      </div>
    </div>
  );
}
