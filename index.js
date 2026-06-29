/**
 * @fileoverview Main entry point for the VibesChannel Discord bot.
 * Initializes database, loads commands and events, logs in.
 */

import 'dotenv/config';
import { Client, GatewayIntentBits, Collection } from 'discord.js';
import { pathToFileURL } from 'url';
import { readdirSync } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

import config from './src/config/config.js';
import { initDatabase } from './src/database/db.js';
import logger from './src/utils/logger.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// ─── Create Discord Client ────────────────────────────────────────────────────
const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildVoiceStates,
  ],
});

/** @type {Collection<string, { data: import('discord.js').SlashCommandBuilder, execute: Function }>} */
client.commands = new Collection();

// ─── Initialize Database ──────────────────────────────────────────────────────
try {
  initDatabase();
} catch (err) {
  logger.error(`[Startup] Database initialization failed: ${err.message}`);
  process.exit(1);
}

// ─── Load Commands ─────────────────────────────────────────────────────────────
/**
 * Recursively load all command files from src/commands/
 * @param {string} dir
 */
async function loadCommands(dir) {
  const entries = readdirSync(dir, { withFileTypes: true });

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);

    if (entry.isDirectory()) {
      await loadCommands(fullPath);
    } else if (entry.name.endsWith('.js')) {
      const fileUrl = pathToFileURL(fullPath).href;
      const mod = await import(fileUrl);

      if (!mod.data || !mod.execute) {
        logger.warn(`[Startup] Skipping ${fullPath} — missing data or execute export`);
        continue;
      }

      client.commands.set(mod.data.name, mod);
      logger.debug(`[Startup] Loaded command: /${mod.data.name}`);
    }
  }
}

// ─── Load Events ──────────────────────────────────────────────────────────────
async function loadEvents(dir) {
  const files = readdirSync(dir).filter((f) => f.endsWith('.js'));

  for (const file of files) {
    const fileUrl = pathToFileURL(path.join(dir, file)).href;
    const event = await import(fileUrl);

    if (event.once) {
      client.once(event.name, (...args) => event.execute(...args));
    } else {
      client.on(event.name, (...args) => event.execute(...args));
    }
    logger.debug(`[Startup] Registered event: ${event.name}`);
  }
}

// ─── Bootstrap ────────────────────────────────────────────────────────────────
(async () => {
  try {
    logger.info('═══════════════════════════════════════════');
    logger.info('     VibesChannel Bot — Starting Up        ');
    logger.info('═══════════════════════════════════════════');

    await loadCommands(path.join(__dirname, 'src/commands'));
    logger.info(`[Startup] Loaded ${client.commands.size} command(s)`);

    await loadEvents(path.join(__dirname, 'src/events'));

    await client.login(config.token);

  } catch (err) {
    logger.error(`[Startup] Fatal error: ${err.message}`, { stack: err.stack });
    process.exit(1);
  }
})();

// ─── Graceful Shutdown ────────────────────────────────────────────────────────
process.on('SIGINT', () => {
  logger.info('[Shutdown] Received SIGINT, shutting down gracefully...');
  client.destroy();
  process.exit(0);
});

process.on('SIGTERM', () => {
  logger.info('[Shutdown] Received SIGTERM, shutting down gracefully...');
  client.destroy();
  process.exit(0);
});

process.on('unhandledRejection', (reason) => {
  logger.error(`[Process] Unhandled rejection: ${reason}`);
});
