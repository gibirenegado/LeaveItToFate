import {describe, it} from 'node:test';
import assert from 'node:assert/strict';
import {SoundEngine, type AudioContextLike} from '../sound.ts';

function createMockAudioContext(options?: {
  suspended?: boolean;
  throwOnOscillator?: boolean;
}) {
  let oscCount = 0;
  let resumed = false;
  const ctx: AudioContextLike = {
    currentTime: 10,
    state: options?.suspended ? 'suspended' : 'running',
    destination: {},
    resume: async () => {
      resumed = true;
    },
    createOscillator: () => {
      if (options?.throwOnOscillator) {
        throw new Error('Audio blocked');
      }
      oscCount += 1;
      return {
        type: 'sine',
        frequency: {setValueAtTime: () => {}},
        connect: () => {},
        start: () => {},
        stop: () => {},
      };
    },
    createGain: () => ({
      gain: {
        setValueAtTime: () => {},
        exponentialRampToValueAtTime: () => {},
      },
      connect: () => {},
    }),
  };
  return {
    ctx,
    getOscCount: () => oscCount,
    wasResumed: () => resumed,
  };
}

describe('SoundEngine', () => {
  it('respects mute state and handles missing or throwing AudioContext', () => {
    const defaultEngine = new SoundEngine();
    assert.equal(defaultEngine.isMuted(), false);
    defaultEngine.playTick();

    const nullEngine = new SoundEngine(false, () => null);
    nullEngine.playTick();
    nullEngine.playFlip();
    nullEngine.playRoll();
    nullEngine.playWin();

    const mock = createMockAudioContext({suspended: true});
    const engine = new SoundEngine(true, () => mock.ctx);
    assert.equal(engine.isMuted(), true);
    engine.playTick();
    assert.equal(mock.getOscCount(), 0);

    engine.setMuted(false);
    assert.equal(engine.isMuted(), false);
    engine.playTick();
    assert.equal(mock.wasResumed(), true);
    assert.equal(mock.getOscCount(), 1);

    engine.playFlip();
    assert.equal(mock.getOscCount(), 3);

    engine.playRoll();
    assert.equal(mock.getOscCount(), 5);

    engine.playWin();
    assert.equal(mock.getOscCount(), 8);

    engine.playGallop();
    assert.equal(mock.getOscCount(), 10);

    engine.playChime();
    assert.equal(mock.getOscCount(), 12);

    const failingMock = createMockAudioContext({throwOnOscillator: true});
    const failingEngine = new SoundEngine(false, () => failingMock.ctx);
    assert.doesNotThrow(() => failingEngine.playWin());

    const originalWindow = (globalThis as Record<string, unknown>).window;
    try {
      (globalThis as Record<string, unknown>).window = {};
      new SoundEngine().playTick();

      (globalThis as Record<string, unknown>).window = {
        AudioContext: class {
          currentTime = 0;
          state = 'suspended';
          destination = {};
          resume = async () => {
            throw new Error('Autoplay policy');
          };
          createOscillator = () => createMockAudioContext().ctx.createOscillator();
          createGain = () => createMockAudioContext().ctx.createGain();
        },
      };
      new SoundEngine().playTick();

      (globalThis as Record<string, unknown>).window = {
        webkitAudioContext: class {
          constructor() {
            throw new Error('Blocked');
          }
        },
      };
      new SoundEngine().playTick();
    } finally {
      if (originalWindow === undefined) {
        delete (globalThis as Record<string, unknown>).window;
      } else {
        (globalThis as Record<string, unknown>).window = originalWindow;
      }
    }
  });
});
