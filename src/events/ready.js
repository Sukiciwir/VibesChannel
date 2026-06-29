/**
 * @fileoverview ready event — fires when the bot successfully connects to Discord.
 */

import { Events } from 'discord.js';
import { initScheduler, startScheduler } from '../scheduler/schedulerEngine.js';
import logger from '../utils/logger.js';

export const name = Events.ClientReady;
export const once = true;

/**
 * @param {import('discord.js').Client} client
 */
export async function execute(client) {
  logger.info(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);
  logger.info(`✅ Logged in as ${client.user.tag}`);
  logger.info(`📋 Serving ${client.guilds.cache.size} guild(s)`);
  logger.info(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);

  // Initialize and start the scheduler engine
  initScheduler(client);
  startScheduler();
}
