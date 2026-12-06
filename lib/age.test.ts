import { describe, expect, it } from 'vitest';
import { isAllowedAge } from './age';

const today = new Date('2026-12-05');

describe('isAllowedAge', () => {
  it('blocks under 13', () => expect(isAllowedAge('2015-01-01', today)).toBe(false));
  it('allows 13', () => expect(isAllowedAge('2013-12-05', today)).toBe(true));
  it('allows 16', () => expect(isAllowedAge('2010-06-01', today)).toBe(true));
  it('blocks adults', () => expect(isAllowedAge('1990-01-01', today)).toBe(false));
});
