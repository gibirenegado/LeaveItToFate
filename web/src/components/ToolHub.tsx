import {ArrowRight} from 'lucide-react';
import type {RandomizerMode} from '../logic/history.ts';
import {SLICE_PALETTE} from '../logic/randomizer.ts';
import {PhilippinePisoCoinSide} from './PhilippinePisoCoin.tsx';

interface ToolHubProps {
  onSelectTool: (mode: RandomizerMode) => void;
  toolCounts: Record<'wheel' | 'hat' | 'cards' | 'teams', number>;
}

interface ToolBoxSpec {
  id: RandomizerMode;
  title: string;
  subtitle: string;
  badgeText: string;
}

const TOOL_BOXES: readonly ToolBoxSpec[] = [
  {
    id: 'wheel',
    title: 'Spin the Wheel',
    subtitle: 'Equal-slice prize wheel with 5-turn inertia spin and confetti reveal.',
    badgeText: 'Wheel Arena',
  },
  {
    id: 'hat',
    title: 'Hat Draw',
    subtitle: 'Shake the raffle hat and pull one lucky choice slip into the spotlight.',
    badgeText: 'Raffle Draw',
  },
  {
    id: 'coin',
    title: 'Coin Flip',
    subtitle: 'Flip the 2018 Philippine 1-Piso coin — Rizal Heads vs. Waling-Waling Tails.',
    badgeText: '1 Piso Toss',
  },
  {
    id: 'dice',
    title: 'Dice & Range',
    subtitle: 'Roll 1–4 animated pip dice or cycle rapid random numbers between Min & Max.',
    badgeText: 'Roll & RNG',
  },
  {
    id: 'cards',
    title: 'Card Flip',
    subtitle: 'Deal face-down mystery cards and tap the exact card you want to open.',
    badgeText: 'Mystery Deck',
  },
  {
    id: 'teams',
    title: 'Team Shuffler',
    subtitle: 'Watch names shuffle live into turn orders or 2–6 balanced squads.',
    badgeText: 'Squad Builder',
  },
];

function MiniWheelArt() {
  return (
    <div className="relative flex h-24 w-24 items-center justify-center">
      <svg
        width="12"
        height="14"
        viewBox="0 0 12 14"
        className="absolute -top-1 z-10"
        aria-hidden="true"
      >
        <path d="M6 13L1 2H11L6 13Z" className="fill-slate-900 dark:fill-cyan-300" />
      </svg>
      <svg viewBox="0 0 100 100" className="h-22 w-22 animate-hub-wheel drop-shadow">
        {Array.from({length: 6}, (_, idx) => {
          const start = ((idx * 60 - 90) * Math.PI) / 180;
          const end = (((idx + 1) * 60 - 90) * Math.PI) / 180;
          const x1 = 50 + 44 * Math.cos(start);
          const y1 = 50 + 44 * Math.sin(start);
          const x2 = 50 + 44 * Math.cos(end);
          const y2 = 50 + 44 * Math.sin(end);
          return (
            <path
              key={idx}
              d={`M 50 50 L ${x1} ${y1} A 44 44 0 0 1 ${x2} ${y2} Z`}
              fill={SLICE_PALETTE[idx].bg}
              stroke="rgba(255,255,255,0.45)"
              strokeWidth="1.5"
            />
          );
        })}
        <circle cx="50" cy="50" r="10" className="fill-white dark:fill-[#0F172A]" />
      </svg>
    </div>
  );
}

function MiniHatArt() {
  return (
    <div className="flex h-24 w-28 flex-col items-center justify-center">
      <div className="animate-hub-hat mb-[-6px] rounded-md border border-cyan-400/50 bg-white px-2.5 py-0.5 text-[10px] font-extrabold text-slate-900 shadow-sm dark:bg-slate-800 dark:text-cyan-200">
        WINNER!
      </div>
      <svg width="92" height="60" viewBox="0 0 210 136" fill="none" aria-hidden="true">
        <ellipse cx="105" cy="34" rx="92" ry="18" fill="#1E293B" />
        <ellipse cx="105" cy="32" rx="58" ry="10" fill="#020617" />
        <path d="M48 34 L58 118 C59 125 151 125 152 118 L162 34 Z" fill="#1E293B" />
        <path d="M50 48 C82 55 128 55 160 48 L158 65 C128 72 82 72 52 65 Z" fill="#3B82F6" />
      </svg>
    </div>
  );
}

function MiniCoinArt() {
  return (
    <div className="perspective-1000 flex h-24 w-24 items-center justify-center">
      <div className="preserve-3d animate-hub-coin relative h-20 w-20">
        <div className="backface-hidden absolute inset-0">
          <PhilippinePisoCoinSide side="heads" />
        </div>
        <div className="backface-hidden rotate-y-180 absolute inset-0">
          <PhilippinePisoCoinSide side="tails" />
        </div>
      </div>
    </div>
  );
}

function MiniDiceArt() {
  return (
    <div className="flex h-24 items-center justify-center gap-3">
      <div className="animate-dice-wobble flex h-14 w-14 items-center justify-center rounded-xl border border-cyan-400/50 bg-white shadow-md dark:bg-slate-800">
        <svg viewBox="0 0 100 100" className="h-11 w-11">
          <circle cx="28" cy="28" r="9" className="fill-slate-900 dark:fill-cyan-300" />
          <circle cx="50" cy="50" r="9" className="fill-slate-900 dark:fill-cyan-300" />
          <circle cx="72" cy="72" r="9" className="fill-slate-900 dark:fill-cyan-300" />
        </svg>
      </div>
      <div className="flex h-14 w-14 items-center justify-center rounded-xl border border-slate-300 bg-slate-100 font-mono-tabular text-lg font-extrabold text-blue-600 shadow-sm dark:border-slate-700 dark:bg-slate-900 dark:text-cyan-300">
        42
      </div>
    </div>
  );
}

function MiniCardArt() {
  return (
    <div className="perspective-1000 flex h-24 items-center justify-center gap-2.5">
      <div className="flex h-20 w-14 items-center justify-center rounded-xl border border-slate-700 bg-slate-900 font-display text-lg font-bold text-cyan-300 shadow">
        ?
      </div>
      <div className="preserve-3d animate-hub-card relative h-20 w-14">
        <div className="backface-hidden absolute inset-0 flex items-center justify-center rounded-xl border border-slate-700 bg-slate-900 font-display text-lg font-bold text-cyan-300 shadow">
          ?
        </div>
        <div className="backface-hidden rotate-y-180 absolute inset-0 flex items-center justify-center rounded-xl bg-blue-600 font-display text-xs font-extrabold text-white shadow">
          WIN
        </div>
      </div>
    </div>
  );
}

function MiniTeamArt() {
  return (
    <div className="flex h-24 w-36 flex-col justify-center gap-2">
      <div className="flex items-center gap-2 rounded-lg border border-blue-500/40 bg-blue-500/15 px-2.5 py-1.5">
        <span className="h-2 w-2 rounded-full bg-blue-400" />
        <span className="h-2 w-14 rounded bg-blue-300/70" />
        <span className="ml-auto font-mono-tabular text-[10px] font-bold text-blue-500 dark:text-blue-300">T1</span>
      </div>
      <div className="flex items-center gap-2 rounded-lg border border-cyan-500/40 bg-cyan-500/15 px-2.5 py-1.5">
        <span className="h-2 w-2 rounded-full bg-cyan-400" />
        <span className="h-2 w-16 rounded bg-cyan-300/70" />
        <span className="ml-auto font-mono-tabular text-[10px] font-bold text-cyan-600 dark:text-cyan-300">T2</span>
      </div>
    </div>
  );
}

function renderToolPreview(id: RandomizerMode) {
  switch (id) {
    case 'wheel':
      return <MiniWheelArt />;
    case 'hat':
      return <MiniHatArt />;
    case 'coin':
      return <MiniCoinArt />;
    case 'dice':
      return <MiniDiceArt />;
    case 'cards':
      return <MiniCardArt />;
    case 'teams':
      return <MiniTeamArt />;
  }
}

export function ToolHub({onSelectTool, toolCounts}: ToolHubProps) {
  return (
    <section aria-label="Decision Tools Hub">
      <div className="mb-8 max-w-2xl">
        <h1 className="font-display text-balance text-3xl font-extrabold tracking-tight text-slate-900 dark:text-slate-50 sm:text-4xl">
          Choose your decision arena.
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
          Stop overthinking and let chance decide. Pick any tool below to open its dedicated workspace with its own saved options and list uploader.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {TOOL_BOXES.map((tool) => {
          const count =
            tool.id === 'wheel' || tool.id === 'hat' || tool.id === 'cards' || tool.id === 'teams'
              ? toolCounts[tool.id]
              : null;

          return (
            <button
              key={tool.id}
              type="button"
              onClick={() => onSelectTool(tool.id)}
              className="group flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-6 text-left shadow-sm transition-all duration-200 hover:-translate-y-1 hover:border-blue-500/60 hover:shadow-xl hover:shadow-blue-500/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 dark:border-slate-800 dark:bg-[#0F172A] dark:hover:border-cyan-400/60 dark:hover:shadow-cyan-500/10"
            >
              <div>
                {/* Animated Tool Picture Stage */}
                <div className="mb-5 flex h-32 w-full items-center justify-center rounded-2xl border border-slate-200/80 bg-[#F1F5F9] dark:border-slate-800 dark:bg-[#070B14]">
                  {renderToolPreview(tool.id)}
                </div>

                <div className="flex items-center justify-between gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <span>{tool.badgeText}</span>
                  {count !== null && (
                    <span className="font-mono-tabular">
                      {count} {count === 1 ? 'option' : 'options'}
                    </span>
                  )}
                </div>

                <h2 className="font-display mt-1.5 text-xl font-extrabold tracking-tight text-slate-900 transition-colors group-hover:text-blue-600 dark:text-slate-50 dark:group-hover:text-cyan-300">
                  {tool.title}
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  {tool.subtitle}
                </p>
              </div>

              <div className="mt-5 flex items-center gap-1.5 text-xs font-bold text-blue-600 dark:text-cyan-400">
                <span>Open Tool</span>
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
