import { describe, expect, it } from 'vitest';
import { checkMessage } from './moderation';

describe('checkMessage', () => {
  it('accepts a normal message', () => expect(checkMessage('Can you explain problem 4?')).toBeNull());
  it('rejects empty', () => expect(checkMessage('   ')).not.toBeNull());
  it('rejects too long', () => expect(checkMessage('a b '.repeat(600))).not.toBeNull());
  it('rejects link spam', () => {
    expect(checkMessage('https://a.com https://b.com https://c.com https://d.com')).not.toBeNull();
    expect(checkMessage('see https://a.com and https://b.com')).toBeNull();
  });
  it('rejects repeated characters', () => expect(checkMessage('a'.repeat(20))).not.toBeNull());
});
