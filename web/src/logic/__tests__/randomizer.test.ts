import {describe, it} from 'node:test';
import assert from 'node:assert/strict';
import {
  PRESETS,
  SLICE_PALETTE,
  applyElimination,
  calculateWheelTargetAngle,
  fisherYatesShuffle,
  parseBulkOptions,
  pickRandomIndex,
  randomIntInRange,
  resolveSliceFromAngle,
  rollDiceValues,
  splitIntoTeams,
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
});
