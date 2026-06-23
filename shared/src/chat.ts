import type { Team, Phase, Role } from './types.js';

export type ChatMessageType = 'text' | 'sticker';

export interface ChatSticker {
  id: string;
  emoji: string;
  label: string;
}

export interface ChatMessage {
  id: string;
  playerId: string;
  nickname: string;
  team?: Team;
  type: ChatMessageType;
  text?: string;
  stickerId?: string;
  createdAt: number;
}

export const CHAT_MAX_LENGTH = 200;
export const CHAT_MAX_MESSAGES = 80;
export const CHAT_RATE_MS = 800;

/** 基础表情包：间谍主题 + 常用互动 */
export const CHAT_STICKERS: ChatSticker[] = [
  { id: 'thumbsup', emoji: '👍', label: '赞' },
  { id: 'thumbsdown', emoji: '👎', label: '不行' },
  { id: 'laugh', emoji: '😂', label: '哈哈' },
  { id: 'think', emoji: '🤔', label: '思考' },
  { id: 'shock', emoji: '😱', label: '震惊' },
  { id: 'celebrate', emoji: '🎉', label: '庆祝' },
  { id: 'cheer', emoji: '💪', label: '加油' },
  { id: 'awkward', emoji: '😅', label: '尴尬' },
  { id: 'bullseye', emoji: '🎯', label: '命中' },
  { id: 'boom', emoji: '💥', label: '踩雷' },
  { id: 'spy', emoji: '🕵️', label: '间谍' },
  { id: 'shush', emoji: '🤫', label: '安静' },
  { id: 'clap', emoji: '👏', label: '鼓掌' },
  { id: 'cry', emoji: '😭', label: '哭了' },
  { id: 'cool', emoji: '😎', label: '酷' },
  { id: 'question', emoji: '❓', label: '疑问' },
];

const STICKER_IDS = new Set(CHAT_STICKERS.map((s) => s.id));

export function getSticker(id: string): ChatSticker | undefined {
  return CHAT_STICKERS.find((s) => s.id === id);
}

export function validateChatText(text: string): string | null {
  const trimmed = text.trim();
  if (!trimmed) return '消息不能为空';
  if (trimmed.length > CHAT_MAX_LENGTH) {
    return `消息不能超过 ${CHAT_MAX_LENGTH} 字`;
  }
  return null;
}

export function validateStickerId(stickerId: string): string | null {
  if (!STICKER_IDS.has(stickerId)) return '无效的表情';
  return null;
}

export const CHAT_SPYMASTER_BLOCKED = '间谍首脑无法在牌局中发送聊天消息';

/** 是否允许该玩家在房间聊天中发言 */
export function canPlayerSendChat(
  phase: Phase,
  role?: Role,
): { allowed: boolean; error?: string } {
  if (phase === 'playing' && role === 'spymaster') {
    return { allowed: false, error: CHAT_SPYMASTER_BLOCKED };
  }
  if (phase !== 'waiting' && phase !== 'playing' && phase !== 'ended') {
    return { allowed: false, error: '当前无法发送消息' };
  }
  return { allowed: true };
}
