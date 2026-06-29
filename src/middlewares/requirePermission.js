/**
 * @fileoverview Middleware to require Administrator or Manage Guild permission.
 * Use this in every command handler before executing any logic.
 */

import { hasAdminPermission } from '../utils/permissions.js';
import { permissionDeniedEmbed } from '../utils/embedBuilder.js';

/**
 * Check permission and reply with an error if denied.
 * Returns true if the interaction is allowed to proceed.
 *
 * @param {import('discord.js').ChatInputCommandInteraction | import('discord.js').ButtonInteraction | import('discord.js').StringSelectMenuInteraction | import('discord.js').ModalSubmitInteraction} interaction
 * @returns {Promise<boolean>} true if permitted, false if denied (and reply already sent)
 */
export async function requirePermission(interaction) {
  if (!interaction.member || !hasAdminPermission(interaction.member)) {
    const embed = permissionDeniedEmbed();
    if (interaction.replied || interaction.deferred) {
      await interaction.followUp({ embeds: [embed], ephemeral: true });
    } else {
      await interaction.reply({ embeds: [embed], ephemeral: true });
    }
    return false;
  }
  return true;
}
