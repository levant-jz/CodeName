import { useState } from 'react';

interface ClueInputProps {
  onSubmit: (word: string, number: number) => void;
  compact?: boolean;
}

export default function ClueInput({ onSubmit, compact = false }: ClueInputProps) {
  const [word, setWord] = useState('');
  const [number, setNumber] = useState(1);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!word.trim()) return;
    onSubmit(word.trim(), number);
    setWord('');
    setNumber(1);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className={
        compact
          ? 'shrink-0 flex flex-wrap items-center justify-center gap-2 py-1.5 px-2 bg-white/10 rounded-lg'
          : 'mb-4 flex flex-wrap items-center justify-center gap-2 p-4 bg-white/10 rounded-xl'
      }
    >
      <span className={`text-white/70 ${compact ? 'text-xs' : 'text-sm'}`}>给出线索</span>
      <input
        type="text"
        value={word}
        onChange={(e) => setWord(e.target.value)}
        placeholder="线索词"
        maxLength={20}
        className={`px-3 py-2 rounded-lg bg-white/10 border border-white/20 focus:outline-none focus:ring-2 focus:ring-amber-400 ${compact ? 'w-28 py-1.5 text-sm' : 'w-32'}`}
      />
      <input
        type="number"
        min={1}
        max={9}
        value={number}
        onChange={(e) => setNumber(Number(e.target.value))}
        className={`px-3 py-2 rounded-lg bg-white/10 border border-white/20 focus:outline-none focus:ring-2 focus:ring-amber-400 w-16 text-center ${compact ? 'py-1.5 text-sm' : ''}`}
      />
      <button
        type="submit"
        className={`px-4 rounded-lg bg-amber-500 hover:bg-amber-400 font-semibold text-gray-900 ${compact ? 'py-1.5 text-sm' : 'py-2'}`}
      >
        确认
      </button>
    </form>
  );
}
