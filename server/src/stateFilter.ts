import type { Room, RoomView, Team, WordCard, Player, Role } from '@codenames/shared';
import { getMaxGuessesThisTurn } from '@codenames/shared';

export function filterRoomForPlayer(room: Room, playerId: string): RoomView {
  const me = room.players.find((p) => p.id === playerId);
  const isSpymaster = me?.role === 'spymaster';
  const myTeam = me?.team;

  const board = room.board.map((card) => filterCard(card, isSpymaster, room.phase));

  const maxGuessesThisTurn = getMaxGuessesThisTurn(room.blindGuess, room.currentClue);

  const canGiveClue =
    room.phase === 'playing' &&
    room.turnPhase === 'clue' &&
    me?.role === 'spymaster' &&
    me?.team === room.currentTeam;

  const canGuess =
    room.phase === 'playing' &&
    room.turnPhase === 'guess' &&
    me?.role === 'operative' &&
    me?.team === room.currentTeam &&
    room.guessesThisTurn < maxGuessesThisTurn;

  const canEndTurn =
    room.phase === 'playing' &&
    room.turnPhase === 'guess' &&
    me?.role === 'operative' &&
    me?.team === room.currentTeam;

  const canStart =
    room.phase === 'waiting' &&
    room.hostId === playerId;

  const canRematch =
    room.phase === 'ended' &&
    room.hostId === playerId;

  const canSetTimers =
    (room.phase === 'waiting' || room.phase === 'playing') &&
    room.hostId === playerId;

  return {
    code: room.code,
    hostId: room.hostId,
    maxPlayers: room.maxPlayers,
    playerCount: room.players.length,
    players: room.players.map((p) => ({
      id: p.id,
      nickname: p.nickname,
      team: p.team,
      role: p.role,
      connected: p.connected,
      isHost: p.id === room.hostId,
      isMe: p.id === playerId,
    })),
    phase: room.phase,
    board,
    startingTeam: room.startingTeam,
    currentTeam: room.currentTeam,
    turnPhase: room.turnPhase,
    currentClue: room.currentClue,
    guessesThisTurn: room.guessesThisTurn,
    maxGuessesThisTurn,
    scores: room.scores,
    winner: room.winner,
    loserTeam: room.loserTeam,
    myPlayerId: playerId,
    myTeam: myTeam,
    myRole: me?.role,
    canGiveClue,
    canGuess,
    canEndTurn,
    canStart,
    canRematch,
    timerSettings: room.timerSettings,
    turnStartedAt: room.turnStartedAt,
    blindGuess: room.blindGuess ?? false,
    canSetTimers,
    actionLog: room.actionLog ?? [],
  };
}

function filterCard(
  card: WordCard,
  isSpymaster: boolean,
  phase: Room['phase'],
): RoomView['board'][0] {
  if (phase !== 'playing' && phase !== 'ended') {
    return { id: card.id, word: card.word, revealed: false };
  }

  if (card.revealed || isSpymaster) {
    return {
      id: card.id,
      word: card.word,
      revealed: card.revealed,
      type: card.type,
    };
  }

  return { id: card.id, word: card.word, revealed: false };
}

export function findPlayer(room: Room, playerId: string): Player | undefined {
  return room.players.find((p) => p.id === playerId);
}

export function getSpymaster(room: Room, team: Team): Player | undefined {
  return room.players.find((p) => p.team === team && p.role === 'spymaster');
}

export function isOperative(room: Room, playerId: string, team: Team): boolean {
  const p = findPlayer(room, playerId);
  return p?.team === team && p?.role === 'operative';
}

export function canTakeRole(
  room: Room,
  playerId: string,
  team: Team,
  role: Role,
): string | null {
  if (role === 'spymaster') {
    const existing = room.players.find(
      (p) => p.team === team && p.role === 'spymaster' && p.id !== playerId,
    );
    if (existing) {
      return `${team === 'red' ? '红' : '蓝'}队已有间谍首脑`;
    }
  }
  return null;
}
