import type { WordCardView } from '@codenames/shared';

interface CardProps {
  card: WordCardView;
  isSpymaster: boolean;
  canGuess: boolean;
  onClick: () => void;
  fitCell?: boolean;
}

const typeStyles: Record<string, string> = {
  red: 'bg-red-600 border-red-400 text-white',
  blue: 'bg-blue-600 border-blue-400 text-white',
  neutral: 'bg-stone-500 border-stone-400 text-white',
  assassin: 'bg-gray-900 border-gray-700 text-white',
};

const spymasterHint: Record<string, string> = {
  red: 'bg-red-900/60 border-red-700/80 text-white/90',
  blue: 'bg-blue-900/60 border-blue-700/80 text-white/90',
  neutral: 'bg-stone-700/60 border-stone-600/80 text-white/90',
  assassin: 'bg-gray-900/80 border-gray-700 text-white/90',
};

export default function Card({ card, isSpymaster, canGuess, onClick, fitCell = false }: CardProps) {
  let className =
    'flex items-center justify-center rounded-lg border-2 font-bold leading-tight text-center transition-all select-none ';

  if (fitCell) {
    className += 'h-full w-full min-h-0 min-w-0 p-0.5 sm:p-1 text-[10px] sm:text-xs md:text-sm lg:text-base ';
  } else {
    className +=
      'aspect-square p-1 sm:p-1.5 text-lg sm:text-xl md:text-2xl ';
  }

  if (card.revealed && card.type) {
    className += typeStyles[card.type];
  } else if (isSpymaster && card.type) {
    className += spymasterHint[card.type];
  } else {
    className += 'bg-amber-950/40 border-amber-800/50 text-white/85';
  }

  if (canGuess) {
    className += ' cursor-pointer hover:scale-105 hover:shadow-lg hover:bg-amber-900/55 active:scale-95';
  } else if (card.revealed) {
    className += ' opacity-90';
  }

  return (
    <button
      type="button"
      className={className}
      onClick={canGuess ? onClick : undefined}
      disabled={!canGuess}
    >
      {card.word}
    </button>
  );
}
