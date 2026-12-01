import {
  Component,
  type ErrorInfo,
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  ArrowLeft,
  History,
  ListChecks,
  Maximize2,
  Moon,
  Sun,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {CardFlipMode} from './components/CardFlipMode.tsx';
import {CoinFlipMode} from './components/CoinFlipMode.tsx';
import {ColorPickerMode} from './components/ColorPickerMode.tsx';
import {ConfettiCanvas} from './components/ConfettiCanvas.tsx';
import {DiceRollerMode} from './components/DiceRollerMode.tsx';
import {FateLogo} from './components/FateLogo.tsx';
import {FingerChooserMode} from './components/FingerChooserMode.tsx';
import {ToolFullscreenContext} from './components/FullscreenContext.tsx';
import {HatDrawMode} from './components/HatDrawMode.tsx';
import {HistoryPanel} from './components/HistoryPanel.tsx';
import {HorseRaceMode} from './components/HorseRaceMode.tsx';
import {NumberRangeMode} from './components/NumberRangeMode.tsx';
import {OptionsPanel} from './components/OptionsPanel.tsx';
import {PcsoLottoMode} from './components/PcsoLottoMode.tsx';
import {SecretPairerMode} from './components/SecretPairerMode.tsx';
import {SpinBottleMode} from './components/SpinBottleMode.tsx';
import {SpinWheelMode} from './components/SpinWheelMode.tsx';
import {TeamShufflerMode} from './components/TeamShufflerMode.tsx';
import {ToolHub} from './components/ToolHub.tsx';
import {ToolLoadingSpinner} from './components/ToolLoadingSpinner.tsx';
import {WinnerModal} from './components/WinnerModal.tsx';
import {
  MODE_LABELS,
  createHistoryEntry,
  prependHistoryEntry,
  type RandomizerMode,
} from './logic/history.ts';
import {applyElimination} from './logic/randomizer.ts';
import {SoundEngine} from './logic/sound.ts';
import {
  loadPersistedState,
  resolveListToolId,
  savePersistedState,
  type ExclusionPair,
  type ListToolId,
  type PersistedState,
} from './logic/storage.ts';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

class AppErrorBoundary extends Component<{children: ReactNode}, ErrorBoundaryState> {
  state: ErrorBoundaryState = {hasError: false, message: ''};

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {hasError: true, message: error.message || 'Unexpected error'};
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Leave it to Fate UI Error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#F1F5F9] p-6 text-slate-900 dark:bg-[#070B14] dark:text-slate-100">
          <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-lg dark:border-slate-800 dark:bg-[#0F172A]">
            <h1 className="font-display text-2xl font-bold">Something went wrong</h1>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => this.setState({hasError: false, message: ''})}
              className="mt-6 min-h-[44px] rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white"
            >
              Restore Workspace
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function showsEliminationSwitch(mode: RandomizerMode): boolean {
  return mode !== 'teams' && mode !== 'pairer';
}

const TOOL_LOAD_MS = 650;

function AppShell() {
  const [persisted, setPersisted] = useState<PersistedState>(() => loadPersistedState());
  const [activeTool, setActiveTool] = useState<RandomizerMode | null>(null);
  const [loadingTool, setLoadingTool] = useState<RandomizerMode | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [mobileOptionsOpen, setMobileOptionsOpen] = useState(false);
  const [winnerState, setWinnerState] = useState<{
    open: boolean;
    winner: string | null;
    mode: RandomizerMode;
    eliminated: boolean;
  }>({open: false, winner: null, mode: 'wheel', eliminated: false});
  const [confettiActive, setConfettiActive] = useState(false);
  const [wheelSpinSignal, setWheelSpinSignal] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const loadTimerRef = useRef<number | null>(null);
  const optionsRailRef = useRef<HTMLElement | null>(null);
  const soundEngine = useMemo(() => new SoundEngine(persisted.muted), []);

  useEffect(() => {
    soundEngine.setMuted(persisted.muted);
  }, [persisted.muted, soundEngine]);

  useEffect(() => {
    const root = document.documentElement;
    if (persisted.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [persisted.theme]);

  useEffect(() => {
    savePersistedState(persisted);
  }, [persisted]);

  useEffect(() => {
    return () => {
      if (loadTimerRef.current !== null) {
        window.clearTimeout(loadTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!isFullscreen) {
      return;
    }
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsFullscreen(false);
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isFullscreen]);

  const openTool = useCallback((mode: RandomizerMode) => {
    if (loadTimerRef.current !== null) {
      window.clearTimeout(loadTimerRef.current);
      loadTimerRef.current = null;
    }
    setMobileOptionsOpen(false);
    setHistoryOpen(false);
    setIsFullscreen(false);

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      setLoadingTool(null);
      setActiveTool(mode);
      return;
    }

    setLoadingTool(mode);
    setActiveTool(null);
    loadTimerRef.current = window.setTimeout(() => {
      setLoadingTool(null);
      setActiveTool(mode);
    }, TOOL_LOAD_MS);
  }, []);

  const returnToHub = () => {
    if (loadTimerRef.current !== null) {
      window.clearTimeout(loadTimerRef.current);
      loadTimerRef.current = null;
    }
    setLoadingTool(null);
    setActiveTool(null);
    setMobileOptionsOpen(false);
    setIsFullscreen(false);
  };

  const recordResult = useCallback(
    (mode: RandomizerMode, result: string, detail?: string) => {
      const entry = createHistoryEntry(mode, result, detail);
      setPersisted((prev) => ({
        ...prev,
        history: prependHistoryEntry(prev.history, entry, 100),
      }));
    },
    [],
  );

  const handleWinnerPick = useCallback(
    (mode: RandomizerMode, winner: string, openModal: boolean) => {
      soundEngine.playWin();
      setConfettiActive(true);
      const listId = resolveListToolId(mode);
      const willEliminate = listId
        ? persisted.toolOptions[listId].eliminationMode
        : false;
      setPersisted((prev) => {
        if (!listId) {
          const entry = createHistoryEntry(mode, winner);
          return {
            ...prev,
            history: prependHistoryEntry(prev.history, entry, 100),
          };
        }
        const currentConfig = prev.toolOptions[listId];
        const nextOptions = applyElimination(
          currentConfig.options,
          winner,
          currentConfig.eliminationMode,
        );
        const entry = createHistoryEntry(
          mode,
          winner,
          currentConfig.eliminationMode ? 'Eliminated from list' : undefined,
        );
        return {
          ...prev,
          toolOptions: {
            ...prev.toolOptions,
            [listId]: {
              ...currentConfig,
              options: nextOptions,
            },
          },
          history: prependHistoryEntry(prev.history, entry, 100),
        };
      });
      if (openModal) {
        setWinnerState({
          open: true,
          winner,
          mode,
          eliminated: willEliminate,
        });
      }
    },
    [persisted.toolOptions, soundEngine],
  );

  const updateToolOptions = useCallback(
    (
      toolId: ListToolId,
      updater: (prev: {options: string[]; eliminationMode: boolean}) => {
        options: string[];
        eliminationMode: boolean;
      },
    ) => {
      setPersisted((prev) => ({
        ...prev,
        toolOptions: {
          ...prev.toolOptions,
          [toolId]: updater(prev.toolOptions[toolId]),
        },
      }));
    },
    [],
  );

  const updateExclusions = useCallback((nextExclusions: ExclusionPair[]) => {
    setPersisted((prev) => ({
      ...prev,
      exclusions: nextExclusions,
    }));
  }, []);

  const openCurrentToolOptions = () => {
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      setMobileOptionsOpen(true);
    } else {
      optionsRailRef.current?.scrollIntoView({behavior: 'smooth', block: 'nearest'});
    }
  };

  const toolCounts: Record<ListToolId, number> = {
    shared: persisted.toolOptions.shared.options.length,
    wheel: persisted.toolOptions.wheel.options.length,
    hat: persisted.toolOptions.hat.options.length,
    cards: persisted.toolOptions.cards.options.length,
    teams: persisted.toolOptions.teams.options.length,
  };

  const activeListTool = activeTool ? resolveListToolId(activeTool) : null;
  const activeToolConfig = activeListTool ? persisted.toolOptions[activeListTool] : null;
  const activeOptionsTitle =
    activeListTool === 'shared'
      ? 'Shared Pool'
      : activeListTool && activeTool
        ? MODE_LABELS[activeTool]
        : '';

  return (
    <div className="min-h-screen bg-[#F1F5F9] text-slate-900 transition-colors dark:bg-[#070B14] dark:text-slate-100">
      <ConfettiCanvas
        active={confettiActive}
        onComplete={() => setConfettiActive(false)}
      />

      {/* Three-Zone Top Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-[#F1F5F9]/90 backdrop-blur-md dark:border-slate-800/80 dark:bg-[#070B14]/90">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={returnToHub}
            className="flex shrink-0 items-center gap-2.5 whitespace-nowrap text-left focus-visible:outline-2 focus-visible:outline-blue-500"
          >
            <FateLogo size={34} />
            <span className="font-display text-xl font-extrabold tracking-tight text-slate-900 dark:text-slate-50">
              Leave it to Fate
            </span>
          </button>

          <nav
            aria-label="Quick navigation"
            className="hidden items-center gap-6 text-sm font-medium text-slate-600 md:flex dark:text-slate-400"
          >
            <button
              type="button"
              onClick={returnToHub}
              className="shrink-0 whitespace-nowrap transition-colors hover:text-slate-900 hover:underline dark:hover:text-cyan-300"
            >
              All Tools
            </button>
            <button
              type="button"
              onClick={() => openTool('wheel')}
              className="shrink-0 whitespace-nowrap transition-colors hover:text-slate-900 hover:underline dark:hover:text-cyan-300"
            >
              Spin Wheel
            </button>
            <button
              type="button"
              onClick={() => openTool('bottle')}
              className="shrink-0 whitespace-nowrap transition-colors hover:text-slate-900 hover:underline dark:hover:text-cyan-300"
            >
              Spin Bottle
            </button>
            <button
              type="button"
              onClick={() => openTool('fingers')}
              className="shrink-0 whitespace-nowrap transition-colors hover:text-slate-900 hover:underline dark:hover:text-cyan-300"
            >
              Finger Chooser
            </button>
            <button
              type="button"
              onClick={() => openTool('horse')}
              className="shrink-0 whitespace-nowrap transition-colors hover:text-slate-900 hover:underline dark:hover:text-cyan-300"
            >
              Horse Race
            </button>
          </nav>

          <button
            type="button"
            onClick={() => setHistoryOpen(true)}
            className="inline-flex min-h-[40px] shrink-0 items-center gap-2 whitespace-nowrap rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-500 focus-visible:outline-2 focus-visible:outline-blue-500"
          >
            <History className="h-4 w-4" />
            History (<span className="font-mono-tabular">{persisted.history.length}</span>)
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 pb-20 pt-6 sm:px-6 lg:px-8 lg:pb-12 lg:pt-8">
        {/* Global Sound & Theme Utility Bar */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            {activeTool || loadingTool ? (
              <button
                type="button"
                onClick={returnToHub}
                className="inline-flex min-h-[42px] items-center gap-2 whitespace-nowrap rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-800 dark:bg-[#0F172A] dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <ArrowLeft className="h-4 w-4" />
                Back to All Tools
              </button>
            ) : (
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Stop overthinking. Let chance decide.
              </p>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                setPersisted((prev) => ({...prev, muted: !prev.muted}))
              }
              aria-label={persisted.muted ? 'Unmute sound effects' : 'Mute sound effects'}
              className="inline-flex min-h-[42px] items-center gap-2 whitespace-nowrap rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-blue-500 dark:border-slate-800 dark:bg-[#0F172A] dark:text-slate-200 dark:hover:bg-slate-800"
            >
              {persisted.muted ? (
                <>
                  <VolumeX className="h-4 w-4 text-slate-400" />
                  Sound Off
                </>
              ) : (
                <>
                  <Volume2 className="h-4 w-4 text-blue-600 dark:text-cyan-400" />
                  Sound On
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() =>
                setPersisted((prev) => ({
                  ...prev,
                  theme: prev.theme === 'dark' ? 'light' : 'dark',
                }))
              }
              aria-label={
                persisted.theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'
              }
              className="inline-flex min-h-[42px] items-center gap-2 whitespace-nowrap rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-blue-500 dark:border-slate-800 dark:bg-[#0F172A] dark:text-slate-200 dark:hover:bg-slate-800"
            >
              {persisted.theme === 'dark' ? (
                <>
                  <Sun className="h-4 w-4 text-cyan-300" />
                  Light Mode
                </>
              ) : (
                <>
                  <Moon className="h-4 w-4 text-slate-600" />
                  Dark Mode
                </>
              )}
            </button>
          </div>
        </div>

        {/* View Router: Hub Page vs Loading Wheel vs Separated Tool Workspace */}
        {loadingTool ? (
          <ToolLoadingSpinner toolTitle={MODE_LABELS[loadingTool]} />
        ) : activeTool === null ? (
          <ToolHub onSelectTool={openTool} toolCounts={toolCounts} />
        ) : (
          <div
            className={
              isFullscreen
                ? 'fixed inset-0 z-40 overflow-y-auto bg-[#F1F5F9] p-3 dark:bg-[#070B14] sm:p-6'
                : 'grid grid-cols-1 items-start gap-6 lg:grid-cols-12'
            }
          >
            {/* Active Separated Tool Stage */}
            <section
              aria-label={MODE_LABELS[activeTool]}
              className={`relative rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-[#0F172A] sm:p-8 ${
                isFullscreen
                  ? 'mx-auto flex min-h-[calc(100vh-1.5rem)] max-w-6xl flex-col sm:min-h-[calc(100vh-3rem)]'
                  : activeListTool
                    ? 'lg:col-span-8'
                    : 'lg:col-span-12'
              }`}
            >
              {isFullscreen ? (
                <div className="mb-3 flex items-center justify-end gap-2">
                  {activeListTool && (
                    <button
                      type="button"
                      onClick={() => setMobileOptionsOpen(true)}
                      aria-label="Open tool options"
                      title="Options"
                      className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-[#F1F5F9] text-slate-700 transition-colors hover:bg-slate-200 focus-visible:outline-2 focus-visible:outline-blue-500 dark:border-slate-700 dark:bg-[#070B14] dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      <ListChecks className="h-4 w-4 text-blue-600 dark:text-cyan-400" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setIsFullscreen(false)}
                    aria-label="Exit fullscreen"
                    title="Exit fullscreen"
                    className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-[#F1F5F9] text-slate-700 transition-colors hover:bg-slate-200 focus-visible:outline-2 focus-visible:outline-blue-500 dark:border-slate-700 dark:bg-[#070B14] dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <div className="mb-6 flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-4 dark:border-slate-800">
                  <div>
                    <h1 className="font-display text-2xl font-extrabold text-slate-900 dark:text-slate-50">
                      {MODE_LABELS[activeTool]}
                    </h1>
                    {activeToolConfig ? (
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                        <span>
                          {activeToolConfig.options.length}{' '}
                          {activeListTool === 'shared' ? 'shared participants' : 'tool options'}
                        </span>
                        {showsEliminationSwitch(activeTool) && (
                          <>
                            <span aria-hidden="true" className="mx-1.5">·</span>
                            <span>
                              Elimination {activeToolConfig.eliminationMode ? 'enabled' : 'off'}
                            </span>
                          </>
                        )}
                      </p>
                    ) : (
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                        {activeTool === 'coin'
                          ? '2018 Philippine 1-Piso Coin · Heads or Tails'
                          : activeTool === 'dice'
                            ? 'Visual 6-Sided Pip Dice Roller'
                            : activeTool === 'range'
                              ? 'Custom Min–Max Random Integer Generator'
                              : activeTool === 'bottle'
                                ? '360° Tabletop Spin the Bottle'
                                : activeTool === 'fingers'
                                  ? 'Multi-Player Touch & Spotlight Picker'
                                  : activeTool === 'color'
                                    ? 'Harmonious Color & Hex Swatch Generator'
                                    : 'PCSO Lotto Lucky Pick Generator (6/42 to 6/58)'}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {activeListTool && (
                      <button
                        type="button"
                        onClick={() => setMobileOptionsOpen(true)}
                        className="inline-flex min-h-[40px] items-center gap-1.5 whitespace-nowrap rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-200 lg:hidden"
                      >
                        <ListChecks className="h-4 w-4 text-blue-600 dark:text-cyan-400" />
                        {activeListTool === 'shared' ? 'Shared List' : 'Tool Options'} (
                        {activeToolConfig?.options.length ?? 0})
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => setIsFullscreen(true)}
                      aria-label="Enter fullscreen"
                      className="inline-flex min-h-[40px] items-center gap-1.5 whitespace-nowrap rounded-xl border border-slate-200 bg-[#F1F5F9] px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-200 dark:border-slate-700 dark:bg-[#070B14] dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      <Maximize2 className="h-4 w-4 text-blue-600 dark:text-cyan-400" />
                      Fullscreen
                    </button>
                  </div>
                </div>
              )}

              <ToolFullscreenContext.Provider value={isFullscreen}>
              <div className={isFullscreen ? 'flex flex-1 flex-col justify-center' : ''}>
                {activeTool === 'wheel' && activeToolConfig && (
                  <SpinWheelMode
                    options={activeToolConfig.options}
                    onTick={() => soundEngine.playTick()}
                    onWinnerSelected={(winner) => handleWinnerPick('wheel', winner, true)}
                    onOpenOptions={openCurrentToolOptions}
                    spinRequestSignal={wheelSpinSignal}
                  />
                )}

                {activeTool === 'hat' && activeToolConfig && (
                  <HatDrawMode
                    options={activeToolConfig.options}
                    onTick={() => soundEngine.playTick()}
                    onWinnerSelected={(winner) => handleWinnerPick('hat', winner, true)}
                    onOpenOptions={openCurrentToolOptions}
                  />
                )}

                {activeTool === 'coin' && (
                  <CoinFlipMode
                    onFlipSound={() => soundEngine.playFlip()}
                    onFlipComplete={(result, detail) => {
                      soundEngine.playWin();
                      recordResult('coin', result, detail);
                    }}
                  />
                )}

                {activeTool === 'dice' && (
                  <DiceRollerMode
                    onRollSound={() => soundEngine.playRoll()}
                    onResult={(result, detail) => {
                      soundEngine.playWin();
                      recordResult('dice', result, detail);
                    }}
                  />
                )}

                {activeTool === 'range' && (
                  <NumberRangeMode
                    onRollSound={() => soundEngine.playRoll()}
                    onResult={(result, detail) => {
                      soundEngine.playWin();
                      recordResult('range', result, detail);
                    }}
                  />
                )}

                {activeTool === 'lotto' && (
                  <PcsoLottoMode
                    onTickSound={() => soundEngine.playTick()}
                    onCompleteSound={() => soundEngine.playWin()}
                    onResult={(result, detail) => {
                      recordResult('lotto', result, detail);
                    }}
                  />
                )}

                {activeTool === 'horse' && activeToolConfig && (
                  <HorseRaceMode
                    options={activeToolConfig.options}
                    onQuickAdd={(val) =>
                      updateToolOptions('shared', (cfg) => ({
                        ...cfg,
                        options: [...cfg.options, val],
                      }))
                    }
                    onGallopTick={() => soundEngine.playGallop()}
                    onWinnerSelected={(winner) => handleWinnerPick('horse', winner, true)}
                    onOpenOptions={openCurrentToolOptions}
                  />
                )}

                {activeTool === 'bottle' && (
                  <SpinBottleMode
                    onTick={() => soundEngine.playTick()}
                    onChime={() => soundEngine.playChime()}
                    onSpinComplete={(result, detail) => {
                      recordResult('bottle', result, detail);
                    }}
                  />
                )}

                {activeTool === 'pairer' && activeToolConfig && (
                  <SecretPairerMode
                    options={activeToolConfig.options}
                    exclusions={persisted.exclusions}
                    onQuickAdd={(val) =>
                      updateToolOptions('shared', (cfg) => ({
                        ...cfg,
                        options: [...cfg.options, val],
                      }))
                    }
                    onUpdateExclusions={updateExclusions}
                    onPairsGenerated={(count) =>
                      recordResult('pairer', 'Secret Pairs Drawn', `${count} participants paired`)
                    }
                    onFlipSound={() => soundEngine.playFlip()}
                    onOpenOptions={openCurrentToolOptions}
                  />
                )}

                {activeTool === 'color' && (
                  <ColorPickerMode
                    onRollSound={() => soundEngine.playFlip()}
                    onCopySound={() => soundEngine.playTick()}
                    onGenerated={(summary, detail) => {
                      soundEngine.playChime();
                      recordResult('color', summary, detail);
                    }}
                  />
                )}

                {activeTool === 'fingers' && (
                  <FingerChooserMode
                    onTick={() => soundEngine.playTick()}
                    onWinnerPicked={(winnerLabel, detail) => {
                      soundEngine.playWin();
                      setConfettiActive(true);
                      recordResult('fingers', winnerLabel, detail);
                    }}
                  />
                )}

                {activeTool === 'cards' && activeToolConfig && (
                  <CardFlipMode
                    options={activeToolConfig.options}
                    onFlipSound={() => soundEngine.playFlip()}
                    onCardRevealed={(card, singlePick) => {
                      if (singlePick) {
                        handleWinnerPick('cards', card, true);
                        return;
                      }
                      updateToolOptions('cards', (cfg) => ({
                        ...cfg,
                        options: applyElimination(cfg.options, card, cfg.eliminationMode),
                      }));
                      recordResult(
                        'cards',
                        card,
                        activeToolConfig.eliminationMode ? 'Eliminated from list' : undefined,
                      );
                    }}
                    onOpenOptions={openCurrentToolOptions}
                  />
                )}

                {activeTool === 'teams' && activeToolConfig && (
                  <TeamShufflerMode
                    options={activeToolConfig.options}
                    onTickSound={() => soundEngine.playTick()}
                    onShuffleSound={() => soundEngine.playWin()}
                    onShuffleComplete={(summary, detail) => {
                      recordResult('teams', summary, detail);
                    }}
                    onOpenOptions={openCurrentToolOptions}
                  />
                )}
              </div>
              </ToolFullscreenContext.Provider>
            </section>

            {/* Per-Tool or Shared Dedicated Options & Upload Panel (Desktop) */}
            {!isFullscreen && activeListTool && activeToolConfig && activeTool && (
              <aside
                ref={optionsRailRef}
                aria-label={`${activeOptionsTitle} Options`}
                className="hidden rounded-3xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-[#0F172A] lg:col-span-4 lg:block"
              >
                <OptionsPanel
                  toolTitle={activeOptionsTitle}
                  options={activeToolConfig.options}
                  eliminationMode={activeToolConfig.eliminationMode}
                  showEliminationToggle={showsEliminationSwitch(activeTool)}
                  onAddOption={(val) =>
                    updateToolOptions(activeListTool, (cfg) => ({
                      ...cfg,
                      options: [...cfg.options, val],
                    }))
                  }
                  onBulkSetOptions={(nextOptions) =>
                    updateToolOptions(activeListTool, (cfg) => ({
                      ...cfg,
                      options: nextOptions,
                    }))
                  }
                  onRemoveOption={(idx) =>
                    updateToolOptions(activeListTool, (cfg) => ({
                      ...cfg,
                      options: cfg.options.filter((_, i) => i !== idx),
                    }))
                  }
                  onClearOptions={() =>
                    updateToolOptions(activeListTool, (cfg) => ({
                      ...cfg,
                      options: [],
                    }))
                  }
                  onLoadPreset={(items) =>
                    updateToolOptions(activeListTool, (cfg) => ({
                      ...cfg,
                      options: [...items],
                    }))
                  }
                  onToggleElimination={(enabled) =>
                    updateToolOptions(activeListTool, (cfg) => ({
                      ...cfg,
                      eliminationMode: enabled,
                    }))
                  }
                />
              </aside>
            )}
          </div>
        )}
      </main>

      {/* Options Modal Window (Fullscreen) / Bottom Sheet (Mobile) */}
      {mobileOptionsOpen && activeListTool && activeToolConfig && activeTool && (
        <div
          className={`fixed inset-0 z-50 flex bg-slate-950/70 backdrop-blur-xs ${
            isFullscreen ? 'items-center justify-center p-4' : 'items-end lg:hidden'
          }`}
          role="dialog"
          aria-modal="true"
          aria-label={`${activeOptionsTitle} Options`}
          onClick={() => setMobileOptionsOpen(false)}
        >
          <div
            className={`max-h-[85vh] w-full overflow-y-auto bg-white shadow-2xl dark:border-slate-800 dark:bg-[#0F172A] ${
              isFullscreen
                ? 'max-w-lg rounded-3xl border border-slate-200 p-6'
                : 'rounded-t-3xl border-t border-slate-200 px-5 pb-8 pt-3'
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            {!isFullscreen && (
              <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-slate-300 dark:bg-slate-700" />
            )}
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
                {activeOptionsTitle} Options
              </h2>
              <button
                type="button"
                aria-label="Close options window"
                onClick={() => setMobileOptionsOpen(false)}
                className="flex h-11 w-11 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <OptionsPanel
              toolTitle={activeOptionsTitle}
              options={activeToolConfig.options}
              eliminationMode={activeToolConfig.eliminationMode}
              showEliminationToggle={showsEliminationSwitch(activeTool)}
              onAddOption={(val) =>
                updateToolOptions(activeListTool, (cfg) => ({
                  ...cfg,
                  options: [...cfg.options, val],
                }))
              }
              onBulkSetOptions={(nextOptions) =>
                updateToolOptions(activeListTool, (cfg) => ({
                  ...cfg,
                  options: nextOptions,
                }))
              }
              onRemoveOption={(idx) =>
                updateToolOptions(activeListTool, (cfg) => ({
                  ...cfg,
                  options: cfg.options.filter((_, i) => i !== idx),
                }))
              }
              onClearOptions={() =>
                updateToolOptions(activeListTool, (cfg) => ({
                  ...cfg,
                  options: [],
                }))
              }
              onLoadPreset={(items) =>
                updateToolOptions(activeListTool, (cfg) => ({
                  ...cfg,
                  options: [...items],
                }))
              }
              onToggleElimination={(enabled) =>
                updateToolOptions(activeListTool, (cfg) => ({
                  ...cfg,
                  eliminationMode: enabled,
                }))
              }
            />
          </div>
        </div>
      )}

      {/* History Modal */}
      {historyOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="Decision History"
          onClick={() => setHistoryOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-[#0F172A]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">
                Decision History
              </h2>
              <button
                type="button"
                aria-label="Close history"
                onClick={() => setHistoryOpen(false)}
                className="flex h-11 w-11 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <HistoryPanel
              history={persisted.history}
              onClearHistory={() =>
                setPersisted((prev) => ({...prev, history: []}))
              }
            />
          </div>
        </div>
      )}

      <WinnerModal
        open={winnerState.open}
        winner={winnerState.winner}
        modeLabel={MODE_LABELS[winnerState.mode]}
        eliminated={winnerState.eliminated}
        onClose={() => setWinnerState((prev) => ({...prev, open: false}))}
        actionLabel={winnerState.mode === 'wheel' ? 'Spin Again' : 'Draw Again'}
        onSpinAgain={() => {
          const mode = winnerState.mode;
          setWinnerState((prev) => ({...prev, open: false}));
          if (
            mode === 'wheel' &&
            persisted.toolOptions.wheel.options.length > 0
          ) {
            setWheelSpinSignal((n) => n + 1);
          }
        }}
      />
    </div>
  );
}

export default function App() {
  return (
    <AppErrorBoundary>
      <AppShell />
    </AppErrorBoundary>
  );
}
