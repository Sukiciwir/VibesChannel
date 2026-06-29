/**
 * @fileoverview Select Menu interaction handler.
 * Routes StringSelectMenu and ChannelSelectMenu interactions by customId prefix.
 */

import {
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  ActionRowBuilder,
} from 'discord.js';

import { PANEL_IDS } from '../panels/panelRenderer.js';
import { updatePanel } from '../panels/settingsPanel.js';
import { requirePermission } from '../middlewares/requirePermission.js';
import { errorEmbed } from '../utils/embedBuilder.js';
import { setDefaultTimezone } from '../services/settingsService.js';
import { addChannel } from '../services/channelService.js';
import { getSchedule } from '../services/scheduleService.js';
import logger from '../utils/logger.js';

/**
 * Handle a select menu interaction.
 * @param {import('discord.js').AnySelectMenuInteraction} interaction
 */
export async function handleSelectMenu(interaction) {
  if (!(await requirePermission(interaction))) return;

  const { customId, guildId, values, client } = interaction;

  try {
    // ── Timezone Select ──────────────────────────────────────────────────────
    if (customId === PANEL_IDS.SEL_TIMEZONE) {
      const selectedTz = values[0];
      setDefaultTimezone(guildId, selectedTz);
      logger.info(`[SelectMenuHandler] Default TZ set to "${selectedTz}" by ${interaction.user.tag}`);
      await updatePanel(interaction, guildId);
      return;
    }

    // ── Channel Select (view/manage a channel) ───────────────────────────────
    if (customId === PANEL_IDS.SEL_CHANNEL) {
      const channelId = values[0];

      // If the channel is not yet managed, offer to add it
      const { listChannelsWithStats } = await import('../services/channelService.js');
      const channels = listChannelsWithStats(guildId);
      const isManaged = channels.some((c) => c.channel.channel_id === channelId);

      if (!isManaged) {
        // Auto-add the channel to management
        try {
          await addChannel(client, guildId, channelId);
          logger.info(`[SelectMenuHandler] Auto-added channel ${channelId} via panel`);
        } catch {
          // Channel might not be accessible; still show it selected
        }
      }

      await updatePanel(interaction, guildId, { selectedChannelId: channelId });
      return;
    }

    // ── Schedule Edit Select ─────────────────────────────────────────────────
    if (customId.startsWith(PANEL_IDS.SEL_SCHEDULE_EDIT + ':')) {
      const channelId = customId.split(':').at(-1);
      const scheduleId = parseInt(values[0], 10);
      const schedule = getSchedule(scheduleId);

      if (!schedule) {
        await interaction.reply({ embeds: [errorEmbed('Not Found', 'Schedule not found.')], ephemeral: true });
        return;
      }

      const modal = new ModalBuilder()
        .setCustomId(`${PANEL_IDS.MOD_EDIT_SCHEDULE}:${channelId}:${scheduleId}`)
        .setTitle('✏️ Edit Schedule');

      modal.addComponents(
        new ActionRowBuilder().addComponents(
          new TextInputBuilder()
            .setCustomId('start_time')
            .setLabel('Start Time (HH:MM, 24-hour)')
            .setStyle(TextInputStyle.Short)
            .setValue(schedule.start_time)
            .setRequired(true)
            .setMaxLength(5)
        ),
        new ActionRowBuilder().addComponents(
          new TextInputBuilder()
            .setCustomId('end_time')
            .setLabel('End Time (HH:MM, optional)')
            .setStyle(TextInputStyle.Short)
            .setValue(schedule.end_time ?? '')
            .setRequired(false)
            .setMaxLength(5)
        ),
        new ActionRowBuilder().addComponents(
          new TextInputBuilder()
            .setCustomId('channel_name')
            .setLabel('Channel Name')
            .setStyle(TextInputStyle.Short)
            .setValue(schedule.channel_name)
            .setRequired(true)
            .setMaxLength(100)
        ),
        new ActionRowBuilder().addComponents(
          new TextInputBuilder()
            .setCustomId('timezone')
            .setLabel('Timezone (IANA)')
            .setStyle(TextInputStyle.Short)
            .setValue(schedule.timezone)
            .setRequired(true)
            .setMaxLength(50)
        ),
        new ActionRowBuilder().addComponents(
          new TextInputBuilder()
            .setCustomId('enabled')
            .setLabel('Enabled? (yes / no)')
            .setStyle(TextInputStyle.Short)
            .setValue(schedule.enabled ? 'yes' : 'no')
            .setRequired(true)
            .setMaxLength(3)
        ),
      );

      await interaction.showModal(modal);
      return;
    }

    // ── Schedule Delete Select ───────────────────────────────────────────────
    if (customId.startsWith(PANEL_IDS.SEL_SCHEDULE_DELETE + ':')) {
      const channelId = customId.split(':').at(-1);
      const scheduleId = parseInt(values[0], 10);

      // Show confirmation buttons on the panel
      await updatePanel(interaction, guildId, {
        selectedChannelId: channelId,
        pendingDeleteId: scheduleId,
      });
      return;
    }

  } catch (err) {
    logger.error(`[SelectMenuHandler] Error handling "${customId}": ${err.message}`);
    if (!interaction.replied && !interaction.deferred) {
      await interaction.reply({ embeds: [errorEmbed('Error', err.message)], ephemeral: true });
    }
  }
}
