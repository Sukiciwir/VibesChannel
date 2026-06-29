/**
 * @fileoverview Settings repository — global key-value store per guild.
 */

import { getDb } from '../database/db.js';

/**
 * Get a setting value for a guild.
 * @param {string} guildId
 * @param {string} key
 * @param {string} [defaultValue]
 * @returns {string | undefined}
 */
export function getSetting(guildId, key, defaultValue = undefined) {
  const db = getDb();
  const row = db.prepare('SELECT value FROM settings WHERE guild_id = ? AND key = ?').get(guildId, key);
  return row?.value ?? defaultValue;
}

/**
 * Set a setting value for a guild (upsert).
 * @param {string} guildId
 * @param {string} key
 * @param {string} value
 */
export function setSetting(guildId, key, value) {
  const db = getDb();
  db.prepare(`
    INSERT INTO settings (guild_id, key, value)
    VALUES (?, ?, ?)
    ON CONFLICT(guild_id, key) DO UPDATE SET value = excluded.value
  `).run(guildId, key, String(value));
}

/**
 * Delete a setting.
 * @param {string} guildId
 * @param {string} key
 * @returns {boolean}
 */
export function deleteSetting(guildId, key) {
  const db = getDb();
  const result = db.prepare('DELETE FROM settings WHERE guild_id = ? AND key = ?').run(guildId, key);
  return result.changes > 0;
}

/**
 * Get all settings for a guild as a plain object.
 * @param {string} guildId
 * @returns {Record<string, string>}
 */
export function getAllSettings(guildId) {
  const db = getDb();
  const rows = db.prepare('SELECT key, value FROM settings WHERE guild_id = ?').all(guildId);
  return Object.fromEntries(rows.map((r) => [r.key, r.value]));
}
