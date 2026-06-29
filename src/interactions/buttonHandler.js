/**
 * @fileoverview Button interaction handler.
 * Routes button interactions by customId prefix to the appropriate action.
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
import { successEmbed, errorEmbed } from '../utils/embedBuilder.js';
import { setSchedulerEnabled } from '../services/settingsService.js';
import { setChannelEnabled, removeChannel, addChannel } from '../services/channelService.js';
import { deleteSchedule, getSchedule } from '../services/scheduleService.js';
import { forceTick, reloadScheduler } from '../scheduler/schedulerEngine.js';
import logger from '../utils/logger.js';

/**
 * Handle a button interaction.
 * @param {import('discord.js').ButtonInteraction} interaction
 */
export async function handleButton(interaction) {
  if (!(await requirePermission(interaction))) return;

  const { customId, guildId, client } = interaction;

  try {
    // ── Global Scheduler Controls ───────────────────────────────────────────
    if (customId === PANEL_IDS.BTN_ENABLE) {
      setSchedulerEnabled(guildId, true);
      logger.info(`[ButtonHandler] Scheduler ENABLED by ${interaction.user.tag} in guild ${guildId}`);
      await updatePanel(interaction, guildId);
      return;
    }

    if (customId === PANEL_IDS.BTN_DISABLE) {
      setSchedulerEnabled(guildId, false);
      logger.info(`[ButtonHandler] Scheduler DISABLED by ${interaction.user.tag} in guild ${guildId}`);
      await updatePanel(interaction, guildId);
      return;
    }

    if (customId === PANEL_IDS.BTN_RELOAD) {
      await interaction.deferUpdate();
      await reloadScheduler();
      const payload = (await import('../panels/panelRenderer.js')).renderPanel(guildId);
      await interaction.editReply(payload);
      return;
    }

    if (customId === PANEL_IDS.BTN_FORCE) {
      await interaction.deferUpdate();
      await forceTick();
      const payload = (await import('../panels/panelRenderer.js')).renderPanel(guildId);
      await interaction.editReply(payload);
      return;
    }

    // ── Add Schedule Button → opens Modal ───────────────────────────────────
    if (customId.startsWith(PANEL_IDS.BTN_ADD_SCHEDULE + ':')) {
      const channelId = customId.split(':').at(-1);

      const modal = new ModalBuilder()
        .setCustomId(`${PANEL_IDS.MOD_ADD_SCHEDULE}:${channelId}`)
        .setTitle('➕ Add Schedule');

      modal.addComponents(
        new ActionRowBuilder().addComponents(
          new TextInputBuilder()
            .setCustomId('start_time')
            .setLabel('Start Time (HH:MM, 24-hour)')
            .setStyle(TextInputStyle.Short)
            .setPlaceholder('06:00')
            .setRequired(true)
            .setMaxLength(5)
        ),
        new ActionRowBuilder().addComponents(
          new TextInputBuilder()
            .setCustomId('end_time')
            .setLabel('End Time (HH:MM, optional)')
            .setStyle(TextInputStyle.Short)
            .setPlaceholder('18:00')
            .setRequired(false)
            .setMaxLength(5)
        ),
        new ActionRowBuilder().addComponents(
          new TextInputBuilder()
            .setCustomId('channel_name')
            .setLabel('Channel Name')
            .setStyle(TextInputStyle.Short)
            .setPlaceholder('☀️ Morning Coffee')
            .setRequired(true)
            .setMaxLength(100)
        ),
        new ActionRowBuilder().addComponents(
          new TextInputBuilder()
            .setCustomId('timezone')
            .setLabel('Timezone (IANA, leave blank for default)')
            .setStyle(TextInputStyle.Short)
            .setPlaceholder('Asia/Jakarta')
            .setRequired(false)
            .setMaxLength(50)
        ),
        new ActionRowBuilder().addComponents(
          new TextInputBuilder()
            .setCustomId('enabled')
            .setLabel('Enabled? (yes / no)')
            .setStyle(TextInputStyle.Short)
            .setPlaceholder('yes')
            .setValue('yes')
            .setRequired(true)
            .setMaxLength(3)
        ),
      );

      await interaction.showModal(modal);
      return;
    }

    // ── Toggle Channel Enable/Disable ───────────────────────────────────────
    if (customId.startsWith(PANEL_IDS.BTN_TOGGLE_CHANNEL + ':')) {
      const channelId = customId.split(':').at(-1);
      const { listChannelsWithStats } = await import('../services/channelService.js');
      const channels = listChannelsWithStats(guildId);
      const entry = channels.find((c) => c.channel.channel_id === channelId);

      if (!entry) {
        await interaction.reply({ embeds: [errorEmbed('Not Found', 'Channel is not managed.')], ephemeral: true });
        return;
      }

      const newEnabled = entry.channel.enabled === 0;
      setChannelEnabled(channelId, newEnabled);
      await updatePanel(interaction, guildId, { selectedChannelId: channelId });
      return;
    }

    // ── Add/Remove Channel ──────────────────────────────────────────────────
    if (customId.startsWith(PANEL_IDS.BTN_REMOVE_CHANNEL + ':')) {
      const channelId = customId.split(':').at(-1);
      const { listChannelsWithStats } = await import('../services/channelService.js');
      const channels = listChannelsWithStats(guildId);
      const isManaged = channels.some((c) => c.channel.channel_id === channelId);

      if (isManaged) {
        removeChannel(channelId);
        await updatePanel(interaction, guildId);
      } else {
        // Add channel to bot management
        try {
          await addChannel(client, guildId, channelId);
          await updatePanel(interaction, guildId, { selectedChannelId: channelId });
        } catch (err) {
          await interaction.reply({ embeds: [errorEmbed('Error', err.message)], ephemeral: true });
        }
      }
      return;
    }

    // ── Confirm Schedule Delete ─────────────────────────────────────────────
    if (customId.startsWith(PANEL_IDS.BTN_CONFIRM_DELETE + ':')) {
      const parts = customId.split(':');
      // Format: panel:schedule:confirm_delete:<channelId>:<scheduleId>
      const channelId = parts[3];
      const scheduleId = parseInt(parts[4], 10);

      deleteSchedule(scheduleId);
      logger.info(`[ButtonHandler] Deleted schedule #${scheduleId} by ${interaction.user.tag}`);
      await updatePanel(interaction, guildId, { selectedChannelId: channelId });
      return;
    }

    // ── Cancel Delete ───────────────────────────────────────────────────────
    if (customId.startsWith(PANEL_IDS.BTN_CANCEL_DELETE + ':')) {
      const channelId = customId.split(':').at(-1);
      await updatePanel(interaction, guildId, { selectedChannelId: channelId });
      return;
    }

  } catch (err) {
    logger.error(`[ButtonHandler] Error handling button "${customId}": ${err.message}`);
    if (!interaction.replied && !interaction.deferred) {
      await interaction.reply({ embeds: [errorEmbed('Error', err.message)], ephemeral: true });
    }
  }
}
