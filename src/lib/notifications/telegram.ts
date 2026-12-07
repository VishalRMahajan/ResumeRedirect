import "server-only";
import { notificationConfig } from "./config";
import { escapeHtml, notificationDetails } from "./format";
import type { ResumeNotificationEvent } from "./types";

function formatTelegramMessage(event: ResumeNotificationEvent) {
  if (event.isTest) {
    return [
      "🧪 <b>Test notification</b>",
      "",
      "Telegram notifications are configured correctly.",
    ].join("\n");
  }

  const { source, date, time, resumeUrl } = notificationDetails(event);
  const lines = [
    "📄 <b>Resume opened</b>",
    "",
    `<b>Source:</b> ${escapeHtml(source)}`,
    "",
    `<b>Date:</b> ${escapeHtml(date)}`,
    "",
    `<b>Time:</b> ${escapeHtml(time)}`,
  ];

  if (resumeUrl) {
    lines.push(
      "",
      `<b>Resume:</b> <a href="${escapeHtml(resumeUrl)}">Open resume</a>`,
    );
  }

  return lines.join("\n");
}

export async function sendTelegramNotification(event: ResumeNotificationEvent) {
  const { botToken, chatId } = notificationConfig.telegram;
  const message = formatTelegramMessage(event);

  let response: Response;
  try {
    response = await fetch(
      `https://api.telegram.org/bot${botToken}/sendMessage`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: chatId,
          text: message,
          parse_mode: "HTML",
          disable_web_page_preview: true,
        }),
        signal: AbortSignal.timeout(5000),
      },
    );
  } catch (error) {
    throw new Error(
      error instanceof DOMException && error.name === "TimeoutError"
        ? "telegram_request_timeout"
        : "telegram_request_failed",
    );
  }

  if (!response.ok) throw new Error("telegram_api_rejected_request");

  const result: unknown = await response.json().catch(() => null);
  if (
    !result ||
    typeof result !== "object" ||
    !("ok" in result) ||
    result.ok !== true
  ) {
    throw new Error("telegram_api_rejected_request");
  }
}
