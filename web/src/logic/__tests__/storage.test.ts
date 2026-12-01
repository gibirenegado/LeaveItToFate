import {describe, it} from 'node:test';
import assert from 'node:assert/strict';
import {
  STORAGE_KEY,
  clearPersistedState,
  getDefaultState,
  getDefaultToolOptions,
  loadPersistedState,
  resolveListToolId,
  savePersistedState,
  type StorageAdapter,
} from '../storage.ts';

function createMemoryStorage(): StorageAdapter {
  const map = new Map<string, string>();
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      map.set(key, value);
    },
    removeItem: (key) => {
      map.delete(key);
    },
  };
}

describe('storage persistence', () => {
  it('maps modes to their backing list pool via resolveListToolId', () => {
    assert.equal(resolveListToolId('horse'), 'shared');
    assert.equal(resolveListToolId('pairer'), 'shared');
    assert.equal(resolveListToolId('bottle'), null);
    assert.equal(resolveListToolId('fingers'), null);
    assert.equal(resolveListToolId('wheel'), 'wheel');
    assert.equal(resolveListToolId('hat'), 'hat');
    assert.equal(resolveListToolId('cards'), 'cards');
    assert.equal(resolveListToolId('teams'), 'teams');
    assert.equal(resolveListToolId('coin'), null);
    assert.equal(resolveListToolId('color'), null);
  });

  it('returns default state when storage is null or missing and reads window.localStorage when present', () => {
    assert.deepEqual(loadPersistedState(null), getDefaultState());
    assert.deepEqual(loadPersistedState(undefined), getDefaultState());
    assert.equal(savePersistedState(getDefaultState(), null), false);
    assert.equal(clearPersistedState(null), false);

    const mem = createMemoryStorage();
    const originalWindow = (globalThis as Record<string, unknown>).window;
    try {
      (globalThis as Record<string, unknown>).window = {localStorage: mem};
      assert.equal(savePersistedState(getDefaultState()), true);
      assert.deepEqual(loadPersistedState(), getDefaultState());
    } finally {
      if (originalWindow === undefined) {
        delete (globalThis as Record<string, unknown>).window;
      } else {
        (globalThis as Record<string, unknown>).window = originalWindow;
      }
    }
  });

  it('saves, loads, sanitizes, and clears per-tool state cleanly', () => {
    const memory = createMemoryStorage();
    assert.deepEqual(loadPersistedState(memory), getDefaultState());

    const defaults = getDefaultToolOptions();
    const customState = {
      toolOptions: {
        ...defaults,
        wheel: {options: ['Alpha', 'Beta'], eliminationMode: true},
        shared: {options: ['A', 'B', 'C'], eliminationMode: true},
      },
      exclusions: [['A', 'B']] as [string, string][],
      muted: true,
      theme: 'light' as const,
      history: [
        {id: '1', mode: 'wheel' as const, result: 'Alpha', detail: 'Wheel', timestamp: 1234},
      ],
    };

    assert.equal(savePersistedState(customState, memory), true);
    assert.deepEqual(loadPersistedState(memory), customState);

    assert.equal(clearPersistedState(memory), true);
    assert.deepEqual(loadPersistedState(memory), getDefaultState());
  });

  it('recovers gracefully from malformed JSON, invalid shapes, and storage exceptions', () => {
    const memory = createMemoryStorage();

    memory.setItem(STORAGE_KEY, 'not-valid-json');
    assert.deepEqual(loadPersistedState(memory), getDefaultState());

    memory.setItem(STORAGE_KEY, 'null');
    assert.deepEqual(loadPersistedState(memory), getDefaultState());

    memory.setItem(
      STORAGE_KEY,
      JSON.stringify({
        toolOptions: {
          wheel: {
            options: ['  Valid  ', '', 123, 'x'.repeat(90)],
            eliminationMode: 'invalid',
          },
          hat: 'bad-entry',
          cards: {options: 'not-array', eliminationMode: true},
        },
        exclusions: [
          [' Alex ', ' Sam '],
          ['Same', 'same'],
          ['OnlyOne'],
          [123, 'Bob'],
          'bad',
        ],
        muted: 'invalid',
        theme: 'invalid',
        history: [
          null,
          {id: 'ok', mode: 'coin', result: 'Heads', timestamp: 100},
          {id: 'bad-mode', mode: 'unknown', result: 'X', timestamp: 200},
        ],
      }),
    );

    const defaults = getDefaultToolOptions();
    const recovered = loadPersistedState(memory);
    assert.deepEqual(recovered.toolOptions.wheel, {
      options: ['Valid'],
      eliminationMode: false,
    });
    assert.deepEqual(recovered.toolOptions.hat, defaults.hat);
    assert.deepEqual(recovered.toolOptions.cards, {
      options: defaults.cards.options,
      eliminationMode: true,
    });
    assert.deepEqual(recovered.exclusions, [['Alex', 'Sam']]);
    assert.equal(recovered.muted, false);
    assert.equal(recovered.theme, 'dark');
    assert.deepEqual(recovered.history, [
      {id: 'ok', mode: 'coin', result: 'Heads', timestamp: 100},
    ]);

    memory.setItem(
      STORAGE_KEY,
      JSON.stringify({toolOptions: 'not-object', exclusions: 'not-array', history: 'not-array'}),
    );
    const fallbackTools = loadPersistedState(memory);
    assert.deepEqual(fallbackTools.toolOptions, defaults);
    assert.deepEqual(fallbackTools.exclusions, []);
    assert.deepEqual(fallbackTools.history, []);

    const throwingStorage: StorageAdapter = {
      getItem: () => {
        throw new Error('Quota');
      },
      setItem: () => {
        throw new Error('Quota');
      },
      removeItem: () => {
        throw new Error('Quota');
      },
    };
    assert.deepEqual(loadPersistedState(throwingStorage), getDefaultState());
    assert.equal(savePersistedState(getDefaultState(), throwingStorage), false);
    assert.equal(clearPersistedState(throwingStorage), false);
  });
});
