/**
 * @fileoverview Channel repository — all DB operations for managed channels.
 * This is the only layer that writes to/reads from the channels table.
 */

import { getDb } from '../database/db.js';

/**
 * Add a channel to bot management.
 * @param {string} guildId
 * @param {string} channelId
 * @returns {{ id: number, guild_id: string, channel_id: string, enabled: number }}
 */
export function addChannel(guildId, channelId) {
  const db = getDb();
  const stmt = db.prepare(`
    INSERT INTO channels (guild_id, channel_id, enabled)
    VALUES (?, ?, 1)
    ON CONFLICT(channel_id) DO UPDATE SET
      enabled = 1,
      updated_at = datetime('now')
  `);
  stmt.run(guildId, channelId);
  return getChannel(channelId);
}

/**
 * Remove a channel from bot management (cascades to schedules).
 * @param {string} channelId
 * @returns {boolean} true if a row was deleted
 */
export function removeChannel(channelId) {
  const db = getDb();
  const result = db.prepare('DELETE FROM channels WHERE channel_id = ?').run(channelId);
  return result.changes > 0;
}

/**
 * Get a single managed channel by its Discord channel ID.
 * @param {string} channelId
 * @returns {{ id: number, guild_id: string, channel_id: string, enabled: number, created_at: string, updated_at: string } | null}
 */
export function getChannel(channelId) {
  const db = getDb();
  return db.prepare('SELECT * FROM channels WHERE channel_id = ?').get(channelId) ?? null;
}

/**
 * Get all managed channels for a guild.
 * @param {string} guildId
 * @returns {Array<object>}
 */
export function getAllChannels(guildId) {
  const db = getDb();
  return db.prepare('SELECT * FROM channels WHERE guild_id = ? ORDER BY created_at ASC').all(guildId);
}

/**
 * Get all globally enabled channels across all guilds.
 * @returns {Array<object>}
 */
export function getAllEnabledChannels() {
  const db = getDb();
  return db.prepare('SELECT * FROM channels WHERE enabled = 1').all();
}

/**
 * Enable or disable a channel's automation.
 * @param {string} channelId
 * @param {boolean} enabled
 * @returns {boolean} true if updated
 */
export function setChannelEnabled(channelId, enabled) {
  const db = getDb();
  const result = db.prepare(`
    UPDATE channels SET enabled = ?, updated_at = datetime('now') WHERE channel_id = ?
  `).run(enabled ? 1 : 0, channelId);
  return result.changes > 0;
}
