/**
 * @fileoverview /scheduler — show scheduler status.
 */

import { SlashCommandBuilder, PermissionFlagsBits, EmbedBuilder } from 'discord.js';
import { requirePermission } from '../../middlewares/requirePermission.js';
import { getSchedulerStatus } from '../../scheduler/schedulerEngine.js';
import { isSchedulerEnabled, getDefaultTimezone } from '../../services/settingsService.js';
import { listChannelsWithStats } from '../../services/channelService.js';
import { COLORS } from '../../utils/embedBuilder.js';

export const data = new SlashCommandBuilder()
  .setName('scheduler')
  .setDescription('📊 Show the scheduler status and statistics')
  .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild);

/**
 * @param {import('discord.js').ChatInputCommandInteraction} interaction
 */
export async function execute(interaction) {
  if (!(await requirePermission(interaction))) return;

  const enabled = isSchedulerEnabled(interaction.guildId);
  const tz = getDefaultTimezone(interaction.guildId);
  const status = getSchedulerStatus();
  const channels = listChannelsWithStats(interaction.guildId);

  const embed = new EmbedBuilder()
    .setColor(enabled ? COLORS.success : COLORS.danger)
    .setTitle('📊 Scheduler Status')
    .addFields(
      { name: 'Status', value: enabled ? '✅ Enabled' : '❌ Disabled', inline: true },
      { name: 'Running', value: status.running ? '🟢 Yes' : '🔴 No', inline: true },
      { name: 'Default Timezone', value: `\`${tz}\``, inline: true },
      { name: 'Managed Channels', value: `${channels.length}`, inline: true },
      { name: 'Total Ticks', value: `${status.tickCount}`, inline: true },
      { name: 'Next Tick', value: status.nextTickAt, inline: true },
      {
        name: 'Last Tick',
        value: status.lastTickAt
          ? `<t:${Math.floor(status.lastTickAt.getTime() / 1000)}:R>`
          : 'Not yet',
        inline: true,
      },
    )
    .setFooter({ text: 'Use /panel to open the interactive settings panel' })
    .setTimestamp();

  await interaction.reply({ embeds: [embed], ephemeral: true });
}
