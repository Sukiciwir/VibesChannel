/**
 * @fileoverview interactionCreate event — central router for all Discord interactions.
 * Routes to: slash commands, buttons, select menus, modals.
 */

import { Events, InteractionType } from 'discord.js';
import { handleButton } from '../interactions/buttonHandler.js';
import { handleSelectMenu } from '../interactions/selectMenuHandler.js';
import { handleModal } from '../interactions/modalHandler.js';
import { errorEmbed } from '../utils/embedBuilder.js';
import logger from '../utils/logger.js';

export const name = Events.InteractionCreate;
export const once = false;

/**
 * @param {import('discord.js').Interaction} interaction
 */
export async function execute(interaction) {
  try {
    // ── Slash Commands ───────────────────────────────────────────────────────
    if (interaction.isChatInputCommand()) {
      const command = interaction.client.commands.get(interaction.commandName);
      if (!command) {
        logger.warn(`[Router] Unknown command: /${interaction.commandName}`);
        await interaction.reply({ embeds: [errorEmbed('Unknown Command', 'This command does not exist.')], ephemeral: true });
        return;
      }
      logger.debug(`[Router] /${interaction.commandName} used by ${interaction.user.tag}`);
      await command.execute(interaction);
      return;
    }

    // ── Buttons ──────────────────────────────────────────────────────────────
    if (interaction.isButton()) {
      logger.debug(`[Router] Button "${interaction.customId}" by ${interaction.user.tag}`);
      await handleButton(interaction);
      return;
    }

    // ── Select Menus (String + Channel) ─────────────────────────────────────
    if (interaction.isAnySelectMenu()) {
      logger.debug(`[Router] Select menu "${interaction.customId}" by ${interaction.user.tag}`);
      await handleSelectMenu(interaction);
      return;
    }

    // ── Modals ───────────────────────────────────────────────────────────────
    if (interaction.isModalSubmit()) {
      logger.debug(`[Router] Modal "${interaction.customId}" submitted by ${interaction.user.tag}`);
      await handleModal(interaction);
      return;
    }

  } catch (err) {
    logger.error(`[Router] Unhandled error for interaction "${interaction.customId ?? interaction.commandName}": ${err.message}`, { stack: err.stack });

    const errorPayload = { embeds: [errorEmbed('Unexpected Error', 'Something went wrong. Please try again.')], ephemeral: true };
    if (interaction.replied || interaction.deferred) {
      await interaction.followUp(errorPayload).catch(() => {});
    } else {
      await interaction.reply(errorPayload).catch(() => {});
    }
  }
}
