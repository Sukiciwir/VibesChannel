/**
 * @fileoverview /force — immediately run a scheduler tick.
 */

import { SlashCommandBuilder, PermissionFlagsBits } from 'discord.js';
import { requirePermission } from '../../middlewares/requirePermission.js';
import { forceTick } from '../../scheduler/schedulerEngine.js';
import { successEmbed, errorEmbed } from '../../utils/embedBuilder.js';
import logger from '../../utils/logger.js';

export const data = new SlashCommandBuilder()
  .setName('force')
  .setDescription('⚡ Force an immediate scheduler tick (bypasses rate-limit guard)')
  .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild);

/**
 * @param {import('discord.js').ChatInputCommandInteraction} interaction
 */
export async function execute(interaction) {
  if (!(await requirePermission(interaction))) return;

  await interaction.deferReply({ ephemeral: true });

  try {
    await forceTick();
    logger.info(`[ForceCmd] Force tick triggered by ${interaction.user.tag}`);
    await interaction.editReply({
      embeds: [successEmbed('Force Tick Complete', 'Scheduler ran immediately. Check the logs for results.')],
    });
  } catch (err) {
    logger.error(`[ForceCmd] Force tick failed: ${err.message}`);
    await interaction.editReply({ embeds: [errorEmbed('Force Tick Failed', err.message)] });
  }
}
