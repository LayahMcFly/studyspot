export type Block =
  | { kind: 'heading'; level: 1 | 2 | 3; text: string }
  | { kind: 'list'; ordered: boolean; items: string[] }
  | { kind: 'paragraph'; text: string };

export type InlineKind = 'text' | 'bold' | 'italic' | 'code';
export interface Inline { kind: InlineKind; text: string }

const HEADING = /^(#{1,3})\s+(.+?)\s*#*\s*$/;
const BULLET = /^\s*[-*]\s+(.+)$/;
const NUMBERED = /^\s*\d+[.)]\s+(.+)$/;
const INLINE = /(\*\*[^*\n]+?\*\*|`[^`\n]+`|\*[^*\s](?:[^*\n]*[^*\s])?\*)/;

export function parseBlocks(text: string): Block[] {
  const blocks: Block[] = [];
  let para: string[] = [];
  let list: { ordered: boolean; items: string[] } | null = null;

  const flushPara = () => {
    if (para.length > 0) blocks.push({ kind: 'paragraph', text: para.join('\n') });
    para = [];
  };
  const flushList = () => {
    if (list) blocks.push({ kind: 'list', ordered: list.ordered, items: list.items });
    list = null;
  };

  for (const line of text.split('\n')) {
    const h = HEADING.exec(line);
    const b = BULLET.exec(line);
    const n = NUMBERED.exec(line);
    if (h) {
      flushPara(); flushList();
      blocks.push({ kind: 'heading', level: h[1].length as 1 | 2 | 3, text: h[2] });
    } else if (b || n) {
      flushPara();
      const ordered = !b;
      if (!list || list.ordered !== ordered) { flushList(); list = { ordered, items: [] }; }
      list.items.push(((b ?? n) as RegExpExecArray)[1]);
    } else if (line.trim() === '') {
      flushPara(); flushList();
    } else {
      flushList();
      para.push(line);
    }
  }
  flushPara(); flushList();
  return blocks;
}

export function parseInline(text: string): Inline[] {
  return text.split(INLINE).flatMap((p, i): Inline[] => {
    if (p === '') return [];
    if (i % 2 === 0) return [{ kind: 'text', text: p }];
    if (p.startsWith('**')) return [{ kind: 'bold', text: p.slice(2, -2) }];
    if (p.startsWith('`')) return [{ kind: 'code', text: p.slice(1, -1) }];
    return [{ kind: 'italic', text: p.slice(1, -1) }];
  });
}
