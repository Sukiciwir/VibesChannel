/**
 * @fileoverview /reload — reload config from database without restarting.
 */

import { SlashCommandBuilder, PermissionFlagsBits } from 'discord.js';
import { requirePermission } from '../../middlewares/requirePermission.js';
import { reloadScheduler } from '../../scheduler/schedulerEngine.js';
import { successEmbed, errorEmbed } from '../../utils/embedBuilder.js';
import logger from '../../utils/logger.js';

export const data = new SlashCommandBuilder()
  .setName('reload')
  .setDescription('🔄 Reload all schedules from database without restarting the bot')
  .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild);

/**
 * @param {import('discord.js').ChatInputCommandInteraction} interaction
 */
export async function execute(interaction) {
  if (!(await requirePermission(interaction))) return;

  await interaction.deferReply({ ephemeral: true });

  try {
    await reloadScheduler();
    logger.info(`[ReloadCmd] Scheduler reloaded by ${interaction.user.tag}`);
    await interaction.editReply({
      embeds: [successEmbed('Scheduler Reloaded', 'Configuration has been refreshed from the database.')],
    });
  } catch (err) {
    logger.error(`[ReloadCmd] Reload failed: ${err.message}`);
    await interaction.editReply({ embeds: [errorEmbed('Reload Failed', err.message)] });
  }
}
