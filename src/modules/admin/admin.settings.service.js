import { AdminSettingsRepository } from "./admin.settings.repository.js";

export class AdminSettingsService {
  static async getSupportSettings() {
    return AdminSettingsRepository.getSupportSettings();
  }

  static async updateSupportUsername(username) {
    const normalized = username.trim().replace(/^@/, "");

    if (!/^[a-zA-Z0-9_]{5,32}$/.test(normalized)) {
      throw new Error("Enter a valid Telegram username, without spaces.");
    }

    const supportUsername = `@${normalized}`;
    const supportLink = `https://t.me/${normalized}`;

    await AdminSettingsRepository.set("support_username", supportUsername);
    await AdminSettingsRepository.set("support_link", supportLink);

    return {
      username: supportUsername,
      link: supportLink,
    };
  }

  static async getCommunityLink() {
    return AdminSettingsRepository.get("community_link");
  }

  static async updateCommunityLink(link) {
    const normalized = this.validateTelegramLink(link);

    await AdminSettingsRepository.set("community_link", normalized);

    return normalized;
  }

  static async getChannelLink() {
    return AdminSettingsRepository.get("channel_link");
  }

  static async updateChannelLink(link) {
    const normalized = this.validateTelegramLink(link);

    await AdminSettingsRepository.set("channel_link", normalized);

    return normalized;
  }

  static validateTelegramLink(link) {
    const normalized = link.trim();

    if (!/^https:\/\/t\.me\/[a-zA-Z0-9_+/-]+\/?$/.test(normalized)) {
      throw new Error(
        "Enter a valid Telegram link starting with https://t.me/",
      );
    }

    return normalized;
  }
}
