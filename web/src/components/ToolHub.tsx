import {ArrowRight} from 'lucide-react';
import type {RandomizerMode} from '../logic/history.ts';
import {SLICE_PALETTE} from '../logic/randomizer.ts';
import {resolveListToolId, type ListToolId} from '../logic/storage.ts';
import {PhilippinePisoCoinSide} from './PhilippinePisoCoin.tsx';

interface ToolHubProps {
  onSelectTool: (mode: RandomizerMode) => void;
  toolCounts: Record<ListToolId, number>;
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
    title: 'Dice Roller',
    subtitle: 'Roll 1–4 animated 6-sided pip dice with wobble motion and sum total.',
    badgeText: '1–4 Pip Dice',
  },
  {
    id: 'range',
    title: 'Number Range',
    subtitle: 'Pick any integer between custom Min & Max bounds with rapid number cycling.',
    badgeText: 'Min–Max RNG',
  },
  {
    id: 'lotto',
    title: 'PCSO Lotto',
    subtitle: 'Generate 6 lucky sorted numbers for PCSO 6/42, 6/45, 6/49, 6/55 & 6/58.',
    badgeText: '6/42 – 6/58',
  },
  {
    id: 'horse',
    title: 'Horse Race',
    subtitle: 'Top-down 2–12 lane turf derby with sprints, stumbles, and photo-finish winner.',
    badgeText: 'Shared Pool',
  },
  {
    id: 'bottle',
    title: 'Spin the Bottle',
    subtitle: 'Classic 360° tabletop spin with swipe flick physics, bottle or compass arrow pointer.',
    badgeText: 'Tabletop Spin',
  },
  {
    id: 'pairer',
    title: 'Secret Pairer',
    subtitle: 'Secret Santa derangement shuffle with exclusion rules and privacy reveal grid.',
    badgeText: 'Shared Pool',
  },
  {
    id: 'color',
    title: 'Color Picker',
    subtitle: 'Generate harmonious 1 or 5-color palettes with locks and instant HEX/RGB/HSL copy.',
    badgeText: 'Hex Swatches',
  },
  {
    id: 'fingers',
    title: 'Finger Chooser',
    subtitle: 'Set player count, place spots anywhere on screen, and let the spotlight pick a winner.',
    badgeText: '2–10 Players',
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
      <div className="flex h-14 w-14 items-center justify-center rounded-xl border border-slate-300 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-900">
        <svg viewBox="0 0 100 100" className="h-11 w-11">
          <circle cx="28" cy="28" r="9" className="fill-blue-600 dark:fill-blue-400" />
          <circle cx="72" cy="28" r="9" className="fill-blue-600 dark:fill-blue-400" />
          <circle cx="28" cy="72" r="9" className="fill-blue-600 dark:fill-blue-400" />
          <circle cx="72" cy="72" r="9" className="fill-blue-600 dark:fill-blue-400" />
        </svg>
      </div>
    </div>
  );
}

function MiniRangeArt() {
  return (
    <div className="flex h-24 items-center justify-center gap-2">
      <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-300 bg-white font-mono-tabular text-xs font-bold text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400">
        01
      </div>
      <div className="animate-hub-hat flex h-14 w-16 items-center justify-center rounded-2xl border border-cyan-400/60 bg-blue-600 font-mono-tabular text-xl font-extrabold text-white shadow-md shadow-blue-600/20">
        42
      </div>
      <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-300 bg-white font-mono-tabular text-xs font-bold text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400">
        99
      </div>
    </div>
  );
}

function MiniLottoArt() {
  const balls = [
    {num: '07', cls: 'bg-blue-600 text-white'},
    {num: '19', cls: 'bg-cyan-400 text-slate-950'},
    {num: '42', cls: 'bg-indigo-600 text-white'},
    {num: '58', cls: 'bg-emerald-400 text-slate-950'},
  ];
  return (
    <div className="flex h-24 items-center justify-center gap-1.5">
      {balls.map((ball, idx) => (
        <div
          key={ball.num}
          className={`flex h-10 w-10 items-center justify-center rounded-full font-mono-tabular text-xs font-extrabold shadow-md ${ball.cls} ${
            idx % 2 === 0 ? 'animate-hub-hat' : ''
          }`}
        >
          {ball.num}
        </div>
      ))}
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

function MiniHorseArt() {
  return (
    <div className="flex h-24 w-36 flex-col justify-center gap-2 rounded-xl bg-[#0D3B26] px-2.5 py-2">
      <div className="relative h-4 border-b border-dashed border-emerald-200/30">
        <div className="animate-hub-hat absolute left-6 top-0.5 h-2.5 w-6 rounded-full bg-blue-500" />
      </div>
      <div className="relative h-4 border-b border-dashed border-emerald-200/30">
        <div className="absolute left-12 top-0.5 h-2.5 w-6 rounded-full bg-cyan-400" />
      </div>
      <div className="relative h-4">
        <div className="absolute left-3 top-0.5 h-2.5 w-6 rounded-full bg-amber-400" />
      </div>
    </div>
  );
}

function MiniBottleArt() {
  return (
    <div className="relative flex h-24 w-24 items-center justify-center rounded-full border-2 border-slate-300 dark:border-slate-700">
      <svg width="26" height="62" viewBox="0 0 68 164" fill="none" className="animate-hub-wheel" aria-hidden="true">
        <rect x="27" y="4" width="14" height="10" rx="3" fill="#22D3EE" />
        <path d="M27 14 L26 42 C26 49, 14 58, 14 72 L14 148 C14 155, 20 160, 27 160 L41 160 C48 160, 54 155, 54 148 L54 72 C54 58, 42 49, 42 42 L41 14 Z" fill="#0F766E" stroke="#5EEAD4" strokeWidth="3" />
      </svg>
    </div>
  );
}

function MiniPairerArt() {
  return (
    <div className="flex h-24 items-center justify-center gap-2">
      <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-blue-500/40 bg-blue-600/15 font-display text-sm font-extrabold text-blue-600 dark:text-cyan-300">
        A
      </div>
      <span className="font-mono-tabular text-xs font-extrabold text-slate-400">↔</span>
      <div className="animate-hub-hat flex h-12 w-12 items-center justify-center rounded-xl border border-cyan-500/40 bg-cyan-500/20 font-display text-sm font-extrabold text-cyan-700 dark:text-cyan-200">
        ?
      </div>
    </div>
  );
}

function MiniColorArt() {
  const swatches = ['#2563EB', '#06B6D4', '#7C3AED', '#10B981', '#F59E0B'];
  return (
    <div className="flex h-24 items-center justify-center gap-1.5">
      {swatches.map((hex, idx) => (
        <div
          key={hex}
          className={`h-14 w-5 rounded-lg shadow-sm ${idx % 2 === 0 ? 'animate-hub-hat' : ''}`}
          style={{backgroundColor: hex}}
        />
      ))}
    </div>
  );
}

function MiniFingersArt() {
  const dots = [
    {left: '18%', top: '26%', color: '#2563EB', lit: false},
    {left: '74%', top: '22%', color: '#06B6D4', lit: true},
    {left: '34%', top: '70%', color: '#7C3AED', lit: false},
    {left: '76%', top: '72%', color: '#10B981', lit: false},
  ];
  return (
    <div className="relative h-24 w-36 rounded-xl border border-slate-800 bg-[#060A14]">
      {dots.map((d, idx) => (
        <div
          key={idx}
          style={{left: d.left, top: d.top, backgroundColor: d.color}}
          className={`absolute flex h-6 w-6 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 text-[9px] font-extrabold text-white ${
            d.lit
              ? 'animate-hub-hat border-amber-300 ring-4 ring-cyan-400/50'
              : 'border-white/70 opacity-75'
          }`}
        >
          {idx + 1}
        </div>
      ))}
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
    case 'range':
      return <MiniRangeArt />;
    case 'lotto':
      return <MiniLottoArt />;
    case 'horse':
      return <MiniHorseArt />;
    case 'bottle':
      return <MiniBottleArt />;
    case 'pairer':
      return <MiniPairerArt />;
    case 'color':
      return <MiniColorArt />;
    case 'fingers':
      return <MiniFingersArt />;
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
          Stop overthinking and let chance decide. Pick any of the 13 decision tools below — Horse Race and Secret Pairer share one persistent participant list.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {TOOL_BOXES.map((tool) => {
          const listId = resolveListToolId(tool.id);
          const count = listId ? toolCounts[listId] : null;

          return (
            <button
              key={tool.id}
              type="button"
              onClick={() => onSelectTool(tool.id)}
              className="group flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-5 text-left shadow-sm transition-all duration-200 hover:-translate-y-1 hover:border-blue-500/60 hover:shadow-xl hover:shadow-blue-500/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 dark:border-slate-800 dark:bg-[#0F172A] dark:hover:border-cyan-400/60 dark:hover:shadow-cyan-500/10"
            >
              <div>
                {/* Animated Tool Picture Stage */}
                <div className="mb-4 flex h-28 w-full items-center justify-center rounded-2xl border border-slate-200/80 bg-[#F1F5F9] dark:border-slate-800 dark:bg-[#070B14]">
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

                <h2 className="font-display mt-1.5 text-lg font-extrabold tracking-tight text-slate-900 transition-colors group-hover:text-blue-600 dark:text-slate-50 dark:group-hover:text-cyan-300">
                  {tool.title}
                </h2>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  {tool.subtitle}
                </p>
              </div>

              <div className="mt-4 flex items-center gap-1.5 text-xs font-bold text-blue-600 dark:text-cyan-400">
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
