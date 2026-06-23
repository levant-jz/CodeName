interface PanelHeaderProps {
  icon: string;
  title: string;
  count?: number;
  compact?: boolean;
}

export default function PanelHeader({ icon, title, count, compact }: PanelHeaderProps) {
  return (
    <div
      className={`shrink-0 border-b border-white/[0.08] bg-gradient-to-r from-white/[0.06] via-white/[0.02] to-transparent flex items-center gap-2 ${
        compact ? 'px-2.5 py-2' : 'px-3 py-2.5'
      }`}
    >
      <span
        className={`flex items-center justify-center rounded-md bg-white/[0.08] leading-none ${
          compact ? 'w-6 h-6 text-sm' : 'w-7 h-7 text-base'
        }`}
        aria-hidden
      >
        {icon}
      </span>
      <h3
        className={`flex-1 min-w-0 font-medium text-white/85 tracking-wide truncate ${
          compact ? 'text-sm' : 'text-sm'
        }`}
      >
        {title}
      </h3>
      {count != null && count > 0 && (
        <span className="shrink-0 min-w-[1.375rem] px-1.5 py-0.5 rounded-full bg-sky-500/15 border border-sky-400/20 text-[11px] font-medium text-sky-200/80 tabular-nums text-center leading-none">
          {count}
        </span>
      )}
    </div>
  );
}
