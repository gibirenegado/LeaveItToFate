import {useEffect, useRef, useState} from 'react';
import {Eye, ListChecks, RotateCcw, Shuffle} from 'lucide-react';
import {SLICE_PALETTE, fisherYatesShuffle} from '../logic/randomizer.ts';
import {useToolFullscreen} from './FullscreenContext.tsx';

interface CardFlipModeProps {
  options: readonly string[];
  onCardRevealed: (cardText: string, singlePick: boolean) => void;
  onFlipSound: () => void;
  onOpenOptions: () => void;
}

interface CardItem {
  id: string;
  label: string;
  revealed: boolean;
  chosen: boolean;
  colorIdx: number;
}

function createShuffledDeck(options: readonly string[]): CardItem[] {
  const shuffled = fisherYatesShuffle(options);
  return shuffled.map((label, idx) => ({
    id: `${idx}-${label}`,
    label,
    revealed: false,
    chosen: false,
    colorIdx: idx % SLICE_PALETTE.length,
  }));
}

export function CardFlipMode({
  options,
  onCardRevealed,
  onFlipSound,
  onOpenOptions,
}: CardFlipModeProps) {
  const isCompact = useToolFullscreen();
  const [singlePickMode, setSinglePickMode] = useState(true);
  const [deck, setDeck] = useState<CardItem[]>(() => createShuffledDeck(options));
  const [pickedCardLabel, setPickedCardLabel] = useState<string | null>(null);
  const skipNextResetRef = useRef(false);

  useEffect(() => {
    if (skipNextResetRef.current) {
      skipNextResetRef.current = false;
      return;
    }
    setDeck(createShuffledDeck(options));
    setPickedCardLabel(null);
  }, [options]);

  const reshuffle = () => {
    onFlipSound();
    setDeck(createShuffledDeck(options));
    setPickedCardLabel(null);
  };

  const revealAll = () => {
    onFlipSound();
    setDeck((prev) => prev.map((card) => ({...card, revealed: true})));
  };

  const openClickedCard = (cardId: string) => {
    const target = deck.find((c) => c.id === cardId);
    if (!target || target.revealed) {
      return;
    }
    if (singlePickMode && pickedCardLabel !== null) {
      return;
    }

    onFlipSound();
    setDeck((prev) =>
      prev.map((card) =>
        card.id === cardId ? {...card, revealed: true, chosen: true} : card,
      ),
    );
    if (singlePickMode) {
      setPickedCardLabel(target.label);
    }
    // Prevent Elimination Mode from immediately scrambling remaining cards on-screen
    skipNextResetRef.current = true;
    onCardRevealed(target.label, singlePickMode);
  };

  const resetDeckState = () => {
    setDeck((prev) => prev.map((card) => ({...card, revealed: false, chosen: false})));
    setPickedCardLabel(null);
  };

  if (options.length === 0 && deck.length === 0) {
    if (isCompact) {
      return (
        <div className="flex min-h-[260px] flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 p-6 dark:border-slate-700">
          <button
            type="button"
            onClick={onOpenOptions}
            aria-label="Open options"
            title="Options"
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600 text-white transition-colors hover:bg-blue-500"
          >
            <ListChecks className="h-5 w-5" />
          </button>
        </div>
      );
    }
    return (
      <div className="flex min-h-[360px] flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 p-8 text-center dark:border-slate-700">
        <p className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">
          No cards to deal
        </p>
        <p className="mt-2 max-w-sm text-sm text-slate-600 dark:text-slate-400">
          Add options, upload a list, or load a preset in this tool&apos;s Options panel.
        </p>
        <button
          type="button"
          onClick={onOpenOptions}
          className="mt-5 min-h-[44px] whitespace-nowrap rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-500"
        >
          Add Card Options
        </button>
      </div>
    );
  }

  const allRevealed = deck.every((c) => c.revealed);
  const lockedBySinglePick = singlePickMode && pickedCardLabel !== null;

  return (
    <div className="flex flex-col">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Card selection rule"
          className="inline-flex rounded-xl border border-slate-200 bg-[#F1F5F9] p-1 dark:border-slate-800 dark:bg-[#070B14]"
        >
          <button
            type="button"
            role="tab"
            aria-selected={singlePickMode}
            onClick={() => {
              setSinglePickMode(true);
              setDeck(createShuffledDeck(options));
              setPickedCardLabel(null);
            }}
            className={`whitespace-nowrap rounded-lg text-xs font-semibold transition-colors ${
              isCompact ? 'min-h-[32px] px-2.5 py-1' : 'min-h-[38px] px-3 py-1.5'
            } ${
              singlePickMode
                ? 'bg-white text-slate-900 shadow-sm dark:bg-[#0F172A] dark:text-slate-100'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
            }`}
          >
            {isCompact ? '1 Card' : 'Click to Open One'}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={!singlePickMode}
            onClick={() => {
              setSinglePickMode(false);
              setPickedCardLabel(null);
            }}
            className={`whitespace-nowrap rounded-lg text-xs font-semibold transition-colors ${
              isCompact ? 'min-h-[32px] px-2.5 py-1' : 'min-h-[38px] px-3 py-1.5'
            } ${
              !singlePickMode
                ? 'bg-white text-slate-900 shadow-sm dark:bg-[#0F172A] dark:text-slate-100'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
            }`}
          >
            {isCompact ? 'Multi' : 'Open Multiple'}
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={revealAll}
            disabled={allRevealed}
            aria-label="Reveal all cards"
            title="Reveal All"
            className={
              isCompact
                ? 'inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-[#F1F5F9] text-slate-700 transition-colors hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-45 dark:border-slate-700 dark:bg-[#070B14] dark:text-slate-200 dark:hover:bg-slate-800'
                : 'inline-flex min-h-[40px] items-center gap-1.5 whitespace-nowrap rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800'
            }
          >
            <Eye className={isCompact ? 'h-4 w-4' : 'h-3.5 w-3.5'} />
            {!isCompact && 'Reveal All'}
          </button>
          <button
            type="button"
            onClick={reshuffle}
            aria-label="Reshuffle cards"
            title="Shuffle"
            className={
              isCompact
                ? 'inline-flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white transition-colors hover:bg-blue-500'
                : 'inline-flex min-h-[40px] items-center gap-1.5 whitespace-nowrap rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-500'
            }
          >
            <Shuffle className={isCompact ? 'h-4 w-4' : 'h-3.5 w-3.5'} />
            {!isCompact && 'Reshuffle'}
          </button>
          {isCompact && (
            <button
              type="button"
              onClick={resetDeckState}
              disabled={deck.every((c) => !c.revealed)}
              aria-label="Reset flipped cards"
              title="Reset"
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-[#F1F5F9] text-slate-700 transition-colors hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-45 dark:border-slate-700 dark:bg-[#070B14] dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {!isCompact && (
        <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">
          {lockedBySinglePick ? (
            <span>
              Opened <strong className="text-slate-900 dark:text-slate-100">{pickedCardLabel}</strong>
              <span aria-hidden="true" className="mx-1.5">·</span>
              Click Reveal All to inspect the other cards or Reshuffle to play again.
            </span>
          ) : singlePickMode ? (
            'Click any card below — only the card you click will open as your chosen pick.'
          ) : (
            'Click any face-down card to flip it open.'
          )}
        </p>
      )}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
        {deck.map((card, idx) => {
          const palette = SLICE_PALETTE[card.colorIdx];
          const disabledCard = card.revealed || lockedBySinglePick;
          return (
            <button
              key={card.id}
              type="button"
              disabled={disabledCard && !card.revealed}
              onClick={() => openClickedCard(card.id)}
              aria-label={
                card.revealed ? `Card ${idx + 1}: ${card.label}` : `Flip card ${idx + 1}`
              }
              className={`perspective-1000 group h-32 w-full text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 sm:h-36 ${
                lockedBySinglePick && !card.revealed ? 'cursor-default opacity-60' : ''
              }`}
            >
              <div
                className="preserve-3d relative h-full w-full transition-transform duration-500 ease-out"
                style={{
                  transform: card.revealed ? 'rotateY(180deg)' : 'rotateY(0deg)',
                }}
              >
                {/* Face-Down Back */}
                <div className="backface-hidden absolute inset-0 flex flex-col items-center justify-center rounded-2xl border border-slate-700 bg-[#0B1222] p-3 text-white shadow-sm transition-transform group-hover:-translate-y-0.5 dark:border-slate-700 dark:bg-[#070B14]">
                  <div className="flex h-full w-full flex-col items-center justify-center rounded-xl border border-dashed border-cyan-400/25">
                    <span className="font-mono-tabular text-xs font-semibold text-cyan-300/70">
                      #{String(idx + 1).padStart(2, '0')}
                    </span>
                    <span className="font-display mt-1 text-lg font-bold tracking-tight text-white">
                      ?
                    </span>
                  </div>
                </div>

                {/* Revealed Front */}
                <div
                  className={`backface-hidden rotate-y-180 absolute inset-0 flex flex-col items-center justify-center rounded-2xl p-4 text-center shadow-md ${
                    card.chosen ? 'ring-3 ring-slate-900 dark:ring-cyan-300' : ''
                  }`}
                  style={{backgroundColor: palette.bg, color: palette.fg}}
                >
                  {card.chosen && (
                    <span className="mb-1 text-[10px] font-bold tracking-wider uppercase opacity-90">
                      Chosen
                    </span>
                  )}
                  <span className="font-display line-clamp-3 text-base font-extrabold leading-snug">
                    {card.label}
                  </span>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
