/**
 * @fileoverview /create — create a new time-based schedule for a channel.
 */

import { SlashCommandBuilder, PermissionFlagsBits, ChannelType } from 'discord.js';
import { requirePermission } from '../../middlewares/requirePermission.js';
import { createSchedule } from '../../services/scheduleService.js';
import { addChannel } from '../../services/channelService.js';
import { getChannel } from '../../repositories/channelRepository.js';
import { successEmbed, errorEmbed } from '../../utils/embedBuilder.js';
import config from '../../config/config.js';
import logger from '../../utils/logger.js';

export const data = new SlashCommandBuilder()
  .setName('create')
  .setDescription('➕ Create a new time-based schedule for a channel')
  .addChannelOption((opt) =>
    opt
      .setName('channel')
      .setDescription('Target channel')
      .setRequired(true)
      .addChannelTypes(ChannelType.GuildVoice, ChannelType.GuildText, ChannelType.GuildStageVoice)
  )
  .addStringOption((opt) =>
    opt.setName('start_time').setDescription('Start time in HH:MM format (e.g. 06:00)').setRequired(true)
  )
  .addStringOption((opt) =>
    opt.setName('name').setDescription('Channel name to apply at start time').setRequired(true)
  )
  .addStringOption((opt) =>
    opt.setName('end_time').setDescription('End time in HH:MM format (optional)').setRequired(false)
  )
  .addStringOption((opt) =>
    opt
      .setName('timezone')
      .setDescription(`IANA timezone (default: ${config.defaultTimezone})`)
      .setRequired(false)
  )
  .addBooleanOption((opt) =>
    opt.setName('enabled').setDescription('Enable this schedule immediately (default: true)').setRequired(false)
  )
  .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild);

/**
 * @param {import('discord.js').ChatInputCommandInteraction} interaction
 */
export async function execute(interaction) {
  if (!(await requirePermission(interaction))) return;

  const channel = interaction.options.getChannel('channel');
  const startTime = interaction.options.getString('start_time');
  const channelName = interaction.options.getString('name');
  const endTime = interaction.options.getString('end_time') ?? null;
  const timezone = interaction.options.getString('timezone') ?? config.defaultTimezone;
  const enabled = interaction.options.getBoolean('enabled') ?? true;

  try {
    // Auto-add the channel if not yet managed
    if (!getChannel(channel.id)) {
      await addChannel(interaction.client, interaction.guildId, channel.id);
    }

    const schedule = createSchedule({
      channel_id: channel.id,
      start_time: startTime,
      end_time: endTime,
      channel_name: channelName,
      timezone,
      enabled,
    });

    const endStr = endTime ? ` → **${endTime}**` : '';
    await interaction.reply({
      embeds: [
        successEmbed(
          'Schedule Created',
          [
            `**Channel:** ${channel}`,
            `**Time:** \`${startTime}\`${endStr}`,
            `**Name:** \`${channelName}\``,
            `**Timezone:** \`${timezone}\``,
            `**Enabled:** ${enabled ? '✅ Yes' : '❌ No'}`,
            `**ID:** #${schedule.id}`,
          ].join('\n')
        ),
      ],
      ephemeral: true,
    });
    logger.info(`[CreateCmd] Schedule #${schedule.id} created by ${interaction.user.tag}`);
  } catch (err) {
    await interaction.reply({ embeds: [errorEmbed('Validation Error', err.message)], ephemeral: true });
  }
}
