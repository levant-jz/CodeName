import { describe, expect, it } from 'vitest';
import { guessOutcomeLabel, timeoutLabel } from './gameActions.js';
import type { GameActionGuess, GameActionTimeout } from './types.js';

describe('gameActions', () => {
  it('labels guess outcomes', () => {
    const base: GameActionGuess = {
      type: 'guess',
      id: '1',
      playerId: 'p',
      nickname: 'A',
      team: 'red',
      word: '火车',
      cardType: 'red',
      correct: true,
      createdAt: 0,
    };
    expect(guessOutcomeLabel(base)).toBe('正确');
    expect(guessOutcomeLabel({ ...base, correct: false, cardType: 'assassin' })).toBe('刺客');
  });

  it('labels timeouts', () => {
    const clueTimeout: GameActionTimeout = {
      type: 'timeout',
      id: '1',
      team: 'red',
      phase: 'clue',
      createdAt: 0,
    };
    expect(timeoutLabel(clueTimeout)).toBe('出词超时 · 盲猜');
    expect(timeoutLabel({ ...clueTimeout, phase: 'guess' })).toBe('猜词超时 · 回合结束');
  });
});
