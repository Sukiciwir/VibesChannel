/**
 * @fileoverview /remove — remove a channel from bot management.
 */

import { SlashCommandBuilder, PermissionFlagsBits, ChannelType } from 'discord.js';
import { requirePermission } from '../../middlewares/requirePermission.js';
import { removeChannel } from '../../services/channelService.js';
import { getChannel } from '../../repositories/channelRepository.js';
import { successEmbed, errorEmbed } from '../../utils/embedBuilder.js';
import logger from '../../utils/logger.js';

export const data = new SlashCommandBuilder()
  .setName('remove')
  .setDescription('🗑️ Remove a channel from scheduler management (preserves nothing)')
  .addChannelOption((opt) =>
    opt
      .setName('channel')
      .setDescription('The channel to remove')
      .setRequired(true)
      .addChannelTypes(ChannelType.GuildVoice, ChannelType.GuildText, ChannelType.GuildStageVoice)
  )
  .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild);

/**
 * @param {import('discord.js').ChatInputCommandInteraction} interaction
 */
export async function execute(interaction) {
  if (!(await requirePermission(interaction))) return;

  const channel = interaction.options.getChannel('channel');

  const existing = getChannel(channel.id);
  if (!existing) {
    await interaction.reply({
      embeds: [errorEmbed('Not Found', `${channel} is not currently managed by the scheduler.`)],
      ephemeral: true,
    });
    return;
  }

  removeChannel(channel.id);
  logger.info(`[RemoveCmd] Channel ${channel.id} removed by ${interaction.user.tag}`);

  await interaction.reply({
    embeds: [
      successEmbed(
        'Channel Removed',
        `${channel} and all its schedules have been removed from the scheduler.`
      ),
    ],
    ephemeral: true,
  });
}
