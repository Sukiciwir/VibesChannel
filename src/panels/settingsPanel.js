/**
 * @fileoverview Settings Panel — high-level helpers for sending and updating the panel.
 */

import { renderPanel } from './panelRenderer.js';
import logger from '../utils/logger.js';

/**
 * Send the settings panel to a channel (initial post).
 * @param {import('discord.js').TextChannel} channel
 * @param {string} guildId
 * @returns {Promise<import('discord.js').Message>}
 */
export async function sendSettingsPanel(channel, guildId) {
  const payload = renderPanel(guildId);
  const message = await channel.send(payload);
  logger.info(`[Panel] Settings panel posted in channel ${channel.id} (guild ${guildId})`);
  return message;
}

/**
 * Update an existing panel interaction in-place.
 * Use interaction.update() so the message is edited without sending a new one.
 *
 * @param {import('discord.js').ButtonInteraction | import('discord.js').StringSelectMenuInteraction | import('discord.js').ChannelSelectMenuInteraction} interaction
 * @param {string} guildId
 * @param {{ selectedChannelId?: string | null, pendingDeleteId?: number | null }} [state]
 * @returns {Promise<void>}
 */
export async function updatePanel(interaction, guildId, state = {}) {
  const payload = renderPanel(guildId, state);
  await interaction.update(payload);
}

/**
 * Update the panel after a modal submit (modals can't use .update(), use .editReply()).
 * @param {import('discord.js').ModalSubmitInteraction} interaction
 * @param {string} guildId
 * @param {{ selectedChannelId?: string | null }} [state]
 * @returns {Promise<void>}
 */
export async function updatePanelAfterModal(interaction, guildId, state = {}) {
  await interaction.deferUpdate();
  const payload = renderPanel(guildId, state);
  await interaction.editReply(payload);
}
