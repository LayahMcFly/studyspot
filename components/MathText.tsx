import { Fragment } from 'react';
import katex from 'katex';
import GraphView from '@/components/GraphView';
import ElementCard from '@/components/ElementCard';
import DataChart from '@/components/DataChart';

const TOKEN = /(\[\[(?:graph|element|data):[^\]\n]{1,1500}\]\])/g;
const SPLIT = /(\$\$[\s\S]+?\$\$|\$[^\s$](?:[^$\n]*?[^\s$])?\$(?!\d))/g;

function render(src: string, displayMode: boolean): string {
  return katex.renderToString(src, { displayMode, throwOnError: false, trust: false, output: 'html' });
}

function MathPart({ text }: { text: string }) {
  const parts = text.split(SPLIT);
  return (
    <>
      {parts.map((p, i) => {
        if (i % 2 === 0) return <Fragment key={i}>{p}</Fragment>;
        if (p.startsWith('$$')) {
          return <span key={i} className="my-2 block overflow-x-auto" dangerouslySetInnerHTML={{ __html: render(p.slice(2, -2), true) }} />;
        }
        return <span key={i} dangerouslySetInnerHTML={{ __html: render(p.slice(1, -1), false) }} />;
      })}
    </>
  );
}

export default function MathText({ text }: { text: string }) {
  const parts = text.split(TOKEN);
  return (
    <>
      {parts.map((p, i) => {
        if (i % 2 === 0) return <MathPart key={i} text={p} />;
        const m = /^\[\[(graph|element|data):([\s\S]*)\]\]$/.exec(p);
        if (!m) return <Fragment key={i}>{p}</Fragment>;
        if (m[1] === 'graph') return <GraphView key={i} spec={m[2]} />;
        if (m[1] === 'data') return <DataChart key={i} spec={m[2]} />;
        return <ElementCard key={i} symbol={m[2]} />;
      })}
    </>
  );
}
