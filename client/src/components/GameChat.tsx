import { useEffect, useRef, useState } from 'react';
import {
  CHAT_MAX_LENGTH,
  CHAT_STICKERS,
  getSticker,
  type ChatMessage,
  type Team,
} from '@codenames/shared';
import PanelHeader from './PanelHeader';

interface GameChatProps {
  messages: ChatMessage[];
  myPlayerId: string;
  disabled?: boolean;
  disabledHint?: string;
  compact?: boolean;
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
  disabledHint,
  compact,
  className = compact ? 'h-[140px]' : 'h-[320px]',
  onSendText,
  onSendSticker,
}: GameChatProps) {
  const [text, setText] = useState('');
  const [showStickers, setShowStickers] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const inputAreaRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages]);

  useEffect(() => {
    if (!showStickers) return;

    const handleClickOutside = (e: MouseEvent) => {
      if (inputAreaRef.current && !inputAreaRef.current.contains(e.target as Node)) {
        setShowStickers(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showStickers]);

  useEffect(() => {
    if (disabled) setShowStickers(false);
  }, [disabled]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed || disabled) return;
    onSendText(trimmed);
    setText('');
  };

  const handlePickSticker = (id: string) => {
    onSendSticker(id);
    setShowStickers(false);
  };

  return (
    <div className={`bg-white/5 rounded-xl flex flex-col min-h-0 ${className}`}>
      <PanelHeader icon="💬" title="房间聊天" count={messages.length} compact={compact} />

      <div
        ref={listRef}
        className={`flex-1 overflow-y-auto space-y-1.5 min-h-0 ${
          compact ? 'px-2 py-1' : 'px-3 py-2 space-y-2'
        }`}
      >
        {messages.length === 0 && (
          <p
            className={`text-center text-white/35 ${compact ? 'text-xs py-2' : 'text-sm py-6'}`}
          >
            {compact ? '打个招呼 👋' : '打个招呼吧 👋'}
          </p>
        )}
        {messages.map((msg) => {
          const isMe = msg.playerId === myPlayerId;
          const sticker = msg.type === 'sticker' ? getSticker(msg.stickerId ?? '') : undefined;

          return (
            <div
              key={msg.id}
              className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
            >
              <div className={`flex items-center gap-1 mb-0.5 ${compact ? 'text-xs' : 'text-sm'}`}>
                {!isMe && (
                  <span
                    className={`rounded-full ${teamDotClass(msg.team)} ${
                      compact ? 'w-1 h-1' : 'w-1.5 h-1.5'
                    }`}
                  />
                )}
                <span className="text-white/50 truncate max-w-[5rem]">{msg.nickname}</span>
                {!compact && (
                  <span className="text-[10px] text-white/30">{formatTime(msg.createdAt)}</span>
                )}
              </div>
              {msg.type === 'text' ? (
                <div
                  className={`max-w-[95%] break-words ${
                    compact ? 'px-2 py-1 rounded text-sm' : 'px-2.5 py-1.5 rounded-lg text-base'
                  } ${
                    isMe ? 'bg-sky-600/80 text-white' : 'bg-white/10 text-white/90'
                  }`}
                >
                  {msg.text}
                </div>
              ) : (
                <div
                  className={`flex items-center gap-1 bg-transparent ${
                    compact ? 'px-2 py-0.5' : 'flex-col px-3 py-2'
                  }`}
                  title={sticker?.label}
                >
                  <span className={compact ? 'text-2xl leading-none' : 'text-4xl leading-none'}>
                    {sticker?.emoji ?? '❓'}
                  </span>
                  {!compact && (
                    <span className="text-[10px] text-white/50 mt-1">{sticker?.label}</span>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div ref={inputAreaRef} className="relative shrink-0 border-t border-white/10">
        {showStickers && !disabled && (
          <div
            className={`absolute bottom-full left-1.5 right-1.5 z-10 rounded-xl border border-white/10 shadow-lg ${
              compact ? 'mb-1 p-1.5' : 'mb-1.5 p-2'
            }`}
          >
            <div className={`grid gap-1 ${compact ? 'grid-cols-8' : 'grid-cols-8'}`}>
              {CHAT_STICKERS.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  disabled={disabled}
                  title={s.label}
                  onClick={() => handlePickSticker(s.id)}
                  className={`bg-transparent hover:opacity-70 disabled:opacity-40 flex items-center justify-center transition ${
                    compact ? 'w-9 h-9 text-xl' : 'aspect-square text-2xl'
                  }`}
                >
                  {s.emoji}
                </button>
              ))}
            </div>
          </div>
        )}

        {disabled && disabledHint ? (
          <p
            className={`text-center text-white/45 leading-snug ${
              compact ? 'px-2 py-3 text-xs' : 'px-3 py-4 text-sm'
            }`}
          >
            {disabledHint}
          </p>
        ) : (
          <form
            onSubmit={handleSubmit}
            className={`flex items-center gap-1.5 ${compact ? 'p-1.5' : 'p-2 gap-2'}`}
          >
            <button
              type="button"
              disabled={disabled}
              onClick={() => setShowStickers((v) => !v)}
              className={`shrink-0 bg-transparent hover:opacity-70 disabled:opacity-40 transition ${
                showStickers ? 'opacity-100 ring-2 ring-sky-400/60 rounded-lg' : ''
              } ${compact ? 'w-9 h-9 text-xl flex items-center justify-center' : 'px-2.5 py-2 text-2xl'}`}
              title="表情"
              aria-expanded={showStickers}
              aria-haspopup="true"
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
              className={`flex-1 min-w-0 rounded-lg bg-white/10 border border-white/15 focus:outline-none focus:ring-2 focus:ring-sky-400 disabled:opacity-40 ${
                compact ? 'px-2.5 py-2 text-sm' : 'px-3 py-2 text-base'
              }`}
            />
            <button
              type="submit"
              disabled={disabled || !text.trim()}
              className={`shrink-0 rounded-lg bg-sky-500 hover:bg-sky-400 disabled:opacity-40 font-medium text-white ${
                compact ? 'px-3 py-2 text-sm' : 'px-3 py-2 text-base'
              }`}
            >
              发送
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
