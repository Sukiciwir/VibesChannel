/**
 * @fileoverview /edit — edit a schedule via channel selector → select menu → modal.
 */

import {
  SlashCommandBuilder,
  PermissionFlagsBits,
  ChannelType,
  ActionRowBuilder,
  StringSelectMenuBuilder,
} from 'discord.js';
import { requirePermission } from '../../middlewares/requirePermission.js';
import { listSchedules } from '../../services/scheduleService.js';
import { getChannel } from '../../repositories/channelRepository.js';
import { errorEmbed, neutralEmbed } from '../../utils/embedBuilder.js';
import { PANEL_IDS } from '../../panels/panelRenderer.js';

export const data = new SlashCommandBuilder()
  .setName('edit')
  .setDescription('✏️ Edit a schedule (shows select menu then a pre-filled modal)')
  .addChannelOption((opt) =>
    opt
      .setName('channel')
      .setDescription('Channel whose schedule to edit')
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
      embeds: [errorEmbed('Not Found', `${channel} is not managed. Add it first.`)],
      ephemeral: true,
    });
    return;
  }

  const schedules = listSchedules(channel.id);
  if (schedules.length === 0) {
    await interaction.reply({
      embeds: [errorEmbed('No Schedules', `${channel} has no schedules yet. Create one with \`/create\`.`)],
      ephemeral: true,
    });
    return;
  }

  const options = schedules.slice(0, 25).map((s) => ({
    label: `${s.start_time} → ${s.channel_name}`,
    description: `${s.enabled ? '✅ Enabled' : '❌ Disabled'} · TZ: ${s.timezone}`,
    value: String(s.id),
  }));

  const row = new ActionRowBuilder().addComponents(
    new StringSelectMenuBuilder()
      .setCustomId(`${PANEL_IDS.SEL_SCHEDULE_EDIT}:${channel.id}`)
      .setPlaceholder('✏️ Select a schedule to edit...')
      .addOptions(options)
  );

  await interaction.reply({
    embeds: [neutralEmbed('Edit Schedule', `Select the schedule to edit for ${channel}:`)],
    components: [row],
    ephemeral: true,
  });
}
