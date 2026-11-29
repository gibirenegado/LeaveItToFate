import {useRef, useState, type ChangeEvent, type FormEvent} from 'react';
import {ClipboardPaste, Plus, Trash2, Upload, X} from 'lucide-react';
import {PRESETS, parseBulkOptions, validateOptionInput} from '../logic/randomizer.ts';

interface OptionsPanelProps {
  toolTitle: string;
  options: readonly string[];
  eliminationMode: boolean;
  showEliminationToggle?: boolean;
  onAddOption: (value: string) => void;
  onBulkSetOptions: (nextOptions: string[]) => void;
  onRemoveOption: (index: number) => void;
  onClearOptions: () => void;
  onLoadPreset: (items: readonly string[]) => void;
  onToggleElimination: (enabled: boolean) => void;
}

export function OptionsPanel({
  toolTitle,
  options,
  eliminationMode,
  showEliminationToggle = true,
  onAddOption,
  onBulkSetOptions,
  onRemoveOption,
  onClearOptions,
  onLoadPreset,
  onToggleElimination,
}: OptionsPanelProps) {
  const [draft, setDraft] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [importNotice, setImportNotice] = useState<string | null>(null);
  const [pasteOpen, setPasteOpen] = useState(false);
  const [pasteText, setPasteText] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const result = validateOptionInput(draft, options);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setError(null);
    setImportNotice(null);
    onAddOption(result.value);
    setDraft('');
  };

  const applyBulkText = (rawText: string, replaceExisting: boolean) => {
    const base = replaceExisting ? [] : options;
    const parsed = parseBulkOptions(rawText, base);
    if (parsed.addedCount === 0) {
      setError('No new valid entries found (empty or already in list).');
      setImportNotice(null);
      return;
    }
    setError(null);
    onBulkSetOptions(parsed.nextOptions);
    const skippedNote =
      parsed.skippedCount > 0 ? ` · ${parsed.skippedCount} skipped` : '';
    setImportNotice(
      `Imported ${parsed.addedCount} ${parsed.addedCount === 1 ? 'item' : 'items'}${skippedNote}.`,
    );
  };

  const handleFileUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) {
      return;
    }
    try {
      const content = await file.text();
      applyBulkText(content, false);
    } catch {
      setError('Could not read the uploaded file. Use a plain .txt or .csv list.');
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <div>
        <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
          {toolTitle} Options
        </p>
      </div>

      {/* Add Option Form */}
      <form onSubmit={handleSubmit} className="flex flex-col gap-2">
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={draft}
            onChange={(e) => {
              setDraft(e.target.value);
              if (error) {
                setError(null);
              }
            }}
            placeholder="Add an option or name..."
            aria-label="New option name"
            maxLength={80}
            className="min-h-[44px] flex-1 rounded-xl border border-slate-200 bg-[#F1F5F9] px-3.5 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-[#070B14] dark:text-slate-100 dark:placeholder:text-slate-500"
          />
          <button
            type="submit"
            aria-label="Add option"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-blue-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-blue-500 focus-visible:outline-2 focus-visible:outline-blue-500"
          >
            <Plus className="h-4 w-4" />
            Add
          </button>
        </div>

        {/* Upload List & Bulk Paste Controls */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <input
            ref={fileInputRef}
            type="file"
            accept=".txt,.csv,text/plain,text/csv"
            onChange={handleFileUpload}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-slate-200 bg-[#F1F5F9] px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-200/70 dark:border-slate-700 dark:bg-[#070B14] dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Upload className="h-3.5 w-3.5 text-blue-600 dark:text-cyan-400" />
            Upload .txt / .csv
          </button>
          <button
            type="button"
            onClick={() => {
              setPasteOpen((prev) => !prev);
              setError(null);
            }}
            className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-slate-200 bg-[#F1F5F9] px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-200/70 dark:border-slate-700 dark:bg-[#070B14] dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <ClipboardPaste className="h-3.5 w-3.5 text-blue-600 dark:text-cyan-400" />
            {pasteOpen ? 'Close Paste' : 'Bulk Paste'}
          </button>
        </div>

        {pasteOpen && (
          <div className="mt-1 flex flex-col gap-2 rounded-2xl border border-slate-200 bg-[#F1F5F9] p-3 dark:border-slate-700 dark:bg-[#070B14]">
            <textarea
              rows={4}
              value={pasteText}
              onChange={(e) => setPasteText(e.target.value)}
              placeholder="Paste names one per line or separated by commas..."
              aria-label="Bulk paste list"
              className="w-full rounded-xl border border-slate-200 bg-white p-2.5 text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-[#0F172A] dark:text-slate-100"
            />
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  applyBulkText(pasteText, false);
                  setPasteText('');
                  setPasteOpen(false);
                }}
                className="min-h-[36px] flex-1 whitespace-nowrap rounded-xl bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-500"
              >
                Append List
              </button>
              <button
                type="button"
                onClick={() => {
                  applyBulkText(pasteText, true);
                  setPasteText('');
                  setPasteOpen(false);
                }}
                className="min-h-[36px] flex-1 whitespace-nowrap rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-200/70 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                Replace List
              </button>
            </div>
          </div>
        )}

        {error && (
          <p role="alert" className="text-xs font-medium text-rose-600 dark:text-rose-400">
            {error}
          </p>
        )}
        {importNotice && (
          <p role="status" className="text-xs font-medium text-emerald-600 dark:text-cyan-300">
            {importNotice}
          </p>
        )}
      </form>

      {/* Elimination Mode Switch */}
      {showEliminationToggle && (
        <div className="flex items-center justify-between gap-4 border-y border-slate-200 py-3.5 dark:border-slate-800">
          <div>
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Elimination Mode
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Remove each winning item after a round
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={eliminationMode}
            aria-label="Toggle Elimination Mode"
            onClick={() => onToggleElimination(!eliminationMode)}
            className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 ${
              eliminationMode ? 'bg-blue-600' : 'bg-slate-300 dark:bg-slate-700'
            }`}
          >
            <span
              className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                eliminationMode ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>
      )}

      {/* Presets */}
      <div>
        <p className="mb-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
          Quick Presets
        </p>
        <div className="grid grid-cols-2 gap-2">
          {PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => {
                setError(null);
                setImportNotice(null);
                onLoadPreset(preset.items);
              }}
              className="min-h-[40px] truncate rounded-xl border border-slate-200 bg-[#F1F5F9] px-3 py-2 text-left text-xs font-semibold text-slate-800 transition-colors hover:border-blue-400 hover:bg-slate-200/70 dark:border-slate-800 dark:bg-[#070B14] dark:text-slate-200 dark:hover:border-cyan-500/50 dark:hover:bg-slate-800"
            >
              {preset.name}
            </button>
          ))}
        </div>
      </div>

      {/* Options List */}
      <div>
        <div className="mb-2 flex items-center justify-between">
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Active List <span aria-hidden="true">·</span>{' '}
            <span className="font-mono-tabular">{options.length}</span>
          </p>
          {options.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setImportNotice(null);
                onClearOptions();
              }}
              className="inline-flex min-h-[36px] items-center gap-1 rounded-lg px-2 text-xs font-semibold text-slate-500 transition-colors hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear all
            </button>
          )}
        </div>

        {options.length === 0 ? (
          <p className="rounded-xl border border-dashed border-slate-200 px-4 py-6 text-center text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
            No active items for this tool. Add one above, upload a list, or pick a preset.
          </p>
        ) : (
          <ul className="max-h-[280px] divide-y divide-slate-200/80 overflow-y-auto rounded-xl border border-slate-200 bg-[#F1F5F9] dark:divide-slate-800 dark:border-slate-800 dark:bg-[#070B14]">
            {options.map((item, idx) => (
              <li
                key={`${item}-${idx}`}
                className="flex items-center justify-between gap-2 pl-3.5 pr-1.5"
              >
                <span className="truncate py-2.5 text-sm font-medium text-slate-800 dark:text-slate-200">
                  {item}
                </span>
                <button
                  type="button"
                  onClick={() => onRemoveOption(idx)}
                  aria-label={`Remove ${item}`}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-200/70 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
