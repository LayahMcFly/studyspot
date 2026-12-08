import { Fragment } from 'react';
import katex from 'katex';

const SPLIT = /(\$\$[\s\S]+?\$\$|\$[^\s$](?:[^$\n]*?[^\s$])?\$(?!\d))/g;

function render(src: string, displayMode: boolean): string {
  return katex.renderToString(src, { displayMode, throwOnError: false, trust: false, output: 'html' });
}

export default function MathText({ text }: { text: string }) {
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
