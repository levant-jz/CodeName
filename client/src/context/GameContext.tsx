import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { io, Socket } from 'socket.io-client';
import type { Phase, RoomView, Team, Role, ChatMessage } from '@codenames/shared';

const STORAGE_KEY = 'codenames_session';

interface Session {
  playerId: string;
  roomCode: string;
  nickname?: string;
}

interface SessionPayload {
  playerId: string;
  roomCode: string;
}

export interface JoinResult {
  roomCode: string;
  playerId: string;
  phase: Phase;
  rejoined: boolean;
}

interface GameContextValue {
  socket: Socket;
  connected: boolean;
  reconnecting: boolean;
  room: RoomView | null;
  error: string | null;
  clearError: () => void;
  clearSession: () => void;
  createRoom: (nickname: string) => Promise<JoinResult | null>;
  joinRoom: (code: string, nickname: string) => Promise<JoinResult | null>;
  setTeam: (team: Team) => void;
  setRole: (role: Role) => void;
  setTimerSettings: (spymasterSeconds: number, operativeSeconds: number) => void;
  startGame: () => void;
  giveClue: (word: string, number: number) => void;
  guess: (cardId: number) => void;
  endTurn: () => void;
  rematch: () => void;
  chatMessages: ChatMessage[];
  sendChatText: (text: string) => void;
  sendChatSticker: (stickerId: string) => void;
  session: Session | null;
  savedNickname: string;
}

const GameContext = createContext<GameContextValue | null>(null);

function loadSession(): Session | null {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw) as Session;
    localStorage.removeItem(STORAGE_KEY);
    return null;
  } catch {
    return null;
  }
}

function saveSession(session: Session | null): void {
  if (session) {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(session));
  } else {
    sessionStorage.removeItem(STORAGE_KEY);
  }
}

export function GameProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(loadSession);
  const [connected, setConnected] = useState(false);
  const [reconnecting, setReconnecting] = useState(false);
  const [room, setRoom] = useState<RoomView | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [error, setError] = useState<string | null>(null);
  const socketRef = useRef<Socket | null>(null);
  const sessionRef = useRef<Session | null>(loadSession());
  const wasDisconnectedRef = useRef(false);
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  if (!socketRef.current) {
    const saved = loadSession();
    sessionRef.current = saved;
    socketRef.current = io({
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      timeout: 20000,
      auth: saved ? { playerId: saved.playerId, roomCode: saved.roomCode } : {},
    });
  }

  const socket = socketRef.current;

  const applySession = useCallback(
    (playerId: string, roomCode: string, nickname: string) => {
      const s = { playerId, roomCode, nickname };
      sessionRef.current = s;
      setSession(s);
      saveSession(s);
      socket.auth = { playerId, roomCode };
      return s;
    },
    [socket],
  );

  const clearSession = useCallback(() => {
    sessionRef.current = null;
    setSession(null);
    saveSession(null);
    setRoom(null);
    setChatMessages([]);
    socket.auth = {};
  }, [socket]);

  const syncRoom = useCallback(() => {
    const s = sessionRef.current;
    if (!s) return;
    socket.emit('room:sync', s);
  }, [socket]);

  const getPayload = useCallback((): SessionPayload | null => {
    const s = sessionRef.current;
    if (s?.playerId && s?.roomCode) return s;
    return null;
  }, []);

  const emitWithSession = useCallback(
    (event: string, data: Record<string, unknown> = {}) => {
      const payload = getPayload();
      if (!payload) {
        setError('未加入房间');
        return;
      }
      socket.emit(event, { ...payload, ...data });
    },
    [getPayload, socket],
  );

  useEffect(() => {
    const onConnect = () => {
      setConnected(true);
      clearTimeout(reconnectTimerRef.current);
      setReconnecting(false);

      if (wasDisconnectedRef.current) {
        wasDisconnectedRef.current = false;
        syncRoom();
      }
    };

    const onDisconnect = () => {
      setConnected(false);
      wasDisconnectedRef.current = true;
      reconnectTimerRef.current = setTimeout(() => {
        setReconnecting(true);
      }, 800);
    };

    const onRoomState = (state: RoomView) => {
      setRoom(state);
      setReconnecting(false);
      clearTimeout(reconnectTimerRef.current);
      const me = state.players.find((p) => p.isMe);
      applySession(state.myPlayerId, state.code, me?.nickname ?? sessionRef.current?.nickname ?? '');
    };

    const onRoomError = ({ message }: { message: string }) => {
      setError(message);
      syncRoom();
    };

    const onSessionInvalid = () => {
      const nickname = sessionRef.current?.nickname ?? '';
      clearSession();
      setError(
        nickname
          ? `连接已断开，请在首页输入昵称「${nickname}」和房间码重新加入`
          : '连接已断开，请输入原昵称和房间码重新加入',
      );
    };

    const onChatHistory = ({ messages }: { messages: ChatMessage[] }) => {
      setChatMessages(messages);
    };

    const onChatMessage = (message: ChatMessage) => {
      setChatMessages((prev) => {
        if (prev.some((m) => m.id === message.id)) return prev;
        return [...prev, message];
      });
    };

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('room:state', onRoomState);
    socket.on('room:error', onRoomError);
    socket.on('room:sessionInvalid', onSessionInvalid);
    socket.on('chat:history', onChatHistory);
    socket.on('chat:message', onChatMessage);

    if (socket.connected) {
      setConnected(true);
      syncRoom();
    }

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('room:state', onRoomState);
      socket.off('room:error', onRoomError);
      socket.off('room:sessionInvalid', onSessionInvalid);
      socket.off('chat:history', onChatHistory);
      socket.off('chat:message', onChatMessage);
      clearTimeout(reconnectTimerRef.current);
    };
  }, [socket, syncRoom, clearSession, applySession]);

  const ack = <T,>(event: string, payload?: unknown): Promise<T | null> =>
    new Promise((resolve) => {
      const timeout = setTimeout(() => resolve(null), 10000);
      socket.emit(event, payload, (response: T & { ok?: boolean; error?: string }) => {
        clearTimeout(timeout);
        if (response && 'error' in response && response.error) {
          setError(response.error);
          resolve(null);
        } else {
          resolve(response);
        }
      });
    });

  const value: GameContextValue = {
    socket,
    connected,
    reconnecting,
    room,
    error,
    clearError: () => setError(null),
    clearSession,
    savedNickname: session?.nickname ?? loadSession()?.nickname ?? '',
    createRoom: async (nickname) => {
      sessionRef.current = null;
      setSession(null);
      saveSession(null);
      socket.auth = {};

      const trimmed = nickname.trim();
      const res = await ack<{
        ok: boolean;
        roomCode: string;
        playerId: string;
        phase: Phase;
        rejoined?: boolean;
      }>('room:create', { nickname: trimmed });
      if (res?.roomCode) {
        applySession(res.playerId, res.roomCode, trimmed);
        return {
          roomCode: res.roomCode,
          playerId: res.playerId,
          phase: 'waiting',
          rejoined: false,
        };
      }
      return null;
    },
    joinRoom: async (code, nickname) => {
      sessionRef.current = null;
      setSession(null);
      saveSession(null);
      socket.auth = {};

      const trimmed = nickname.trim();
      const res = await ack<{
        ok: boolean;
        roomCode: string;
        playerId: string;
        phase: Phase;
        rejoined: boolean;
      }>('room:join', { code: code.trim().toUpperCase(), nickname: trimmed });
      if (res?.roomCode) {
        applySession(res.playerId, res.roomCode, trimmed);
        return {
          roomCode: res.roomCode,
          playerId: res.playerId,
          phase: res.phase,
          rejoined: res.rejoined,
        };
      }
      return null;
    },
    setTeam: (team) => {
      setRoom((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          myTeam: team,
          players: prev.players.map((p) =>
            p.isMe ? { ...p, team, role: undefined } : p,
          ),
        };
      });
      emitWithSession('player:setTeam', { team });
    },
    setRole: (role) => {
      if (role === 'spymaster' && room) {
        const myTeam = room.myTeam;
        if (myTeam) {
          const taken = room.players.some(
            (p) => p.team === myTeam && p.role === 'spymaster' && !p.isMe,
          );
          if (taken) {
            setError(`${myTeam === 'red' ? '红' : '蓝'}队已有间谍首脑`);
            return;
          }
        }
      }

      setRoom((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          myRole: role,
          players: prev.players.map((p) => (p.isMe ? { ...p, role } : p)),
        };
      });
      emitWithSession('player:setRole', { role });
    },
    setTimerSettings: (spymasterSeconds, operativeSeconds) => {
      setRoom((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          timerSettings: { spymasterSeconds, operativeSeconds },
        };
      });
      emitWithSession('room:setTimers', { spymasterSeconds, operativeSeconds });
    },
    startGame: () => emitWithSession('game:start'),
    giveClue: (word, number) => emitWithSession('game:giveClue', { word, number }),
    guess: (cardId) => emitWithSession('game:guess', { cardId }),
    endTurn: () => emitWithSession('game:endTurn'),
    rematch: () => emitWithSession('game:rematch'),
    chatMessages,
    sendChatText: (text) => emitWithSession('chat:send', { type: 'text', text }),
    sendChatSticker: (stickerId) =>
      emitWithSession('chat:send', { type: 'sticker', stickerId }),
    session,
  };

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
}

export function useGame() {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error('useGame must be used within GameProvider');
  return ctx;
}

export function roomPathForPhase(roomCode: string, phase: Phase): string {
  if (phase === 'playing' || phase === 'ended') {
    return `/room/${roomCode}/game`;
  }
  return `/room/${roomCode}`;
}
