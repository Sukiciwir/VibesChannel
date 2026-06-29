/**
 * @fileoverview /disable — disable the global scheduler.
 */

import { SlashCommandBuilder, PermissionFlagsBits } from 'discord.js';
import { requirePermission } from '../../middlewares/requirePermission.js';
import { setSchedulerEnabled, isSchedulerEnabled } from '../../services/settingsService.js';
import { successEmbed, warningEmbed } from '../../utils/embedBuilder.js';
import logger from '../../utils/logger.js';

export const data = new SlashCommandBuilder()
  .setName('disable')
  .setDescription('🔴 Disable the automatic channel scheduler (preserves all schedules)')
  .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild);

/**
 * @param {import('discord.js').ChatInputCommandInteraction} interaction
 */
export async function execute(interaction) {
  if (!(await requirePermission(interaction))) return;

  if (!isSchedulerEnabled(interaction.guildId)) {
    await interaction.reply({
      embeds: [warningEmbed('Already Disabled', 'The scheduler is already disabled.')],
      ephemeral: true,
    });
    return;
  }

  setSchedulerEnabled(interaction.guildId, false);
  logger.info(`[DisableCmd] Scheduler disabled by ${interaction.user.tag}`);

  await interaction.reply({
    embeds: [successEmbed('Scheduler Disabled', 'The scheduler has been paused. All schedules are preserved and will resume when re-enabled.')],
    ephemeral: true,
  });
}
