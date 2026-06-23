import { describe, expect, it } from 'vitest';
import { WORD_POOL } from './wordList.js';

describe('WORD_POOL', () => {
  it('has at least 1000 words', () => {
    expect(WORD_POOL.length).toBeGreaterThanOrEqual(1000);
  });

  it('has no duplicate words', () => {
    expect(new Set(WORD_POOL).size).toBe(WORD_POOL.length);
  });

  it('has no empty entries', () => {
    expect(WORD_POOL.every((w) => w.trim().length >= 1)).toBe(true);
  });

  it('keeps substring conflicts below a reasonable threshold', () => {
    const conflicts: string[] = [];
    for (let i = 0; i < WORD_POOL.length; i++) {
      for (let j = i + 1; j < WORD_POOL.length; j++) {
        const a = WORD_POOL[i].toLowerCase();
        const b = WORD_POOL[j].toLowerCase();
        if (a.includes(b) || b.includes(a)) {
          conflicts.push(`${WORD_POOL[i]} ↔ ${WORD_POOL[j]}`);
        }
      }
    }
    // Chinese compound words inevitably share substrings; keep pool playable.
    expect(conflicts.length).toBeLessThan(120);
  });
});
