import type { Team, WordCard, Clue } from './types.js';
import {
  ASSASSIN_CARDS,
  BLUE_CARDS,
  BOARD_SIZE,
  BLIND_GUESS_MAX,
  MIN_PLAYERS,
  MIN_TIMER_SEC,
  MAX_TIMER_SEC,
  NEUTRAL_CARDS,
  RED_CARDS,
  STARTING_TEAM_EXTRA,
} from './constants.js';

function shuffle<T>(array: T[]): T[] {
  const result = [...array];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function pickWords(wordPool: string[], count = BOARD_SIZE): string[] {
  if (wordPool.length < count) {
    throw new Error(`词库不足，需要至少 ${count} 个词`);
  }
  return shuffle(wordPool).slice(0, count);
}

export function generateBoard(words: string[], startingTeam: Team): WordCard[] {
  if (words.length !== BOARD_SIZE) {
    throw new Error(`需要 ${BOARD_SIZE} 个词`);
  }

  const startingCount = RED_CARDS + (startingTeam === 'red' ? STARTING_TEAM_EXTRA : 0);
  const otherCount = BLUE_CARDS + (startingTeam === 'blue' ? STARTING_TEAM_EXTRA : 0);

  const types: WordCard['type'][] = [
    ...Array(startingTeam === 'red' ? startingCount : otherCount).fill(startingTeam),
    ...Array(startingTeam === 'red' ? otherCount : startingCount).fill(
      startingTeam === 'red' ? 'blue' : 'red',
    ),
    ...Array(NEUTRAL_CARDS).fill('neutral'),
    ...Array(ASSASSIN_CARDS).fill('assassin'),
  ];

  const shuffledTypes = shuffle(types);
  const shuffledWords = shuffle(words);

  return shuffledWords.map((word, id) => ({
    id,
    word,
    type: shuffledTypes[id],
    revealed: false,
  }));
}

export function initialScores(startingTeam: Team): { red: number; blue: number } {
  return {
    red: RED_CARDS + (startingTeam === 'red' ? STARTING_TEAM_EXTRA : 0),
    blue: BLUE_CARDS + (startingTeam === 'blue' ? STARTING_TEAM_EXTRA : 0),
  };
}

export function validateClue(clueWord: string, board: WordCard[]): string | null {
  const trimmed = clueWord.trim();
  if (!trimmed) {
    return '线索词不能为空';
  }
  if (/\s/.test(trimmed)) {
    return '线索词只能是一个词';
  }

  const normalized = trimmed.toLowerCase();
  for (const card of board) {
    const boardWord = card.word.toLowerCase();
    if (
      normalized === boardWord ||
      boardWord.includes(normalized) ||
      normalized.includes(boardWord)
    ) {
      return '线索词不能与棋盘上的词相同或包含';
    }
  }

  return null;
}

export function checkWin(scores: { red: number; blue: number }): Team | undefined {
  if (scores.red === 0) return 'red';
  if (scores.blue === 0) return 'blue';
  return undefined;
}

export function applyGuess(
  board: WordCard[],
  cardId: number,
  guessingTeam: Team,
  scores: { red: number; blue: number },
): {
  board: WordCard[];
  scores: { red: number; blue: number };
  turnEnded: boolean;
  winner?: Team;
  loserTeam?: Team;
  nextTeam?: Team;
} {
  const card = board.find((c) => c.id === cardId);
  if (!card) {
    throw new Error('无效的卡片');
  }
  if (card.revealed) {
    throw new Error('该词已被揭示');
  }

  const newBoard = board.map((c) =>
    c.id === cardId ? { ...c, revealed: true } : c,
  );
  const newScores = { ...scores };

  if (card.type === 'assassin') {
    const otherTeam: Team = guessingTeam === 'red' ? 'blue' : 'red';
    return {
      board: newBoard,
      scores: newScores,
      turnEnded: true,
      winner: otherTeam,
      loserTeam: guessingTeam,
    };
  }

  if (card.type === 'neutral') {
    return {
      board: newBoard,
      scores: newScores,
      turnEnded: true,
      nextTeam: flipTeam(guessingTeam),
    };
  }

  newScores[card.type] -= 1;
  const winner = checkWin(newScores);
  if (winner) {
    return {
      board: newBoard,
      scores: newScores,
      turnEnded: true,
      winner,
    };
  }

  if (card.type !== guessingTeam) {
    return {
      board: newBoard,
      scores: newScores,
      turnEnded: true,
      nextTeam: flipTeam(guessingTeam),
    };
  }

  return {
    board: newBoard,
    scores: newScores,
    turnEnded: false,
  };
}

export function flipTeam(team: Team): Team {
  return team === 'red' ? 'blue' : 'red';
}

export function getMaxGuessesThisTurn(
  blindGuess: boolean | undefined,
  currentClue: Clue | undefined,
): number {
  if (blindGuess) return BLIND_GUESS_MAX;
  if (!currentClue) return 0;
  return currentClue.number + 1;
}

export function validateTimerSeconds(seconds: number): string | null {
  if (!Number.isInteger(seconds) || seconds < MIN_TIMER_SEC || seconds > MAX_TIMER_SEC) {
    return `时间须在 ${MIN_TIMER_SEC}–${MAX_TIMER_SEC} 秒之间（0 表示无限制）`;
  }
  return null;
}

export function randomStartingTeam(): Team {
  return Math.random() < 0.5 ? 'red' : 'blue';
}

export function canStartGame(players: { team?: Team; role?: string }[]): string | null {
  if (players.length < MIN_PLAYERS) {
    return `至少需要 ${MIN_PLAYERS} 名玩家`;
  }

  for (const team of ['red', 'blue'] as const) {
    const teamPlayers = players.filter((p) => p.team === team);
    const spymasters = teamPlayers.filter((p) => p.role === 'spymaster');
    const operatives = teamPlayers.filter((p) => p.role === 'operative');

    if (spymasters.length !== 1) {
      return `${team === 'red' ? '红' : '蓝'}队需要恰好 1 名间谍首脑`;
    }
    if (operatives.length < 1) {
      return `${team === 'red' ? '红' : '蓝'}队至少需要 1 名特工`;
    }
  }

  return null;
}
