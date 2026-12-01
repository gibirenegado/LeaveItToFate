export type RandomizerMode =
  | 'wheel'
  | 'hat'
  | 'coin'
  | 'dice'
  | 'range'
  | 'lotto'
  | 'horse'
  | 'bottle'
  | 'pairer'
  | 'color'
  | 'fingers'
  | 'cards'
  | 'teams';

export const MODE_LABELS: Record<RandomizerMode, string> = {
  wheel: 'Spin the Wheel',
  hat: 'Hat Draw',
  coin: 'Coin Flip',
  dice: 'Dice Roller',
  range: 'Number Range',
  lotto: 'PCSO Lotto',
  horse: 'Horse Race',
  bottle: 'Spin the Bottle',
  pairer: 'Secret Pairer',
  color: 'Color Picker',
  fingers: 'Finger Chooser',
  cards: 'Card Flip',
  teams: 'Team Shuffler',
};

export interface HistoryEntry {
  readonly id: string;
  readonly mode: RandomizerMode;
  readonly result: string;
  readonly detail?: string;
  readonly timestamp: number;
}

export function createHistoryEntry(
  mode: RandomizerMode,
  result: string,
  detail?: string,
  now: number = Date.now(),
  id: string = `${now}-${Math.random().toString(36).slice(2, 8)}`,
): HistoryEntry {
  const trimmedResult = result.trim();
  if (!trimmedResult) {
    throw new Error('History result cannot be empty.');
  }
  return detail
    ? {id, mode, result: trimmedResult, detail, timestamp: now}
    : {id, mode, result: trimmedResult, timestamp: now};
}

export function prependHistoryEntry(
  entries: readonly HistoryEntry[],
  entry: HistoryEntry,
  maxEntries = 100,
): HistoryEntry[] {
  if (!Number.isInteger(maxEntries) || maxEntries < 1) {
    throw new RangeError('maxEntries must be at least 1.');
  }
  return [entry, ...entries].slice(0, maxEntries);
}

export function formatHistoryTime(timestamp: number, now: number = Date.now()): string {
  const diffSeconds = Math.max(0, Math.floor((now - timestamp) / 1000));
  if (diffSeconds < 60) {
    return 'Just now';
  }
  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) {
    return `${diffMinutes}m ago`;
  }
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) {
    return `${diffHours}h ago`;
  }
  return new Date(timestamp).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}
