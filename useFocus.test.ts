import { test } from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { create, act } from 'react-test-renderer';
import { useFocus } from './src/hooks/useFocus.ts';
import { computePeriodStart } from './src/utils/timerUtils.ts';

Reflect.set(globalThis, 'IS_REACT_ACT_ENVIRONMENT', true);

interface FocusApi {
  committed: number;
  liveSeconds: number;
  history: { periodStart: number; seconds: number }[];
  startSession: () => void;
  commitElapsed: () => void;
  resetFocus: () => void;
}

function makeStorage() {
  const m = new Map<string, string>();
  return {
    getItem: (k: string) => (m.has(k) ? m.get(k)! : null),
    setItem: (k: string, v: string) => {
      m.set(k, String(v));
    },
    removeItem: (k: string) => {
      m.delete(k);
    },
    clear: () => m.clear(),
  };
}

const realNow = Date.now;
let nowMs = 0;

test('commitElapsed accumulates and resetFocus clears the current period', async () => {
  globalThis.localStorage = makeStorage() as unknown as Storage;
  nowMs = new Date(2026, 0, 15, 12, 0, 0).getTime();
  Date.now = () => nowMs;

  let api: FocusApi;
  let renderer: ReturnType<typeof create>;
  function Harness() {
    const f = useFocus(0, 24);
    api = {
      committed: f.committed,
      liveSeconds: f.liveSeconds,
      history: f.history,
      startSession: f.startSession,
      commitElapsed: f.commitElapsed,
      resetFocus: f.resetFocus,
    };
    return null;
  }

  await act(() => {
    renderer = create(React.createElement(Harness));
  });

  await act(() => {
    api.startSession();
  });
  nowMs += 20000; // 20s of session elapsed
  await act(() => {
    api.commitElapsed();
  });

  assert.equal(api.committed, 20);
  assert.equal(api.liveSeconds, 20);

  await act(() => {
    api.resetFocus();
  });
  assert.equal(api.committed, 0);

  Date.now = realNow;
  await act(() => renderer.unmount());
});

test('rollover splits an active session at the period boundary', async () => {
  globalThis.localStorage = makeStorage() as unknown as Storage;
  const dayStart = 0;
  const interval = 24;
  const t0 = new Date(2026, 0, 15, 23, 59, 30).getTime();
  const t1 = new Date(2026, 0, 16, 0, 0, 45).getTime();
  nowMs = t0;
  Date.now = () => nowMs;

  let api: FocusApi;
  let renderer: ReturnType<typeof create>;
  function Harness() {
    const f = useFocus(dayStart, interval);
    api = {
      committed: f.committed,
      liveSeconds: f.liveSeconds,
      history: f.history,
      startSession: f.startSession,
      commitElapsed: f.commitElapsed,
      resetFocus: f.resetFocus,
    };
    return null;
  }

  await act(() => {
    renderer = create(React.createElement(Harness));
  });
  await act(() => {
    api.startSession();
  });

  // Advance past midnight (the 24h boundary) and re-render so rollover runs.
  nowMs = t1;
  await act(() => {
    renderer.update(React.createElement(Harness));
  });

  // 30s before the boundary was archived; the session resumes from midnight.
  assert.equal(api.history.length, 1);
  assert.equal(api.history[0].seconds, 30);
  assert.equal(api.history[0].periodStart, computePeriodStart(t0, dayStart, interval));
  assert.equal(api.committed, 0);
  // 45s after the boundary should now be the live (uncommitted) total.
  assert.equal(api.liveSeconds, 45);

  Date.now = realNow;
  await act(() => renderer.unmount());
});

test('changing the interval re-anchors without clearing progress', async () => {
  globalThis.localStorage = makeStorage() as unknown as Storage;
  const dayStart = 0;
  const interval = 24;
  nowMs = new Date(2026, 0, 15, 12, 0, 0).getTime();
  Date.now = () => nowMs;

  let api: FocusApi;
  let renderer: ReturnType<typeof create>;
  function Harness(props: { interval?: number }) {
    const f = useFocus(dayStart, props.interval ?? interval);
    api = {
      committed: f.committed,
      liveSeconds: f.liveSeconds,
      history: f.history,
      startSession: f.startSession,
      commitElapsed: f.commitElapsed,
      resetFocus: f.resetFocus,
    };
    return null;
  }

  await act(() => {
    renderer = create(React.createElement(Harness, { interval }));
  });
  await act(() => {
    api.startSession();
  });
  nowMs += 30000;
  await act(() => {
    api.commitElapsed();
  });
  assert.equal(api.committed, 30);

  // Switch to 48h: progress must be preserved, only the boundary re-anchors.
  await act(() => {
    renderer.update(React.createElement(Harness, { interval: 48 }));
  });
  assert.equal(api.committed, 30);
  assert.equal(api.history.length, 0);

  Date.now = realNow;
  await act(() => renderer.unmount());
});
