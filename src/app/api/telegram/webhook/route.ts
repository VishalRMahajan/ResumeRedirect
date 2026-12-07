import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import {
  isTelegramWebhookSecretConfigured,
  notificationConfig,
} from "@/lib/notifications/config";
import {
  getClientAddress,
  isRateLimited,
} from "@/lib/notifications/rate-limit";
import { readJsonBody } from "@/lib/notifications/read-json-body";

export const runtime = "nodejs";

const processedUpdates = new Map<number, number>();
const UPDATE_WINDOW_MS = 10 * 60 * 1000;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function hasValidWebhookSecret(request: Request) {
  const configuredSecret = process.env.TELEGRAM_WEBHOOK_SECRET;
  const providedSecret = request.headers.get("x-telegram-bot-api-secret-token");
  if (
    !configuredSecret ||
    !isTelegramWebhookSecretConfigured() ||
    !providedSecret
  ) {
    return false;
  }

  const provided = Buffer.from(providedSecret);
  const configured = Buffer.from(configuredSecret);
  return (
    provided.length === configured.length &&
    timingSafeEqual(provided, configured)
  );
}

function isDuplicateUpdate(updateId: number) {
  const now = Date.now();
  for (const [id, expiresAt] of processedUpdates) {
    if (expiresAt <= now) processedUpdates.delete(id);
  }

  if (processedUpdates.has(updateId)) return true;
  if (processedUpdates.size >= 10_000) {
    const oldestUpdate = processedUpdates.keys().next().value;
    if (oldestUpdate !== undefined) processedUpdates.delete(oldestUpdate);
  }
  processedUpdates.set(updateId, now + UPDATE_WINDOW_MS);
  return false;
}

async function sendOwnerReply(text: string) {
  const { botToken, chatId } = notificationConfig.telegram;
  try {
    const response = await fetch(
      `https://api.telegram.org/bot${botToken}/sendMessage`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chat_id: chatId, text }),
        signal: AbortSignal.timeout(5000),
      },
    );
    if (!response.ok) throw new Error("telegram_reply_failed");

    const result: unknown = await response.json().catch(() => null);
    if (
      !result ||
      typeof result !== "object" ||
      !("ok" in result) ||
      result.ok !== true
    ) {
      throw new Error("telegram_reply_failed");
    }
  } catch {
    console.error("[telegram-webhook] owner reply failed", {
      code: "telegram_reply_failed",
    });
  }
}

export async function POST(request: Request) {
  if (!hasValidWebhookSecret(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const clientAddress = getClientAddress(request);
  if (isRateLimited(`telegram-webhook:${clientAddress}`, 60, 60_000)) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }

  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > 16_384) {
    return NextResponse.json({ error: "Invalid request" }, { status: 413 });
  }

  const parsedBody = await readJsonBody(request, 16_384);
  if (!parsedBody.ok || !isRecord(parsedBody.value)) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const update = parsedBody.value;
  const message = update.message;
  if (!isRecord(message)) {
    return NextResponse.json({ error: "Unsupported update" }, { status: 400 });
  }

  if (
    typeof update.update_id !== "number" ||
    !Number.isSafeInteger(update.update_id) ||
    !isRecord(message.from) ||
    !isRecord(message.chat) ||
    typeof message.from.id !== "number" ||
    !Number.isSafeInteger(message.from.id) ||
    typeof message.chat.id !== "number" ||
    !Number.isSafeInteger(message.chat.id)
  ) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const telegram = notificationConfig.telegram;
  const senderId = String(message.from.id);
  const messageChatId = String(message.chat.id);
  if (
    !telegram.configured ||
    !telegram.valid ||
    senderId !== telegram.ownerId ||
    messageChatId !== telegram.ownerId ||
    messageChatId !== telegram.chatId ||
    message.chat.type !== "private"
  ) {
    return NextResponse.json({ ok: true });
  }

  if (
    isRateLimited(`telegram-owner:${telegram.ownerId}`, 10, 60_000) ||
    isDuplicateUpdate(update.update_id)
  ) {
    return NextResponse.json({ ok: true });
  }

  if (typeof message.text !== "string") {
    return NextResponse.json({ ok: true });
  }

  const command = message.text
    .trim()
    .split(/\s+/, 1)[0]
    .split("@", 1)[0]
    .toLowerCase();
  const replies: Record<string, string> = {
    "/start":
      "ResumeRedirect Telegram notifications are configured for this owner.",
    "/help":
      "Available commands: /start, /help, /unlink. Only the configured owner can use this bot.",
    "/unlink":
      "To unlink Telegram, disable TELEGRAM_NOTIFICATIONS_ENABLED or remove the Telegram environment variables in your deployment, then redeploy.",
  };
  const reply = replies[command];
  if (reply) await sendOwnerReply(reply);

  return NextResponse.json({ ok: true });
}
