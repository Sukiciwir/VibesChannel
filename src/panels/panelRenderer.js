/**
 * @fileoverview Settings Panel Renderer.
 * Builds the complete interactive embed + Discord components for the settings panel.
 * The panel is a persistent message that updates in-place on every interaction.
 */

import {
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  StringSelectMenuBuilder,
  ChannelSelectMenuBuilder,
  ButtonStyle,
  ChannelType,
} from 'discord.js';

import { COLORS } from '../utils/embedBuilder.js';
import { getTimezoneOptions, nextTickTime } from '../utils/timeUtils.js';
import { isSchedulerEnabled, getDefaultTimezone } from '../services/settingsService.js';
import { listChannelsWithStats } from '../services/channelService.js';
import { getSchedulesByChannel } from '../repositories/scheduleRepository.js';
import { getSchedulerStatus } from '../scheduler/schedulerEngine.js';
import config from '../config/config.js';

// ─── Custom ID prefixes (used for routing in interaction handlers) ────────────
export const PANEL_IDS = {
  // Buttons
  BTN_ENABLE:          'panel:scheduler:enable',
  BTN_DISABLE:         'panel:scheduler:disable',
  BTN_RELOAD:          'panel:scheduler:reload',
  BTN_FORCE:           'panel:scheduler:force',
  BTN_ADD_CHANNEL:     'panel:channel:add_modal',   // opens channel select + confirm
  BTN_ADD_SCHEDULE:    'panel:schedule:add',         // opens modal
  BTN_TOGGLE_CHANNEL:  'panel:channel:toggle',       // enable/disable selected channel
  BTN_REMOVE_CHANNEL:  'panel:channel:remove',       // remove selected channel
  BTN_CONFIRM_DELETE:  'panel:schedule:confirm_delete',
  BTN_CANCEL_DELETE:   'panel:schedule:cancel_delete',

  // Select Menus
  SEL_TIMEZONE:        'panel:tz:select',
  SEL_CHANNEL:         'panel:channel:select',
  SEL_SCHEDULE_EDIT:   'panel:schedule:edit_select',
  SEL_SCHEDULE_DELETE: 'panel:schedule:delete_select',

  // Modals
  MOD_ADD_SCHEDULE:    'panel:modal:add_schedule',
  MOD_EDIT_SCHEDULE:   'panel:modal:edit_schedule',
};

/**
 * Render the full settings panel message payload.
 * @param {string} guildId
 * @param {{ selectedChannelId?: string | null, pendingDeleteId?: number | null }} [state]
 * @returns {{ embeds: EmbedBuilder[], components: ActionRowBuilder[] }}
 */
export function renderPanel(guildId, state = {}) {
  const { selectedChannelId = null, pendingDeleteId = null } = state;

  const schedulerEnabled = isSchedulerEnabled(guildId);
  const defaultTz = getDefaultTimezone(guildId);
  const status = getSchedulerStatus();
  const channels = listChannelsWithStats(guildId);

  // ── Build main embed ──────────────────────────────────────────────────────
  const embed = new EmbedBuilder()
    .setColor(schedulerEnabled ? COLORS.success : COLORS.danger)
    .setTitle('⚙️  VibesChannel — Settings Panel')
    .setDescription(
      schedulerEnabled
        ? '> 🟢 **Scheduler is active.** Channels are being managed automatically.'
        : '> 🔴 **Scheduler is disabled.** No channels will be renamed.'
    )
    .addFields(
      {
        name: '📊 Status',
        value: [
          `**Scheduler:** ${schedulerEnabled ? '✅ Enabled' : '❌ Disabled'}`,
          `**Default Timezone:** \`${defaultTz}\``,
          `**Managed Channels:** ${channels.length}`,
          `**Last Tick:** ${status.lastTickAt ? `<t:${Math.floor(status.lastTickAt.getTime() / 1000)}:R>` : 'Not yet'}`,
          `**Next Tick:** ~${status.nextTickAt}`,
          `**Total Ticks:** ${status.tickCount}`,
        ].join('\n'),
        inline: false,
      },
      {
        name: '📋 Managed Channels',
        value: channels.length === 0
          ? '*No channels added yet. Use the selector below to add one.*'
          : channels.map((c) => {
              const icon = c.channel.enabled ? '🟢' : '🔴';
              return `${icon} <#${c.channel.channel_id}> — ${c.enabledScheduleCount}/${c.scheduleCount} schedules active`;
            }).join('\n'),
        inline: false,
      }
    )
    .setFooter({ text: 'VibesChannel Bot • Settings Panel • Interactions update this message in-place' })
    .setTimestamp();

  // If a channel is selected, show its schedules
  if (selectedChannelId) {
    const schedules = getSchedulesByChannel(selectedChannelId);
    const scheduleLines = schedules.length === 0
      ? ['*No schedules yet. Click ➕ Add Schedule to create one.*']
      : schedules.map((s) => {
          const icon = s.enabled ? '✅' : '❌';
          const endStr = s.end_time ? ` → ${s.end_time}` : '';
          return `${icon} \`${s.start_time}${endStr}\` → **${s.channel_name}**`;
        });

    embed.addFields({
      name: `📅 Schedules for <#${selectedChannelId}>`,
      value: scheduleLines.join('\n').slice(0, 1024),
      inline: false,
    });
  }

  // ── Build components ──────────────────────────────────────────────────────
  const components = [];

  // Row 1: Global controls
  const row1 = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId(PANEL_IDS.BTN_ENABLE)
      .setLabel('Enable Scheduler')
      .setEmoji('🟢')
      .setStyle(schedulerEnabled ? ButtonStyle.Secondary : ButtonStyle.Success)
      .setDisabled(schedulerEnabled),

    new ButtonBuilder()
      .setCustomId(PANEL_IDS.BTN_DISABLE)
      .setLabel('Disable Scheduler')
      .setEmoji('🔴')
      .setStyle(!schedulerEnabled ? ButtonStyle.Secondary : ButtonStyle.Danger)
      .setDisabled(!schedulerEnabled),

    new ButtonBuilder()
      .setCustomId(PANEL_IDS.BTN_RELOAD)
      .setLabel('Reload')
      .setEmoji('🔄')
      .setStyle(ButtonStyle.Primary),

    new ButtonBuilder()
      .setCustomId(PANEL_IDS.BTN_FORCE)
      .setLabel('Force Run')
      .setEmoji('⚡')
      .setStyle(ButtonStyle.Primary),
  );
  components.push(row1);

  // Row 2: Timezone selector
  const tzOptions = getTimezoneOptions();
  const currentTzOption = tzOptions.find((t) => t.value === defaultTz);
  const row2 = new ActionRowBuilder().addComponents(
    new StringSelectMenuBuilder()
      .setCustomId(PANEL_IDS.SEL_TIMEZONE)
      .setPlaceholder(`🌍 Timezone: ${currentTzOption?.label ?? defaultTz}`)
      .addOptions(tzOptions.map((tz) => ({
        label: tz.label,
        value: tz.value,
        default: tz.value === defaultTz,
      })))
  );
  components.push(row2);

  // Row 3: Channel selector (voice + text channels)
  const row3 = new ActionRowBuilder().addComponents(
    new ChannelSelectMenuBuilder()
      .setCustomId(PANEL_IDS.SEL_CHANNEL)
      .setPlaceholder('📌 Select a channel to manage / view schedules')
      .setChannelTypes(ChannelType.GuildVoice, ChannelType.GuildText, ChannelType.GuildStageVoice)
  );
  components.push(row3);

  // Row 4: Schedule management (only if a channel is selected)
  if (selectedChannelId) {
    const schedules = getSchedulesByChannel(selectedChannelId);
    const channelEntry = channels.find((c) => c.channel.channel_id === selectedChannelId);
    const isManaged = !!channelEntry;
    const isEnabled = channelEntry?.channel?.enabled === 1;

    const row4 = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId(`${PANEL_IDS.BTN_ADD_SCHEDULE}:${selectedChannelId}`)
        .setLabel('Add Schedule')
        .setEmoji('➕')
        .setStyle(ButtonStyle.Success)
        .setDisabled(!isManaged),

      new ButtonBuilder()
        .setCustomId(`${PANEL_IDS.BTN_TOGGLE_CHANNEL}:${selectedChannelId}`)
        .setLabel(isEnabled ? 'Disable Channel' : 'Enable Channel')
        .setEmoji(isEnabled ? '🔴' : '🟢')
        .setStyle(isEnabled ? ButtonStyle.Danger : ButtonStyle.Success)
        .setDisabled(!isManaged),

      new ButtonBuilder()
        .setCustomId(`${PANEL_IDS.BTN_REMOVE_CHANNEL}:${selectedChannelId}`)
        .setLabel(isManaged ? 'Remove Channel' : 'Add to Bot')
        .setEmoji(isManaged ? '🗑️' : '➕')
        .setStyle(isManaged ? ButtonStyle.Danger : ButtonStyle.Primary),
    );
    components.push(row4);

    // Row 5: Edit/Delete schedule select menus (only if there are schedules)
    if (schedules.length > 0) {
      const scheduleOptions = schedules.slice(0, 25).map((s) => ({
        label: `${s.start_time} → ${s.channel_name}`,
        description: `${s.enabled ? '✅ Enabled' : '❌ Disabled'} · TZ: ${s.timezone}`,
        value: String(s.id),
      }));

      // Determine if we're in delete confirmation mode
      if (pendingDeleteId !== null) {
        const pending = schedules.find((s) => s.id === pendingDeleteId);
        const row5 = new ActionRowBuilder().addComponents(
          new ButtonBuilder()
            .setCustomId(`${PANEL_IDS.BTN_CONFIRM_DELETE}:${selectedChannelId}:${pendingDeleteId}`)
            .setLabel(`Confirm Delete "${pending?.channel_name ?? ''}"`)
            .setEmoji('🗑️')
            .setStyle(ButtonStyle.Danger),

          new ButtonBuilder()
            .setCustomId(`${PANEL_IDS.BTN_CANCEL_DELETE}:${selectedChannelId}`)
            .setLabel('Cancel')
            .setEmoji('✖️')
            .setStyle(ButtonStyle.Secondary),
        );
        components.push(row5);
      } else {
        const row5 = new ActionRowBuilder().addComponents(
          new StringSelectMenuBuilder()
            .setCustomId(`${PANEL_IDS.SEL_SCHEDULE_EDIT}:${selectedChannelId}`)
            .setPlaceholder('✏️ Select a schedule to edit...')
            .addOptions(scheduleOptions)
        );
        components.push(row5);

        // Row 6: Delete select (only add if we have room — max 5 action rows)
        if (components.length < 5) {
          const row6 = new ActionRowBuilder().addComponents(
            new StringSelectMenuBuilder()
              .setCustomId(`${PANEL_IDS.SEL_SCHEDULE_DELETE}:${selectedChannelId}`)
              .setPlaceholder('🗑️ Select a schedule to delete...')
              .addOptions(scheduleOptions)
          );
          components.push(row6);
        }
      }
    }
  }

  return { embeds: [embed], components };
}
