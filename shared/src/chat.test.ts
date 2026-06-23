import { describe, expect, it } from 'vitest';
import { canPlayerSendChat, CHAT_SPYMASTER_BLOCKED } from './chat.js';

describe('canPlayerSendChat', () => {
  it('allows operative during playing', () => {
    expect(canPlayerSendChat('playing', 'operative')).toEqual({ allowed: true });
  });

  it('blocks spymaster during playing', () => {
    expect(canPlayerSendChat('playing', 'spymaster')).toEqual({
      allowed: false,
      error: CHAT_SPYMASTER_BLOCKED,
    });
  });

  it('allows spymaster in waiting lobby', () => {
    expect(canPlayerSendChat('waiting', 'spymaster')).toEqual({ allowed: true });
  });

  it('allows spymaster after game ends', () => {
    expect(canPlayerSendChat('ended', 'spymaster')).toEqual({ allowed: true });
  });
});
