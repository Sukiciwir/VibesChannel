/**
 * @fileoverview /enable — enable the global scheduler.
 */

import { SlashCommandBuilder, PermissionFlagsBits } from 'discord.js';
import { requirePermission } from '../../middlewares/requirePermission.js';
import { setSchedulerEnabled, isSchedulerEnabled } from '../../services/settingsService.js';
import { successEmbed, warningEmbed } from '../../utils/embedBuilder.js';
import logger from '../../utils/logger.js';

export const data = new SlashCommandBuilder()
  .setName('enable')
  .setDescription('🟢 Enable the automatic channel scheduler')
  .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild);

/**
 * @param {import('discord.js').ChatInputCommandInteraction} interaction
 */
export async function execute(interaction) {
  if (!(await requirePermission(interaction))) return;

  if (isSchedulerEnabled(interaction.guildId)) {
    await interaction.reply({
      embeds: [warningEmbed('Already Enabled', 'The scheduler is already enabled.')],
      ephemeral: true,
    });
    return;
  }

  setSchedulerEnabled(interaction.guildId, true);
  logger.info(`[EnableCmd] Scheduler enabled by ${interaction.user.tag}`);

  await interaction.reply({
    embeds: [successEmbed('Scheduler Enabled', 'The scheduler is now active. Channels will be renamed on schedule.')],
    ephemeral: true,
  });
}
