/**
 * @fileoverview Log repository — rename operation audit log.
 */

import { getDb } from '../database/db.js';

/** @typedef {'SUCCESS'|'SKIPPED'|'ERROR'|'RATE_LIMITED'} LogStatus */

/**
 * Record a rename operation in the audit log.
 * @param {{ guild_id: string, channel_id: string, old_name?: string, new_name: string, schedule_id?: number, status: LogStatus, message?: string }} entry
 */
export function addLog(entry) {
  const db = getDb();
  db.prepare(`
    INSERT INTO rename_logs (guild_id, channel_id, old_name, new_name, schedule_id, status, message)
    VALUES (@guild_id, @channel_id, @old_name, @new_name, @schedule_id, @status, @message)
  `).run({
    guild_id: entry.guild_id,
    channel_id: entry.channel_id,
    old_name: entry.old_name ?? null,
    new_name: entry.new_name,
    schedule_id: entry.schedule_id ?? null,
    status: entry.status,
    message: entry.message ?? null,
  });
}

/**
 * Get the most recent log entries for a guild.
 * @param {string} guildId
 * @param {number} [limit=50]
 * @returns {Array<object>}
 */
export function getRecentLogs(guildId, limit = 50) {
  const db = getDb();
  return db.prepare(`
    SELECT * FROM rename_logs
    WHERE guild_id = ?
    ORDER BY executed_at DESC
    LIMIT ?
  `).all(guildId, limit);
}

/**
 * Get logs for a specific channel.
 * @param {string} channelId
 * @param {number} [limit=20]
 * @returns {Array<object>}
 */
export function getChannelLogs(channelId, limit = 20) {
  const db = getDb();
  return db.prepare(`
    SELECT * FROM rename_logs
    WHERE channel_id = ?
    ORDER BY executed_at DESC
    LIMIT ?
  `).all(channelId, limit);
}
