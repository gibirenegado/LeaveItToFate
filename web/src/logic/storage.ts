import type {HistoryEntry, RandomizerMode} from './history.ts';
import {DEFAULT_OPTIONS, PRESETS} from './randomizer.ts';

export type ThemePreference = 'light' | 'dark';

export type ListToolId = 'shared' | 'wheel' | 'hat' | 'cards' | 'teams';

export interface ToolListConfig {
  readonly options: string[];
  readonly eliminationMode: boolean;
}

export type ToolOptionsMap = Record<ListToolId, ToolListConfig>;

export type ExclusionPair = readonly [string, string];

export interface PersistedState {
  readonly toolOptions: ToolOptionsMap;
  readonly exclusions: ExclusionPair[];
  readonly muted: boolean;
  readonly theme: ThemePreference;
  readonly history: HistoryEntry[];
}

export interface StorageAdapter {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export const STORAGE_KEY = 'leave-it-to-fate.state.v2';

const VALID_MODES = new Set<RandomizerMode>([
  'wheel',
  'hat',
  'coin',
  'dice',
  'range',
  'lotto',
  'horse',
  'bottle',
  'pairer',
  'color',
  'fingers',
  'cards',
  'teams',
]);
const LIST_TOOLS: readonly ListToolId[] = ['shared', 'wheel', 'hat', 'cards', 'teams'];

export function resolveListToolId(mode: RandomizerMode): ListToolId | null {
  switch (mode) {
    case 'horse':
    case 'pairer':
      return 'shared';
    case 'wheel':
      return 'wheel';
    case 'hat':
      return 'hat';
    case 'cards':
      return 'cards';
    case 'teams':
      return 'teams';
    default:
      return null;
  }
}

export function getDefaultToolOptions(): ToolOptionsMap {
  return {
    shared: {
      options: ['Alex', 'Jordan', 'Sam', 'Taylor', 'Casey', 'Morgan'],
      eliminationMode: false,
    },
    wheel: {options: [...DEFAULT_OPTIONS], eliminationMode: false},
    hat: {
      options: ['Player 1', 'Player 2', 'Player 3', 'Player 4', 'Player 5', 'Player 6'],
      eliminationMode: false,
    },
    cards: {options: [...PRESETS[3].items], eliminationMode: false},
    teams: {
      options: ['Alex', 'Jordan', 'Sam', 'Taylor', 'Casey', 'Morgan', 'Riley', 'Jamie'],
      eliminationMode: false,
    },
  };
}

export function getDefaultState(): PersistedState {
  return {
    toolOptions: getDefaultToolOptions(),
    exclusions: [],
    muted: false,
    theme: 'dark',
    history: [],
  };
}

function getBrowserStorage(provided?: StorageAdapter | null): StorageAdapter | null {
  if (provided !== undefined) {
    return provided;
  }
  if (typeof window !== 'undefined' && window.localStorage) {
    return window.localStorage;
  }
  return null;
}

function sanitizeOptionsList(raw: unknown, fallback: readonly string[]): string[] {
  if (!Array.isArray(raw)) {
    return [...fallback];
  }
  return raw
    .filter((item): item is string => typeof item === 'string')
    .map((item) => item.trim())
    .filter((item) => item.length > 0 && item.length <= 80);
}

function sanitizeToolOptions(raw: unknown): ToolOptionsMap {
  const defaults = getDefaultToolOptions();
  if (!raw || typeof raw !== 'object') {
    return defaults;
  }
  const source = raw as Record<string, unknown>;
  const result: Partial<ToolOptionsMap> = {};
  for (const toolId of LIST_TOOLS) {
    const entry = source[toolId];
    if (entry && typeof entry === 'object') {
      const record = entry as Record<string, unknown>;
      result[toolId] = {
        options: sanitizeOptionsList(record.options, defaults[toolId].options),
        eliminationMode:
          typeof record.eliminationMode === 'boolean' ? record.eliminationMode : false,
      };
    } else {
      result[toolId] = defaults[toolId];
    }
  }
  return result as ToolOptionsMap;
}

function sanitizeExclusions(raw: unknown): ExclusionPair[] {
  if (!Array.isArray(raw)) {
    return [];
  }
  const cleaned: ExclusionPair[] = [];
  for (const item of raw) {
    if (
      Array.isArray(item) &&
      item.length === 2 &&
      typeof item[0] === 'string' &&
      typeof item[1] === 'string'
    ) {
      const a = item[0].trim();
      const b = item[1].trim();
      if (a && b && a.toLowerCase() !== b.toLowerCase()) {
        cleaned.push([a, b]);
      }
    }
  }
  return cleaned;
}

function sanitizeHistory(raw: unknown): HistoryEntry[] {
  if (!Array.isArray(raw)) {
    return [];
  }
  const sanitized: HistoryEntry[] = [];
  for (const item of raw) {
    if (
      item &&
      typeof item === 'object' &&
      typeof (item as Record<string, unknown>).id === 'string' &&
      typeof (item as Record<string, unknown>).result === 'string' &&
      typeof (item as Record<string, unknown>).timestamp === 'number' &&
      VALID_MODES.has((item as Record<string, unknown>).mode as RandomizerMode)
    ) {
      const record = item as Record<string, unknown>;
      const entry: HistoryEntry = {
        id: record.id as string,
        mode: record.mode as RandomizerMode,
        result: record.result as string,
        timestamp: record.timestamp as number,
        ...(typeof record.detail === 'string' ? {detail: record.detail} : {}),
      };
      sanitized.push(entry);
    }
  }
  return sanitized.slice(0, 100);
}

export function loadPersistedState(storage?: StorageAdapter | null): PersistedState {
  const adapter = getBrowserStorage(storage);
  if (!adapter) {
    return getDefaultState();
  }
  try {
    const raw = adapter.getItem(STORAGE_KEY);
    if (!raw) {
      return getDefaultState();
    }
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object') {
      return getDefaultState();
    }

    return {
      toolOptions: sanitizeToolOptions(parsed.toolOptions),
      exclusions: sanitizeExclusions(parsed.exclusions),
      muted: typeof parsed.muted === 'boolean' ? parsed.muted : false,
      theme: parsed.theme === 'light' ? 'light' : 'dark',
      history: sanitizeHistory(parsed.history),
    };
  } catch {
    return getDefaultState();
  }
}

export function savePersistedState(
  state: PersistedState,
  storage?: StorageAdapter | null,
): boolean {
  const adapter = getBrowserStorage(storage);
  if (!adapter) {
    return false;
  }
  try {
    adapter.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export function clearPersistedState(storage?: StorageAdapter | null): boolean {
  const adapter = getBrowserStorage(storage);
  if (!adapter) {
    return false;
  }
  try {
    adapter.removeItem(STORAGE_KEY);
    return true;
  } catch {
    return false;
  }
}
