/**
 * @fileoverview Modal submit handler.
 * Routes modal submissions by customId prefix.
 */

import { PANEL_IDS } from '../panels/panelRenderer.js';
import { updatePanelAfterModal } from '../panels/settingsPanel.js';
import { requirePermission } from '../middlewares/requirePermission.js';
import { errorEmbed } from '../utils/embedBuilder.js';
import { createSchedule, updateSchedule } from '../services/scheduleService.js';
import config from '../config/config.js';
import logger from '../utils/logger.js';

/**
 * Handle a modal submit interaction.
 * @param {import('discord.js').ModalSubmitInteraction} interaction
 */
export async function handleModal(interaction) {
  if (!(await requirePermission(interaction))) return;

  const { customId, guildId } = interaction;

  try {
    // ── Add Schedule Modal ────────────────────────────────────────────────────
    if (customId.startsWith(PANEL_IDS.MOD_ADD_SCHEDULE + ':')) {
      const channelId = customId.split(':').at(-1);

      const startTime = interaction.fields.getTextInputValue('start_time').trim();
      const endTime = interaction.fields.getTextInputValue('end_time').trim() || null;
      const channelName = interaction.fields.getTextInputValue('channel_name').trim();
      const timezone = interaction.fields.getTextInputValue('timezone').trim() || config.defaultTimezone;
      const enabledStr = interaction.fields.getTextInputValue('enabled').trim().toLowerCase();
      const enabled = enabledStr !== 'no' && enabledStr !== 'false' && enabledStr !== '0';

      try {
        const schedule = createSchedule({
          channel_id: channelId,
          start_time: startTime,
          end_time: endTime,
          channel_name: channelName,
          timezone,
          enabled,
        });
        logger.info(`[ModalHandler] Created schedule #${schedule.id} for channel ${channelId} by ${interaction.user.tag}`);
        await updatePanelAfterModal(interaction, guildId, { selectedChannelId: channelId });
      } catch (err) {
        await interaction.reply({ embeds: [errorEmbed('Validation Error', err.message)], ephemeral: true });
      }
      return;
    }

    // ── Edit Schedule Modal ───────────────────────────────────────────────────
    if (customId.startsWith(PANEL_IDS.MOD_EDIT_SCHEDULE + ':')) {
      const parts = customId.split(':');
      // Format: panel:modal:edit_schedule:<channelId>:<scheduleId>
      const channelId = parts[3];
      const scheduleId = parseInt(parts[4], 10);

      const startTime = interaction.fields.getTextInputValue('start_time').trim();
      const endTime = interaction.fields.getTextInputValue('end_time').trim() || null;
      const channelName = interaction.fields.getTextInputValue('channel_name').trim();
      const timezone = interaction.fields.getTextInputValue('timezone').trim() || config.defaultTimezone;
      const enabledStr = interaction.fields.getTextInputValue('enabled').trim().toLowerCase();
      const enabled = enabledStr !== 'no' && enabledStr !== 'false' && enabledStr !== '0';

      try {
        const updated = updateSchedule(scheduleId, {
          start_time: startTime,
          end_time: endTime,
          channel_name: channelName,
          timezone,
          enabled,
        });

        if (!updated) {
          await interaction.reply({ embeds: [errorEmbed('Not Found', 'Schedule not found.')], ephemeral: true });
          return;
        }

        logger.info(`[ModalHandler] Updated schedule #${scheduleId} by ${interaction.user.tag}`);
        await updatePanelAfterModal(interaction, guildId, { selectedChannelId: channelId });
      } catch (err) {
        await interaction.reply({ embeds: [errorEmbed('Validation Error', err.message)], ephemeral: true });
      }
      return;
    }

  } catch (err) {
    logger.error(`[ModalHandler] Error handling modal "${customId}": ${err.message}`);
    if (!interaction.replied && !interaction.deferred) {
      await interaction.reply({ embeds: [errorEmbed('Error', err.message)], ephemeral: true });
    }
  }
}
