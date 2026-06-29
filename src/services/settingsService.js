/**
 * @fileoverview Settings service — business logic for global bot settings per guild.
 * Uses settingsRepository as the data layer.
 */

import { getSetting, setSetting } from '../repositories/settingsRepository.js';
import config from '../config/config.js';
import { isValidTimezone } from '../utils/timeUtils.js';

// ─── Setting Keys ──────────────────────────────────────────────────────────────
export const SETTING_KEYS = {
  SCHEDULER_ENABLED: 'scheduler_enabled',
  DEFAULT_TIMEZONE: 'default_timezone',
};

/**
 * Check if the global scheduler is enabled for a guild.
 * Defaults to true if not set.
 * @param {string} guildId
 * @returns {boolean}
 */
export function isSchedulerEnabled(guildId) {
  const val = getSetting(guildId, SETTING_KEYS.SCHEDULER_ENABLED, 'true');
  return val === 'true';
}

/**
 * Enable or disable the global scheduler for a guild.
 * @param {string} guildId
 * @param {boolean} enabled
 */
export function setSchedulerEnabled(guildId, enabled) {
  setSetting(guildId, SETTING_KEYS.SCHEDULER_ENABLED, enabled ? 'true' : 'false');
}

/**
 * Get the default timezone for a guild.
 * @param {string} guildId
 * @returns {string} IANA timezone string
 */
export function getDefaultTimezone(guildId) {
  return getSetting(guildId, SETTING_KEYS.DEFAULT_TIMEZONE, config.defaultTimezone);
}

/**
 * Set the default timezone for a guild.
 * @param {string} guildId
 * @param {string} timezone
 * @throws {Error} if the timezone is invalid
 */
export function setDefaultTimezone(guildId, timezone) {
  if (!isValidTimezone(timezone)) {
    throw new Error(`Invalid timezone: "${timezone}"`);
  }
  setSetting(guildId, SETTING_KEYS.DEFAULT_TIMEZONE, timezone);
}
