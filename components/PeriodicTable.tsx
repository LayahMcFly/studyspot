'use client';

import { ELEMENTS, CATEGORY_STYLES } from '@/lib/elements';

interface Props {
  selected?: string;
  onPick: (symbol: string) => void;
}

export default function PeriodicTable({ selected, onPick }: Props) {
  return (
    <div className="overflow-x-auto">
      <div
        className="grid gap-1"
        style={{ minWidth: 640, gridTemplateColumns: 'repeat(18, minmax(32px, 1fr))', gridTemplateRows: 'repeat(7, auto) 10px repeat(2, auto)' }}
      >
        {ELEMENTS.map((e) => (
          <button
            type="button"
            key={e.z}
            title={`${e.name} (${e.z})`}
            aria-label={e.name}
            aria-pressed={selected === e.symbol}
            onClick={() => onPick(e.symbol)}
            style={{ gridRow: e.row, gridColumn: e.col }}
            className={`rounded border px-0.5 py-1 text-center leading-tight ${CATEGORY_STYLES[e.category] ?? ''} ${selected === e.symbol ? 'ring-2 ring-indigo-600' : ''}`}
          >
            <span className="block text-[9px]">{e.z}</span>
            <span className="block text-sm font-bold">{e.symbol}</span>
          </button>
        ))}
        <div aria-hidden style={{ gridRow: 6, gridColumn: 3 }} className="rounded border border-dashed p-0.5 text-center text-[9px] text-stone-500">57-71</div>
        <div aria-hidden style={{ gridRow: 7, gridColumn: 3 }} className="rounded border border-dashed p-0.5 text-center text-[9px] text-stone-500">89-103</div>
      </div>
    </div>
  );
}
