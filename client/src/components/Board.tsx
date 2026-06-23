import type { WordCardView } from '@codenames/shared';
import Card from './Card';

interface BoardProps {
  cards: WordCardView[];
  canGuess: boolean;
  onGuess: (cardId: number) => void;
  isSpymaster: boolean;
  fitViewport?: boolean;
}

export default function Board({ cards, canGuess, onGuess, isSpymaster, fitViewport = false }: BoardProps) {
  if (cards.length === 0) {
    return null;
  }

  if (fitViewport) {
    return (
      <div className="flex-1 min-h-0 flex items-center justify-center w-full">
        <div className="grid grid-cols-5 grid-rows-5 gap-1 sm:gap-1.5 h-full max-h-full aspect-square w-auto max-w-full">
          {cards.map((card) => (
            <Card
              key={card.id}
              card={card}
              isSpymaster={isSpymaster}
              canGuess={canGuess && !card.revealed}
              onClick={() => onGuess(card.id)}
              fitCell
            />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-5 gap-2 sm:gap-2.5 md:gap-3 max-w-lg sm:max-w-xl md:max-w-2xl lg:max-w-3xl mx-auto w-full">
      {cards.map((card) => (
        <Card
          key={card.id}
          card={card}
          isSpymaster={isSpymaster}
          canGuess={canGuess && !card.revealed}
          onClick={() => onGuess(card.id)}
        />
      ))}
    </div>
  );
}
