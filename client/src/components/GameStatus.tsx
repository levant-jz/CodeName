import { useEffect, useState } from 'react';
import type { RoomView } from '@codenames/shared';

interface GameStatusProps {
  room: RoomView;
  compact?: boolean;
}

function getRemainingSeconds(room: RoomView): number | null {
  if (room.phase !== 'playing' || room.turnStartedAt == null) return null;

  const durationSec =
    room.turnPhase === 'clue'
      ? room.timerSettings.spymasterSeconds
      : room.timerSettings.operativeSeconds;

  if (durationSec <= 0) return null;

  const deadline = room.turnStartedAt + durationSec * 1000;
  return Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
}

function formatCountdown(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export default function GameStatus({ room, compact = false }: GameStatusProps) {
  const [remaining, setRemaining] = useState<number | null>(() =>
    getRemainingSeconds(room),
  );

  useEffect(() => {
    setRemaining(getRemainingSeconds(room));
    const id = setInterval(() => {
      setRemaining(getRemainingSeconds(room));
    }, 250);
    return () => clearInterval(id);
  }, [
    room.phase,
    room.turnPhase,
    room.turnStartedAt,
    room.timerSettings.spymasterSeconds,
    room.timerSettings.operativeSeconds,
  ]);

  const teamName = room.currentTeam === 'red' ? '红队' : '蓝队';
  const phaseText =
    room.turnPhase === 'clue'
      ? '间谍首脑出词'
      : room.blindGuess
        ? '特工盲猜'
        : '特工猜词';

  const timerDurationSec =
    room.turnPhase === 'clue'
      ? room.timerSettings.spymasterSeconds
      : room.timerSettings.operativeSeconds;

  if (compact) {
    return (
      <header className="shrink-0 rounded-xl bg-white/5 border border-white/10 px-3 py-2">
        <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-sm">
          <span className="px-2 py-0.5 rounded-full bg-red-600/80 text-xs font-semibold">
            红 {room.scores.red}
          </span>
          <span className="px-2 py-0.5 rounded-full bg-blue-600/80 text-xs font-semibold">
            蓝 {room.scores.blue}
          </span>

          {room.phase === 'playing' && (
            <>
              <span className="text-white/50">|</span>
              <span>
                <span className="text-amber-300 font-semibold">{teamName}</span>
                <span className="text-white/60"> · {phaseText}</span>
              </span>

              {timerDurationSec > 0 && remaining != null && (
                <span
                  className={`font-mono tabular-nums text-xs ${
                    remaining <= 10 ? 'text-red-400 animate-pulse' : 'text-amber-300'
                  }`}
                >
                  {formatCountdown(remaining)}
                </span>
              )}

              {room.currentClue && (
                <span className="font-bold text-amber-200">
                  {room.currentClue.word}
                  <span className="text-amber-400/80 mx-1">/</span>
                  {room.currentClue.number}
                </span>
              )}

              {room.turnPhase === 'guess' && (
                <span className="text-white/50 text-xs">
                  {room.blindGuess ? '盲猜' : '已猜'}{' '}
                  {room.guessesThisTurn}/{room.maxGuessesThisTurn}
                </span>
              )}
            </>
          )}

          <span className="text-white/35 text-xs font-mono ml-auto">{room.code}</span>
        </div>
      </header>
    );
  }

  return (
    <header className="mb-6 text-center">
      <div className="flex flex-wrap items-center justify-center gap-4 mb-2">
        <span className="px-3 py-1 rounded-full bg-red-600/80 text-sm font-semibold">
          红队剩余 {room.scores.red}
        </span>
        <span className="px-3 py-1 rounded-full bg-blue-600/80 text-sm font-semibold">
          蓝队剩余 {room.scores.blue}
        </span>
      </div>

      {room.phase === 'playing' && (
        <>
          <p className="text-lg">
            当前：<span className="font-bold text-amber-300">{teamName}</span>
            <span className="text-white/60 mx-2">·</span>
            {phaseText}
          </p>

          {timerDurationSec > 0 && remaining != null && (
            <p
              className={`mt-2 text-xl font-mono tabular-nums ${
                remaining <= 10 ? 'text-red-400 animate-pulse' : 'text-amber-300'
              }`}
            >
              剩余 {formatCountdown(remaining)}
            </p>
          )}

          {room.blindGuess && room.turnPhase === 'guess' && (
            <p className="mt-2 text-sm text-orange-300">
              间谍首脑出词超时 · 盲猜模式（最多 {room.maxGuessesThisTurn} 次）
            </p>
          )}

          {room.currentClue && (
            <p className="mt-2 text-2xl font-bold">
              {room.currentClue.word}
              <span className="text-amber-400 mx-2">/</span>
              {room.currentClue.number}
              {room.turnPhase === 'guess' && (
                <span className="text-sm font-normal text-white/60 ml-3">
                  已猜 {room.guessesThisTurn} / {room.maxGuessesThisTurn}
                </span>
              )}
            </p>
          )}

          {!room.currentClue && room.turnPhase === 'guess' && room.blindGuess && (
            <p className="mt-2 text-sm text-white/60">
              已猜 {room.guessesThisTurn} / {room.maxGuessesThisTurn}
            </p>
          )}
        </>
      )}

      <p className="text-white/40 text-sm mt-2 font-mono">{room.code}</p>
    </header>
  );
}
