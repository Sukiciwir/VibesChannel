/**
 * @fileoverview /add — add a Discord channel to bot management.
 */

import { SlashCommandBuilder, PermissionFlagsBits, ChannelType } from 'discord.js';
import { requirePermission } from '../../middlewares/requirePermission.js';
import { addChannel } from '../../services/channelService.js';
import { successEmbed, errorEmbed, warningEmbed } from '../../utils/embedBuilder.js';
import logger from '../../utils/logger.js';

export const data = new SlashCommandBuilder()
  .setName('add')
  .setDescription('➕ Add a channel to automatic scheduler management')
  .addChannelOption((opt) =>
    opt
      .setName('channel')
      .setDescription('The voice or text channel to manage')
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

  try {
    const { isNew } = await addChannel(interaction.client, interaction.guildId, channel.id);

    const verb = isNew ? 'Added' : 'Re-enabled';
    await interaction.reply({
      embeds: [
        successEmbed(
          `${verb} Channel`,
          `${channel} has been added to scheduler management.\n\nUse \`/create\` or the **/panel** to set up time schedules for this channel.`
        ),
      ],
      ephemeral: true,
    });
    logger.info(`[AddCmd] Channel ${channel.id} added by ${interaction.user.tag}`);
  } catch (err) {
    await interaction.reply({ embeds: [errorEmbed('Error', err.message)], ephemeral: true });
  }
}
