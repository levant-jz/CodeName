import type { CardType, GameActionGuess, GameActionTimeout, Team } from './types.js';

export const ACTION_LOG_MAX = 200;

export function cardTypeLabel(type: CardType): string {
  switch (type) {
    case 'red':
      return '红队';
    case 'blue':
      return '蓝队';
    case 'neutral':
      return '中性';
    case 'assassin':
      return '刺客';
  }
}

export function teamLabel(team: Team): string {
  return team === 'red' ? '红队' : '蓝队';
}

export function guessOutcomeLabel(action: GameActionGuess): string {
  if (action.correct) return '正确';
  if (action.cardType === 'assassin') return '刺客';
  return `错误（${cardTypeLabel(action.cardType)}）`;
}

export function timeoutLabel(action: GameActionTimeout): string {
  if (action.phase === 'clue') return '出词超时 · 盲猜';
  return '猜词超时 · 回合结束';
}
