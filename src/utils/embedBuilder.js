/**
 * @fileoverview Reusable Discord embed factory functions.
 * All embeds should be built using these helpers for consistent styling.
 */

import { EmbedBuilder, Colors } from 'discord.js';

// ─── Brand Colors ─────────────────────────────────────────────────────────────
export const COLORS = {
  primary: 0x5865F2,   // Discord Blurple
  success: 0x57F287,   // Green
  warning: 0xFEE75C,   // Yellow
  danger: 0xED4245,    // Red
  info: 0x5DADE2,      // Light Blue
  muted: 0x99AAB5,     // Grey
  panel: 0x2C2F33,     // Dark panel background
};

/**
 * Create a success embed.
 * @param {string} title
 * @param {string} description
 * @returns {EmbedBuilder}
 */
export function successEmbed(title, description) {
  return new EmbedBuilder()
    .setColor(COLORS.success)
    .setTitle(`✅ ${title}`)
    .setDescription(description)
    .setTimestamp();
}

/**
 * Create an error embed.
 * @param {string} title
 * @param {string} description
 * @returns {EmbedBuilder}
 */
export function errorEmbed(title, description) {
  return new EmbedBuilder()
    .setColor(COLORS.danger)
    .setTitle(`❌ ${title}`)
    .setDescription(description)
    .setTimestamp();
}

/**
 * Create a warning embed.
 * @param {string} title
 * @param {string} description
 * @returns {EmbedBuilder}
 */
export function warningEmbed(title, description) {
  return new EmbedBuilder()
    .setColor(COLORS.warning)
    .setTitle(`⚠️ ${title}`)
    .setDescription(description)
    .setTimestamp();
}

/**
 * Create an info embed.
 * @param {string} title
 * @param {string} description
 * @returns {EmbedBuilder}
 */
export function infoEmbed(title, description) {
  return new EmbedBuilder()
    .setColor(COLORS.info)
    .setTitle(`ℹ️ ${title}`)
    .setDescription(description)
    .setTimestamp();
}

/**
 * Create a neutral/muted embed.
 * @param {string} title
 * @param {string} description
 * @returns {EmbedBuilder}
 */
export function neutralEmbed(title, description) {
  return new EmbedBuilder()
    .setColor(COLORS.muted)
    .setTitle(title)
    .setDescription(description)
    .setTimestamp();
}

/**
 * Create a permission denied embed.
 * @returns {EmbedBuilder}
 */
export function permissionDeniedEmbed() {
  return errorEmbed(
    'Permission Denied',
    'You need **Administrator** or **Manage Guild** permission to use this command.'
  );
}

/**
 * Truncate a string to a maximum length with ellipsis.
 * @param {string} str
 * @param {number} maxLen
 * @returns {string}
 */
export function truncate(str, maxLen = 100) {
  if (str.length <= maxLen) return str;
  return str.slice(0, maxLen - 3) + '...';
}
