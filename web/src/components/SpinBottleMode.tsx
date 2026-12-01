import {useEffect, useRef, useState, type PointerEvent} from 'react';
import {Compass, Play, RotateCcw, RotateCw, Wine} from 'lucide-react';
import {formatBottleAngle, pickRandomIndex} from '../logic/randomizer.ts';
import {useToolFullscreen} from './FullscreenContext.tsx';

interface SpinBottleModeProps {
  onTick: () => void;
  onChime: () => void;
  onSpinComplete: (result: string, detail: string) => void;
}

type PointerStyle = 'bottle' | 'arrow';

const SPIN_DURATION_MS = 4000;
const CLOCK_MARKS = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] as const;

export function SpinBottleMode({
  onTick,
  onChime,
  onSpinComplete,
}: SpinBottleModeProps) {
  const isCompact = useToolFullscreen();
  const [pointerStyle, setPointerStyle] = useState<PointerStyle>('bottle');
  const [rotation, setRotation] = useState(0);
  const [isSpinning, setIsSpinning] = useState(false);
  const [readout, setReadout] = useState<{
    degrees: number;
    clockPosition: number;
    compass: string;
  } | null>(null);

  const arenaRef = useRef<HTMLDivElement | null>(null);
  const spinTimerRef = useRef<number | null>(null);
  const tickTimerRef = useRef<number | null>(null);
  const dragStartRef = useRef<{x: number; y: number; time: number} | null>(null);

  const clearTimers = () => {
    if (spinTimerRef.current !== null) {
      window.clearTimeout(spinTimerRef.current);
      spinTimerRef.current = null;
    }
    if (tickTimerRef.current !== null) {
      window.clearInterval(tickTimerRef.current);
      tickTimerRef.current = null;
    }
  };

  useEffect(() => {
    return () => clearTimers();
  }, []);

  const triggerSpinToAngle = (targetAngle: number) => {
    if (isSpinning) {
      return;
    }
    clearTimers();
    setReadout(null);

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const formatted = formatBottleAngle(targetAngle);
    setRotation(targetAngle);

    if (prefersReduced) {
      setReadout(formatted);
      onChime();
      onSpinComplete(
        `${formatted.clockPosition} o'clock (${formatted.compass})`,
        `${formatted.degrees}° angle`,
      );
      return;
    }

    setIsSpinning(true);
    let ticks = 0;
    tickTimerRef.current = window.setInterval(() => {
      ticks += 1;
      if (ticks <= 16) {
        onTick();
      }
    }, 210);

    spinTimerRef.current = window.setTimeout(() => {
      clearTimers();
      setIsSpinning(false);
      setReadout(formatted);
      onChime();
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate([20, 40, 30]);
      }
      onSpinComplete(
        `${formatted.clockPosition} o'clock (${formatted.compass})`,
        `${formatted.degrees}° angle`,
      );
    }, SPIN_DURATION_MS);
  };

  const handleButtonSpin = () => {
    if (isSpinning) {
      return;
    }
    const extraSpins = 6 + pickRandomIndex(4); // 6..9 full rotations
    const randomOffset = Math.floor(Math.random() * 360) + 1;
    const targetAngle = rotation + extraSpins * 360 + randomOffset;
    triggerSpinToAngle(targetAngle);
  };

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (isSpinning) return;
    dragStartRef.current = {x: e.clientX, y: e.clientY, time: performance.now()};
  };

  const handlePointerUp = (e: PointerEvent<HTMLDivElement>) => {
    const start = dragStartRef.current;
    dragStartRef.current = null;
    if (!start || isSpinning) {
      return;
    }
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    const distance = Math.hypot(dx, dy);
    if (distance < 18) {
      return;
    }
    const elapsed = Math.max(40, performance.now() - start.time);
    const speed = (distance / elapsed) * 1000;
    const extraSpins = 6 + Math.min(3, Math.floor(speed / 350)); // 6..9 rotations
    const flickDelta = (Math.atan2(dy, dx) * 180) / Math.PI + Math.random() * 360;
    const targetAngle = rotation + extraSpins * 360 + ((flickDelta % 360) + 360) % 360;
    triggerSpinToAngle(targetAngle);
  };

  const handleResetBottle = () => {
    if (isSpinning) return;
    setRotation(0);
    setReadout(null);
  };

  return (
    <div className="flex flex-col items-center gap-6">
      {/* Pointer Mode Selector */}
      <div className={`flex w-full flex-wrap items-center gap-3 ${isCompact ? 'justify-center' : 'justify-between'}`}>
        <div className="inline-flex rounded-xl border border-slate-200 bg-[#F1F5F9] p-1 dark:border-slate-800 dark:bg-[#070B14]">
          <button
            type="button"
            onClick={() => setPointerStyle('bottle')}
            aria-label="Bottle pointer"
            title="Classic Bottle"
            className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg text-xs font-bold transition-colors ${
              isCompact ? 'min-h-[32px] px-3' : 'min-h-[38px] px-3.5'
            } ${
              pointerStyle === 'bottle'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
            }`}
          >
            {isCompact ? <Wine className="h-3.5 w-3.5" /> : 'Classic Bottle'}
          </button>
          <button
            type="button"
            onClick={() => setPointerStyle('arrow')}
            aria-label="Compass arrow pointer"
            title="Compass Arrow"
            className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg text-xs font-bold transition-colors ${
              isCompact ? 'min-h-[32px] px-3' : 'min-h-[38px] px-3.5'
            } ${
              pointerStyle === 'arrow'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
            }`}
          >
            <Compass className="h-3.5 w-3.5" />
            {!isCompact && 'Compass Arrow'}
          </button>
        </div>

        {!isCompact && (
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Gather in a circle, swipe/flick the bottle, or press Spin
          </p>
        )}
      </div>

      {/* 360-Degree Circular Tabletop Arena */}
      <div
        ref={arenaRef}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        className="relative flex h-[320px] w-[320px] touch-none select-none items-center justify-center rounded-full border-4 border-slate-200 bg-[#F1F5F9] shadow-inner dark:border-slate-800 dark:bg-[#070B14] sm:h-[420px] sm:w-[420px]"
      >
        <div className="pointer-events-none absolute inset-11 rounded-full border border-dashed border-slate-300 dark:border-slate-800" />
        <div className="pointer-events-none absolute h-16 w-16 rounded-full border border-slate-300/80 bg-white/60 dark:border-slate-700 dark:bg-slate-900/60" />

        {/* Subtle 12-hour radial ticks around the rim */}
        {CLOCK_MARKS.map((hour, idx) => {
          const angleDeg = idx * 30 - 90;
          const angleRad = (angleDeg * Math.PI) / 180;
          const radiusPct = 43.5;
          const leftPct = 50 + radiusPct * Math.cos(angleRad);
          const topPct = 50 + radiusPct * Math.sin(angleRad);
          const isCardinal = hour === 12 || hour === 3 || hour === 6 || hour === 9;
          const isPointed = readout?.clockPosition === hour;

          return (
            <div
              key={hour}
              style={{left: `${leftPct}%`, top: `${topPct}%`}}
              className={`pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 transition-all duration-300 ${
                isPointed
                  ? 'scale-125 font-extrabold text-cyan-500 dark:text-cyan-300'
                  : isCardinal
                    ? 'font-bold text-slate-500 dark:text-slate-400'
                    : 'text-slate-400 dark:text-slate-600'
              }`}
            >
              {isCardinal || isPointed ? (
                <span className="font-mono-tabular text-xs">{hour}</span>
              ) : (
                <span
                  className={`block h-1.5 w-1.5 rounded-full ${
                    isPointed ? 'bg-cyan-400' : 'bg-slate-400/70 dark:bg-slate-700'
                  }`}
                />
              )}
            </div>
          );
        })}

        {/* Rotating Center Bottle / Arrow Pointer */}
        <div
          className="relative z-20 flex h-40 w-40 cursor-grab items-center justify-center active:cursor-grabbing sm:h-48 sm:w-48"
          style={{
            transform: `rotate(${rotation}deg)`,
            transition: isSpinning
              ? `transform ${SPIN_DURATION_MS}ms cubic-bezier(0.12, 0.88, 0.2, 1)`
              : 'transform 220ms ease-out',
          }}
        >
          {pointerStyle === 'bottle' ? (
            <svg width="74" height="178" viewBox="0 0 68 164" fill="none" aria-hidden="true">
              <rect x="27" y="4" width="14" height="10" rx="3" fill="#22D3EE" />
              <path
                d="M27 14 L26 42 C26 49, 14 58, 14 72 L14 148 C14 155, 20 160, 27 160 L41 160 C48 160, 54 155, 54 148 L54 72 C54 58, 42 49, 42 42 L41 14 Z"
                fill="#0F766E"
                stroke="#5EEAD4"
                strokeWidth="2.5"
              />
              <path
                d="M21 76 L21 144"
                stroke="rgba(255,255,255,0.4)"
                strokeWidth="3"
                strokeLinecap="round"
              />
              <rect
                x="19"
                y="88"
                width="30"
                height="40"
                rx="6"
                fill="#0F172A"
                stroke="#38BDF8"
                strokeWidth="1.5"
              />
              <circle cx="34" cy="108" r="6" fill="#2563EB" />
              <circle cx="34" cy="8" r="2.5" fill="#FFFFFF" />
            </svg>
          ) : (
            <svg width="74" height="178" viewBox="0 0 68 164" fill="none" aria-hidden="true">
              <path
                d="M34 6 L50 56 L39 56 L39 144 L29 144 L29 56 L18 56 Z"
                fill="#2563EB"
                stroke="#22D3EE"
                strokeWidth="2.5"
                strokeLinejoin="round"
              />
              <circle cx="34" cy="146" r="10" fill="#0F172A" stroke="#38BDF8" strokeWidth="2.5" />
              <circle cx="34" cy="82" r="7" fill="#F8FAFC" />
            </svg>
          )}
        </div>
      </div>

      {/* Direction Readout & Spin Button */}
      {isCompact ? (
        <div className="flex flex-col items-center gap-2.5 text-center">
          {readout && !isSpinning && (
            <span className="font-mono-tabular text-xs font-bold text-cyan-600 dark:text-cyan-300">
              {readout.clockPosition} · {readout.degrees}°
            </span>
          )}
          <div className="flex items-center justify-center gap-2.5">
            <button
              type="button"
              disabled={isSpinning}
              onClick={handleButtonSpin}
              aria-label="Spin bottle"
              title="Spin"
              className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600 text-white shadow-md shadow-blue-600/20 transition-all hover:bg-blue-500 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Play className={`h-4 w-4 ${isSpinning ? 'animate-pulse' : ''}`} />
            </button>
            <button
              type="button"
              disabled={isSpinning || (rotation === 0 && readout === null)}
              onClick={handleResetBottle}
              aria-label="Reset bottle"
              title="Reset"
              className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-[#F1F5F9] text-slate-700 transition-colors hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-45 dark:border-slate-700 dark:bg-[#070B14] dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-col items-center gap-3 text-center">
          <p className="min-h-[20px] font-mono-tabular text-xs font-semibold text-slate-600 dark:text-cyan-300">
            {isSpinning
              ? 'Spinning across the table...'
              : readout
                ? `Pointing toward ${readout.clockPosition} o'clock · ${readout.degrees}° (${readout.compass})`
                : 'Tap Spin Bottle or flick the bottle to spin'}
          </p>

          <button
            type="button"
            disabled={isSpinning}
            onClick={handleButtonSpin}
            className="inline-flex min-h-[48px] items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-blue-600 px-8 py-3 text-sm font-bold text-white shadow-lg shadow-blue-600/20 transition-all hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <RotateCw className={`h-4 w-4 ${isSpinning ? 'animate-spin' : ''}`} />
            {isSpinning ? 'Spinning...' : 'Spin Bottle'}
          </button>
        </div>
      )}
    </div>
  );
}
