/**
 * @fileoverview Time utilities using Luxon.
 * Never use `new Date()` or `Date.now()` outside this module.
 */

import { DateTime } from 'luxon';
import config from '../config/config.js';

/**
 * Get the current DateTime in the given IANA timezone.
 * @param {string} [timezone] - IANA timezone string (defaults to config.defaultTimezone)
 * @returns {DateTime}
 */
export function now(timezone = config.defaultTimezone) {
  return DateTime.now().setZone(timezone);
}

/**
 * Parse a HH:MM time string into { hour, minute }.
 * @param {string} timeStr - e.g. "06:00" or "22:30"
 * @returns {{ hour: number, minute: number }}
 */
export function parseTime(timeStr) {
  const [hour, minute] = timeStr.split(':').map(Number);
  if (isNaN(hour) || isNaN(minute) || hour < 0 || hour > 23 || minute < 0 || minute > 59) {
    throw new Error(`Invalid time format: "${timeStr}". Expected HH:MM (24-hour)`);
  }
  return { hour, minute };
}

/**
 * Validate that a string is a valid HH:MM time.
 * @param {string} timeStr
 * @returns {boolean}
 */
export function isValidTime(timeStr) {
  try {
    parseTime(timeStr);
    return true;
  } catch {
    return false;
  }
}

/**
 * Validate that a string is a valid IANA timezone.
 * @param {string} tz
 * @returns {boolean}
 */
export function isValidTimezone(tz) {
  try {
    const dt = DateTime.now().setZone(tz);
    return dt.isValid;
  } catch {
    return false;
  }
}

/**
 * Convert HH:MM to total minutes since midnight.
 * @param {string} timeStr
 * @returns {number}
 */
export function toMinutes(timeStr) {
  const { hour, minute } = parseTime(timeStr);
  return hour * 60 + minute;
}

/**
 * Get the current time as total minutes since midnight in a given timezone.
 * @param {string} [timezone]
 * @returns {number}
 */
export function currentMinutes(timezone = config.defaultTimezone) {
  const dt = now(timezone);
  return dt.hour * 60 + dt.minute;
}

/**
 * Format a DateTime into a human-readable string.
 * @param {DateTime} dt
 * @returns {string}
 */
export function formatDateTime(dt) {
  return dt.toFormat('yyyy-MM-dd HH:mm:ss ZZZZ');
}

/**
 * Get next scheduler tick time as a formatted string.
 * @param {number} intervalMs
 * @param {string} [timezone]
 * @returns {string}
 */
export function nextTickTime(intervalMs, timezone = config.defaultTimezone) {
  const next = DateTime.now().setZone(timezone).plus({ milliseconds: intervalMs });
  return next.toFormat('HH:mm:ss');
}

/**
 * List of common IANA timezones for select menus (curated list).
 * @returns {Array<{label: string, value: string}>}
 */
export function getTimezoneOptions() {
  return [
    { label: '🇮🇩 Asia/Jakarta (WIB, UTC+7)', value: 'Asia/Jakarta' },
    { label: '🇮🇩 Asia/Makassar (WITA, UTC+8)', value: 'Asia/Makassar' },
    { label: '🇮🇩 Asia/Jayapura (WIT, UTC+9)', value: 'Asia/Jayapura' },
    { label: '🇸🇬 Asia/Singapore (SGT, UTC+8)', value: 'Asia/Singapore' },
    { label: '🇲🇾 Asia/Kuala_Lumpur (MYT, UTC+8)', value: 'Asia/Kuala_Lumpur' },
    { label: '🇵🇭 Asia/Manila (PHT, UTC+8)', value: 'Asia/Manila' },
    { label: '🇹🇭 Asia/Bangkok (ICT, UTC+7)', value: 'Asia/Bangkok' },
    { label: '🇻🇳 Asia/Ho_Chi_Minh (ICT, UTC+7)', value: 'Asia/Ho_Chi_Minh' },
    { label: '🇯🇵 Asia/Tokyo (JST, UTC+9)', value: 'Asia/Tokyo' },
    { label: '🇰🇷 Asia/Seoul (KST, UTC+9)', value: 'Asia/Seoul' },
    { label: '🇨🇳 Asia/Shanghai (CST, UTC+8)', value: 'Asia/Shanghai' },
    { label: '🇮🇳 Asia/Kolkata (IST, UTC+5:30)', value: 'Asia/Kolkata' },
    { label: '🇦🇪 Asia/Dubai (GST, UTC+4)', value: 'Asia/Dubai' },
    { label: '🇬🇧 Europe/London (GMT/BST)', value: 'Europe/London' },
    { label: '🇩🇪 Europe/Berlin (CET/CEST)', value: 'Europe/Berlin' },
    { label: '🇺🇸 America/New_York (EST/EDT)', value: 'America/New_York' },
    { label: '🇺🇸 America/Chicago (CST/CDT)', value: 'America/Chicago' },
    { label: '🇺🇸 America/Los_Angeles (PST/PDT)', value: 'America/Los_Angeles' },
    { label: '🌐 UTC', value: 'UTC' },
    { label: '🇧🇷 America/Sao_Paulo (BRT/BRST)', value: 'America/Sao_Paulo' },
    { label: '🇦🇺 Australia/Sydney (AEST/AEDT)', value: 'Australia/Sydney' },
  ];
}
