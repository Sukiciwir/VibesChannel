/**
 * @fileoverview Command deployment script.
 * Run this once after adding/changing slash commands:
 *   node deploy-commands.js
 *
 * Registers commands to a specific guild (GUILD_ID) for instant update.
 * For global deployment, remove guildId from the PUT route.
 */

import 'dotenv/config';
import { REST, Routes } from 'discord.js';
import { readdirSync } from 'fs';
import path from 'path';
import { pathToFileURL, fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const { BOT_TOKEN, CLIENT_ID, GUILD_ID } = process.env;
if (!BOT_TOKEN || !CLIENT_ID || !GUILD_ID) {
  console.error('❌ Missing BOT_TOKEN, CLIENT_ID, or GUILD_ID in .env');
  process.exit(1);
}

/**
 * Recursively collect all command data from src/commands/
 * @param {string} dir
 * @returns {Promise<Array>}
 */
async function collectCommands(dir) {
  const commands = [];
  const entries = readdirSync(dir, { withFileTypes: true });

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      commands.push(...(await collectCommands(fullPath)));
    } else if (entry.name.endsWith('.js')) {
      const mod = await import(pathToFileURL(fullPath).href);
      if (mod.data) {
        commands.push(mod.data.toJSON());
        console.log(`  ✅ Loaded: /${mod.data.name}`);
      }
    }
  }
  return commands;
}

const rest = new REST().setToken(BOT_TOKEN);

(async () => {
  try {
    console.log('\n📦 Collecting slash commands...');
    const commands = await collectCommands(path.join(__dirname, 'src/commands'));
    console.log(`\n🚀 Deploying ${commands.length} command(s) to guild ${GUILD_ID}...`);

    const data = await rest.put(
      Routes.applicationGuildCommands(CLIENT_ID, GUILD_ID),
      { body: commands }
    );

    console.log(`\n✅ Successfully deployed ${data.length} command(s)!`);
  } catch (err) {
    console.error('❌ Deployment failed:', err.message);
    process.exit(1);
  }
})();
