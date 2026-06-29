/**
 * @fileoverview Central configuration manager.
 * Reads environment variables, validates them, and exports a frozen singleton.
 * All other modules should import from here instead of reading process.env directly.
 */

import 'dotenv/config';
import { fileURLToPath } from 'url';
import path from 'path';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '../../');

/**
 * Reads an env var and throws if it's missing and required.
 * @param {string} key - Environment variable name
 * @param {string|null} defaultValue - Default if not set (null = required)
 * @returns {string}
 */
function env(key, defaultValue = null) {
  const value = process.env[key];
  if (value === undefined || value === '') {
    if (defaultValue === null) {
      throw new Error(`[Config] Missing required environment variable: ${key}`);
    }
    return defaultValue;
  }
  return value;
}

/** @type {Readonly<AppConfig>} */
const config = Object.freeze({
  /** Discord bot token */
  token: env('BOT_TOKEN'),

  /** Discord application/client ID */
  clientId: env('CLIENT_ID'),

  /** Discord guild ID for slash command registration */
  guildId: env('GUILD_ID'),

  /** Absolute path to SQLite database file */
  dbPath: path.resolve(ROOT, env('DB_PATH', './data/vibes.db')),

  /** Winston log level */
  logLevel: env('LOG_LEVEL', 'info'),

  /** Path to logs directory */
  logsDir: path.resolve(ROOT, 'logs'),

  /** Default IANA timezone string */
  defaultTimezone: env('DEFAULT_TIMEZONE', 'Asia/Jakarta'),

  /** Scheduler tick interval in ms */
  schedulerInterval: parseInt(env('SCHEDULER_INTERVAL', '60000'), 10),

  /** Project root directory */
  root: ROOT,
});

export default config;
