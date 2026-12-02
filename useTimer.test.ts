import { test } from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { create, act } from 'react-test-renderer';
import { useTimer } from './src/hooks/useTimer.ts';
import { MAX_SECONDS } from './src/utils/timerUtils.ts';

Reflect.set(globalThis, 'IS_REACT_ACT_ENVIRONMENT', true);

interface TimerApi {
  timeRemaining: number;
  isRunning: boolean;
  pause: () => number;
  addMinute: () => number;
  subtractMinute: () => number;
  reset: (dur: number) => number;
}

function mountTimer(initialDuration: number) {
  let api: TimerApi;
  let renderer: ReturnType<typeof create>;
  function Harness() {
    const t = useTimer(initialDuration, 0, () => {});
    api = {
      timeRemaining: t.timeRemaining,
      isRunning: t.isRunning,
      pause: t.pause,
      addMinute: t.addMinute,
      subtractMinute: t.subtractMinute,
      reset: t.reset,
    };
    return null;
  }
  act(() => {
    renderer = create(React.createElement(Harness));
  });
  return {
    get api() {
      return api;
    },
    unmount() {
      act(() => renderer.unmount());
    },
  };
}

test('pause returns the mirrored remaining time', async () => {
  const t = mountTimer(300);
  let v = 0;
  await act(() => {
    v = t.api.pause();
  });
  assert.equal(v, 300);
  assert.equal(t.api.timeRemaining, 300);
  t.unmount();
});

test('addMinute clamps at MAX_SECONDS', async () => {
  const t = mountTimer(MAX_SECONDS - 30);
  let v = 0;
  await act(() => {
    v = t.api.addMinute();
  });
  assert.equal(v, MAX_SECONDS);
  t.unmount();
});

test('subtractMinute floors at zero', async () => {
  const t = mountTimer(30);
  let v = 0;
  await act(() => {
    v = t.api.subtractMinute();
  });
  assert.equal(v, 0);
  t.unmount();
});

test('reset returns the clamped duration', async () => {
  const t = mountTimer(300);
  let a = 0;
  let b = 0;
  await act(() => {
    a = t.api.reset(999999);
  });
  assert.equal(a, MAX_SECONDS);
  await act(() => {
    b = t.api.reset(300);
  });
  assert.equal(b, 300);
  t.unmount();
});
