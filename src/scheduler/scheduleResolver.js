/**
 * @fileoverview Schedule resolver — pure function to determine the active schedule.
 * Given a list of schedules and the current time (in minutes since midnight),
 * returns the schedule that should currently be active, or null if none.
 *
 * This module has NO side effects and can be unit-tested independently.
 */

import { toMinutes, currentMinutes } from '../utils/timeUtils.js';

/**
 * Determine the currently active schedule from a list of schedules.
 *
 * Strategy:
 * - Sort schedules by start_time ascending.
 * - Find the last schedule whose start_time <= current time.
 * - Handles overnight wrap-around (e.g., 22:00 → 06:00).
 *
 * @param {Array<{ id: number, start_time: string, end_time?: string, channel_name: string, timezone: string, enabled: number }>} schedules
 * @param {string} [timezoneOverride] - If provided, override each schedule's timezone
 * @returns {{ id: number, start_time: string, channel_name: string } | null}
 */
export function resolveActiveSchedule(schedules, timezoneOverride = null) {
  if (!schedules || schedules.length === 0) return null;

  // Only consider enabled schedules
  const enabled = schedules.filter((s) => s.enabled === 1 || s.enabled === true);
  if (enabled.length === 0) return null;

  // Use the first schedule's timezone (they should all share one channel's timezone)
  const tz = timezoneOverride || enabled[0].timezone;
  const nowMins = currentMinutes(tz);

  // Sort by start_time ascending
  const sorted = [...enabled].sort((a, b) => toMinutes(a.start_time) - toMinutes(b.start_time));

  // Find the last schedule that has started at or before now
  let active = null;
  for (const schedule of sorted) {
    const startMins = toMinutes(schedule.start_time);
    if (startMins <= nowMins) {
      active = schedule;
    }
  }

  // Handle midnight wrap-around:
  // If no schedule was found (current time is before the first one),
  // the last schedule (from previous day) is still active.
  if (!active) {
    active = sorted[sorted.length - 1];
  }

  return active;
}

/**
 * Check if any schedules have changed since the last resolution.
 * This helps prevent redundant rename calls.
 *
 * @param {string} currentChannelName - The Discord channel's current name
 * @param {string} expectedName - The name the active schedule requires
 * @returns {boolean} true if a rename is needed
 */
export function needsRename(currentChannelName, expectedName) {
  return currentChannelName !== expectedName;
}
