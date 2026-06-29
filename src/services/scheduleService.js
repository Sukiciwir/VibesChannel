/**
 * @fileoverview Schedule service — business logic for schedule management.
 */

import * as scheduleRepo from '../repositories/scheduleRepository.js';
import * as channelRepo from '../repositories/channelRepository.js';
import { isValidTime, isValidTimezone } from '../utils/timeUtils.js';
import config from '../config/config.js';
import logger from '../utils/logger.js';

/**
 * Validate schedule input data.
 * @param {{ start_time: string, channel_name: string, timezone?: string, end_time?: string }} data
 * @throws {Error} with a user-friendly message
 */
function validateScheduleData(data) {
  if (!data.start_time || !isValidTime(data.start_time)) {
    throw new Error(`Invalid start time: "${data.start_time}". Use HH:MM format (e.g. 06:00).`);
  }
  if (data.end_time && !isValidTime(data.end_time)) {
    throw new Error(`Invalid end time: "${data.end_time}". Use HH:MM format (e.g. 18:00).`);
  }
  if (!data.channel_name || data.channel_name.trim().length === 0) {
    throw new Error('Channel name cannot be empty.');
  }
  if (data.channel_name.length > 100) {
    throw new Error('Channel name is too long (max 100 characters).');
  }
  const tz = data.timezone || config.defaultTimezone;
  if (!isValidTimezone(tz)) {
    throw new Error(`Invalid timezone: "${tz}".`);
  }
}

/**
 * Create a new schedule for a channel.
 * @param {{ channel_id: string, start_time: string, end_time?: string, channel_name: string, timezone?: string, enabled?: boolean }} data
 * @returns {object} Created schedule
 * @throws {Error} if channel not managed or data invalid
 */
export function createSchedule(data) {
  const channel = channelRepo.getChannel(data.channel_id);
  if (!channel) {
    throw new Error(`Channel <#${data.channel_id}> is not managed. Add it first with /channel add.`);
  }
  validateScheduleData(data);

  const schedule = scheduleRepo.createSchedule({
    ...data,
    timezone: data.timezone || config.defaultTimezone,
    enabled: data.enabled !== false,
  });
  logger.info(`[ScheduleService] Created schedule #${schedule.id} for channel ${data.channel_id}`);
  return schedule;
}

/**
 * Update an existing schedule.
 * @param {number} scheduleId
 * @param {object} data
 * @returns {object | null} Updated schedule or null if not found
 */
export function updateSchedule(scheduleId, data) {
  const existing = scheduleRepo.getScheduleById(scheduleId);
  if (!existing) return null;

  // Only validate fields that are being changed
  const merged = { ...existing, ...data };
  validateScheduleData(merged);

  scheduleRepo.updateSchedule(scheduleId, data);
  logger.info(`[ScheduleService] Updated schedule #${scheduleId}`);
  return scheduleRepo.getScheduleById(scheduleId);
}

/**
 * Delete a schedule.
 * @param {number} scheduleId
 * @returns {boolean}
 */
export function deleteSchedule(scheduleId) {
  const deleted = scheduleRepo.deleteSchedule(scheduleId);
  if (deleted) logger.info(`[ScheduleService] Deleted schedule #${scheduleId}`);
  return deleted;
}

/**
 * Get all schedules for a channel.
 * @param {string} channelId
 * @returns {Array<object>}
 */
export function listSchedules(channelId) {
  return scheduleRepo.getSchedulesByChannel(channelId);
}

/**
 * Get a schedule by ID.
 * @param {number} id
 * @returns {object | null}
 */
export function getSchedule(id) {
  return scheduleRepo.getScheduleById(id);
}
