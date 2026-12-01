import {useEffect, useRef, useState} from 'react';
import {Check, Copy, Lock, Palette, Play, RefreshCw, RotateCcw, Unlock} from 'lucide-react';
import {
  generateColorPalette,
  type ColorSwatch,
  type HarmonyMode,
} from '../logic/randomizer.ts';
import {useToolFullscreen} from './FullscreenContext.tsx';

interface ColorPickerModeProps {
  onRollSound: () => void;
  onCopySound: () => void;
  onGenerated: (summary: string, detail: string) => void;
}

const HARMONY_OPTIONS: ReadonlyArray<{id: HarmonyMode; label: string}> = [
  {id: 'random', label: 'Random'},
  {id: 'complementary', label: 'Complementary'},
  {id: 'analogous', label: 'Analogous'},
  {id: 'triadic', label: 'Triadic'},
  {id: 'pastel', label: 'Pastel'},
];

export function ColorPickerMode({
  onRollSound,
  onCopySound,
  onGenerated,
}: ColorPickerModeProps) {
  const isCompact = useToolFullscreen();
  const [count, setCount] = useState<1 | 5>(5);
  const [harmony, setHarmony] = useState<HarmonyMode>('analogous');
  const [swatches, setSwatches] = useState<ColorSwatch[]>(() =>
    generateColorPalette(5, 'analogous'),
  );
  const [lockedIndices, setLockedIndices] = useState<boolean[]>([
    false,
    false,
    false,
    false,
    false,
  ]);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 2200);
  };

  const handleModeCountChange = (nextCount: 1 | 5) => {
    setCount(nextCount);
    const preservedLocks =
      nextCount === 1
        ? [lockedIndices[0] ? swatches[0] : null]
        : Array.from({length: 5}, (_, idx) => (lockedIndices[idx] && swatches[idx] ? swatches[idx] : null));
    const next = generateColorPalette(nextCount, harmony, preservedLocks);
    setSwatches(next);
  };

  const handleGenerate = () => {
    onRollSound();
    const lockedInput = Array.from({length: count}, (_, idx) =>
      lockedIndices[idx] && swatches[idx] ? swatches[idx] : null,
    );
    const next = generateColorPalette(count, harmony, lockedInput);
    setSwatches(next);

    const harmonyLabel =
      HARMONY_OPTIONS.find((h) => h.id === harmony)?.label ?? 'Random';
    const summary = next.map((s) => s.hex).join(' · ');
    const detail = `${count === 1 ? 'Single Swatch' : '5-Color Palette'} · ${harmonyLabel}`;
    onGenerated(summary, detail);
  };

  const toggleLock = (index: number) => {
    setLockedIndices((prev) => prev.map((val, idx) => (idx === index ? !val : val)));
  };

  const copyValue = async (value: string) => {
    onCopySound();
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(value);
      }
      showToast(`Copied ${value} to clipboard`);
    } catch {
      showToast(`Selected ${value}`);
    }
  };

  const handleResetLocks = () => {
    setLockedIndices([false, false, false, false, false]);
    const reset = generateColorPalette(count, harmony);
    setSwatches(reset);
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Controls Bar */}
      <div className={`flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-slate-200 bg-[#F1F5F9] dark:border-slate-800 dark:bg-[#070B14] ${isCompact ? 'p-2.5' : 'p-3.5'}`}>
        {/* Single vs 5-Color Toggle */}
        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-700 dark:bg-[#0F172A]">
          <button
            type="button"
            onClick={() => handleModeCountChange(1)}
            className={`whitespace-nowrap rounded-lg text-xs font-bold transition-colors ${
              isCompact ? 'min-h-[32px] px-2.5' : 'min-h-[38px] px-3.5'
            } ${
              count === 1
                ? 'bg-blue-600 text-white'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
            }`}
          >
            {isCompact ? '1' : 'Single Color'}
          </button>
          <button
            type="button"
            onClick={() => handleModeCountChange(5)}
            className={`whitespace-nowrap rounded-lg text-xs font-bold transition-colors ${
              isCompact ? 'min-h-[32px] px-2.5' : 'min-h-[38px] px-3.5'
            } ${
              count === 5
                ? 'bg-blue-600 text-white'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
            }`}
          >
            {isCompact ? '5' : '5-Color Palette'}
          </button>
        </div>

        {/* Harmony Selector */}
        <div className="flex flex-wrap items-center gap-1.5">
          {HARMONY_OPTIONS.map((option) => (
            <button
              key={option.id}
              type="button"
              onClick={() => setHarmony(option.id)}
              className={`whitespace-nowrap rounded-xl border text-xs font-semibold transition-colors ${
                isCompact ? 'min-h-[32px] px-2.5' : 'min-h-[36px] px-3'
              } ${
                harmony === option.id
                  ? 'border-blue-500 bg-blue-600/15 text-blue-700 dark:border-cyan-400 dark:bg-cyan-500/15 dark:text-cyan-300'
                  : 'border-slate-200 bg-white text-slate-600 hover:text-slate-900 dark:border-slate-700 dark:bg-[#0F172A] dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      {/* Swatches Grid */}
      <div
        className={`grid gap-4 ${
          count === 1 ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-5'
        }`}
      >
        {swatches.map((swatch, idx) => {
          const isLocked = Boolean(lockedIndices[idx]);
          const subtleChipBg =
            swatch.textColor === '#000000'
              ? 'rgba(0, 0, 0, 0.1)'
              : 'rgba(255, 255, 255, 0.16)';

          return (
            <div
              key={`${idx}-${swatch.hex}`}
              className="flex min-h-[220px] flex-col justify-between rounded-2xl p-4 shadow-sm transition-transform duration-200"
              style={{
                backgroundColor: swatch.hex,
                color: swatch.textColor,
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono-tabular text-xs font-bold opacity-85">
                  #{idx + 1}
                </span>
                <button
                  type="button"
                  onClick={() => toggleLock(idx)}
                  aria-label={isLocked ? `Unlock swatch ${swatch.hex}` : `Lock swatch ${swatch.hex}`}
                  style={{backgroundColor: subtleChipBg, color: swatch.textColor}}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-xl transition-opacity hover:opacity-85"
                >
                  {isLocked ? <Lock className="h-4 w-4" /> : <Unlock className="h-4 w-4" />}
                </button>
              </div>

              <div className="mt-6 flex flex-col gap-1.5">
                <button
                  type="button"
                  onClick={() => void copyValue(swatch.hex)}
                  style={{backgroundColor: subtleChipBg, color: swatch.textColor}}
                  className="flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-left font-mono-tabular text-sm font-extrabold transition-opacity hover:opacity-85"
                >
                  <span>{swatch.hex}</span>
                  <Copy className="h-3.5 w-3.5 shrink-0 opacity-80" />
                </button>
                <button
                  type="button"
                  onClick={() => void copyValue(swatch.rgb)}
                  style={{backgroundColor: subtleChipBg, color: swatch.textColor}}
                  className="flex items-center justify-between gap-2 rounded-xl px-3 py-1.5 text-left font-mono-tabular text-[11px] font-semibold transition-opacity hover:opacity-85"
                >
                  <span className="truncate">{swatch.rgb}</span>
                  <Copy className="h-3 w-3 shrink-0 opacity-75" />
                </button>
                <button
                  type="button"
                  onClick={() => void copyValue(swatch.hsl)}
                  style={{backgroundColor: subtleChipBg, color: swatch.textColor}}
                  className="flex items-center justify-between gap-2 rounded-xl px-3 py-1.5 text-left font-mono-tabular text-[11px] font-semibold transition-opacity hover:opacity-85"
                >
                  <span className="truncate">{swatch.hsl}</span>
                  <Copy className="h-3 w-3 shrink-0 opacity-75" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Footer Action + Copy Toast */}
      <div className={`flex flex-wrap items-center gap-3 ${isCompact ? 'justify-center' : 'justify-between'}`}>
        {isCompact ? (
          <div className="flex items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={handleGenerate}
              aria-label={count === 1 ? 'Generate color' : 'Generate palette'}
              title="Generate"
              className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600 text-white shadow-md shadow-blue-600/20 transition-all hover:bg-blue-500 active:scale-[0.97]"
            >
              <Play className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={handleResetLocks}
              aria-label="Reset locks and regenerate"
              title="Reset"
              className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-[#F1F5F9] text-slate-700 transition-colors hover:bg-slate-200 dark:border-slate-700 dark:bg-[#070B14] dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={handleGenerate}
            className="inline-flex min-h-[46px] items-center gap-2 whitespace-nowrap rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-bold text-white shadow-lg shadow-blue-600/20 transition-all hover:bg-blue-500"
          >
            {count === 1 ? <Palette className="h-4 w-4" /> : <RefreshCw className="h-4 w-4" />}
            {count === 1 ? 'Generate Color' : 'Generate Palette'}
          </button>
        )}

        {toastMessage && (
          <div
            role="status"
            className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3.5 py-2 text-xs font-bold text-emerald-700 dark:text-cyan-300"
          >
            <Check className="h-3.5 w-3.5" />
            {toastMessage}
          </div>
        )}
      </div>
    </div>
  );
}
