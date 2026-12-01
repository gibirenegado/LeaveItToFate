import {describe, it} from 'node:test';
import assert from 'node:assert/strict';
import {
  MODE_LABELS,
  createHistoryEntry,
  formatHistoryTime,
  prependHistoryEntry,
} from '../history.ts';

describe('history helpers', () => {
  it('exposes mode labels and creates entries with optional detail', () => {
    assert.equal(MODE_LABELS.wheel, 'Spin the Wheel');
    assert.equal(MODE_LABELS.dice, 'Dice Roller');
    assert.equal(MODE_LABELS.range, 'Number Range');
    assert.equal(MODE_LABELS.lotto, 'PCSO Lotto');
    assert.equal(MODE_LABELS.horse, 'Horse Race');
    assert.equal(MODE_LABELS.bottle, 'Spin the Bottle');
    assert.equal(MODE_LABELS.pairer, 'Secret Pairer');
    assert.equal(MODE_LABELS.color, 'Color Picker');
    assert.equal(MODE_LABELS.fingers, 'Finger Chooser');
    const plain = createHistoryEntry('coin', ' Heads ', undefined, 1000, 'id-1');
    assert.deepEqual(plain, {
      id: 'id-1',
      mode: 'coin',
      result: 'Heads',
      timestamp: 1000,
    });

    const withDetail = createHistoryEntry('dice', '9', '2 dice', 2000, 'id-2');
    assert.deepEqual(withDetail, {
      id: 'id-2',
      mode: 'dice',
      result: '9',
      detail: '2 dice',
      timestamp: 2000,
    });

    const autoEntry = createHistoryEntry('hat', 'Ramen');
    assert.equal(autoEntry.result, 'Ramen');
    assert.ok(autoEntry.id.length > 0);

    assert.throws(() => createHistoryEntry('wheel', '   '), /cannot be empty/);
  });

  it('prependHistoryEntry caps history length and rejects invalid cap', () => {
    const first = createHistoryEntry('wheel', 'A', undefined, 100, '1');
    const second = createHistoryEntry('wheel', 'B', undefined, 200, '2');
    const third = createHistoryEntry('wheel', 'C', undefined, 300, '3');

    const combined = prependHistoryEntry([second, first], third, 2);
    assert.deepEqual(combined.map((e) => e.id), ['3', '2']);
    assert.equal(prependHistoryEntry([], first).length, 1);

    assert.throws(() => prependHistoryEntry([], first, 0), RangeError);
  });

  it('formatHistoryTime formats seconds, minutes, hours, and older dates', () => {
    const base = new Date('2026-11-29T12:00:00Z').getTime();
    assert.equal(formatHistoryTime(base - 15_000, base), 'Just now');
    assert.equal(formatHistoryTime(base - 5 * 60_000, base), '5m ago');
    assert.equal(formatHistoryTime(base - 3 * 3600_000, base), '3h ago');
    const older = formatHistoryTime(base - 48 * 3600_000, base);
    assert.ok(older.includes('Nov'));
    assert.equal(typeof formatHistoryTime(Date.now()), 'string');
  });
});
