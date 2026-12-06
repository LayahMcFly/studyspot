import { describe, expect, it } from 'vitest';
import { filterBlocks, moveBlock, safeUrl } from './blocks';

describe('blocks', () => {
  it('slash filter finds to-do', () => {
    expect(filterBlocks('/to').map((b) => b.type)).toContain('todo');
  });
  it('moves items', () => {
    expect(moveBlock([1, 2, 3], 0, 2)).toEqual([2, 3, 1]);
    expect(moveBlock([1, 2, 3], 0, -1)).toEqual([1, 2, 3]);
  });
  it('rejects unsafe urls', () => {
    expect(safeUrl('javascript:alert(1)')).toBeNull();
    expect(safeUrl('not a url')).toBeNull();
    expect(safeUrl('https://example.com/a.pdf')).toBe('https://example.com/a.pdf');
  });
});
