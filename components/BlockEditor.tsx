'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase/client';
import { BLOCK_TYPES, Block, BlockType, Visibility, filterBlocks, moveBlock, safeUrl } from '@/lib/blocks';

export default function BlockEditor({ userId }: { userId: string }) {
  const [blocks, setBlocks] = useState<Block[]>([]);
  const [menu, setMenu] = useState('');
  const [status, setStatus] = useState('');

  useEffect(() => {
    supabase
      .from('profile_blocks')
      .select('*')
      .eq('profile_id', userId)
      .order('position')
      .then(({ data }) => setBlocks((data as Block[]) ?? []));
  }, [userId]);

  async function add(type: BlockType) {
    const position = blocks.length;
    const { data, error } = await supabase
      .from('profile_blocks')
      .insert({ profile_id: userId, type, content: { text: '' }, position })
      .select()
      .single();
    if (error) return setStatus(error.message);
    setBlocks([...blocks, data as Block]);
    setMenu('');
  }

  function update(id: string, patch: Partial<Block>) {
    setBlocks(blocks.map((b) => (b.id === id ? { ...b, ...patch } : b)));
  }

  async function saveAll() {
    const rows = blocks.map((b, i) => ({ ...b, position: i, profile_id: userId }));
    const { error } = await supabase.from('profile_blocks').upsert(rows);
    setStatus(error ? error.message : 'Saved!');
  }

  async function remove(id: string) {
    await supabase.from('profile_blocks').delete().eq('id', id);
    setBlocks(blocks.filter((b) => b.id !== id));
  }

  const options = menu.startsWith('/') ? filterBlocks(menu) : [];

  return (
    <div className="space-y-3">
      {blocks.map((b, i) => (
        <div key={b.id} className="group flex items-start gap-2 rounded border bg-white p-2">
          <div className="flex flex-col">
            <button aria-label="Move up" onClick={() => setBlocks(moveBlock(blocks, i, i - 1))}>↑</button>
            <button aria-label="Move down" onClick={() => setBlocks(moveBlock(blocks, i, i + 1))}>↓</button>
          </div>
          {b.type === 'todo' && (
            <input type="checkbox" aria-label="Done" checked={!!b.content.checked}
              onChange={(e) => update(b.id, { content: { ...b.content, checked: e.target.checked } })} />
          )}
          <input
            aria-label={b.type}
            className={`flex-1 bg-transparent outline-none ${b.type === 'heading' ? 'text-xl font-bold' : ''}`}
            value={b.content.text ?? ''}
            placeholder={b.type === 'embed' ? 'https://...' : 'Type here'}
            onChange={(e) => update(b.id, { content: { ...b.content, text: e.target.value } })}
          />
          {b.type === 'embed' && safeUrl(b.content.text ?? '') && (
            <a href={safeUrl(b.content.text ?? '')!} target="_blank" rel="noopener noreferrer nofollow" className="text-indigo-600 underline">Open</a>
          )}
          <select aria-label="Who can see this" value={b.visibility}
            onChange={(e) => update(b.id, { visibility: e.target.value as Visibility })}>
            <option value="public">Public</option>
            <option value="school">School</option>
            <option value="private">Private</option>
          </select>
          <button aria-label="Delete block" onClick={() => remove(b.id)}>✕</button>
        </div>
      ))}

      <div className="relative">
        <input
          aria-label="Add a block"
          className="w-full rounded border p-2"
          placeholder="Type / to add a block"
          value={menu}
          onChange={(e) => setMenu(e.target.value)}
        />
        {options.length > 0 && (
          <ul className="absolute z-10 mt-1 w-full rounded border bg-white shadow">
            {options.map((o) => (
              <li key={o.type}>
                <button className="w-full p-2 text-left hover:bg-stone-100" onClick={() => add(o.type)}>
                  <span className="font-medium">{o.label}</span>
                  <span className="ml-2 text-sm text-stone-500">{o.hint}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <button onClick={saveAll} className="rounded-lg bg-indigo-600 px-4 py-2 text-white">Save profile</button>
      {status && <p role="status" className="text-sm">{status}</p>}
      <p className="text-xs text-stone-500">{BLOCK_TYPES.length} block types available.</p>
    </div>
  );
}
