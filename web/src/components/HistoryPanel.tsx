import {Trash2} from 'lucide-react';
import {
  MODE_LABELS,
  formatHistoryTime,
  type HistoryEntry,
} from '../logic/history.ts';

interface HistoryPanelProps {
  history: readonly HistoryEntry[];
  onClearHistory: () => void;
}

export function HistoryPanel({history, onClearHistory}: HistoryPanelProps) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
          Past Outcomes <span aria-hidden="true">·</span>{' '}
          <span className="font-mono-tabular">{history.length}</span>
        </p>
        {history.length > 0 && (
          <button
            type="button"
            onClick={onClearHistory}
            className="inline-flex min-h-[36px] items-center gap-1 rounded-lg px-2 text-xs font-semibold text-slate-500 transition-colors hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Clear history
          </button>
        )}
      </div>

      {history.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-200 px-4 py-8 text-center text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
          No decisions recorded yet. Spin, flip, roll, or draw to log results here.
        </div>
      ) : (
        <ul className="max-h-[420px] divide-y divide-slate-200/80 overflow-y-auto rounded-xl border border-slate-200 bg-[#F1F5F9] dark:divide-slate-800 dark:border-slate-800 dark:bg-[#070B14]">
          {history.map((entry) => (
            <li key={entry.id} className="px-3.5 py-3">
              <div className="flex items-baseline justify-between gap-2">
                <p className="truncate text-sm font-bold text-slate-900 dark:text-slate-100">
                  {entry.result}
                </p>
                <span className="font-mono-tabular shrink-0 text-[11px] text-slate-500 dark:text-slate-400">
                  {formatHistoryTime(entry.timestamp)}
                </span>
              </div>
              <div className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                <span>{MODE_LABELS[entry.mode]}</span>
                {entry.detail && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="truncate">{entry.detail}</span>
                  </>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
