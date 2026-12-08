import { findElement, massLabel, CATEGORY_STYLES } from '@/lib/elements';

export default function ElementCard({ symbol }: { symbol: string }) {
  const e = findElement(symbol);
  if (!e) return <span>[element: {symbol}]</span>;
  return (
    <span className={`my-2 flex w-fit items-center gap-4 rounded border p-3 ${CATEGORY_STYLES[e.category] ?? ''}`}>
      <span className="block text-center">
        <span className="block text-xs">{e.z}</span>
        <span className="block text-3xl font-bold">{e.symbol}</span>
        <span className="block text-xs">{massLabel(e)}</span>
      </span>
      <span className="block text-sm">
        <span className="block font-semibold">{e.name}</span>
        <span className="block capitalize">{e.category}</span>
        <span className="block">Period {e.period}{e.group ? `, group ${e.group}` : ', f-block'}</span>
      </span>
    </span>
  );
}
