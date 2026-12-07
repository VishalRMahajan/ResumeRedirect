import "server-only";
import type { NotificationConfig } from "./types";

const emailUser = process.env.EMAIL_USER?.trim() ?? "";
const emailPassword = process.env.EMAIL_PASSWORD ?? "";
const emailRecipient = process.env.NOTIFICATION_EMAIL?.trim() || emailUser;
const botToken = process.env.TELEGRAM_BOT_TOKEN?.trim() ?? "";
const chatId = process.env.TELEGRAM_CHAT_ID?.trim() ?? "";

const validEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
const validBotToken = (value: string) => /^\d+:[A-Za-z0-9_-]{20,}$/.test(value);
const validTelegramChatId = (value: string) =>
  /^\d{1,16}$/.test(value) &&
  Number.isSafeInteger(Number(value)) &&
  Number(value) > 0;

export const notificationConfig: NotificationConfig = {
  email: {
    enabled: process.env.EMAIL_NOTIFICATIONS_ENABLED !== "false",
    configured: Boolean(emailUser && emailPassword && emailRecipient),
    valid: Boolean(
      emailUser &&
      emailPassword &&
      validEmail(emailUser) &&
      validEmail(emailRecipient),
    ),
    user: emailUser,
    password: emailPassword,
    recipient: emailRecipient,
  },
  telegram: {
    enabled: process.env.TELEGRAM_NOTIFICATIONS_ENABLED === "true",
    configured: Boolean(botToken && chatId),
    valid: Boolean(
      botToken &&
      chatId &&
      validBotToken(botToken) &&
      validTelegramChatId(chatId),
    ),
    botToken,
    chatId,
  },
};

export function getChannelStatus(channel: "email" | "telegram") {
  const config = notificationConfig[channel];
  if (!config.enabled) return "disabled" as const;
  if (!config.configured) return "needs_configuration" as const;
  if (!config.valid) return "invalid_configuration" as const;
  return "ready" as const;
}
