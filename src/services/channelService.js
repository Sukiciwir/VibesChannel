/**
 * @fileoverview Channel service — business logic for managing channels.
 */

import * as channelRepo from '../repositories/channelRepository.js';
import * as scheduleRepo from '../repositories/scheduleRepository.js';
import logger from '../utils/logger.js';

/**
 * Add a Discord channel to bot management.
 * If the channel is already managed, re-enables it.
 * @param {import('discord.js').Client} client
 * @param {string} guildId
 * @param {string} channelId
 * @returns {Promise<{ channel: object, isNew: boolean }>}
 * @throws {Error} if the channel doesn't exist in Discord
 */
export async function addChannel(client, guildId, channelId) {
  // Verify the channel exists in Discord
  const guild = await client.guilds.fetch(guildId);
  const discordChannel = await guild.channels.fetch(channelId).catch(() => null);
  if (!discordChannel) {
    throw new Error(`Channel <#${channelId}> not found in this server.`);
  }

  const existing = channelRepo.getChannel(channelId);
  const isNew = !existing;

  const channel = channelRepo.addChannel(guildId, channelId);
  logger.info(`[ChannelService] ${isNew ? 'Added' : 'Re-enabled'} channel ${channelId} (guild: ${guildId})`);
  return { channel, isNew };
}

/**
 * Remove a channel from bot management (and all its schedules via CASCADE).
 * @param {string} channelId
 * @returns {boolean}
 */
export function removeChannel(channelId) {
  const removed = channelRepo.removeChannel(channelId);
  if (removed) {
    logger.info(`[ChannelService] Removed channel ${channelId}`);
  }
  return removed;
}

/**
 * Get all managed channels for a guild with their schedule counts.
 * @param {string} guildId
 * @returns {Array<{ channel: object, scheduleCount: number, enabledScheduleCount: number }>}
 */
export function listChannelsWithStats(guildId) {
  const channels = channelRepo.getAllChannels(guildId);
  return channels.map((ch) => {
    const schedules = scheduleRepo.getSchedulesByChannel(ch.channel_id);
    const enabledCount = schedules.filter((s) => s.enabled === 1).length;
    return {
      channel: ch,
      scheduleCount: schedules.length,
      enabledScheduleCount: enabledCount,
    };
  });
}

/**
 * Toggle a channel's enabled state.
 * @param {string} channelId
 * @param {boolean} enabled
 * @returns {boolean}
 */
export function setChannelEnabled(channelId, enabled) {
  return channelRepo.setChannelEnabled(channelId, enabled);
}
