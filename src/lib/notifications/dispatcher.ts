import "server-only";
import { getChannelStatus } from "./config";
import { sendEmailNotification } from "./email";
import { sendTelegramNotification } from "./telegram";
import type { NotificationChannel, ResumeNotificationEvent } from "./types";

const handledEvents = new Map<string, number>();
const DEDUPLICATION_WINDOW_MS = 10 * 60 * 1000;

function isDuplicate(eventId: string) {
  const now = Date.now();
  for (const [id, expiresAt] of handledEvents) {
    if (expiresAt <= now) handledEvents.delete(id);
  }

  if (handledEvents.has(eventId)) return true;
  if (handledEvents.size >= 10_000) {
    const oldestEvent = handledEvents.keys().next().value;
    if (oldestEvent) handledEvents.delete(oldestEvent);
  }
  handledEvents.set(eventId, now + DEDUPLICATION_WINDOW_MS);
  return false;
}

async function sendToChannel(
  channel: NotificationChannel,
  event: ResumeNotificationEvent,
) {
  const status = getChannelStatus(channel);
  if (status === "disabled") return;
  if (status !== "ready") {
    console.warn("[notifications] channel unavailable", {
      channel,
      reason: status,
    });
    return;
  }

  try {
    if (channel === "email") await sendEmailNotification(event);
    else await sendTelegramNotification(event);
  } catch (error) {
    const knownCodes = new Set([
      "email_delivery_failed",
      "telegram_request_timeout",
      "telegram_request_failed",
      "telegram_api_rejected_request",
    ]);
    const code =
      error instanceof Error && knownCodes.has(error.message)
        ? error.message
        : "delivery_failed";
    console.error("[notifications] delivery failed", { channel, code });
  }
}

export async function dispatchResumeNotification(
  event: ResumeNotificationEvent,
) {
  if (isDuplicate(event.eventId)) {
    return { duplicate: true };
  }

  await Promise.all([
    sendToChannel("email", event),
    sendToChannel("telegram", event),
  ]);
  return { duplicate: false };
}
