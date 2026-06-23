import { nanoid } from 'nanoid';
import {
  MAX_PLAYERS,
  RECONNECT_TIMEOUT_MS,
  ROOM_CODE_CHARS,
  ROOM_CODE_LENGTH,
  DEFAULT_SPYMASTER_TIME_SEC,
  DEFAULT_OPERATIVE_TIME_SEC,
  type Room,
  type Player,
  type Team,
  type Role,
  canStartGame,
  generateBoard,
  getRandomWords,
  getMaxGuessesThisTurn,
  initialScores,
  randomStartingTeam,
  validateClue,
  validateTimerSeconds,
  applyGuess,
  flipTeam,
  BOARD_SIZE,
  type ChatMessage,
  CHAT_MAX_MESSAGES,
  CHAT_RATE_MS,
  validateChatText,
  validateStickerId,
  canPlayerSendChat,
  ACTION_LOG_MAX,
  type GameAction,
} from '@codenames/shared';

import { loadPersistedRooms, savePersistedRooms } from './roomPersistence.js';

interface StoredRoom extends Room {
  disconnectTimers: Map<string, ReturnType<typeof setTimeout>>;
  phaseTimer?: ReturnType<typeof setTimeout>;
  chatMessages: ChatMessage[];
  chatLastSent: Map<string, number>;
}

const OFFLINE_GRACE_MS = 3000;

export type RoomNotifyEvent = 'state' | 'turnChanged' | 'ended';

export class RoomManager {
  private rooms = new Map<string, StoredRoom>();
  private playerToRoom = new Map<string, string>();
  private notify?: (roomCode: string, event: RoomNotifyEvent) => void;

  constructor() {
    for (const room of loadPersistedRooms()) {
      const stored: StoredRoom = {
        ...room,
        timerSettings: room.timerSettings ?? {
          spymasterSeconds: DEFAULT_SPYMASTER_TIME_SEC,
          operativeSeconds: DEFAULT_OPERATIVE_TIME_SEC,
        },
        blindGuess: room.blindGuess ?? false,
        actionLog: room.actionLog ?? [],
        disconnectTimers: new Map(),
        chatMessages: [],
        chatLastSent: new Map(),
      };
      this.rooms.set(room.code, stored);
      for (const p of stored.players) {
        this.playerToRoom.set(p.id, room.code);
      }
      if (stored.phase === 'playing') {
        this.restorePhaseTimer(stored);
      }
    }
    if (this.rooms.size > 0) {
      console.log(`Restored ${this.rooms.size} room(s) from disk`);
    }
  }

  setNotifyHandler(handler: (roomCode: string, event: RoomNotifyEvent) => void): void {
    this.notify = handler;
  }

  private emit(roomCode: string, event: RoomNotifyEvent = 'state'): void {
    this.notify?.(roomCode, event);
  }

  private persist(): void {
    savePersistedRooms(this.rooms);
  }

  private appendAction(room: StoredRoom, action: GameAction): void {
    if (!room.actionLog) room.actionLog = [];
    room.actionLog.push(action);
    if (room.actionLog.length > ACTION_LOG_MAX) {
      room.actionLog.splice(0, room.actionLog.length - ACTION_LOG_MAX);
    }
  }

  private normalizeCode(code: string): string {
    return code.trim().toUpperCase();
  }

  private defaultTimerSettings() {
    return {
      spymasterSeconds: DEFAULT_SPYMASTER_TIME_SEC,
      operativeSeconds: DEFAULT_OPERATIVE_TIME_SEC,
    };
  }

  generateCode(): string {
    let code: string;
    let attempts = 0;
    do {
      code = '';
      for (let i = 0; i < ROOM_CODE_LENGTH; i++) {
        code += ROOM_CODE_CHARS[Math.floor(Math.random() * ROOM_CODE_CHARS.length)];
      }
      attempts++;
    } while (this.rooms.has(code) && attempts < 100);
    return code;
  }

  createRoom(hostNickname: string): { room: Room; playerId: string } {
    const code = this.generateCode();
    const playerId = nanoid();
    const host: Player = {
      id: playerId,
      nickname: hostNickname.trim() || '玩家',
      connected: true,
    };

    const room: StoredRoom = {
      code,
      hostId: playerId,
      maxPlayers: MAX_PLAYERS,
      players: [host],
      phase: 'waiting',
      board: [],
      startingTeam: 'red',
      currentTeam: 'red',
      turnPhase: 'clue',
      guessesThisTurn: 0,
      scores: { red: 9, blue: 8 },
      timerSettings: this.defaultTimerSettings(),
      blindGuess: false,
      actionLog: [],
      disconnectTimers: new Map(),
      chatMessages: [],
      chatLastSent: new Map(),
    };

    this.rooms.set(code, room);
    this.playerToRoom.set(playerId, code);
    this.persist();
    return { room, playerId };
  }

  joinRoom(
    code: string,
    nickname: string,
  ): { room: Room; playerId: string; rejoined: boolean } | { error: string } {
    const normalized = this.normalizeCode(code);
    const trimmedNick = nickname.trim() || '玩家';
    const room = this.rooms.get(normalized);
    if (!room) {
      return { error: '房间不存在，请确认房间码正确或请房主重新创建房间' };
    }

    const existing = room.players.find(
      (p) => p.nickname.toLowerCase() === trimmedNick.toLowerCase(),
    );

    if (existing) {
      this.clearPlayerTimers(existing.id, room);
      existing.connected = true;
      this.persist();
      return { room, playerId: existing.id, rejoined: true };
    }

    if (room.phase === 'playing') {
      return { error: '游戏进行中，仅支持原昵称重新加入' };
    }
    if (room.phase !== 'waiting' && room.phase !== 'ended') {
      return { error: '无法加入' };
    }
    if (room.players.length >= MAX_PLAYERS) {
      return { error: '房间已满' };
    }

    const playerId = nanoid();
    const player: Player = {
      id: playerId,
      nickname: trimmedNick,
      connected: true,
    };

    room.players.push(player);
    this.playerToRoom.set(playerId, normalized);
    this.persist();
    return { room, playerId, rejoined: false };
  }

  private clearPlayerTimers(playerId: string, room: StoredRoom): void {
    for (const key of [`grace:${playerId}`, playerId]) {
      const timer = room.disconnectTimers.get(key);
      if (timer) {
        clearTimeout(timer);
        room.disconnectTimers.delete(key);
      }
    }
  }

  private clearPhaseTimer(room: StoredRoom): void {
    if (room.phaseTimer) {
      clearTimeout(room.phaseTimer);
      room.phaseTimer = undefined;
    }
  }

  private getPhaseDurationSec(room: StoredRoom): number {
    if (room.phase !== 'playing') return 0;
    return room.turnPhase === 'clue'
      ? room.timerSettings.spymasterSeconds
      : room.timerSettings.operativeSeconds;
  }

  private beginPhase(room: StoredRoom): void {
    room.turnStartedAt = Date.now();
    this.schedulePhaseTimer(room);
  }

  private schedulePhaseTimer(room: StoredRoom, delayMs?: number): void {
    this.clearPhaseTimer(room);
    if (room.phase !== 'playing') return;

    const durationSec = this.getPhaseDurationSec(room);
    if (durationSec <= 0) return;

    const delay = delayMs ?? durationSec * 1000;
    room.phaseTimer = setTimeout(() => {
      this.handlePhaseTimeout(room.code);
    }, delay);
  }

  private restorePhaseTimer(room: StoredRoom): void {
    if (room.phase !== 'playing' || !room.turnStartedAt) {
      this.beginPhase(room);
      return;
    }
    this.rescheduleCurrentPhaseTimer(room);
  }

  private rescheduleCurrentPhaseTimer(room: StoredRoom): void {
    this.clearPhaseTimer(room);
    if (room.phase !== 'playing' || !room.turnStartedAt) return;

    const durationSec = this.getPhaseDurationSec(room);
    if (durationSec <= 0) return;

    const elapsed = Date.now() - room.turnStartedAt;
    const remaining = durationSec * 1000 - elapsed;
    if (remaining <= 0) {
      this.handlePhaseTimeout(room.code);
    } else {
      this.schedulePhaseTimer(room, remaining);
    }
  }

  private switchToNextTeam(room: StoredRoom): void {
    room.currentTeam = flipTeam(room.currentTeam);
    room.turnPhase = 'clue';
    room.currentClue = undefined;
    room.guessesThisTurn = 0;
    room.blindGuess = false;
    this.beginPhase(room);
  }

  private handlePhaseTimeout(roomCode: string): void {
    const room = this.rooms.get(roomCode);
    if (!room || room.phase !== 'playing') return;

    if (room.turnPhase === 'clue') {
      this.appendAction(room, {
        type: 'timeout',
        id: nanoid(),
        team: room.currentTeam,
        phase: 'clue',
        createdAt: Date.now(),
      });
      room.turnPhase = 'guess';
      room.blindGuess = true;
      room.currentClue = undefined;
      room.guessesThisTurn = 0;
      this.beginPhase(room);
      this.persist();
      this.emit(roomCode, 'turnChanged');
      return;
    }

    this.appendAction(room, {
      type: 'timeout',
      id: nanoid(),
      team: room.currentTeam,
      phase: 'guess',
      createdAt: Date.now(),
    });
    this.switchToNextTeam(room);
    this.persist();
    this.emit(roomCode, 'turnChanged');
  }

  getRoom(code: string): StoredRoom | undefined {
    return this.rooms.get(this.normalizeCode(code));
  }

  getRoomByPlayer(playerId: string): StoredRoom | undefined {
    const code = this.playerToRoom.get(playerId);
    if (!code) return undefined;
    return this.rooms.get(code);
  }

  setTimerSettings(
    playerId: string,
    spymasterSeconds: number,
    operativeSeconds: number,
  ): string | null {
    const room = this.getRoomByPlayer(playerId);
    if (!room || (room.phase !== 'waiting' && room.phase !== 'playing')) {
      return '当前无法修改回合时间';
    }
    if (room.hostId !== playerId) return '只有房主可以设置回合时间';

    const spymasterErr = validateTimerSeconds(spymasterSeconds);
    if (spymasterErr) return `间谍首脑时间：${spymasterErr}`;

    const operativeErr = validateTimerSeconds(operativeSeconds);
    if (operativeErr) return `特工时间：${operativeErr}`;

    room.timerSettings = { spymasterSeconds, operativeSeconds };
    if (room.phase === 'playing') {
      this.rescheduleCurrentPhaseTimer(room);
    }
    this.persist();
    return null;
  }

  setTeam(playerId: string, team: Team): string | null {
    const room = this.getRoomByPlayer(playerId);
    if (!room || room.phase !== 'waiting') return '无法切换队伍';
    const player = room.players.find((p) => p.id === playerId);
    if (!player) return '玩家不存在';

    if (player.team === team) return null;

    player.team = team;
    player.role = undefined;
    this.persist();
    return null;
  }

  setRole(playerId: string, role: Role): string | null {
    const room = this.getRoomByPlayer(playerId);
    if (!room || room.phase !== 'waiting') return '无法切换角色';
    const player = room.players.find((p) => p.id === playerId);
    if (!player) return '玩家不存在';
    if (!player.team) return '请先选择队伍';

    if (role === 'spymaster') {
      const existing = room.players.find(
        (p) => p.team === player.team && p.role === 'spymaster' && p.id !== playerId,
      );
      if (existing) {
        return `${player.team === 'red' ? '红' : '蓝'}队已有间谍首脑`;
      }
    }

    player.role = role;
    this.persist();
    return null;
  }

  startGame(playerId: string): string | null {
    const room = this.getRoomByPlayer(playerId);
    if (!room) return '房间不存在';
    if (room.hostId !== playerId) return '只有房主可以开始游戏';
    if (room.phase !== 'waiting') return '游戏已开始';

    const err = canStartGame(room.players);
    if (err) return err;

    this.beginNewRound(room, false);
    this.persist();
    return null;
  }

  private beginNewRound(room: StoredRoom, clearChat: boolean): void {
    const startingTeam = randomStartingTeam();
    const words = getRandomWords(BOARD_SIZE);
    room.startingTeam = startingTeam;
    room.currentTeam = startingTeam;
    room.board = generateBoard(words, startingTeam);
    room.scores = initialScores(startingTeam);
    room.phase = 'playing';
    room.turnPhase = 'clue';
    room.currentClue = undefined;
    room.guessesThisTurn = 0;
    room.winner = undefined;
    room.loserTeam = undefined;
    room.blindGuess = false;
    room.actionLog = [];
    if (clearChat) {
      room.chatMessages = [];
      room.chatLastSent.clear();
    }
    this.beginPhase(room);
  }

  getChatMessages(roomCode: string): ChatMessage[] {
    const room = this.getRoom(roomCode);
    return room?.chatMessages ?? [];
  }

  sendChat(
    playerId: string,
    payload: { type: 'text'; text: string } | { type: 'sticker'; stickerId: string },
  ): { message?: ChatMessage; error?: string } {
    const room = this.getRoomByPlayer(playerId);
    if (!room) return { error: '房间不存在' };

    const player = room.players.find((p) => p.id === playerId);
    if (!player) return { error: '玩家不存在' };

    const chatPerm = canPlayerSendChat(room.phase, player.role);
    if (!chatPerm.allowed) return { error: chatPerm.error };

    const now = Date.now();
    const lastSent = room.chatLastSent.get(playerId) ?? 0;
    if (now - lastSent < CHAT_RATE_MS) {
      return { error: '发送太快了，请稍后再试' };
    }

    let message: ChatMessage;

    if (payload.type === 'text') {
      const err = validateChatText(payload.text);
      if (err) return { error: err };
      message = {
        id: nanoid(),
        playerId,
        nickname: player.nickname,
        team: player.team,
        type: 'text',
        text: payload.text.trim(),
        createdAt: now,
      };
    } else {
      const err = validateStickerId(payload.stickerId);
      if (err) return { error: err };
      message = {
        id: nanoid(),
        playerId,
        nickname: player.nickname,
        team: player.team,
        type: 'sticker',
        stickerId: payload.stickerId,
        createdAt: now,
      };
    }

    room.chatMessages.push(message);
    if (room.chatMessages.length > CHAT_MAX_MESSAGES) {
      room.chatMessages.splice(0, room.chatMessages.length - CHAT_MAX_MESSAGES);
    }
    room.chatLastSent.set(playerId, now);
    return { message };
  }

  giveClue(playerId: string, word: string, number: number): string | null {
    const room = this.getRoomByPlayer(playerId);
    if (!room || room.phase !== 'playing') return '游戏未开始';
    if (room.turnPhase !== 'clue') return '当前不是线索阶段';

    const player = room.players.find((p) => p.id === playerId);
    if (player?.role !== 'spymaster' || player.team !== room.currentTeam) {
      return '只有当前队的间谍首脑可以给出线索';
    }

    if (!Number.isInteger(number) || number < 1) {
      return '线索数字必须是正整数';
    }

    const clueErr = validateClue(word, room.board);
    if (clueErr) return clueErr;

    room.currentClue = { word: word.trim(), number };
    room.turnPhase = 'guess';
    room.guessesThisTurn = 0;
    room.blindGuess = false;
    this.appendAction(room, {
      type: 'clue',
      id: nanoid(),
      playerId,
      nickname: player.nickname,
      team: player.team!,
      word: word.trim(),
      number,
      createdAt: Date.now(),
    });
    this.beginPhase(room);
    this.persist();
    return null;
  }

  guess(playerId: string, cardId: number): string | null {
    const room = this.getRoomByPlayer(playerId);
    if (!room || room.phase !== 'playing') return '游戏未开始';
    if (room.turnPhase !== 'guess') return '当前不是猜词阶段';

    const player = room.players.find((p) => p.id === playerId);
    if (player?.role !== 'operative' || player.team !== room.currentTeam) {
      return '只有当前队的特工可以猜词';
    }

    const maxGuesses = getMaxGuessesThisTurn(room.blindGuess, room.currentClue);
    if (room.guessesThisTurn >= maxGuesses) {
      return '本回合猜词次数已用完';
    }

    const card = room.board.find((c) => c.id === cardId);
    if (!card) return '无效的卡片';
    if (card.revealed) return '该词已被揭示';

    try {
      const result = applyGuess(room.board, cardId, room.currentTeam, room.scores);
      this.appendAction(room, {
        type: 'guess',
        id: nanoid(),
        playerId,
        nickname: player.nickname,
        team: room.currentTeam,
        word: card.word,
        cardType: card.type,
        correct: card.type === room.currentTeam,
        createdAt: Date.now(),
      });
      room.board = result.board;
      room.scores = result.scores;
      room.guessesThisTurn += 1;

      if (result.winner) {
        room.winner = result.winner;
        room.loserTeam = result.loserTeam;
        room.phase = 'ended';
        this.clearPhaseTimer(room);
        this.persist();
        return null;
      }

      if (result.turnEnded) {
        this.switchToNextTeam(room);
      } else if (room.guessesThisTurn >= maxGuesses) {
        this.switchToNextTeam(room);
      }
    } catch (e) {
      return e instanceof Error ? e.message : '猜词失败';
    }

    this.persist();
    return null;
  }

  endTurn(playerId: string): string | null {
    const room = this.getRoomByPlayer(playerId);
    if (!room || room.phase !== 'playing') return '游戏未开始';
    if (room.turnPhase !== 'guess') return '当前不是猜词阶段';

    const player = room.players.find((p) => p.id === playerId);
    if (player?.role !== 'operative' || player.team !== room.currentTeam) {
      return '只有当前队的特工可以提前结束猜词';
    }

    this.switchToNextTeam(room);
    this.persist();
    return null;
  }

  rematch(playerId: string): string | null {
    const room = this.getRoomByPlayer(playerId);
    if (!room) return '房间不存在';
    if (room.hostId !== playerId) return '只有房主可以重新游戏';
    if (room.phase !== 'ended') return '游戏尚未结束';

    this.resetToLobby(room, true);
    this.persist();
    return null;
  }

  private resetToLobby(room: StoredRoom, clearChat: boolean): void {
    this.clearPhaseTimer(room);
    room.phase = 'waiting';
    room.board = [];
    room.startingTeam = 'red';
    room.currentTeam = 'red';
    room.turnPhase = 'clue';
    room.currentClue = undefined;
    room.guessesThisTurn = 0;
    room.scores = { red: 9, blue: 8 };
    room.winner = undefined;
    room.loserTeam = undefined;
    room.blindGuess = false;
    room.actionLog = [];
    room.turnStartedAt = undefined;
    if (clearChat) {
      room.chatMessages = [];
      room.chatLastSent.clear();
    }
  }

  markDisconnected(playerId: string): void {
    const room = this.getRoomByPlayer(playerId);
    if (!room) return;

    const graceKey = `grace:${playerId}`;
    if (room.disconnectTimers.has(graceKey)) return;

    const graceTimer = setTimeout(() => {
      room.disconnectTimers.delete(graceKey);
      const player = room.players.find((p) => p.id === playerId);
      if (!player) return;

      player.connected = false;
      const removeTimer = setTimeout(() => {
        this.removePlayer(playerId);
      }, RECONNECT_TIMEOUT_MS);
      room.disconnectTimers.set(playerId, removeTimer);
    }, OFFLINE_GRACE_MS);

    room.disconnectTimers.set(graceKey, graceTimer);
  }

  markConnected(playerId: string): void {
    const room = this.getRoomByPlayer(playerId);
    if (!room) return;
    const player = room.players.find((p) => p.id === playerId);
    if (!player) return;

    this.clearPlayerTimers(playerId, room);
    player.connected = true;
  }

  removePlayer(playerId: string): void {
    const room = this.getRoomByPlayer(playerId);
    if (!room) return;

    this.clearPlayerTimers(playerId, room);

    room.players = room.players.filter((p) => p.id !== playerId);
    this.playerToRoom.delete(playerId);

    if (room.players.length === 0) {
      this.clearPhaseTimer(room);
      this.rooms.delete(room.code);
    } else if (room.hostId === playerId) {
      room.hostId = room.players[0].id;
    }
    this.persist();
  }

  bindSocket(playerId: string, _socketId: string): void {
    this.markConnected(playerId);
  }
}

export const roomManager = new RoomManager();
