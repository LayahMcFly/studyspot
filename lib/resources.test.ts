import { describe, expect, it } from 'vitest';
import { classifyUrl, validatePdf, safeFileName } from './resources';

describe('classifyUrl', () => {
  it('detects YouTube', () => {
    const r = classifyUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ');
    expect(r?.kind).toBe('video');
    expect(r?.embedUrl).toBe('https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ');
  });
  it('detects youtu.be and Vimeo', () => {
    expect(classifyUrl('https://youtu.be/dQw4w9WgXcQ')?.kind).toBe('video');
    expect(classifyUrl('https://vimeo.com/123456')?.embedUrl).toBe('https://player.vimeo.com/video/123456');
  });
  it('detects pdf and plain links', () => {
    expect(classifyUrl('https://example.com/notes.pdf')?.kind).toBe('pdf');
    expect(classifyUrl('https://example.com/page')?.kind).toBe('link');
  });
  it('rejects unsafe or invalid urls', () => {
    expect(classifyUrl('javascript:alert(1)')).toBeNull();
    expect(classifyUrl('data:text/html,hi')).toBeNull();
    expect(classifyUrl('nope')).toBeNull();
  });
});

describe('validatePdf', () => {
  it('accepts a small pdf', () => {
    expect(validatePdf({ name: 'a.pdf', type: 'application/pdf', size: 1000 })).toBeNull();
  });
  it('rejects wrong type, too big, empty', () => {
    expect(validatePdf({ name: 'a.exe', type: 'application/x-msdownload', size: 10 })).not.toBeNull();
    expect(validatePdf({ name: 'a.pdf', type: 'application/pdf', size: 21 * 1024 * 1024 })).not.toBeNull();
    expect(validatePdf({ name: 'a.pdf', type: 'application/pdf', size: 0 })).not.toBeNull();
  });
  it('cleans file names', () => {
    expect(safeFileName('my notes (1).pdf')).toBe('my_notes_1_.pdf');
  });
});
