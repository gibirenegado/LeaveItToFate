export interface PresetList {
  readonly id: string;
  readonly name: string;
  readonly items: readonly string[];
}

export interface SliceColor {
  readonly bg: string;
  readonly fg: string;
}

export const SLICE_PALETTE: readonly SliceColor[] = [
  {bg: '#2563EB', fg: '#FFFFFF'},
  {bg: '#0891B2', fg: '#FFFFFF'},
  {bg: '#7C3AED', fg: '#FFFFFF'},
  {bg: '#059669', fg: '#FFFFFF'},
  {bg: '#4F46E5', fg: '#FFFFFF'},
  {bg: '#0284C7', fg: '#FFFFFF'},
  {bg: '#0D9488', fg: '#FFFFFF'},
  {bg: '#E11D48', fg: '#FFFFFF'},
  {bg: '#6366F1', fg: '#FFFFFF'},
  {bg: '#D97706', fg: '#FFFFFF'},
];

export const PRESETS: readonly PresetList[] = [
  {
    id: 'lunch',
    name: 'Lunch Ideas',
    items: ['Ramen', 'Tacos', 'Mediterranean Bowl', 'Wood-Fired Pizza', 'Sushi', 'Banh Mi'],
  },
  {
    id: 'yes-no',
    name: 'Yes / No',
    items: ['Yes', 'No'],
  },
  {
    id: 'dice-1-6',
    name: '1–6 Dice',
    items: ['1', '2', '3', '4', '5', '6'],
  },
  {
    id: 'movie-night',
    name: 'Movie Night',
    items: ['Sci-Fi Thriller', 'Indie Comedy', 'Mystery Classic', 'Animated Feature', 'Documentary', 'Action Heist'],
  },
];

export const DEFAULT_OPTIONS: readonly string[] = PRESETS[0].items;

export type ValidationResult<T> =
  | {ok: true; value: T}
  | {ok: false; error: string};

export interface BulkImportResult {
  readonly nextOptions: string[];
  readonly addedCount: number;
  readonly skippedCount: number;
}

export function pickRandomIndex(length: number, rng: () => number = Math.random): number {
  if (!Number.isInteger(length) || length <= 0) {
    throw new RangeError('Length must be a positive integer.');
  }
  const raw = rng();
  const clamped = Math.min(Math.max(raw, 0), 0.999999999999);
  return Math.floor(clamped * length);
}

export function fisherYatesShuffle<T>(items: readonly T[], rng: () => number = Math.random): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = pickRandomIndex(i + 1, rng);
    const temp = copy[i];
    copy[i] = copy[j];
    copy[j] = temp;
  }
  return copy;
}

export function calculateWheelTargetAngle(
  currentRotation: number,
  winningIndex: number,
  sliceCount: number,
  extraSpins = 5,
): number {
  if (!Number.isInteger(sliceCount) || sliceCount <= 0) {
    throw new RangeError('Slice count must be a positive integer.');
  }
  if (!Number.isInteger(winningIndex) || winningIndex < 0 || winningIndex >= sliceCount) {
    throw new RangeError('Winning index is out of bounds.');
  }
  if (!Number.isInteger(extraSpins) || extraSpins < 0) {
    throw new RangeError('Extra spins must be a non-negative integer.');
  }
  const sliceAngle = 360 / sliceCount;
  const centerAngle = (winningIndex + 0.5) * sliceAngle;
  const desiredMod = ((360 - centerAngle) % 360 + 360) % 360;
  const currentMod = ((currentRotation % 360) + 360) % 360;
  let deltaMod = desiredMod - currentMod;
  if (deltaMod <= 0) {
    deltaMod += 360;
  }
  return currentRotation + extraSpins * 360 + deltaMod;
}

export function resolveSliceFromAngle(angleDeg: number, sliceCount: number): number {
  if (!Number.isInteger(sliceCount) || sliceCount <= 0) {
    throw new RangeError('Slice count must be a positive integer.');
  }
  const normalized = ((angleDeg % 360) + 360) % 360;
  const pointerAngle = (360 - normalized) % 360;
  const sliceAngle = 360 / sliceCount;
  return Math.floor(pointerAngle / sliceAngle) % sliceCount;
}

export function rollDiceValues(
  count: number,
  sides = 6,
  rng: () => number = Math.random,
): number[] {
  if (!Number.isInteger(count) || count < 1 || count > 12) {
    throw new RangeError('Dice count must be between 1 and 12.');
  }
  if (!Number.isInteger(sides) || sides < 2) {
    throw new RangeError('Dice sides must be at least 2.');
  }
  const results: number[] = [];
  for (let i = 0; i < count; i++) {
    results.push(pickRandomIndex(sides, rng) + 1);
  }
  return results;
}

export function randomIntInRange(
  min: number,
  max: number,
  rng: () => number = Math.random,
): number {
  if (!Number.isInteger(min) || !Number.isInteger(max)) {
    throw new RangeError('Bounds must be integers.');
  }
  if (min > max) {
    throw new RangeError('Minimum cannot exceed maximum.');
  }
  const span = max - min + 1;
  return min + pickRandomIndex(span, rng);
}

export function splitIntoTeams<T>(
  items: readonly T[],
  teamCount: number,
  rng: () => number = Math.random,
): T[][] {
  if (!Number.isInteger(teamCount) || teamCount < 2 || teamCount > 6) {
    throw new RangeError('Team count must be between 2 and 6.');
  }
  const shuffled = fisherYatesShuffle(items, rng);
  const teams: T[][] = Array.from({length: teamCount}, () => []);
  shuffled.forEach((item, index) => {
    teams[index % teamCount].push(item);
  });
  return teams;
}

export function validateOptionInput(
  raw: string,
  existing: readonly string[],
): ValidationResult<string> {
  const trimmed = raw.trim();
  if (!trimmed) {
    return {ok: false, error: 'Enter an option before adding.'};
  }
  if (trimmed.length > 80) {
    return {ok: false, error: 'Options must be 80 characters or fewer.'};
  }
  const duplicate = existing.some((item) => item.toLowerCase() === trimmed.toLowerCase());
  if (duplicate) {
    return {ok: false, error: 'That option is already in your list.'};
  }
  return {ok: true, value: trimmed};
}

export function parseBulkOptions(
  rawText: string,
  existing: readonly string[],
): BulkImportResult {
  const tokens = rawText.split(/[\r\n,;]+/);
  const nextOptions = [...existing];
  const seen = new Set(existing.map((item) => item.toLowerCase()));
  let addedCount = 0;
  let skippedCount = 0;

  for (const token of tokens) {
    const cleaned = token.trim();
    if (!cleaned) {
      continue;
    }
    if (cleaned.length > 80) {
      skippedCount += 1;
      continue;
    }
    const key = cleaned.toLowerCase();
    if (seen.has(key)) {
      skippedCount += 1;
      continue;
    }
    seen.add(key);
    nextOptions.push(cleaned);
    addedCount += 1;
  }

  return {nextOptions, addedCount, skippedCount};
}

export function validateRange(
  minRaw: string | number,
  maxRaw: string | number,
): ValidationResult<{min: number; max: number}> {
  const minStr = String(minRaw).trim();
  const maxStr = String(maxRaw).trim();
  if (!minStr || !maxStr) {
    return {ok: false, error: 'Both minimum and maximum values are required.'};
  }
  const min = Number(minStr);
  const max = Number(maxStr);
  if (!Number.isInteger(min) || !Number.isInteger(max)) {
    return {ok: false, error: 'Minimum and maximum must be whole numbers.'};
  }
  if (min > max) {
    return {ok: false, error: 'Minimum cannot be greater than maximum.'};
  }
  if (max - min > 1_000_000_000) {
    return {ok: false, error: 'Range span cannot exceed 1,000,000,000.'};
  }
  return {ok: true, value: {min, max}};
}

export function applyElimination(
  items: readonly string[],
  winner: string,
  eliminationEnabled: boolean,
): string[] {
  if (!eliminationEnabled) {
    return [...items];
  }
  const index = items.indexOf(winner);
  if (index === -1) {
    return [...items];
  }
  return [...items.slice(0, index), ...items.slice(index + 1)];
}
