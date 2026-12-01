import {useEffect} from 'react';
import {RotateCw, X} from 'lucide-react';

interface WinnerModalProps {
  open: boolean;
  winner: string | null;
  modeLabel: string;
  eliminated: boolean;
  onClose: () => void;
  onSpinAgain: () => void;
  actionLabel?: string;
}

export function WinnerModal({
  open,
  winner,
  modeLabel,
  eliminated,
  onClose,
  onSpinAgain,
  actionLabel = 'Pick Again',
}: WinnerModalProps) {
  useEffect(() => {
    if (!open) {
      return;
    }
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open || !winner) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="winner-modal-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-[#0F172A] sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close result modal"
          className="absolute right-4 top-4 flex h-11 w-11 items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-blue-500 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
          <span>{modeLabel}</span>
          <span aria-hidden="true" className="mx-2">·</span>
          <span>Selected by chance</span>
        </div>

        <h2
          id="winner-modal-title"
          className="font-display mt-3 text-balance text-3xl font-extrabold tracking-tight text-slate-900 dark:text-slate-50 sm:text-4xl"
        >
          {winner}
        </h2>

        {eliminated && (
          <p className="mt-3 text-sm text-slate-600 dark:text-slate-300">
            Elimination Mode removed this option from this tool&apos;s list.
          </p>
        )}

        <div className="mt-7 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onSpinAgain}
            className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500"
          >
            <RotateCw className="h-4 w-4" />
            {actionLabel}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[44px] items-center justify-center whitespace-nowrap rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-blue-500 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
