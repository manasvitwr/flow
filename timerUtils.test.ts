import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getTodayKey, FOCUS_KEY, formatFocusTime, timeStringToHour, offsetHour, parseDayStart, parseTaskMinutes, formatHourLabel, computePeriodStart, parseResetInterval, parseGoalSeconds, DEFAULT_GOAL_SECONDS, MAX_SECONDS, clampDuration, clampAddMinute, clampSubtractMinute, splitSessionAtBoundary } from './src/utils/timerUtils.ts';

test('getTodayKey uses the local calendar day', () => {
  const local = new Date(2026, 0, 15, 0, 30, 0);
  assert.equal(getTodayKey(local), '2026-01-15');
  assert.equal(FOCUS_KEY(local), 'focusTime-2026-01-15');
});

test('formatFocusTime formats seconds into h/m/s', () => {
  assert.equal(formatFocusTime(0), '0s');
  assert.equal(formatFocusTime(20), '20s');
  assert.equal(formatFocusTime(60), '1m');
  assert.equal(formatFocusTime(90), '1m');
  assert.equal(formatFocusTime(3600), '1h 0m');
  assert.equal(formatFocusTime(3660), '1h 1m');
  assert.equal(formatFocusTime(2700), '45m');
});

test('timeStringToHour parses valid HH:MM into decimal hours', () => {
  assert.equal(timeStringToHour('06:30'), 6.5);
  assert.equal(timeStringToHour('00:00'), 0);
  assert.equal(timeStringToHour('23:59'), 23 + 59 / 60);
  assert.equal(timeStringToHour('12:00'), 12);
});

test('timeStringToHour rejects invalid input', () => {
  assert.equal(timeStringToHour('25:00'), null);
  assert.equal(timeStringToHour('12:60'), null);
  assert.equal(timeStringToHour('12'), null);
  assert.equal(timeStringToHour('abc'), null);
  assert.equal(timeStringToHour(''), null);
  assert.equal(timeStringToHour('12:xx'), null);
  assert.equal(timeStringToHour('24:30'), null);
  assert.equal(timeStringToHour('24:01'), null);
  assert.equal(timeStringToHour('12:'), null);
  assert.equal(timeStringToHour(':30'), null);
  assert.equal(timeStringToHour('24:00'), 24);
});

test('parseTaskMinutes validates and clamps task minutes', () => {
  assert.equal(parseTaskMinutes(''), null);
  assert.equal(parseTaskMinutes('abc'), null);
  assert.equal(parseTaskMinutes('0'), null);
  assert.equal(parseTaskMinutes('-5'), null);
  assert.equal(parseTaskMinutes('200'), 59);
  assert.equal(parseTaskMinutes('45'), 45);
});

test('offsetHour maps an hour relative to a day start', () => {
  assert.equal(offsetHour(0, 0), 0);
  assert.equal(offsetHour(6, 6), 0);
  assert.equal(offsetHour(0, 6), 18);
  assert.equal(offsetHour(23, 22), 1);
  assert.equal(offsetHour(18.5, 6), 12.5);
  // 24:00 wraps to the same position as midnight.
  assert.equal(offsetHour(24, 0), 0);
  assert.equal(offsetHour(24, 6), 18);
  assert.equal(offsetHour(24, 6), offsetHour(0, 6));
});

test('parseDayStart validates and clamps persisted values', () => {
  assert.equal(parseDayStart(null), 0);
  assert.equal(parseDayStart(undefined), 0);
  assert.equal(parseDayStart('6'), 6);
  assert.equal(parseDayStart('23'), 23);
  assert.equal(parseDayStart('25'), 23);
  assert.equal(parseDayStart('-1'), 0);
  assert.equal(parseDayStart('abc'), 0);
  assert.equal(parseDayStart('6.9'), 6);
});

test('computePeriodStart anchors 24h periods to local start-of-day', () => {
  const day0 = new Date(2026, 0, 15, 0, 0, 0).getTime();
  assert.equal(computePeriodStart(new Date(2026, 0, 15, 12, 0, 0).getTime(), 0, 24), day0);
  assert.equal(computePeriodStart(new Date(2026, 0, 15, 23, 59, 0).getTime(), 0, 24), day0);
  // Before today's start-of-day, the period belongs to yesterday.
  assert.equal(computePeriodStart(new Date(2026, 0, 15, 6, 0, 0).getTime(), 12, 24), new Date(2026, 0, 14, 12, 0, 0).getTime());
});

test('computePeriodStart spans two days for a 48h period', () => {
  const p = computePeriodStart(new Date(2026, 0, 15, 12, 0, 0).getTime(), 0, 48);
  const day0 = new Date(2026, 0, 15, 0, 0, 0).getTime();
  // The boundary is aligned to either today or yesterday (even-day anchor).
  assert.ok(p === day0 || p === day0 - 86400000);
  // One day later still belongs to the same 2-day period.
  assert.equal(computePeriodStart(p + 86400000, 0, 48), p);
  // Two days later a new period begins.
  assert.equal(computePeriodStart(p + 86400000 * 2, 0, 48), p + 86400000 * 2);
});

test('parseResetInterval defaults invalid values to 24', () => {
  assert.equal(parseResetInterval(null), 24);
  assert.equal(parseResetInterval('48'), 48);
  assert.equal(parseResetInterval('abc'), 24);
  assert.equal(parseResetInterval('24'), 24);
});

test('clampDuration clamps configured durations to the timer cap', () => {
  assert.equal(clampDuration(999999), MAX_SECONDS);
  assert.equal(clampDuration(300), 300);
  assert.equal(clampDuration(MAX_SECONDS), MAX_SECONDS);
});

test('clampAddMinute and clampSubtractMinute clamp and floor', () => {
  assert.equal(clampAddMinute(MAX_SECONDS - 30), MAX_SECONDS);
  assert.equal(clampAddMinute(MAX_SECONDS), MAX_SECONDS);
  assert.equal(clampAddMinute(100), 160);
  assert.equal(clampSubtractMinute(30), 0);
  assert.equal(clampSubtractMinute(0), 0);
  assert.equal(clampSubtractMinute(120), 60);
});

test('splitSessionAtBoundary splits elapsed across a period boundary', () => {
  assert.deepEqual(splitSessionAtBoundary(100, null, 2000), { archivedSeconds: 100, newSessionStart: null });
  assert.deepEqual(splitSessionAtBoundary(100, 10000, 16000), { archivedSeconds: 106, newSessionStart: 16000 });
  assert.deepEqual(splitSessionAtBoundary(0, 16000, 16000), { archivedSeconds: 0, newSessionStart: 16000 });
});

test('parseGoalSeconds validates and defaults the daily goal', () => {
  assert.equal(parseGoalSeconds(null), DEFAULT_GOAL_SECONDS);
  assert.equal(parseGoalSeconds('7200'), 7200);
  assert.equal(parseGoalSeconds('abc'), DEFAULT_GOAL_SECONDS);
  assert.equal(parseGoalSeconds('-5'), DEFAULT_GOAL_SECONDS);
});

test('formatHourLabel renders 12-hour labels', () => {
  assert.equal(formatHourLabel(0), '12 AM');
  assert.equal(formatHourLabel(6), '6 AM');
  assert.equal(formatHourLabel(12), '12 PM');
  assert.equal(formatHourLabel(18), '6 PM');
  assert.equal(formatHourLabel(24), '12 AM');
});
