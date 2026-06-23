import { useEffect, useRef } from 'react';
import {
  type GameAction,
  type Team,
  cardTypeLabel,
  guessOutcomeLabel,
  teamLabel,
  timeoutLabel,
} from '@codenames/shared';
import PanelHeader from './PanelHeader';

interface ActionHistoryProps {
  actions: GameAction[];
  myPlayerId: string;
  className?: string;
}

function teamAccent(team: Team): string {
  return team === 'red' ? 'border-l-red-500/70' : 'border-l-blue-500/70';
}

function teamText(team: Team): string {
  return team === 'red' ? 'text-red-300' : 'text-blue-300';
}

export default function ActionHistory({
  actions,
  myPlayerId,
  className = '',
}: ActionHistoryProps) {
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [actions]);

  return (
    <div
      className={`rounded-xl bg-white/5 flex flex-col min-h-0 ${className}`}
    >
      <PanelHeader icon="📋" title="行动记录" count={actions.length} compact />

      <div ref={listRef} className="flex-1 overflow-y-auto px-2 py-1.5 space-y-1.5">
        {actions.length === 0 ? (
          <p className="text-center text-white/30 text-xs py-8 leading-relaxed">
            线索与猜词
            <br />
            将显示在这里
          </p>
        ) : (
          actions.map((action) => {
            if (action.type === 'timeout') {
              return (
                <div
                  key={action.id}
                  className={`pl-2.5 pr-2 py-1.5 rounded-md border-l-2 border-l-white/20 bg-white/[0.03] text-sm leading-snug`}
                >
                  <span className={`font-medium ${teamText(action.team)}`}>
                    {teamLabel(action.team)}
                  </span>
                  <span className="text-white/40 ml-1">{timeoutLabel(action)}</span>
                </div>
              );
            }

            if (action.type === 'clue') {
              const isMe = action.playerId === myPlayerId;
              return (
                <div
                  key={action.id}
                  className={`pl-2.5 pr-2 py-1.5 rounded-md border-l-2 ${teamAccent(action.team)} ${
                    isMe ? 'bg-white/[0.07]' : 'bg-white/[0.03]'
                  }`}
                >
                  <div className="text-xs text-white/45 truncate mb-0.5">
                    <span className={teamText(action.team)}>{teamLabel(action.team)}</span>
                    <span className="mx-1">·</span>
                    <span className="text-white/60">{action.nickname}</span>
                    <span className="ml-1">间谍首脑</span>
                  </div>
                  <p className="text-sm text-white/90">
                    提示{' '}
                    <span className={`font-semibold ${teamText(action.team)}`}>
                      {action.word} {action.number}
                    </span>
                  </p>
                </div>
              );
            }

            const isMe = action.playerId === myPlayerId;
            const outcome = guessOutcomeLabel(action);
            const outcomeClass = action.correct
              ? 'text-emerald-400/90'
              : action.cardType === 'assassin'
                ? 'text-rose-400/90'
                : 'text-amber-400/90';

            return (
              <div
                key={action.id}
                className={`pl-2.5 pr-2 py-1.5 rounded-md border-l-2 ${teamAccent(action.team)} ${
                  isMe ? 'bg-white/[0.07]' : 'bg-white/[0.03]'
                }`}
              >
                <div className="text-xs text-white/45 truncate mb-0.5">
                  <span className={teamText(action.team)}>{teamLabel(action.team)}</span>
                  <span className="mx-1">·</span>
                  <span className="text-white/60">{action.nickname}</span>
                  <span className="ml-1">特工</span>
                </div>
                <p className="text-sm text-white/90">
                  猜「<span className="font-medium">{action.word}</span>」
                  <span className={`ml-1 font-medium ${outcomeClass}`}>{outcome}</span>
                </p>
                {!action.correct && action.cardType !== 'assassin' && (
                  <p className="text-xs text-white/30 mt-0.5">
                    实为 {cardTypeLabel(action.cardType)}
                  </p>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
