import type { Server, Socket } from 'socket.io';
import type { Team, Role } from '@codenames/shared';
import { roomManager } from './roomManager.js';
import { filterRoomForPlayer } from './stateFilter.js';
import { bindSocketToPlayer, resolveSession } from './session.js';

function emitRoomState(io: Server, roomCode: string): void {
  const room = roomManager.getRoom(roomCode);
  if (!room) return;

  for (const player of room.players) {
    const view = filterRoomForPlayer(room, player.id);
    io.to(`player:${player.id}`).emit('room:state', view);
  }
}

function emitChatHistory(io: Server, roomCode: string, socket?: Socket): void {
  const messages = roomManager.getChatMessages(roomCode);
  if (socket) {
    socket.emit('chat:history', { messages });
  } else {
    io.to(`room:${roomCode}`).emit('chat:history', { messages });
  }
}

function emitError(socket: Socket, message: string): void {
  socket.emit('room:error', { message });
}

type SessionPayload = { playerId?: string; roomCode?: string };

export function registerSocketHandlers(io: Server): void {
  roomManager.setNotifyHandler((roomCode, event) => {
    emitRoomState(io, roomCode);
    if (event === 'turnChanged') {
      io.to(`room:${roomCode}`).emit('game:turnChanged');
    }
    if (event === 'ended') {
      const updated = roomManager.getRoom(roomCode);
      if (updated?.phase === 'ended') {
        io.to(`room:${roomCode}`).emit('game:ended', {
          winner: updated.winner,
          loserTeam: updated.loserTeam,
        });
      }
    }
  });

  io.on('connection', (socket: Socket) => {
    const auth = socket.handshake.auth as { playerId?: string; roomCode?: string };
    if (auth.playerId && auth.roomCode) {
      if (bindSocketToPlayer(socket, auth.playerId, auth.roomCode)) {
        emitRoomState(io, auth.roomCode);
        emitChatHistory(io, auth.roomCode, socket);
      } else {
        socket.emit('room:sessionInvalid');
      }
    }

    socket.on('room:sync', (payload: SessionPayload, ack?) => {
      if (!payload?.playerId || !payload?.roomCode) {
        ack?.({ ok: false, error: '无效的会话' });
        return;
      }
      if (bindSocketToPlayer(socket, payload.playerId, payload.roomCode)) {
        emitRoomState(io, payload.roomCode);
        emitChatHistory(io, payload.roomCode, socket);
        ack?.({ ok: true });
      } else {
        socket.emit('room:sessionInvalid');
        ack?.({ ok: false, error: '房间已失效' });
      }
    });

    socket.on('room:create', ({ nickname }: { nickname: string }, ack?) => {
      const { room, playerId } = roomManager.createRoom(nickname);
      bindSocketToPlayer(socket, playerId, room.code);
      emitRoomState(io, room.code);
      emitChatHistory(io, room.code, socket);
      ack?.({ ok: true, roomCode: room.code, playerId });
    });

    socket.on(
      'room:join',
      ({ code, nickname }: { code: string; nickname: string }, ack?) => {
        const result = roomManager.joinRoom(code, nickname);
        if ('error' in result) {
          emitError(socket, result.error);
          ack?.({ ok: false, error: result.error });
          return;
        }

        const { room, playerId, rejoined } = result;
        bindSocketToPlayer(socket, playerId, room.code);
        emitRoomState(io, room.code);
        emitChatHistory(io, room.code, socket);
        ack?.({
          ok: true,
          roomCode: room.code,
          playerId,
          rejoined,
          phase: room.phase,
        });
      },
    );

    socket.on('player:setTeam', (payload: SessionPayload & { team: Team }) => {
      const session = resolveSession(socket, payload);
      if (!session) return emitError(socket, '未加入房间');

      const err = roomManager.setTeam(session.playerId, payload.team);
      if (err) return emitError(socket, err);

      emitRoomState(io, session.roomCode);
    });

    socket.on('player:setRole', (payload: SessionPayload & { role: Role }) => {
      const session = resolveSession(socket, payload);
      if (!session) return emitError(socket, '未加入房间');

      const err = roomManager.setRole(session.playerId, payload.role);
      if (err) return emitError(socket, err);

      emitRoomState(io, session.roomCode);
    });

    socket.on(
      'room:setTimers',
      (
        payload: SessionPayload & {
          spymasterSeconds: number;
          operativeSeconds: number;
        },
      ) => {
        const session = resolveSession(socket, payload);
        if (!session) return emitError(socket, '未加入房间');

        const err = roomManager.setTimerSettings(
          session.playerId,
          payload.spymasterSeconds,
          payload.operativeSeconds,
        );
        if (err) return emitError(socket, err);

        emitRoomState(io, session.roomCode);
      },
    );

    socket.on('game:start', (payload: SessionPayload) => {
      const session = resolveSession(socket, payload);
      if (!session) return emitError(socket, '未加入房间');

      const err = roomManager.startGame(session.playerId);
      if (err) return emitError(socket, err);

      emitRoomState(io, session.roomCode);
      io.to(`room:${session.roomCode}`).emit('game:started');
    });

    socket.on(
      'game:giveClue',
      (payload: SessionPayload & { word: string; number: number }) => {
        const session = resolveSession(socket, payload);
        if (!session) return emitError(socket, '未加入房间');

        const err = roomManager.giveClue(session.playerId, payload.word, payload.number);
        if (err) return emitError(socket, err);

        emitRoomState(io, session.roomCode);
        io.to(`room:${session.roomCode}`).emit('game:turnChanged');
      },
    );

    socket.on('game:guess', (payload: SessionPayload & { cardId: number }) => {
      const session = resolveSession(socket, payload);
      if (!session) return emitError(socket, '未加入房间');

      const err = roomManager.guess(session.playerId, payload.cardId);
      if (err) return emitError(socket, err);

      emitRoomState(io, session.roomCode);

      const updated = roomManager.getRoom(session.roomCode);
      if (updated?.phase === 'ended') {
        io.to(`room:${session.roomCode}`).emit('game:ended', {
          winner: updated.winner,
          loserTeam: updated.loserTeam,
        });
      }
    });

    socket.on('game:endTurn', (payload: SessionPayload) => {
      const session = resolveSession(socket, payload);
      if (!session) return emitError(socket, '未加入房间');

      const err = roomManager.endTurn(session.playerId);
      if (err) return emitError(socket, err);

      emitRoomState(io, session.roomCode);
      io.to(`room:${session.roomCode}`).emit('game:turnChanged');
    });

    socket.on('game:rematch', (payload: SessionPayload) => {
      const session = resolveSession(socket, payload);
      if (!session) return emitError(socket, '未加入房间');

      const err = roomManager.rematch(session.playerId);
      if (err) return emitError(socket, err);

      emitRoomState(io, session.roomCode);
      emitChatHistory(io, session.roomCode);
      io.to(`room:${session.roomCode}`).emit('game:started');
    });

    socket.on(
      'chat:send',
      (
        payload: SessionPayload & {
          type: 'text' | 'sticker';
          text?: string;
          stickerId?: string;
        },
      ) => {
        const session = resolveSession(socket, payload);
        if (!session) return emitError(socket, '未加入房间');

        const result =
          payload.type === 'sticker'
            ? roomManager.sendChat(session.playerId, {
                type: 'sticker',
                stickerId: payload.stickerId ?? '',
              })
            : roomManager.sendChat(session.playerId, {
                type: 'text',
                text: payload.text ?? '',
              });

        if (result.error) return emitError(socket, result.error);
        if (result.message) {
          io.to(`room:${session.roomCode}`).emit('chat:message', result.message);
        }
      },
    );

    socket.on('disconnect', () => {
      const data = socket.data as { playerId?: string; roomCode?: string };
      if (!data.playerId || !data.roomCode) return;

      roomManager.markDisconnected(data.playerId);
      emitRoomState(io, data.roomCode);
    });
  });
}
