export const BLOCK_TYPES = [
  { type: 'heading', label: 'Heading', hint: 'Big section title' },
  { type: 'text', label: 'Text', hint: 'Plain paragraph' },
  { type: 'todo', label: 'To-do', hint: 'Checklist item' },
  { type: 'goals', label: 'Study goal', hint: 'What you are working toward' },
  { type: 'tags', label: 'Subjects', hint: 'Comma separated tags' },
  { type: 'embed', label: 'Link', hint: 'Website, video, or PDF link' },
] as const;

export type BlockType = (typeof BLOCK_TYPES)[number]['type'];
export type Visibility = 'public' | 'school' | 'private';

export interface Block {
  id: string;
  type: BlockType;
  content: { text?: string; checked?: boolean };
  position: number;
  visibility: Visibility;
}

export function filterBlocks(query: string, types = BLOCK_TYPES) {
  const q = query.trim().toLowerCase().replace(/^\//, '');
  return types.filter((t) => t.label.toLowerCase().includes(q) || t.type.includes(q));
}

export function moveBlock<T>(items: T[], from: number, to: number): T[] {
  if (to < 0 || to >= items.length || from === to) return items;
  const next = [...items];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

export function safeUrl(input: string): string | null {
  try {
    const u = new URL(input);
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.toString() : null;
  } catch {
    return null;
  }
}
