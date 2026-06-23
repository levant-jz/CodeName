import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useGame, roomPathForPhase } from '../context/GameContext';

export default function HomePage() {
  const navigate = useNavigate();
  const { createRoom, joinRoom, error, clearError, connected, savedNickname } = useGame();
  const [nickname, setNickname] = useState(savedNickname);
  const [roomCode, setRoomCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [rejoinHint, setRejoinHint] = useState<string | null>(null);

  const handleCreate = async () => {
    if (!nickname.trim()) return;
    setLoading(true);
    clearError();
    setRejoinHint(null);
    const result = await createRoom(nickname.trim());
    setLoading(false);
    if (result) navigate(roomPathForPhase(result.roomCode, result.phase));
  };

  const handleJoin = async () => {
    if (!nickname.trim() || !roomCode.trim()) return;
    setLoading(true);
    clearError();
    setRejoinHint(null);
    const result = await joinRoom(roomCode.trim().toUpperCase(), nickname.trim());
    setLoading(false);
    if (result) {
      if (result.rejoined) {
        setRejoinHint('已恢复你的游戏进度');
      }
      navigate(roomPathForPhase(result.roomCode, result.phase));
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white/10 backdrop-blur rounded-2xl p-8 shadow-xl border border-white/20">
        <h1 className="text-3xl font-bold text-center mb-2">行动代号</h1>
        <p className="text-center text-white/70 mb-8 text-sm">
          在线多人猜词 · 支持 4–10 人
        </p>

        <div className="space-y-4">
          <input
            type="text"
            placeholder="你的昵称"
            value={nickname}
            onChange={(e) => setNickname(e.target.value)}
            maxLength={12}
            className="w-full px-4 py-3 rounded-lg bg-white/10 border border-white/20 focus:outline-none focus:ring-2 focus:ring-amber-400 text-white placeholder-white/50"
          />

          <button
            type="button"
            onClick={handleCreate}
            disabled={loading || !connected || !nickname.trim()}
            className="w-full py-3 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-50 disabled:cursor-not-allowed font-semibold text-gray-900 transition"
          >
            创建房间
          </button>

          <div className="flex items-center gap-3">
            <div className="flex-1 h-px bg-white/20" />
            <span className="text-white/50 text-sm">或</span>
            <div className="flex-1 h-px bg-white/20" />
          </div>

          <input
            type="text"
            placeholder="房间码（6 位）"
            value={roomCode}
            onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
            maxLength={6}
            className="w-full px-4 py-3 rounded-lg bg-white/10 border border-white/20 focus:outline-none focus:ring-2 focus:ring-sky-400 text-white placeholder-white/50 uppercase tracking-widest text-center"
          />

          <button
            type="button"
            onClick={handleJoin}
            disabled={loading || !connected || !nickname.trim() || roomCode.length < 6}
            className="w-full py-3 rounded-lg bg-sky-500 hover:bg-sky-400 disabled:opacity-50 disabled:cursor-not-allowed font-semibold text-white transition"
          >
            加入 / 重新加入房间
          </button>

          <p className="text-center text-white/45 text-xs leading-relaxed">
            意外退出？输入<strong className="text-white/70">相同昵称</strong>和房间码即可恢复队伍、角色与游戏进度
          </p>
        </div>

        {!connected && (
          <p className="mt-4 text-center text-amber-300 text-sm">正在连接服务器…</p>
        )}
        {rejoinHint && (
          <p className="mt-4 text-center text-green-300 text-sm">{rejoinHint}</p>
        )}
        {error && (
          <p className="mt-4 text-center text-red-300 text-sm">{error}</p>
        )}
      </div>
    </div>
  );
}
