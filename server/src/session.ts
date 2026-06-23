import type { Socket } from 'socket.io';
import { roomManager } from './roomManager.js';

export interface SocketData {
  playerId?: string;
  roomCode?: string;
}

export function bindSocketToPlayer(
  socket: Socket,
  playerId: string,
  roomCode: string,
): boolean {
  const room = roomManager.getRoom(roomCode);
  const player = room?.players.find((p) => p.id === playerId);
  if (!room || !player) return false;

  const data = socket.data as SocketData;
  data.playerId = playerId;
  data.roomCode = room.code;
  socket.join(`player:${playerId}`);
  socket.join(`room:${room.code}`);
  roomManager.bindSocket(playerId, socket.id);
  return true;
}

export function resolveSession(
  socket: Socket,
  payload?: { playerId?: string; roomCode?: string },
): { playerId: string; roomCode: string } | null {
  const data = socket.data as SocketData;

  if (data.playerId && data.roomCode) {
    return { playerId: data.playerId, roomCode: data.roomCode };
  }

  if (payload?.playerId && payload?.roomCode) {
    if (bindSocketToPlayer(socket, payload.playerId, payload.roomCode)) {
      return { playerId: data.playerId!, roomCode: data.roomCode! };
    }
  }

  return null;
}
