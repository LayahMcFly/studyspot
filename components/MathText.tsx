import { Fragment } from 'react';
import katex from 'katex';
import GraphView from '@/components/GraphView';
import ElementCard from '@/components/ElementCard';
import DataChart from '@/components/DataChart';
import PlaneBoard from '@/components/PlaneBoard';
import { parseBlocks, parseInline } from '@/lib/markdown';

const TOKEN = /(\[\[(?:graph|element|data|plane):[^\]\n]{1,1500}\]\])/g;
const SPLIT = /(\$\$[\s\S]+?\$\$|\$[^\s$](?:[^$\n]*?[^\s$])?\$(?!\d))/g;

function render(src: string, displayMode: boolean): string {
  return katex.renderToString(src, { displayMode, throwOnError: false, trust: false, output: 'html' });
}

function Inlines({ text }: { text: string }) {
  return (
    <>
      {parseInline(text).map((t, i) => {
        if (t.kind === 'bold') return <strong key={i}>{t.text}</strong>;
        if (t.kind === 'italic') return <em key={i}>{t.text}</em>;
        if (t.kind === 'code') return <code key={i} className="rounded bg-stone-100 px-1 text-sm">{t.text}</code>;
        return <Fragment key={i}>{t.text}</Fragment>;
      })}
    </>
  );
}

function MathPart({ text }: { text: string }) {
  const parts = text.split(SPLIT);
  return (
    <>
      {parts.map((p, i) => {
        if (i % 2 === 0) return <Inlines key={i} text={p} />;
        if (p.startsWith('$$')) {
          return <span key={i} className="my-2 block overflow-x-auto" dangerouslySetInnerHTML={{ __html: render(p.slice(2, -2), true) }} />;
        }
        return <span key={i} dangerouslySetInnerHTML={{ __html: render(p.slice(1, -1), false) }} />;
      })}
    </>
  );
}

function TextBlocks({ text }: { text: string }) {
  return (
    <>
      {parseBlocks(text).map((b, i) => {
        if (b.kind === 'heading') {
          const size = b.level === 1 ? 'text-xl font-bold' : b.level === 2 ? 'text-lg font-semibold' : 'font-semibold';
          return (
            <span key={i} role="heading" aria-level={b.level + 1} className={`mb-1 mt-3 block ${size}`}>
              <MathPart text={b.text} />
            </span>
          );
        }
        if (b.kind === 'list') {
          return (
            <span key={i} role="list" className="my-1 block">
              {b.items.map((item, j) => (
                <span key={j} role="listitem" className="relative block pl-6">
                  <span aria-hidden="true" className="absolute left-0 w-5 text-right">{b.ordered ? `${j + 1}.` : '\u2022'}</span>
                  <MathPart text={item} />
                </span>
              ))}
            </span>
          );
        }
        return (
          <span key={i} className="my-1 block whitespace-pre-wrap">
            <MathPart text={b.text} />
          </span>
        );
      })}
    </>
  );
}

export default function MathText({ text }: { text: string }) {
  const parts = text.split(TOKEN);
  return (
    <>
      {parts.map((p, i) => {
        if (i % 2 === 0) return <TextBlocks key={i} text={p} />;
        const m = /^\[\[(graph|element|data|plane):([\s\S]*)\]\]$/.exec(p);
        if (!m) return <Fragment key={i}>{p}</Fragment>;
        if (m[1] === 'graph') return <GraphView key={i} spec={m[2]} />;
        if (m[1] === 'data') return <DataChart key={i} spec={m[2]} />;
        if (m[1] === 'plane') return <PlaneBoard key={i} spec={m[2]} />;
        return <ElementCard key={i} symbol={m[2]} />;
      })}
    </>
  );
}
