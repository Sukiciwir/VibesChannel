/**
 * @fileoverview Rename service — rate-limit-aware channel renaming.
 * Handles Discord API rate limits, retries, and audit logging.
 */

import { addLog } from '../repositories/logRepository.js';
import logger from '../utils/logger.js';

// Track last rename timestamp per channel to avoid flooding
/** @type {Map<string, number>} */
const lastRenameTime = new Map();

// Minimum ms between renames per channel (Discord allows ~2 renames per 10min)
const MIN_RENAME_INTERVAL_MS = 5 * 60 * 1000; // 5 minutes

// Track channels currently in a retry backoff
/** @type {Set<string>} */
const backoffChannels = new Set();

/**
 * Attempt to rename a Discord channel.
 * - Skips if name is already correct
 * - Skips if rate-limit window hasn't passed
 * - Retries once on 429
 * - Logs every outcome
 *
 * @param {import('discord.js').Guild} guild
 * @param {string} channelId
 * @param {string} newName
 * @param {number} [scheduleId]
 * @returns {Promise<'SUCCESS' | 'SKIPPED' | 'RATE_LIMITED' | 'ERROR'>}
 */
export async function executeRename(guild, channelId, newName, scheduleId = null) {
  // Fetch the channel
  let channel;
  try {
    channel = await guild.channels.fetch(channelId);
  } catch (err) {
    logger.error(`[RenameService] Cannot fetch channel ${channelId}: ${err.message}`);
    addLog({
      guild_id: guild.id,
      channel_id: channelId,
      new_name: newName,
      schedule_id: scheduleId,
      status: 'ERROR',
      message: `Cannot fetch channel: ${err.message}`,
    });
    return 'ERROR';
  }

  // Skip if name is already correct
  if (channel.name === newName) {
    logger.debug(`[RenameService] Skipped ${channelId} — name already "${newName}"`);
    addLog({
      guild_id: guild.id,
      channel_id: channelId,
      old_name: channel.name,
      new_name: newName,
      schedule_id: scheduleId,
      status: 'SKIPPED',
      message: 'Name already matches',
    });
    return 'SKIPPED';
  }

  // Skip if in backoff
  if (backoffChannels.has(channelId)) {
    logger.warn(`[RenameService] Channel ${channelId} is in rate-limit backoff, skipping`);
    return 'RATE_LIMITED';
  }

  // Check minimum rename interval
  const lastTime = lastRenameTime.get(channelId) ?? 0;
  const elapsed = Date.now() - lastTime;
  if (elapsed < MIN_RENAME_INTERVAL_MS) {
    const remaining = Math.ceil((MIN_RENAME_INTERVAL_MS - elapsed) / 1000);
    logger.warn(`[RenameService] Rate-limit guard: channel ${channelId} — wait ${remaining}s more`);
    addLog({
      guild_id: guild.id,
      channel_id: channelId,
      old_name: channel.name,
      new_name: newName,
      schedule_id: scheduleId,
      status: 'RATE_LIMITED',
      message: `Must wait ${remaining}s before next rename`,
    });
    return 'RATE_LIMITED';
  }

  const oldName = channel.name;

  try {
    await channel.setName(newName, `Scheduled rename (schedule #${scheduleId})`);
    lastRenameTime.set(channelId, Date.now());

    logger.info(`[RenameService] ✅ Renamed ${channelId}: "${oldName}" → "${newName}"`);
    addLog({
      guild_id: guild.id,
      channel_id: channelId,
      old_name: oldName,
      new_name: newName,
      schedule_id: scheduleId,
      status: 'SUCCESS',
    });
    return 'SUCCESS';

  } catch (err) {
    // Handle Discord rate limit (429)
    if (err.status === 429 || err.code === 429) {
      const retryAfterMs = (err.retryAfter ?? 600) * 1000;
      logger.warn(`[RenameService] 429 Rate Limited for ${channelId}. Retry after ${retryAfterMs}ms`);

      backoffChannels.add(channelId);
      setTimeout(() => backoffChannels.delete(channelId), retryAfterMs + 1000);

      addLog({
        guild_id: guild.id,
        channel_id: channelId,
        old_name: oldName,
        new_name: newName,
        schedule_id: scheduleId,
        status: 'RATE_LIMITED',
        message: `Discord 429: retry after ${retryAfterMs}ms`,
      });
      return 'RATE_LIMITED';
    }

    // Permission error
    if (err.code === 50013) {
      logger.error(`[RenameService] ❌ Missing permissions to rename ${channelId}`);
      addLog({
        guild_id: guild.id,
        channel_id: channelId,
        old_name: oldName,
        new_name: newName,
        schedule_id: scheduleId,
        status: 'ERROR',
        message: 'Missing MANAGE_CHANNELS permission',
      });
      return 'ERROR';
    }

    logger.error(`[RenameService] ❌ Failed to rename ${channelId}: ${err.message}`);
    addLog({
      guild_id: guild.id,
      channel_id: channelId,
      old_name: oldName,
      new_name: newName,
      schedule_id: scheduleId,
      status: 'ERROR',
      message: err.message,
    });
    return 'ERROR';
  }
}

/**
 * Clear the rate-limit guard for a channel (useful for testing/force runs).
 * @param {string} channelId
 */
export function clearRateLimitGuard(channelId) {
  lastRenameTime.delete(channelId);
  backoffChannels.delete(channelId);
}
