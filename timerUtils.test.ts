import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getTodayKey, FOCUS_KEY, formatFocusTime, timeStringToHour, offsetHour, parseDayStart, parseTaskMinutes, formatHourLabel } from './src/utils/timerUtils.ts';

test('getTodayKey uses the local calendar day', () => {
  const local = new Date(2026, 0, 15, 0, 30, 0);
  assert.equal(getTodayKey(local), '2026-01-15');
  assert.equal(FOCUS_KEY(local), 'focusTime-2026-01-15');
});

test('formatFocusTime formats seconds into h/m', () => {
  assert.equal(formatFocusTime(0), '0m');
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

test('formatHourLabel renders 12-hour labels', () => {
  assert.equal(formatHourLabel(0), '12 AM');
  assert.equal(formatHourLabel(6), '6 AM');
  assert.equal(formatHourLabel(12), '12 PM');
  assert.equal(formatHourLabel(18), '6 PM');
  assert.equal(formatHourLabel(24), '12 AM');
});
