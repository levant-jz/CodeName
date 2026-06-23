import { describe, expect, it } from 'vitest';
import {
  applyGuess,
  generateBoard,
  initialScores,
  validateClue,
  checkWin,
  canStartGame,
} from './gameLogic.js';

describe('generateBoard', () => {
  it('creates 25 cards with correct distribution for red start', () => {
    const words = Array.from({ length: 25 }, (_, i) => `词${i}`);
    const board = generateBoard(words, 'red');
    expect(board).toHaveLength(25);

    const types = board.map((c) => c.type);
    expect(types.filter((t) => t === 'red')).toHaveLength(9);
    expect(types.filter((t) => t === 'blue')).toHaveLength(8);
    expect(types.filter((t) => t === 'neutral')).toHaveLength(7);
    expect(types.filter((t) => t === 'assassin')).toHaveLength(1);
  });

  it('creates 25 cards with correct distribution for blue start', () => {
    const words = Array.from({ length: 25 }, (_, i) => `词${i}`);
    const board = generateBoard(words, 'blue');
    const types = board.map((c) => c.type);
    expect(types.filter((t) => t === 'red')).toHaveLength(8);
    expect(types.filter((t) => t === 'blue')).toHaveLength(9);
  });
});

describe('applyGuess', () => {
  const words = Array.from({ length: 25 }, (_, i) => `词${i}`);
  let board = generateBoard(words, 'red');
  let scores = initialScores('red');

  it('ends turn on neutral guess', () => {
    const neutral = board.find((c) => c.type === 'neutral')!;
    const result = applyGuess(board, neutral.id, 'red', scores);
    expect(result.turnEnded).toBe(true);
    expect(result.nextTeam).toBe('blue');
  });

  it('assassin causes immediate loss', () => {
    board = generateBoard(words, 'red');
    scores = initialScores('red');
    const assassin = board.find((c) => c.type === 'assassin')!;
    const result = applyGuess(board, assassin.id, 'red', scores);
    expect(result.winner).toBe('blue');
    expect(result.loserTeam).toBe('red');
  });

  it('correct guess continues turn', () => {
    board = generateBoard(words, 'red');
    scores = initialScores('red');
    const red = board.find((c) => c.type === 'red')!;
    const result = applyGuess(board, red.id, 'red', scores);
    expect(result.turnEnded).toBe(false);
    expect(result.scores.red).toBe(scores.red - 1);
  });

  it('opponent card ends turn', () => {
    board = generateBoard(words, 'red');
    scores = initialScores('red');
    const blue = board.find((c) => c.type === 'blue')!;
    const result = applyGuess(board, blue.id, 'red', scores);
    expect(result.turnEnded).toBe(true);
    expect(result.scores.blue).toBe(scores.blue - 1);
  });
});

describe('validateClue', () => {
  const words = Array.from({ length: 25 }, (_, i) => `词${i}`);
  const board = generateBoard(words, 'red');

  it('rejects empty clue', () => {
    expect(validateClue('', board)).not.toBeNull();
  });

  it('rejects clue matching board word', () => {
    expect(validateClue(board[0].word, board)).not.toBeNull();
  });

  it('accepts valid clue', () => {
    expect(validateClue('动物', board)).toBeNull();
  });
});

describe('checkWin', () => {
  it('detects red win', () => {
    expect(checkWin({ red: 0, blue: 3 })).toBe('red');
  });
});

describe('canStartGame', () => {
  const validPlayers = [
    { team: 'red' as const, role: 'spymaster' },
    { team: 'red' as const, role: 'operative' },
    { team: 'blue' as const, role: 'spymaster' },
    { team: 'blue' as const, role: 'operative' },
  ];

  it('allows valid setup', () => {
    expect(canStartGame(validPlayers)).toBeNull();
  });

  it('rejects too few players', () => {
    expect(canStartGame(validPlayers.slice(0, 2))).not.toBeNull();
  });
});
