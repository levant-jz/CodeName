import { useEffect, useState } from 'react';
import type { TimerSettings } from '@codenames/shared';
import { MAX_TIMER_SEC } from '@codenames/shared';

interface LobbyTimerSettingsProps {
  settings: TimerSettings;
  canEdit: boolean;
  disabled?: boolean;
  compact?: boolean;
  minimal?: boolean;
  onSave: (spymasterSeconds: number, operativeSeconds: number) => void;
}

export default function LobbyTimerSettings({
  settings,
  canEdit,
  disabled,
  compact,
  minimal,
  onSave,
}: LobbyTimerSettingsProps) {
  const [spymaster, setSpymaster] = useState(String(settings.spymasterSeconds));
  const [operative, setOperative] = useState(String(settings.operativeSeconds));

  useEffect(() => {
    setSpymaster(String(settings.spymasterSeconds));
    setOperative(String(settings.operativeSeconds));
  }, [settings.spymasterSeconds, settings.operativeSeconds]);

  const formatLabel = (seconds: number) =>
    seconds === 0 ? '无限制' : `${seconds} 秒`;

  const wrapperClass = minimal
    ? 'shrink-0 text-xs text-white/50 text-center py-1'
    : compact
      ? 'bg-white/5 rounded-xl p-4'
      : 'bg-white/5 rounded-xl p-4 mb-6';

  if (minimal) {
    return (
      <div className={wrapperClass}>
        出词 {formatLabel(settings.spymasterSeconds)} · 猜词{' '}
        {formatLabel(settings.operativeSeconds)}
      </div>
    );
  }

  if (!canEdit) {
    return (
      <div className={wrapperClass}>
        <h3 className="text-sm text-white/60 mb-3">回合时间</h3>
        <div className="grid sm:grid-cols-2 gap-3 text-sm">
          <p>
            间谍首脑出词：
            <span className="text-amber-300 ml-2">
              {formatLabel(settings.spymasterSeconds)}
            </span>
          </p>
          <p>
            特工猜词：
            <span className="text-amber-300 ml-2">
              {formatLabel(settings.operativeSeconds)}
            </span>
          </p>
        </div>
        <p className="mt-3 text-white/40 text-xs">
          出词超时 → 特工盲猜最多 3 次 · 猜词超时 → 换队行动
        </p>
      </div>
    );
  }

  const handleSave = () => {
    const spymasterSeconds = Number.parseInt(spymaster, 10);
    const operativeSeconds = Number.parseInt(operative, 10);
    if (
      Number.isNaN(spymasterSeconds) ||
      Number.isNaN(operativeSeconds) ||
      spymasterSeconds < 0 ||
      operativeSeconds < 0 ||
      spymasterSeconds > MAX_TIMER_SEC ||
      operativeSeconds > MAX_TIMER_SEC
    ) {
      return;
    }
    onSave(spymasterSeconds, operativeSeconds);
  };

  return (
    <div className={wrapperClass}>
      <h3 className="text-sm text-white/60 mb-3">回合时间（房主设置）</h3>
      <div className="grid sm:grid-cols-2 gap-4">
        <label className="block text-sm">
          <span className="text-white/70">间谍首脑出词</span>
          <div className="mt-1 flex items-center gap-2">
            <input
              type="number"
              min={0}
              max={MAX_TIMER_SEC}
              value={spymaster}
              onChange={(e) => setSpymaster(e.target.value)}
              disabled={disabled}
              className="w-full px-3 py-2 rounded-lg bg-white/10 border border-white/20 focus:outline-none focus:ring-2 focus:ring-amber-400"
            />
            <span className="text-white/50 text-xs shrink-0">秒</span>
          </div>
        </label>
        <label className="block text-sm">
          <span className="text-white/70">特工猜词</span>
          <div className="mt-1 flex items-center gap-2">
            <input
              type="number"
              min={0}
              max={MAX_TIMER_SEC}
              value={operative}
              onChange={(e) => setOperative(e.target.value)}
              disabled={disabled}
              className="w-full px-3 py-2 rounded-lg bg-white/10 border border-white/20 focus:outline-none focus:ring-2 focus:ring-sky-400"
            />
            <span className="text-white/50 text-xs shrink-0">秒</span>
          </div>
        </label>
      </div>
      <p className="mt-3 text-white/40 text-xs">
        0 表示无限制 · 出词超时后特工盲猜最多 3 次 · 猜词超时自动换队
      </p>
      <button
        type="button"
        onClick={handleSave}
        disabled={disabled}
        className="mt-4 px-4 py-2 rounded-lg bg-white/10 hover:bg-white/20 disabled:opacity-50 text-sm"
      >
        保存时间设置
      </button>
    </div>
  );
}
