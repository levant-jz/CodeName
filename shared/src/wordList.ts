import wordsData from './data/words-zh.json' with { type: 'json' };

export const WORD_POOL: string[] = wordsData.words;

export function getRandomWords(count: number): string[] {
  const pool = [...WORD_POOL];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, count);
}
