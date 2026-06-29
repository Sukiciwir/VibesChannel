/**
 * @fileoverview Scheduler Engine — the heart of the bot.
 * Ticks every minute, resolves active schedules, and renames channels as needed.
 * Supports multiple guilds, channels, and timezones.
 */

import { getAllEnabledChannels } from '../repositories/channelRepository.js';
import { getEnabledSchedulesByChannel } from '../repositories/scheduleRepository.js';
import { isSchedulerEnabled } from '../services/settingsService.js';
import { resolveActiveSchedule } from './scheduleResolver.js';
import { executeRename, clearRateLimitGuard } from '../services/renameService.js';
import { nextTickTime } from '../utils/timeUtils.js';
import config from '../config/config.js';
import logger from '../utils/logger.js';

/** @type {import('discord.js').Client | null} */
let client = null;

/** @type {ReturnType<typeof setInterval> | null} */
let intervalId = null;

/** Whether a tick is currently running (prevents concurrent execution) */
let isRunning = false;

/** Timestamp of the last successful tick */
let lastTickAt = null;

/** Count of ticks since startup */
let tickCount = 0;

/**
 * Initialize the scheduler engine with a Discord client.
 * @param {import('discord.js').Client} discordClient
 */
export function initScheduler(discordClient) {
  client = discordClient;
  logger.info('[Scheduler] Engine initialized');
}

/**
 * Start the scheduler interval.
 */
export function startScheduler() {
  if (intervalId) {
    logger.warn('[Scheduler] Already running, skipping start');
    return;
  }

  logger.info(`[Scheduler] Starting — tick every ${config.schedulerInterval / 1000}s`);
  intervalId = setInterval(tick, config.schedulerInterval);

  // Run immediately on start for startup recovery
  tick();
}

/**
 * Stop the scheduler interval.
 */
export function stopScheduler() {
  if (intervalId) {
    clearInterval(intervalId);
    intervalId = null;
    logger.info('[Scheduler] Stopped');
  }
}

/**
 * Force an immediate tick (bypasses interval).
 * Clears rate-limit guards for all channels for this forced run.
 * @returns {Promise<void>}
 */
export async function forceTick() {
  logger.info('[Scheduler] Force tick triggered');
  // Clear rate-limit guards so a forced run always applies names
  const channels = getAllEnabledChannels();
  for (const ch of channels) {
    clearRateLimitGuard(ch.channel_id);
  }
  await tick(true);
}

/**
 * Reload configuration from database without restarting.
 * @returns {Promise<void>}
 */
export async function reloadScheduler() {
  logger.info('[Scheduler] Reloading configuration from database...');
  await tick(true);
  logger.info('[Scheduler] Reload complete');
}

/**
 * Get current scheduler status.
 * @returns {{ running: boolean, lastTickAt: Date | null, tickCount: number, nextTickAt: string }}
 */
export function getSchedulerStatus() {
  return {
    running: intervalId !== null,
    lastTickAt,
    tickCount,
    nextTickAt: intervalId ? nextTickTime(config.schedulerInterval) : 'N/A',
  };
}

/**
 * Core tick function — processes all guilds and channels.
 * @param {boolean} [isForced=false]
 */
async function tick(isForced = false) {
  if (isRunning) {
    logger.debug('[Scheduler] Tick skipped — previous run still in progress');
    return;
  }

  if (!client) {
    logger.warn('[Scheduler] Tick skipped — client not initialized');
    return;
  }

  isRunning = true;
  tickCount++;
  const label = isForced ? 'FORCED' : `#${tickCount}`;
  logger.debug(`[Scheduler] Tick ${label} started`);

  try {
    const channels = getAllEnabledChannels();

    if (channels.length === 0) {
      logger.debug('[Scheduler] No enabled channels to process');
      return;
    }

    for (const ch of channels) {
      await processChannel(ch);
    }

    lastTickAt = new Date();
    logger.debug(`[Scheduler] Tick ${label} complete — processed ${channels.length} channels`);

  } catch (err) {
    logger.error(`[Scheduler] Tick ${label} failed: ${err.message}`, { stack: err.stack });
  } finally {
    isRunning = false;
  }
}

/**
 * Process a single managed channel.
 * @param {{ guild_id: string, channel_id: string }} ch
 */
async function processChannel(ch) {
  try {
    // Check if scheduler is enabled for this guild
    if (!isSchedulerEnabled(ch.guild_id)) {
      logger.debug(`[Scheduler] Guild ${ch.guild_id} scheduler is disabled, skipping`);
      return;
    }

    // Get the guild from Discord
    const guild = client.guilds.cache.get(ch.guild_id);
    if (!guild) {
      logger.warn(`[Scheduler] Guild ${ch.guild_id} not in cache, skipping`);
      return;
    }

    // Get enabled schedules for this channel
    const schedules = getEnabledSchedulesByChannel(ch.channel_id);
    if (schedules.length === 0) {
      logger.debug(`[Scheduler] No enabled schedules for channel ${ch.channel_id}`);
      return;
    }

    // Resolve which schedule should be active right now
    const active = resolveActiveSchedule(schedules);
    if (!active) {
      logger.debug(`[Scheduler] No active schedule for channel ${ch.channel_id}`);
      return;
    }

    // Execute rename (will skip if name already matches)
    await executeRename(guild, ch.channel_id, active.channel_name, active.id);

  } catch (err) {
    logger.error(`[Scheduler] Error processing channel ${ch.channel_id}: ${err.message}`);
  }
}
