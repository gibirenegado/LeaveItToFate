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

export interface PcsoLottoGame {
  readonly id: string;
  readonly code: string;
  readonly name: string;
  readonly maxNumber: number;
  readonly pickCount: number;
}

export const PCSO_LOTTO_GAMES: readonly PcsoLottoGame[] = [
  {id: '6-42', code: '6/42', name: 'Lotto 6/42', maxNumber: 42, pickCount: 6},
  {id: '6-45', code: '6/45', name: 'Mega Lotto 6/45', maxNumber: 45, pickCount: 6},
  {id: '6-49', code: '6/49', name: 'Super Lotto 6/49', maxNumber: 49, pickCount: 6},
  {id: '6-55', code: '6/55', name: 'Grand Lotto 6/55', maxNumber: 55, pickCount: 6},
  {id: '6-58', code: '6/58', name: 'Ultra Lotto 6/58', maxNumber: 58, pickCount: 6},
];

export function generateLottoNumbers(
  maxNumber: number,
  pickCount = 6,
  rng: () => number = Math.random,
): number[] {
  if (!Number.isInteger(pickCount) || pickCount < 1) {
    throw new RangeError('Pick count must be a positive integer.');
  }
  if (!Number.isInteger(maxNumber) || maxNumber < pickCount) {
    throw new RangeError('Maximum number must be at least equal to pick count.');
  }
  const pool = Array.from({length: maxNumber}, (_, idx) => idx + 1);
  return fisherYatesShuffle(pool, rng)
    .slice(0, pickCount)
    .sort((a, b) => a - b);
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

export function stepHorseProgress(
  positions: readonly number[],
  finishLine = 100,
  rng: () => number = Math.random,
): number[] {
  if (finishLine <= 0) {
    throw new RangeError('Finish line must be positive.');
  }
  return positions.map((pos) => {
    if (pos >= finishLine) {
      return pos;
    }
    const eventRoll = rng();
    const strideRoll = rng();
    let delta: number;
    if (eventRoll > 0.86) {
      // Sprint burst
      delta = 2.4 + strideRoll * 1.6;
    } else if (eventRoll < 0.11) {
      // Brief stumble
      delta = 0.15 + strideRoll * 0.45;
    } else {
      // Steady gallop
      delta = 0.95 + strideRoll * 1.25;
    }
    return Number((pos + delta).toFixed(3));
  });
}

export function rankHorseIndices(positions: readonly number[]): number[] {
  return positions
    .map((progress, index) => ({progress, index}))
    .sort((a, b) => {
      if (b.progress !== a.progress) {
        return b.progress - a.progress;
      }
      return a.index - b.index;
    })
    .map((entry) => entry.index);
}

export function calculateBottleTargetAngle(
  currentRotation: number,
  winningIndex: number,
  participantCount: number,
  extraSpins = 7,
): number {
  if (!Number.isInteger(participantCount) || participantCount < 2) {
    throw new RangeError('Participant count must be at least 2.');
  }
  if (!Number.isInteger(winningIndex) || winningIndex < 0 || winningIndex >= participantCount) {
    throw new RangeError('Winning index is out of bounds.');
  }
  if (!Number.isInteger(extraSpins) || extraSpins < 6) {
    throw new RangeError('Extra spins must be at least 6.');
  }
  const seatStep = 360 / participantCount;
  const desiredMod = (winningIndex * seatStep) % 360;
  const currentMod = ((currentRotation % 360) + 360) % 360;
  let delta = desiredMod - currentMod;
  if (delta <= 0) {
    delta += 360;
  }
  return currentRotation + extraSpins * 360 + delta;
}

export function resolveBottleWinnerIndex(angleDeg: number, participantCount: number): number {
  if (!Number.isInteger(participantCount) || participantCount < 2) {
    throw new RangeError('Participant count must be at least 2.');
  }
  const normalized = ((angleDeg % 360) + 360) % 360;
  const seatStep = 360 / participantCount;
  return Math.round(normalized / seatStep) % participantCount;
}

export interface SecretPair {
  readonly giver: string;
  readonly recipient: string;
}

export type SecretPairResult =
  | {readonly ok: true; readonly pairs: SecretPair[]}
  | {readonly ok: false; readonly error: string};

export function generateSecretPairs(
  participants: readonly string[],
  exclusions: readonly (readonly [string, string])[] = [],
  rng: () => number = Math.random,
): SecretPairResult {
  const cleaned = participants.map((p) => p.trim()).filter((p) => p.length > 0);
  if (cleaned.length < 3) {
    return {
      ok: false,
      error: 'Add at least 3 participants to generate Secret Pairs.',
    };
  }

  const blocked = new Set<string>();
  for (const [a, b] of exclusions) {
    const ka = a.trim().toLowerCase();
    const kb = b.trim().toLowerCase();
    if (ka && kb && ka !== kb) {
      blocked.add(`${ka}\u0000${kb}`);
      blocked.add(`${kb}\u0000${ka}`);
    }
  }

  const n = cleaned.length;
  const normalized = cleaned.map((name) => name.toLowerCase());

  // Build valid recipient indices for each giver
  const candidatesByGiver: number[][] = Array.from({length: n}, (_, gi) => {
    const valid: number[] = [];
    for (let ri = 0; ri < n; ri++) {
      if (gi === ri) continue;
      if (blocked.has(`${normalized[gi]}\u0000${normalized[ri]}`)) continue;
      valid.push(ri);
    }
    return fisherYatesShuffle(valid, rng);
  });

  if (candidatesByGiver.some((list) => list.length === 0)) {
    return {
      ok: false,
      error:
        'No valid pairing exists with the current exclusion rules. Remove one or more exclusions and try again.',
    };
  }

  // Order givers by fewest options first (MRV heuristic) for fast backtracking
  const giverOrder = Array.from({length: n}, (_, idx) => idx).sort(
    (a, b) => candidatesByGiver[a].length - candidatesByGiver[b].length,
  );

  const assigned = new Array<number>(n).fill(-1);
  const usedRecipient = new Array<boolean>(n).fill(false);
  let steps = 0;
  const MAX_STEPS = 50_000;

  function backtrack(depth: number): boolean {
    if (depth === n) {
      return true;
    }
    steps += 1;
    if (steps > MAX_STEPS) {
      return false;
    }
    const giverIdx = giverOrder[depth];
    const options = candidatesByGiver[giverIdx];
    for (const recipientIdx of options) {
      if (!usedRecipient[recipientIdx]) {
        usedRecipient[recipientIdx] = true;
        assigned[giverIdx] = recipientIdx;
        if (backtrack(depth + 1)) {
          return true;
        }
        assigned[giverIdx] = -1;
        usedRecipient[recipientIdx] = false;
      }
    }
    return false;
  }

  if (!backtrack(0)) {
    return {
      ok: false,
      error:
        'No valid pairing exists with the current exclusion rules. Remove one or more exclusions and try again.',
    };
  }

  const pairs: SecretPair[] = cleaned.map((giver, idx) => ({
    giver,
    recipient: cleaned[assigned[idx]],
  }));
  return {ok: true, pairs};
}

export type HarmonyMode = 'random' | 'complementary' | 'analogous' | 'triadic' | 'pastel';

export interface ColorSwatch {
  readonly hex: string;
  readonly rgb: string;
  readonly hsl: string;
  readonly r: number;
  readonly g: number;
  readonly b: number;
  readonly h: number;
  readonly s: number;
  readonly l: number;
  readonly textColor: '#000000' | '#FFFFFF';
}

export function hslToRgb(h: number, s: number, l: number): {r: number; g: number; b: number} {
  const hue = ((h % 360) + 360) % 360;
  const sat = Math.min(100, Math.max(0, s)) / 100;
  const light = Math.min(100, Math.max(0, l)) / 100;

  const c = (1 - Math.abs(2 * light - 1)) * sat;
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = light - c / 2;

  let rPrime = 0;
  let gPrime = 0;
  let bPrime = 0;

  if (hue < 60) {
    rPrime = c;
    gPrime = x;
  } else if (hue < 120) {
    rPrime = x;
    gPrime = c;
  } else if (hue < 180) {
    gPrime = c;
    bPrime = x;
  } else if (hue < 240) {
    gPrime = x;
    bPrime = c;
  } else if (hue < 300) {
    rPrime = x;
    bPrime = c;
  } else {
    rPrime = c;
    bPrime = x;
  }

  return {
    r: Math.round((rPrime + m) * 255),
    g: Math.round((gPrime + m) * 255),
    b: Math.round((bPrime + m) * 255),
  };
}

export function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (v: number) =>
    Math.min(255, Math.max(0, Math.round(v)))
      .toString(16)
      .padStart(2, '0')
      .toUpperCase();
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

export function getContrastTextColor(r: number, g: number, b: number): '#000000' | '#FFFFFF' {
  const toLinear = (channel: number) => {
    const c = Math.min(255, Math.max(0, channel)) / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  };
  const luminance = 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
  return luminance > 0.179 ? '#000000' : '#FFFFFF';
}

export function createSwatchFromHsl(h: number, s: number, l: number): ColorSwatch {
  const hue = Math.round(((h % 360) + 360) % 360);
  const sat = Math.round(Math.min(100, Math.max(0, s)));
  const light = Math.round(Math.min(100, Math.max(0, l)));
  const {r, g, b} = hslToRgb(hue, sat, light);
  return {
    hex: rgbToHex(r, g, b),
    rgb: `rgb(${r}, ${g}, ${b})`,
    hsl: `hsl(${hue}, ${sat}%, ${light}%)`,
    r,
    g,
    b,
    h: hue,
    s: sat,
    l: light,
    textColor: getContrastTextColor(r, g, b),
  };
}

export function generateColorPalette(
  count: 1 | 5,
  harmony: HarmonyMode,
  lockedSwatches: readonly (ColorSwatch | null)[] = [],
  rng: () => number = Math.random,
): ColorSwatch[] {
  const baseHue = Math.floor(rng() * 360);
  const baseSat = harmony === 'pastel' ? 52 + rng() * 22 : 58 + rng() * 32;
  const baseLight = harmony === 'pastel' ? 76 + rng() * 12 : 36 + rng() * 28;

  if (count === 1) {
    const locked = lockedSwatches[0];
    return [locked ?? createSwatchFromHsl(baseHue, baseSat, baseLight)];
  }

  const specs: Array<{h: number; s: number; l: number}> = [];
  if (harmony === 'random') {
    for (let i = 0; i < 5; i++) {
      specs.push({
        h: Math.floor(rng() * 360),
        s: 52 + rng() * 38,
        l: 32 + rng() * 36,
      });
    }
  } else if (harmony === 'complementary') {
    const comp = (baseHue + 180) % 360;
    specs.push(
      {h: baseHue, s: baseSat, l: Math.max(24, baseLight - 14)},
      {h: baseHue, s: baseSat, l: baseLight},
      {h: (baseHue + 18) % 360, s: Math.max(40, baseSat - 10), l: Math.min(78, baseLight + 14)},
      {h: comp, s: baseSat, l: baseLight},
      {h: comp, s: Math.min(92, baseSat + 6), l: Math.max(22, baseLight - 14)},
    );
  } else if (harmony === 'analogous') {
    const offsets = [-44, -22, 0, 22, 44];
    offsets.forEach((offset, idx) => {
      specs.push({
        h: (baseHue + offset + 360) % 360,
        s: Math.min(92, Math.max(45, baseSat + (idx % 2 === 0 ? 4 : -6))),
        l: Math.min(74, Math.max(28, baseLight + (idx - 2) * 7)),
      });
    });
  } else if (harmony === 'triadic') {
    const t1 = (baseHue + 120) % 360;
    const t2 = (baseHue + 240) % 360;
    specs.push(
      {h: baseHue, s: baseSat, l: baseLight},
      {h: baseHue, s: Math.max(40, baseSat - 14), l: Math.min(76, baseLight + 16)},
      {h: t1, s: baseSat, l: baseLight},
      {h: t2, s: baseSat, l: baseLight},
      {h: t2, s: Math.min(92, baseSat + 4), l: Math.max(24, baseLight - 14)},
    );
  } else {
    // pastel
    for (let i = 0; i < 5; i++) {
      specs.push({
        h: (baseHue + i * 38 + Math.floor(rng() * 14)) % 360,
        s: 48 + rng() * 26,
        l: 75 + rng() * 13,
      });
    }
  }

  return specs.map((spec, idx) => {
    const locked = lockedSwatches[idx];
    return locked ?? createSwatchFromHsl(spec.h, spec.s, spec.l);
  });
}

export interface BottleAngleReadout {
  readonly degrees: number;
  readonly clockPosition: number;
  readonly compass: string;
}

const COMPASS_POINTS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'] as const;

export function formatBottleAngle(angleDeg: number): BottleAngleReadout {
  const degrees = Math.round(((angleDeg % 360) + 360) % 360) % 360;
  const clockPosition = ((Math.round(degrees / 30) + 11) % 12) + 1;
  const compass = COMPASS_POINTS[Math.round(degrees / 45) % 8];
  return {degrees, clockPosition, compass};
}

export interface FingerSpotCoord {
  readonly xPct: number;
  readonly yPct: number;
}

export function generateSpotlightSequence(
  playerCount: number,
  winnerIndex: number,
  totalHops = 20,
  rng: () => number = Math.random,
): number[] {
  if (!Number.isInteger(playerCount) || playerCount < 2) {
    throw new RangeError('Player count must be at least 2.');
  }
  if (!Number.isInteger(winnerIndex) || winnerIndex < 0 || winnerIndex >= playerCount) {
    throw new RangeError('Winner index is out of bounds.');
  }
  if (!Number.isInteger(totalHops) || totalHops < 2) {
    throw new RangeError('Total hops must be at least 2.');
  }

  if (playerCount === 2) {
    return Array.from({length: totalHops}, (_, step) =>
      (totalHops - 1 - step) % 2 === 0 ? winnerIndex : 1 - winnerIndex,
    );
  }

  const sequence: number[] = [];
  for (let step = 0; step < totalHops - 1; step++) {
    const prev = step > 0 ? sequence[step - 1] : -1;
    const isPenultimate = step === totalHops - 2;
    const candidates: number[] = [];
    for (let idx = 0; idx < playerCount; idx++) {
      if (idx === prev) continue;
      if (isPenultimate && idx === winnerIndex) continue;
      candidates.push(idx);
    }
    const chosen = candidates[pickRandomIndex(candidates.length, rng)];
    sequence.push(chosen);
  }
  sequence.push(winnerIndex);
  return sequence;
}

export function generateScatteredSpots(
  playerCount: number,
  rng: () => number = Math.random,
): FingerSpotCoord[] {
  if (!Number.isInteger(playerCount) || playerCount < 2 || playerCount > 12) {
    throw new RangeError('Player count must be between 2 and 12.');
  }

  const spots: FingerSpotCoord[] = [];
  for (let i = 0; i < playerCount; i++) {
    let bestCandidate: FingerSpotCoord = {xPct: 50, yPct: 50};
    let bestMinDist = -1;

    for (let attempt = 0; attempt < 36; attempt++) {
      const candidate: FingerSpotCoord = {
        xPct: Math.round(14 + rng() * 72),
        yPct: Math.round(16 + rng() * 68),
      };
      if (spots.length === 0) {
        bestCandidate = candidate;
        break;
      }
      let minDist = Infinity;
      for (const existing of spots) {
        const dist = Math.hypot(candidate.xPct - existing.xPct, candidate.yPct - existing.yPct);
        if (dist < minDist) {
          minDist = dist;
        }
      }
      if (minDist > bestMinDist) {
        bestMinDist = minDist;
        bestCandidate = candidate;
      }
      if (minDist >= 20) {
        break;
      }
    }
    spots.push(bestCandidate);
  }
  return spots;
}

