/**
 * @fileoverview Schedule repository — all DB operations for time-based schedules.
 */

import { getDb } from '../database/db.js';

/**
 * Create a new schedule entry.
 * @param {{ channel_id: string, start_time: string, end_time?: string, channel_name: string, timezone: string, enabled: boolean }} data
 * @returns {object} The created schedule row
 */
export function createSchedule(data) {
  const db = getDb();
  const stmt = db.prepare(`
    INSERT INTO schedules (channel_id, start_time, end_time, channel_name, timezone, enabled)
    VALUES (@channel_id, @start_time, @end_time, @channel_name, @timezone, @enabled)
  `);
  const result = stmt.run({
    channel_id: data.channel_id,
    start_time: data.start_time,
    end_time: data.end_time ?? null,
    channel_name: data.channel_name,
    timezone: data.timezone,
    enabled: data.enabled !== false ? 1 : 0,
  });
  return getScheduleById(result.lastInsertRowid);
}

/**
 * Get a schedule by its ID.
 * @param {number} id
 * @returns {object | null}
 */
export function getScheduleById(id) {
  const db = getDb();
  return db.prepare('SELECT * FROM schedules WHERE id = ?').get(id) ?? null;
}

/**
 * Get all schedules for a specific channel, ordered by start_time.
 * @param {string} channelId
 * @returns {Array<object>}
 */
export function getSchedulesByChannel(channelId) {
  const db = getDb();
  return db
    .prepare('SELECT * FROM schedules WHERE channel_id = ? ORDER BY start_time ASC')
    .all(channelId);
}

/**
 * Get all enabled schedules for a specific channel.
 * @param {string} channelId
 * @returns {Array<object>}
 */
export function getEnabledSchedulesByChannel(channelId) {
  const db = getDb();
  return db
    .prepare('SELECT * FROM schedules WHERE channel_id = ? AND enabled = 1 ORDER BY start_time ASC')
    .all(channelId);
}

/**
 * Get all enabled schedules across all channels (used by scheduler engine).
 * @returns {Array<object>}
 */
export function getAllEnabledSchedules() {
  const db = getDb();
  return db.prepare('SELECT * FROM schedules WHERE enabled = 1 ORDER BY channel_id, start_time').all();
}

/**
 * Update a schedule entry.
 * @param {number} id
 * @param {{ start_time?: string, end_time?: string, channel_name?: string, timezone?: string, enabled?: boolean }} data
 * @returns {boolean}
 */
export function updateSchedule(id, data) {
  const db = getDb();
  const fields = [];
  const values = [];

  if (data.start_time !== undefined) { fields.push('start_time = ?'); values.push(data.start_time); }
  if (data.end_time !== undefined) { fields.push('end_time = ?'); values.push(data.end_time ?? null); }
  if (data.channel_name !== undefined) { fields.push('channel_name = ?'); values.push(data.channel_name); }
  if (data.timezone !== undefined) { fields.push('timezone = ?'); values.push(data.timezone); }
  if (data.enabled !== undefined) { fields.push('enabled = ?'); values.push(data.enabled ? 1 : 0); }

  if (fields.length === 0) return false;

  fields.push("updated_at = datetime('now')");
  values.push(id);

  const result = db.prepare(`UPDATE schedules SET ${fields.join(', ')} WHERE id = ?`).run(...values);
  return result.changes > 0;
}

/**
 * Delete a schedule by ID.
 * @param {number} id
 * @returns {boolean}
 */
export function deleteSchedule(id) {
  const db = getDb();
  const result = db.prepare('DELETE FROM schedules WHERE id = ?').run(id);
  return result.changes > 0;
}

/**
 * Set enabled state for a schedule.
 * @param {number} id
 * @param {boolean} enabled
 * @returns {boolean}
 */
export function setScheduleEnabled(id, enabled) {
  return updateSchedule(id, { enabled });
}
