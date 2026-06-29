/**
 * @fileoverview error event — handles client-level Discord errors.
 */

import { Events } from 'discord.js';
import logger from '../utils/logger.js';

export const name = Events.Error;
export const once = false;

/**
 * @param {Error} error
 */
export function execute(error) {
  logger.error(`[Discord] Client error: ${error.message}`, { stack: error.stack });
}
