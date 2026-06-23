import { Link } from 'react-router-dom';

interface ReconnectBannerProps {
  show: boolean;
}

export default function ReconnectBanner({ show }: ReconnectBannerProps) {
  if (!show) return null;

  return (
    <div className="mb-4 p-3 bg-amber-500/20 border border-amber-400/50 rounded-lg text-center text-amber-100 text-sm">
      连接断开，正在重新连接…
    </div>
  );
}

interface SessionErrorBannerProps {
  error: string | null;
  onClear: () => void;
  onReset?: () => void;
}

export function SessionErrorBanner({ error, onClear, onReset }: SessionErrorBannerProps) {
  if (!error) return null;

  const isSessionError = error.includes('房间已失效');

  return (
    <div className="mb-4 p-3 bg-red-500/20 border border-red-400/50 rounded-lg text-center text-red-200 text-sm">
      {error}
      {isSessionError && onReset && (
        <Link
          to="/"
          onClick={onReset}
          className="ml-3 underline text-red-100"
        >
          返回首页
        </Link>
      )}
      <button onClick={onClear} className="ml-2 underline">
        关闭
      </button>
    </div>
  );
}
