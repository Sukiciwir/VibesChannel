/**
 * @fileoverview /list (channels) — list all managed channels with stats.
 */

import { SlashCommandBuilder, PermissionFlagsBits, EmbedBuilder } from 'discord.js';
import { requirePermission } from '../../middlewares/requirePermission.js';
import { listChannelsWithStats } from '../../services/channelService.js';
import { COLORS } from '../../utils/embedBuilder.js';

export const data = new SlashCommandBuilder()
  .setName('list')
  .setDescription('📋 List all channels managed by the scheduler')
  .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild);

/**
 * @param {import('discord.js').ChatInputCommandInteraction} interaction
 */
export async function execute(interaction) {
  if (!(await requirePermission(interaction))) return;

  const channels = listChannelsWithStats(interaction.guildId);

  const embed = new EmbedBuilder()
    .setColor(COLORS.primary)
    .setTitle('📋 Managed Channels')
    .setTimestamp();

  if (channels.length === 0) {
    embed.setDescription('*No channels are currently managed.*\n\nUse `/add` or the **/panel** to add channels.');
  } else {
    const lines = channels.map((c) => {
      const status = c.channel.enabled ? '🟢' : '🔴';
      const schedInfo = `${c.enabledScheduleCount} active / ${c.scheduleCount} total schedules`;
      return `${status} <#${c.channel.channel_id}> — ${schedInfo}`;
    });
    embed.setDescription(lines.join('\n'));
    embed.setFooter({ text: `${channels.length} channel(s) total` });
  }

  await interaction.reply({ embeds: [embed], ephemeral: true });
}
