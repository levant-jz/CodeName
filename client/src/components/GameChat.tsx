import { useEffect, useRef, useState } from 'react';
import {
  CHAT_MAX_LENGTH,
  CHAT_STICKERS,
  getSticker,
  type ChatMessage,
  type Team,
} from '@codenames/shared';

interface GameChatProps {
  messages: ChatMessage[];
  myPlayerId: string;
  disabled?: boolean;
  className?: string;
  onSendText: (text: string) => void;
  onSendSticker: (stickerId: string) => void;
}

function teamDotClass(team?: Team): string {
  if (team === 'red') return 'bg-red-500';
  if (team === 'blue') return 'bg-blue-500';
  return 'bg-white/40';
}

function formatTime(ts: number): string {
  const d = new Date(ts);
  return d.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
}

export default function GameChat({
  messages,
  myPlayerId,
  disabled,
  className = 'h-[320px]',
  onSendText,
  onSendSticker,
}: GameChatProps) {
  const [text, setText] = useState('');
  const [showStickers, setShowStickers] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed || disabled) return;
    onSendText(trimmed);
    setText('');
  };

  return (
    <div className={`bg-white/5 rounded-xl flex flex-col min-h-0 ${className}`}>
      <div className="px-3 py-2 border-b border-white/10 flex items-center justify-between">
        <h3 className="text-sm text-white/70">房间聊天</h3>
        <span className="text-xs text-white/40">{messages.length} 条</span>
      </div>

      <div ref={listRef} className="flex-1 overflow-y-auto px-3 py-2 space-y-2">
        {messages.length === 0 && (
          <p className="text-center text-white/35 text-xs py-6">打个招呼吧 👋</p>
        )}
        {messages.map((msg) => {
          const isMe = msg.playerId === myPlayerId;
          const sticker = msg.type === 'sticker' ? getSticker(msg.stickerId ?? '') : undefined;

          return (
            <div
              key={msg.id}
              className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
            >
              <div className="flex items-center gap-1.5 mb-0.5">
                {!isMe && (
                  <span className={`w-1.5 h-1.5 rounded-full ${teamDotClass(msg.team)}`} />
                )}
                <span className="text-xs text-white/50">{msg.nickname}</span>
                <span className="text-[10px] text-white/30">{formatTime(msg.createdAt)}</span>
              </div>
              {msg.type === 'text' ? (
                <div
                  className={`max-w-[90%] px-2.5 py-1.5 rounded-lg text-sm break-words ${
                    isMe
                      ? 'bg-sky-600/80 text-white'
                      : 'bg-white/10 text-white/90'
                  }`}
                >
                  {msg.text}
                </div>
              ) : (
                <div
                  className={`flex flex-col items-center px-3 py-2 rounded-xl ${
                    isMe ? 'bg-sky-600/30' : 'bg-white/10'
                  }`}
                  title={sticker?.label}
                >
                  <span className="text-3xl leading-none">{sticker?.emoji ?? '❓'}</span>
                  <span className="text-[10px] text-white/50 mt-1">{sticker?.label}</span>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {showStickers && (
        <div className="px-2 py-2 border-t border-white/10 grid grid-cols-8 gap-1">
          {CHAT_STICKERS.map((s) => (
            <button
              key={s.id}
              type="button"
              disabled={disabled}
              title={s.label}
              onClick={() => {
                onSendSticker(s.id);
                setShowStickers(false);
              }}
              className="aspect-square rounded-lg bg-white/5 hover:bg-white/15 disabled:opacity-40 text-xl flex items-center justify-center transition"
            >
              {s.emoji}
            </button>
          ))}
        </div>
      )}

      <form onSubmit={handleSubmit} className="p-2 border-t border-white/10 flex gap-2">
        <button
          type="button"
          disabled={disabled}
          onClick={() => setShowStickers((v) => !v)}
          className="shrink-0 px-2.5 py-2 rounded-lg bg-white/10 hover:bg-white/20 disabled:opacity-40 text-lg"
          title="表情"
        >
          😀
        </button>
        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={CHAT_MAX_LENGTH}
          disabled={disabled}
          placeholder="输入消息…"
          className="flex-1 min-w-0 px-3 py-2 rounded-lg bg-white/10 border border-white/15 text-sm focus:outline-none focus:ring-2 focus:ring-sky-400 disabled:opacity-40"
        />
        <button
          type="submit"
          disabled={disabled || !text.trim()}
          className="shrink-0 px-3 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 disabled:opacity-40 text-sm font-medium text-white"
        >
          发送
        </button>
      </form>
    </div>
  );
}
