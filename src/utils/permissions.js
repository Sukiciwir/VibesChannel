/**
 * @fileoverview Permission checking utilities for Discord interactions.
 */

import { PermissionFlagsBits } from 'discord.js';

/**
 * Check if a GuildMember has Administrator or Manage Guild permission.
 * @param {import('discord.js').GuildMember} member
 * @returns {boolean}
 */
export function hasAdminPermission(member) {
  return (
    member.permissions.has(PermissionFlagsBits.Administrator) ||
    member.permissions.has(PermissionFlagsBits.ManageGuild)
  );
}

/**
 * Check if the bot has the ManageChannels permission in a given channel.
 * @param {import('discord.js').GuildChannel} channel
 * @param {import('discord.js').GuildMember} botMember
 * @returns {boolean}
 */
export function botCanManageChannel(channel, botMember) {
  return channel.permissionsFor(botMember)?.has(PermissionFlagsBits.ManageChannels) ?? false;
}
