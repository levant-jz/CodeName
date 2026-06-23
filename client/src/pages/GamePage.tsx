import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { CHAT_SPYMASTER_BLOCKED } from '@codenames/shared';
import { useGame } from '../context/GameContext';
import Board from '../components/Board';
import ClueInput from '../components/ClueInput';
import GameStatus from '../components/GameStatus';
import TeamPanel from '../components/TeamPanel';
import LobbyTimerSettings from '../components/LobbyTimerSettings';
import GameChat from '../components/GameChat';
import ActionHistory from '../components/ActionHistory';

export default function GamePage() {
  const navigate = useNavigate();
  const {
    room,
    guess,
    giveClue,
    endTurn,
    rematch,
    setTimerSettings,
    chatMessages,
    sendChatText,
    sendChatSticker,
    error,
    clearError,
    reconnecting,
  } = useGame();

  useEffect(() => {
    if (room?.phase === 'waiting') {
      navigate(`/room/${room.code}`);
    }
  }, [room?.phase, room?.code, navigate]);

  if (!room || room.phase === 'waiting') {
    return (
      <div className="h-dvh flex items-center justify-center">
        <p className="text-white/70">加载游戏…</p>
      </div>
    );
  }

  const teamName = (t: 'red' | 'blue') => (t === 'red' ? '红队' : '蓝队');
  const chatPanelHeight = 'shrink-0 h-[20rem] sm:h-[22rem] lg:h-[24rem]';
  const spymasterChatBlocked =
    room.phase === 'playing' && room.myRole === 'spymaster';

  return (
    <div className="game-viewport flex flex-col gap-2 p-2 sm:p-3 max-w-7xl mx-auto w-full">
      <GameStatus room={room} compact />

      {error && (
        <div className="shrink-0 px-3 py-2 bg-red-500/20 border border-red-400/50 rounded-lg text-center text-red-200 text-xs sm:text-sm flex items-center justify-center gap-2">
          <span className="truncate">{error}</span>
          <button type="button" onClick={clearError} className="underline shrink-0">
            关闭
          </button>
        </div>
      )}

      <div className="flex-1 min-h-0 flex flex-col lg:grid lg:grid-cols-[minmax(0,1fr)_220px] xl:grid-cols-[minmax(0,1fr)_240px] gap-2 lg:gap-3 lg:items-stretch">
        {/* 棋盘 */}
        <div className="flex flex-col min-h-0 min-w-0 flex-1 lg:h-full order-1">
          {(room.canGiveClue || room.canEndTurn) && (
            <div className="shrink-0 flex flex-wrap items-center justify-center gap-2 mb-1">
              {room.canGiveClue && <ClueInput onSubmit={giveClue} compact />}
              {room.canEndTurn && (
                <button
                  type="button"
                  onClick={endTurn}
                  className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs sm:text-sm shrink-0"
                >
                  结束猜词
                </button>
              )}
            </div>
          )}

          <Board
            cards={room.board}
            canGuess={room.canGuess}
            onGuess={guess}
            isSpymaster={room.myRole === 'spymaster'}
            fitViewport
          />
        </div>

        {/* 侧栏：队伍 + 聊天 + 行动记录 */}
        <aside className="flex flex-col min-h-0 gap-1.5 order-2 lg:h-full">
          <div className="shrink-0 grid grid-cols-2 gap-1.5">
            <TeamPanel
              team="red"
              players={room.players.filter((p) => p.team === 'red')}
              myPlayerId={room.myPlayerId}
              compact
              dense
              phase={room.phase}
              currentTeam={room.currentTeam}
            />
            <TeamPanel
              team="blue"
              players={room.players.filter((p) => p.team === 'blue')}
              myPlayerId={room.myPlayerId}
              compact
              dense
              phase={room.phase}
              currentTeam={room.currentTeam}
            />
          </div>

          {room.phase === 'playing' &&
            (room.canSetTimers ? (
              <details className="shrink-0 group">
                <summary className="text-[10px] text-white/50 text-center cursor-pointer list-none py-0.5 hover:text-white/70">
                  回合时间 · 出词 {room.timerSettings.spymasterSeconds || '∞'}s / 猜词{' '}
                  {room.timerSettings.operativeSeconds || '∞'}s
                </summary>
                <div className="mt-1">
                  <LobbyTimerSettings
                    settings={room.timerSettings}
                    canEdit
                    onSave={setTimerSettings}
                    compact
                  />
                </div>
              </details>
            ) : (
              <LobbyTimerSettings
                settings={room.timerSettings}
                canEdit={false}
                onSave={setTimerSettings}
                minimal
              />
            ))}

          <GameChat
            messages={chatMessages}
            myPlayerId={room.myPlayerId}
            disabled={reconnecting || spymasterChatBlocked}
            disabledHint={spymasterChatBlocked ? CHAT_SPYMASTER_BLOCKED : undefined}
            compact
            className={chatPanelHeight}
            onSendText={sendChatText}
            onSendSticker={sendChatSticker}
          />

          <ActionHistory
            actions={room.actionLog}
            myPlayerId={room.myPlayerId}
            className="flex-1 min-h-[8rem] lg:min-h-0"
          />
        </aside>
      </div>

      {room.phase === 'ended' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-md p-6 bg-gray-900/95 border border-white/20 rounded-2xl text-center shadow-2xl">
            <h2 className="text-xl sm:text-2xl font-bold mb-2">
              {room.loserTeam
                ? `${teamName(room.loserTeam)}踩中刺客，${teamName(room.winner!)}获胜！`
                : `${teamName(room.winner!)}获胜！`}
            </h2>
            {room.canRematch ? (
              <>
                <button
                  type="button"
                  onClick={rematch}
                  className="mt-4 px-6 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 font-semibold text-gray-900"
                >
                  返回大厅
                </button>
                <p className="mt-3 text-white/50 text-sm">可调整分队后再次开始游戏</p>
              </>
            ) : (
              <p className="mt-4 text-white/60 text-sm">等待房主返回大厅…</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
