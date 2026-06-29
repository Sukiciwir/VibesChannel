/**
 * @fileoverview /list (schedules) — display all schedules for a channel.
 */

import {
  SlashCommandBuilder,
  PermissionFlagsBits,
  ChannelType,
  EmbedBuilder,
} from 'discord.js';
import { requirePermission } from '../../middlewares/requirePermission.js';
import { listSchedules } from '../../services/scheduleService.js';
import { getChannel } from '../../repositories/channelRepository.js';
import { COLORS, errorEmbed } from '../../utils/embedBuilder.js';

export const data = new SlashCommandBuilder()
  .setName('schedules')
  .setDescription('📅 List all schedules for a channel')
  .addChannelOption((opt) =>
    opt
      .setName('channel')
      .setDescription('Channel to inspect')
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

  if (!getChannel(channel.id)) {
    await interaction.reply({
      embeds: [errorEmbed('Not Found', `${channel} is not managed by the scheduler.`)],
      ephemeral: true,
    });
    return;
  }

  const schedules = listSchedules(channel.id);

  const embed = new EmbedBuilder()
    .setColor(COLORS.primary)
    .setTitle(`📅 Schedules for ${channel.name}`)
    .setTimestamp();

  if (schedules.length === 0) {
    embed.setDescription('*No schedules created yet. Use `/create` to add one.*');
  } else {
    const lines = schedules.map((s) => {
      const icon = s.enabled ? '✅' : '❌';
      const endStr = s.end_time ? ` → \`${s.end_time}\`` : '';
      return `${icon} \`${s.start_time}\`${endStr} → **${s.channel_name}** *(TZ: ${s.timezone})* — ID: #${s.id}`;
    });
    embed.setDescription(lines.join('\n'));
    embed.setFooter({ text: `${schedules.length} schedule(s) total` });
  }

  await interaction.reply({ embeds: [embed], ephemeral: true });
}
