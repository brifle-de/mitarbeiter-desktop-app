import { describe, expect, it } from 'vitest';
import { formatIdList } from './idList';

describe('formatIdList', () => {
  it('lists up to five IDs as they are', () => {
    expect(formatIdList(['1', '2', '3'])).toBe('1, 2, 3');
    expect(formatIdList(['1', '2', '3', '4', '5'])).toBe('1, 2, 3, 4, 5');
  });
  it('cuts longer lists and says how many are left', () => {
    const ids = Array.from({ length: 17 }, (_, i) => String(23931700142 + i));
    expect(formatIdList(ids)).toBe('23931700142, 23931700143, 23931700144, 23931700145, 23931700146, … (+12)');
  });
  it('counts each ID once', () => {
    expect(formatIdList(['7', '7', '8'])).toBe('7, 8');
  });
});
