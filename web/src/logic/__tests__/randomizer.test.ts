import {describe, it} from 'node:test';
import assert from 'node:assert/strict';
import {
  PCSO_LOTTO_GAMES,
  PRESETS,
  SLICE_PALETTE,
  applyElimination,
  calculateBottleTargetAngle,
  calculateWheelTargetAngle,
  createSwatchFromHsl,
  fisherYatesShuffle,
  formatBottleAngle,
  generateColorPalette,
  generateLottoNumbers,
  generateScatteredSpots,
  generateSecretPairs,
  generateSpotlightSequence,
  getContrastTextColor,
  hslToRgb,
  parseBulkOptions,
  pickRandomIndex,
  randomIntInRange,
  rankHorseIndices,
  resolveBottleWinnerIndex,
  resolveSliceFromAngle,
  rgbToHex,
  rollDiceValues,
  splitIntoTeams,
  stepHorseProgress,
  validateOptionInput,
  validateRange,
} from '../randomizer.ts';

describe('randomizer core', () => {
  it('exposes presets and accessible slice palette', () => {
    assert.equal(PRESETS.length, 4);
    assert.deepEqual(
      PRESETS.map((p) => p.name),
      ['Lunch Ideas', 'Yes / No', '1–6 Dice', 'Movie Night'],
    );
    assert.equal(SLICE_PALETTE.length, 10);
  });

  it('pickRandomIndex picks bounded index and rejects invalid length', () => {
    assert.equal(pickRandomIndex(5, () => 0), 0);
    assert.equal(pickRandomIndex(5, () => 0.99999), 4);
    assert.equal(pickRandomIndex(5, () => 1.5), 4);
    assert.equal(pickRandomIndex(5, () => -0.5), 0);
    const defaultIdx = pickRandomIndex(4);
    assert.ok(defaultIdx >= 0 && defaultIdx < 4);

    assert.throws(() => pickRandomIndex(0), RangeError);
    assert.throws(() => pickRandomIndex(-3), RangeError);
    assert.throws(() => pickRandomIndex(2.5), RangeError);
  });

  it('fisherYatesShuffle preserves elements without mutating input', () => {
    const source = ['A', 'B', 'C', 'D'];
    const shuffled = fisherYatesShuffle(source, () => 0);
    assert.deepEqual(source, ['A', 'B', 'C', 'D']);
    assert.equal(shuffled.length, 4);
    assert.deepEqual([...shuffled].sort(), [...source].sort());

    assert.deepEqual(fisherYatesShuffle([]), []);
    assert.deepEqual(fisherYatesShuffle(['Solo']), ['Solo']);
  });

  it('calculateWheelTargetAngle and resolveSliceFromAngle align every slice accurately', () => {
    const sliceCount = 6;
    let currentRotation = 0;
    for (let winIdx = 0; winIdx < sliceCount; winIdx++) {
      const target = calculateWheelTargetAngle(currentRotation, winIdx, sliceCount, 5);
      assert.ok(target > currentRotation + 5 * 360);
      assert.equal(resolveSliceFromAngle(target, sliceCount), winIdx);
      currentRotation = target;
    }

    // Cover deltaMod <= 0 adjustment when desiredMod equals currentMod
    const exactMatchAngle = calculateWheelTargetAngle(315, 0, 4, 5);
    assert.equal(exactMatchAngle, 315 + 5 * 360 + 360);
    assert.equal(resolveSliceFromAngle(exactMatchAngle, 4), 0);
    assert.equal(resolveSliceFromAngle(-45, 4), 0);

    assert.throws(() => calculateWheelTargetAngle(0, 0, 0), RangeError);
    assert.throws(() => calculateWheelTargetAngle(0, 4, 4), RangeError);
    assert.throws(() => calculateWheelTargetAngle(0, -1, 4), RangeError);
    assert.throws(() => calculateWheelTargetAngle(0, 0, 4, -1), RangeError);
    assert.throws(() => resolveSliceFromAngle(0, 0), RangeError);
  });

  it('rollDiceValues validates count and sides and returns bounded values', () => {
    assert.deepEqual(rollDiceValues(3, 6, () => 0), [1, 1, 1]);
    assert.deepEqual(rollDiceValues(2, 6, () => 0.9999), [6, 6]);
    const defaultRoll = rollDiceValues(1);
    assert.equal(defaultRoll.length, 1);
    assert.ok(defaultRoll[0] >= 1 && defaultRoll[0] <= 6);

    assert.throws(() => rollDiceValues(0), RangeError);
    assert.throws(() => rollDiceValues(13), RangeError);
    assert.throws(() => rollDiceValues(1, 1), RangeError);
  });

  it('randomIntInRange handles inclusive bounds and invalid inputs', () => {
    assert.equal(randomIntInRange(10, 20, () => 0), 10);
    assert.equal(randomIntInRange(10, 20, () => 0.9999), 20);
    assert.equal(randomIntInRange(7, 7), 7);

    assert.throws(() => randomIntInRange(1.5, 5), RangeError);
    assert.throws(() => randomIntInRange(10, 5), RangeError);
  });

  it('splitIntoTeams distributes items evenly across 2 to 6 teams', () => {
    const items = ['1', '2', '3', '4', '5', '6', '7'];
    const teams = splitIntoTeams(items, 3, () => 0.5);
    assert.equal(teams.length, 3);
    assert.deepEqual(
      teams.map((t) => t.length),
      [3, 2, 2],
    );
    assert.equal(splitIntoTeams(['A', 'B'], 2).length, 2);

    assert.throws(() => splitIntoTeams(items, 1), RangeError);
    assert.throws(() => splitIntoTeams(items, 7), RangeError);
  });

  it('validateOptionInput enforces non-empty, max length, and uniqueness', () => {
    assert.deepEqual(validateOptionInput('   ', []), {
      ok: false,
      error: 'Enter an option before adding.',
    });
    assert.deepEqual(validateOptionInput('a'.repeat(81), []), {
      ok: false,
      error: 'Options must be 80 characters or fewer.',
    });
    assert.deepEqual(validateOptionInput('Ramen', ['ramen']), {
      ok: false,
      error: 'That option is already in your list.',
    });
    assert.deepEqual(validateOptionInput('  Tacos  ', ['Ramen']), {
      ok: true,
      value: 'Tacos',
    });
  });

  it('validateRange validates empty, non-integer, inverted, and huge spans', () => {
    assert.deepEqual(validateRange('', 10), {
      ok: false,
      error: 'Both minimum and maximum values are required.',
    });
    assert.deepEqual(validateRange('1.5', '10'), {
      ok: false,
      error: 'Minimum and maximum must be whole numbers.',
    });
    assert.deepEqual(validateRange('20', '10'), {
      ok: false,
      error: 'Minimum cannot be greater than maximum.',
    });
    assert.deepEqual(validateRange('0', '1000000001'), {
      ok: false,
      error: 'Range span cannot exceed 1,000,000,000.',
    });
    assert.deepEqual(validateRange(' -5 ', ' 25 '), {
      ok: true,
      value: {min: -5, max: 25},
    });
  });

  it('applyElimination removes winner only when enabled and present', () => {
    const items = ['A', 'B', 'C'];
    assert.deepEqual(applyElimination(items, 'B', false), ['A', 'B', 'C']);
    assert.deepEqual(applyElimination(items, 'Z', true), ['A', 'B', 'C']);
    assert.deepEqual(applyElimination(items, 'B', true), ['A', 'C']);
  });

  it('parseBulkOptions splits lines and delimiters while skipping duplicates and oversized entries', () => {
    const res = parseBulkOptions(
      ` , Alpha, beta\n\nALPHA; Gamma\n${'z'.repeat(81)}\nDelta , `,
      ['Beta'],
    );
    assert.deepEqual(res.nextOptions, ['Beta', 'Alpha', 'Gamma', 'Delta']);
    assert.equal(res.addedCount, 3);
    assert.equal(res.skippedCount, 3);
  });

  it('generateLottoNumbers covers PCSO 6/42 through 6/58 with sorted unique numbers', () => {
    assert.deepEqual(
      PCSO_LOTTO_GAMES.map((g) => g.code),
      ['6/42', '6/45', '6/49', '6/55', '6/58'],
    );
    for (const game of PCSO_LOTTO_GAMES) {
      const pick = generateLottoNumbers(game.maxNumber, game.pickCount);
      assert.equal(pick.length, 6);
      assert.equal(new Set(pick).size, 6);
      for (let i = 0; i < pick.length; i++) {
        assert.ok(pick[i] >= 1 && pick[i] <= game.maxNumber);
        if (i > 0) {
          assert.ok(pick[i] > pick[i - 1]);
        }
      }
    }
    assert.deepEqual(generateLottoNumbers(6, 6, () => 0), [1, 2, 3, 4, 5, 6]);
    assert.throws(() => generateLottoNumbers(42, 0), RangeError);
    assert.throws(() => generateLottoNumbers(5, 6), RangeError);
  });

  it('stepHorseProgress advances horses across sprint, stumble, steady, and finished states and ranks them', () => {
    const rolls = [0.95, 0.5, 0.05, 0.5, 0.5, 0.5];
    let idx = 0;
    const next = stepHorseProgress([10, 20, 30, 100], 100, () => rolls[idx++ % rolls.length]);
    assert.ok(next[0] > 12.4);
    assert.ok(next[1] > 20 && next[1] < 21);
    assert.ok(next[2] > 30.9 && next[2] < 33);
    assert.equal(next[3], 100);

    const defaultStep = stepHorseProgress([0, 0]);
    assert.equal(defaultStep.length, 2);

    assert.deepEqual(rankHorseIndices([40, 85, 85, 12]), [1, 2, 0, 3]);
    assert.throws(() => stepHorseProgress([0, 0], 0), RangeError);
  });

  it('calculateBottleTargetAngle and resolveBottleWinnerIndex map 6-9 spins and closest seat', () => {
    let angle = 0;
    for (let i = 0; i < 6; i++) {
      const target = calculateBottleTargetAngle(angle, i, 6, 7);
      assert.ok(target >= angle + 7 * 360);
      assert.equal(resolveBottleWinnerIndex(target, 6), i);
      angle = target;
    }

    const sameSpot = calculateBottleTargetAngle(0, 0, 4, 6);
    assert.equal(sameSpot, 6 * 360 + 360);
    assert.equal(resolveBottleWinnerIndex(350, 4), 0);
    assert.equal(resolveBottleWinnerIndex(-10, 4), 0);

    assert.throws(() => calculateBottleTargetAngle(0, 0, 1), RangeError);
    assert.throws(() => calculateBottleTargetAngle(0, 4, 4), RangeError);
    assert.throws(() => calculateBottleTargetAngle(0, -1, 4), RangeError);
    assert.throws(() => calculateBottleTargetAngle(0, 0, 4, 5), RangeError);
    assert.throws(() => resolveBottleWinnerIndex(0, 1), RangeError);
  });

  it('generateSecretPairs produces valid derangements respecting exclusions and detects impossible sets', () => {
    const tooFew = generateSecretPairs(['Alex', 'Sam']);
    assert.equal(tooFew.ok, false);

    const people = ['Alex', 'Jordan', 'Sam', 'Taylor', 'Casey'];
    const exclusions: [string, string][] = [
      ['Alex', 'Jordan'],
      ['Sam', 'Taylor'],
      ['Ignore', 'Ignore'],
    ];
    const res = generateSecretPairs(people, exclusions);
    assert.equal(res.ok, true);
    if (res.ok) {
      assert.equal(res.pairs.length, people.length);
      const recipients = new Set(res.pairs.map((p) => p.recipient));
      assert.equal(recipients.size, people.length);
      for (const pair of res.pairs) {
        assert.notEqual(pair.giver, pair.recipient);
      }
      const alexPair = res.pairs.find((p) => p.giver === 'Alex');
      assert.notEqual(alexPair?.recipient, 'Jordan');
    }

    // Immediate empty candidate list for Alex
    const blockedAll = generateSecretPairs(
      ['Alex', 'Jordan', 'Sam'],
      [
        ['Alex', 'Jordan'],
        ['Alex', 'Sam'],
      ],
    );
    assert.equal(blockedAll.ok, false);

    // Non-empty candidates individually, but global pairing impossible:
    // 4 people, A-B can't pair, C-D can't pair, plus A can't give to C, B can't give to C -> C has only D, etc.
    // Specifically: A,B,C,D where A,B,C can only pair among themselves or wait:
    // If C excluded from A, B, and only D left for C? No, that's empty if symmetric.
    // For symmetric exclusions impossible graph with >=1 neighbor each:
    // Triangle (A,B,C) + D where D is excluded from A and B -> D only connects to C.
    // Also A-B excluded -> A only connects to C, B only connects to C -> A,B,D all only connect to C!
    const pigeonholeImpossible = generateSecretPairs(
      ['Alex', 'Jordan', 'Sam', 'Taylor'],
      [
        ['Alex', 'Jordan'],
        ['Alex', 'Taylor'],
        ['Jordan', 'Taylor'],
      ],
    );
    assert.equal(pigeonholeImpossible.ok, false);

    // Exhaustive search cap trigger: 9 givers in group A mutually excluded, 8 recipients in group B
    const groupA = Array.from({length: 9}, (_, i) => `A${i}`);
    const groupB = Array.from({length: 8}, (_, i) => `B${i}`);
    const bipartiteExclusions: [string, string][] = [];
    for (let i = 0; i < groupA.length; i++) {
      for (let j = i + 1; j < groupA.length; j++) {
        bipartiteExclusions.push([groupA[i], groupA[j]]);
      }
    }
    const capImpossible = generateSecretPairs([...groupA, ...groupB], bipartiteExclusions);
    assert.equal(capImpossible.ok, false);
  });

  it('color helpers convert HSL to RGB/HEX, compute WCAG contrast, and honor locks and harmonies', () => {
    const sectors = [0, 60, 120, 180, 240, 300];
    for (const h of sectors) {
      const rgb = hslToRgb(h, 100, 50);
      assert.ok(rgb.r >= 0 && rgb.g >= 0 && rgb.b >= 0);
    }
    assert.equal(rgbToHex(0, 255, 16), '#00FF10');
    assert.equal(getContrastTextColor(255, 255, 255), '#000000');
    assert.equal(getContrastTextColor(10, 15, 30), '#FFFFFF');

    const swatch = createSwatchFromHsl(210, 80, 50);
    assert.match(swatch.hex, /^#[0-9A-F]{6}$/);
    assert.ok(swatch.rgb.startsWith('rgb('));
    assert.ok(swatch.hsl.startsWith('hsl('));

    const single = generateColorPalette(1, 'pastel', [], () => 0.5);
    assert.equal(single.length, 1);
    const singleLocked = generateColorPalette(1, 'random', [swatch]);
    assert.deepEqual(singleLocked[0], swatch);

    const modes = ['random', 'complementary', 'analogous', 'triadic', 'pastel'] as const;
    for (const mode of modes) {
      const palette = generateColorPalette(5, mode, [null, swatch]);
      assert.equal(palette.length, 5);
      assert.deepEqual(palette[1], swatch);
    }
  });

  it('formatBottleAngle maps degrees to clock positions and compass directions', () => {
    assert.deepEqual(formatBottleAngle(0), {degrees: 0, clockPosition: 12, compass: 'N'});
    assert.deepEqual(formatBottleAngle(90), {degrees: 90, clockPosition: 3, compass: 'E'});
    assert.deepEqual(formatBottleAngle(-45), {degrees: 315, clockPosition: 11, compass: 'NW'});
    assert.deepEqual(formatBottleAngle(765), {degrees: 45, clockPosition: 2, compass: 'NE'});
  });

  it('generateSpotlightSequence and generateScatteredSpots handle 2..12 players cleanly', () => {
    const twoPlayerSeq = generateSpotlightSequence(2, 1, 6);
    assert.equal(twoPlayerSeq.length, 6);
    assert.equal(twoPlayerSeq[twoPlayerSeq.length - 1], 1);
    for (let i = 1; i < twoPlayerSeq.length; i++) {
      assert.notEqual(twoPlayerSeq[i], twoPlayerSeq[i - 1]);
    }

    const multiSeq = generateSpotlightSequence(5, 3, 20);
    assert.equal(multiSeq.length, 20);
    assert.equal(multiSeq[multiSeq.length - 1], 3);
    for (let i = 1; i < multiSeq.length; i++) {
      assert.notEqual(multiSeq[i], multiSeq[i - 1]);
    }

    assert.throws(() => generateSpotlightSequence(1, 0), RangeError);
    assert.throws(() => generateSpotlightSequence(4, 4), RangeError);
    assert.throws(() => generateSpotlightSequence(4, 0, 1), RangeError);

    const scattered = generateScatteredSpots(5);
    assert.equal(scattered.length, 5);
    for (const pt of scattered) {
      assert.ok(pt.xPct >= 14 && pt.xPct <= 86);
      assert.ok(pt.yPct >= 16 && pt.yPct <= 84);
    }

    // Force identical candidate coordinates across attempts to cover fallback bestMinDist path
    const fixedSpots = generateScatteredSpots(4, () => 0.5);
    assert.equal(fixedSpots.length, 4);
    assert.throws(() => generateScatteredSpots(1), RangeError);
    assert.throws(() => generateScatteredSpots(13), RangeError);
  });
});

