import type { PlayerView, Phase, Role, Team } from '@codenames/shared';

interface TeamPanelProps {
  team: Team;
  players: PlayerView[];
  myPlayerId?: string;
  myTeam?: Team;
  onSetTeam?: () => void;
  onSetRole?: (role: Role) => void;
  isMyTeam?: boolean;
  compact?: boolean;
  dense?: boolean;
  phase?: Phase;
  currentTeam?: Team;
  disabled?: boolean;
}

const teamLabels = { red: '红队', blue: '蓝队' };
const teamColors = {
  red: 'border-red-500/50 bg-red-950/30',
  blue: 'border-blue-500/50 bg-blue-950/30',
};

export default function TeamPanel({
  team,
  players,
  myPlayerId,
  myTeam,
  onSetTeam,
  onSetRole,
  isMyTeam,
  compact,
  dense,
  phase,
  currentTeam,
  disabled,
}: TeamPanelProps) {
  const isActive = currentTeam === team;
  const isOnThisTeam = myTeam === team;
  const isOnOtherTeam = myTeam != null && myTeam !== team;
  const showRolePicker = isMyTeam && phase === 'waiting' && onSetRole && !disabled;
  const teamSpymaster = players.find((p) => p.role === 'spymaster');
  const spymasterTakenByOther =
    teamSpymaster != null && teamSpymaster.id !== myPlayerId;
  const iAmSpymaster = teamSpymaster?.id === myPlayerId;

  return (
    <div
      className={`rounded-xl border-2 ${dense ? 'p-2' : 'p-4'} ${teamColors[team]} ${isActive ? 'ring-2 ring-white/30' : ''} ${isOnThisTeam ? 'ring-2 ring-white/20' : ''}`}
    >
      <div className={`flex items-center justify-between ${dense ? 'mb-1' : 'mb-3'}`}>
        <h3 className={`font-bold ${dense ? 'text-sm' : 'text-lg'}`}>{teamLabels[team]}</h3>
        {!compact && phase === 'waiting' && (
          isOnThisTeam ? (
            <span className="text-xs px-3 py-1 rounded-full bg-white/15 text-white/80">
              已加入
            </span>
          ) : onSetTeam ? (
            <button
              type="button"
              onClick={onSetTeam}
              disabled={disabled}
              className="text-xs px-3 py-1 rounded-full bg-white/10 hover:bg-white/20 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isOnOtherTeam ? '切换到此队' : '加入此队'}
            </button>
          ) : null
        )}
      </div>

      <div
        className={`space-y-1 ${dense ? '' : compact ? 'max-h-48 overflow-y-auto' : 'max-h-64 overflow-y-auto'}`}
      >
        {players.map((p) => (
          <div
            key={p.id}
            className={`flex items-center justify-between rounded-lg ${
              dense ? 'px-2 py-1' : 'px-3 py-2'
            } ${p.id === myPlayerId ? 'bg-white/15' : 'bg-white/5'}`}
          >
            <span className={dense ? 'text-xs truncate max-w-[5rem]' : 'text-sm'}>
              {p.nickname}
              {p.isHost && ' 👑'}
              {!p.connected && ' (离线)'}
            </span>
            <span className={`text-white/60 ${dense ? 'text-[10px] shrink-0 ml-1' : 'text-xs'}`}>
              {p.role === 'spymaster' ? '间谍首脑' : p.role === 'operative' ? '特工' : '—'}
            </span>
          </div>
        ))}
        {players.length === 0 && (
          <p className="text-white/40 text-sm text-center py-4">暂无队员</p>
        )}
      </div>

      {showRolePicker && (
        <div className="mt-3 flex gap-2">
          <button
            type="button"
            onClick={() => onSetRole('spymaster')}
            disabled={spymasterTakenByOther}
            className={`flex-1 text-xs py-2 rounded-lg disabled:opacity-40 disabled:cursor-not-allowed ${
              iAmSpymaster
                ? 'bg-amber-500/80 text-gray-900 font-semibold'
                : 'bg-white/10 hover:bg-white/20'
            }`}
          >
            间谍首脑
          </button>
          <button
            type="button"
            onClick={() => onSetRole('operative')}
            className={`flex-1 text-xs py-2 rounded-lg ${
              !iAmSpymaster && players.find((p) => p.id === myPlayerId)?.role === 'operative'
                ? 'bg-sky-500/80 text-white font-semibold'
                : 'bg-white/10 hover:bg-white/20'
            }`}
          >
            特工
          </button>
        </div>
      )}
      {showRolePicker && spymasterTakenByOther && (
        <p className="mt-2 text-center text-white/45 text-xs">本队间谍首脑已被占用</p>
      )}
    </div>
  );
}
