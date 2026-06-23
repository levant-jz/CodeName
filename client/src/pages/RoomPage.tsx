import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useGame, roomPathForPhase } from '../context/GameContext';
import TeamPanel from '../components/TeamPanel';
import LobbyTimerSettings from '../components/LobbyTimerSettings';
import GameChat from '../components/GameChat';
import ReconnectBanner, { SessionErrorBanner } from '../components/ReconnectBanner';

export default function RoomPage() {
  const { code } = useParams<{ code: string }>();
  const navigate = useNavigate();
  const {
    room,
    error,
    clearError,
    clearSession,
    setTeam,
    setRole,
    setTimerSettings,
    startGame,
    chatMessages,
    sendChatText,
    sendChatSticker,
    connected,
    reconnecting,
    joinRoom,
    session,
    savedNickname,
  } = useGame();
  const [joinNickname, setJoinNickname] = useState(savedNickname);
  const [joining, setJoining] = useState(false);
  const [rejoinMsg, setRejoinMsg] = useState<string | null>(null);

  const needsJoin =
    connected &&
    !room &&
    !reconnecting &&
    (!session || session.roomCode !== code?.toUpperCase());

  useEffect(() => {
    if (room?.phase === 'playing') {
      navigate(`/room/${room.code}/game`);
    }
  }, [room?.phase, room?.code, navigate]);

  const handleJoin = async () => {
    if (!code || !joinNickname.trim()) return;
    setJoining(true);
    clearError();
    setRejoinMsg(null);
    const result = await joinRoom(code, joinNickname.trim());
    setJoining(false);
    if (result) {
      if (result.rejoined) {
        setRejoinMsg('已恢复你的游戏进度');
      }
      navigate(roomPathForPhase(result.roomCode, result.phase), { replace: true });
    }
  };

  if (needsJoin) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="w-full max-w-sm bg-white/10 backdrop-blur rounded-2xl p-8 border border-white/20">
          <h2 className="text-xl font-bold text-center mb-2">加入房间</h2>
          <p className="text-center text-amber-300 font-mono tracking-widest mb-2">{code}</p>
          <p className="text-center text-white/50 text-xs mb-6">
            曾在此房间玩过？输入<strong className="text-white/70">原昵称</strong>即可恢复进度
          </p>
          <input
            type="text"
            placeholder="你的昵称"
            value={joinNickname}
            onChange={(e) => setJoinNickname(e.target.value)}
            maxLength={12}
            className="w-full px-4 py-3 rounded-lg bg-white/10 border border-white/20 focus:outline-none focus:ring-2 focus:ring-sky-400 mb-4"
          />
          <button
            type="button"
            onClick={handleJoin}
            disabled={joining || !joinNickname.trim()}
            className="w-full py-3 rounded-lg bg-sky-500 hover:bg-sky-400 disabled:opacity-50 font-semibold"
          >
            加入 / 重新加入
          </button>
          {rejoinMsg && <p className="mt-4 text-green-300 text-sm text-center">{rejoinMsg}</p>}
          {error && <p className="mt-4 text-red-300 text-sm text-center">{error}</p>}
        </div>
      </div>
    );
  }

  if (!room) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-white/70">
          {reconnecting ? '重新连接中…' : connected ? '加载房间…' : '连接中…'}
        </p>
      </div>
    );
  }

  const isFull = room.playerCount >= room.maxPlayers;

  return (
    <div className="min-h-screen p-4 md:p-8">
      <div className="max-w-4xl mx-auto">
        <ReconnectBanner show={reconnecting} />
        <SessionErrorBanner
          error={error}
          onClear={clearError}
          onReset={clearSession}
        />

        <header className="text-center mb-8">
          <h1 className="text-2xl font-bold">等待大厅</h1>
          <p className="text-white/70 mt-2">
            房间码：
            <span className="font-mono text-amber-300 text-xl tracking-widest">{room.code}</span>
          </p>
          <p className="text-white/60 mt-1">
            {room.playerCount} / {room.maxPlayers} 人
            {isFull && <span className="text-red-300 ml-2">（已满）</span>}
          </p>
        </header>

        <div className="grid md:grid-cols-2 gap-6 mb-8">
          <TeamPanel
            team="red"
            players={room.players.filter((p) => p.team === 'red')}
            myPlayerId={room.myPlayerId}
            myTeam={room.myTeam}
            onSetTeam={() => setTeam('red')}
            onSetRole={setRole}
            isMyTeam={room.myTeam === 'red'}
            phase={room.phase}
            disabled={reconnecting}
          />
          <TeamPanel
            team="blue"
            players={room.players.filter((p) => p.team === 'blue')}
            myPlayerId={room.myPlayerId}
            myTeam={room.myTeam}
            onSetTeam={() => setTeam('blue')}
            onSetRole={setRole}
            isMyTeam={room.myTeam === 'blue'}
            phase={room.phase}
            disabled={reconnecting}
          />
        </div>

        <LobbyTimerSettings
          settings={room.timerSettings}
          canEdit={room.canSetTimers}
          disabled={reconnecting}
          onSave={setTimerSettings}
        />

        <div className="bg-white/5 rounded-xl p-4 mb-6">
          <h3 className="text-sm text-white/60 mb-3">未分队玩家</h3>
          <div className="flex flex-wrap gap-2">
            {room.players
              .filter((p) => !p.team)
              .map((p) => (
                <span key={p.id} className="px-3 py-1 rounded-full bg-white/10 text-sm">
                  {p.nickname}
                  {!p.connected && ' (离线)'}
                </span>
              ))}
            {room.players.filter((p) => !p.team).length === 0 && (
              <span className="text-white/40 text-sm">全员已分队</span>
            )}
          </div>
        </div>

        <p className="text-center text-white/50 text-sm mb-6">
          建议两队人数接近 · 每队 1 名间谍首脑 + 至少 1 名特工
        </p>

        {room.canStart && (
          <div className="text-center">
            <button
              type="button"
              onClick={startGame}
              disabled={reconnecting}
              className="px-8 py-3 rounded-lg bg-green-500 hover:bg-green-400 disabled:opacity-50 font-semibold text-gray-900 transition"
            >
              开始游戏
            </button>
          </div>
        )}

        <div className="mt-8 max-w-md mx-auto">
          <GameChat
            messages={chatMessages}
            myPlayerId={room.myPlayerId}
            disabled={reconnecting}
            onSendText={sendChatText}
            onSendSticker={sendChatSticker}
          />
        </div>
      </div>
    </div>
  );
}
