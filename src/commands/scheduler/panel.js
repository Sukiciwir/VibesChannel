/**
 * @fileoverview /scheduler panel — posts the interactive settings embed panel.
 */

import { SlashCommandBuilder, PermissionFlagsBits } from 'discord.js';
import { sendSettingsPanel } from '../../panels/settingsPanel.js';
import { requirePermission } from '../../middlewares/requirePermission.js';
import { errorEmbed } from '../../utils/embedBuilder.js';
import logger from '../../utils/logger.js';

export const data = new SlashCommandBuilder()
  .setName('panel')
  .setDescription('📋 Post the interactive settings panel to this channel')
  .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild);

/**
 * @param {import('discord.js').ChatInputCommandInteraction} interaction
 */
export async function execute(interaction) {
  if (!(await requirePermission(interaction))) return;

  try {
    await sendSettingsPanel(interaction.channel, interaction.guildId);
    await interaction.reply({ content: '✅ Settings panel posted!', ephemeral: true });
    logger.info(`[PanelCmd] Panel posted by ${interaction.user.tag} in #${interaction.channel.name}`);
  } catch (err) {
    logger.error(`[PanelCmd] Failed to post panel: ${err.message}`);
    await interaction.reply({ embeds: [errorEmbed('Error', err.message)], ephemeral: true });
  }
}
