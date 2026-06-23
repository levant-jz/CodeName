export type Team = 'red' | 'blue';
export type CardType = 'red' | 'blue' | 'neutral' | 'assassin';
export type Phase = 'waiting' | 'teamSetup' | 'playing' | 'ended';
export type TurnPhase = 'clue' | 'guess';
export type Role = 'spymaster' | 'operative';

export interface Player {
  id: string;
  nickname: string;
  team?: Team;
  role?: Role;
  connected: boolean;
}

export interface WordCard {
  id: number;
  word: string;
  type: CardType;
  revealed: boolean;
}

export interface Clue {
  word: string;
  number: number;
}

/** 间谍首脑给出的线索 */
export interface GameActionClue {
  type: 'clue';
  id: string;
  playerId: string;
  nickname: string;
  team: Team;
  word: string;
  number: number;
  createdAt: number;
}

/** 特工猜词记录 */
export interface GameActionGuess {
  type: 'guess';
  id: string;
  playerId: string;
  nickname: string;
  team: Team;
  word: string;
  cardType: CardType;
  correct: boolean;
  createdAt: number;
}

/** 阶段超时记录 */
export interface GameActionTimeout {
  type: 'timeout';
  id: string;
  team: Team;
  phase: 'clue' | 'guess';
  createdAt: number;
}

export type GameAction = GameActionClue | GameActionGuess | GameActionTimeout;

export interface TimerSettings {
  spymasterSeconds: number;
  operativeSeconds: number;
}

export interface Room {
  code: string;
  hostId: string;
  maxPlayers: number;
  players: Player[];
  phase: Phase;
  board: WordCard[];
  startingTeam: Team;
  currentTeam: Team;
  turnPhase: TurnPhase;
  currentClue?: Clue;
  guessesThisTurn: number;
  scores: { red: number; blue: number };
  winner?: Team;
  loserTeam?: Team;
  timerSettings: TimerSettings;
  /** 当前阶段开始时间（毫秒时间戳，服务端） */
  turnStartedAt?: number;
  /** 间谍首脑出词超时后，特工盲猜模式 */
  blindGuess?: boolean;
  /** 本局行动历史 */
  actionLog?: GameAction[];
}

/** Client-facing card view (type may be hidden) */
export interface WordCardView {
  id: number;
  word: string;
  revealed: boolean;
  type?: CardType;
}

export interface PlayerView {
  id: string;
  nickname: string;
  team?: Team;
  role?: Role;
  connected: boolean;
  isHost: boolean;
  isMe: boolean;
}

export interface RoomView {
  code: string;
  hostId: string;
  maxPlayers: number;
  playerCount: number;
  players: PlayerView[];
  phase: Phase;
  board: WordCardView[];
  startingTeam: Team;
  currentTeam: Team;
  turnPhase: TurnPhase;
  currentClue?: Clue;
  guessesThisTurn: number;
  maxGuessesThisTurn: number;
  scores: { red: number; blue: number };
  winner?: Team;
  loserTeam?: Team;
  myPlayerId: string;
  myTeam?: Team;
  myRole?: Role;
  canGiveClue: boolean;
  canGuess: boolean;
  canEndTurn: boolean;
  canStart: boolean;
  canRematch: boolean;
  timerSettings: TimerSettings;
  turnStartedAt?: number;
  blindGuess: boolean;
  canSetTimers: boolean;
  actionLog: GameAction[];
}

export interface GuessResult {
  board: WordCard[];
  scores: { red: number; blue: number };
  turnEnded: boolean;
  winner?: Team;
  loserTeam?: Team;
  nextTeam?: Team;
}
