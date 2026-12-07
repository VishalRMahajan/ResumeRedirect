import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { notificationConfig } from "@/lib/notifications/config";
import { readJsonBody } from "@/lib/notifications/read-json-body";

export const runtime = "nodejs";

const GIF_URL = "https://media1.tenor.com/m/pNFqGBftNHEAAAAd/nick-confused.gif";
const UNAUTHORIZED_CAPTION =
  "Who invited you bro? 💀\n\nIf you need anything, directly message @vishalrmahajan.";
const MAX_BODY_BYTES = 16_384;
const UPDATE_WINDOW_MS = 10 * 60 * 1000;
const processedUpdates = new Map<number, number>();

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function hasValidWebhookSecret(request: Request) {
  const configuredSecret = process.env.TELEGRAM_WEBHOOK_SECRET?.trim() ?? "";
  const providedSecret =
    request.headers.get("x-telegram-bot-api-secret-token") ?? "";

  if (
    configuredSecret.length < 32 ||
    configuredSecret.length > 256 ||
    !/^[A-Za-z0-9_-]+$/.test(configuredSecret) ||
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

async function telegramRequest(
  method: "sendAnimation" | "sendMessage",
  payload: Record<string, number | string>,
) {
  const { botToken } = notificationConfig.telegram;

  try {
    const response = await fetch(
      `https://api.telegram.org/bot${botToken}/${method}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(4000),
      },
    );
    if (!response.ok) return false;

    const result: unknown = await response.json().catch(() => null);
    return isRecord(result) && result.ok === true;
  } catch {
    return false;
  }
}

async function replyToUnauthorizedChat(chatId: number) {
  const animationSent = await telegramRequest("sendAnimation", {
    chat_id: chatId,
    animation: GIF_URL,
    caption: UNAUTHORIZED_CAPTION,
  });
  if (animationSent) return;

  const textSent = await telegramRequest("sendMessage", {
    chat_id: chatId,
    text: UNAUTHORIZED_CAPTION,
  });
  if (!textSent) {
    console.error("[telegram-webhook] unauthorized response delivery failed", {
      code: "telegram_delivery_failed",
    });
  }
}

export async function POST(request: Request) {
  if (!hasValidWebhookSecret(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > MAX_BODY_BYTES) {
    return NextResponse.json({ error: "Invalid request" }, { status: 413 });
  }

  const parsedBody = await readJsonBody(request, MAX_BODY_BYTES);
  if (!parsedBody.ok || !isRecord(parsedBody.value)) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const update = parsedBody.value;
  const message = update.message;
  if (
    typeof update.update_id !== "number" ||
    !Number.isSafeInteger(update.update_id) ||
    !isRecord(message) ||
    !isRecord(message.chat) ||
    typeof message.chat.id !== "number" ||
    !Number.isSafeInteger(message.chat.id)
  ) {
    return NextResponse.json({ ok: true });
  }

  if (isRecord(message.from) && message.from.is_bot === true) {
    return NextResponse.json({ ok: true });
  }

  if (isDuplicateUpdate(update.update_id)) {
    return NextResponse.json({ ok: true });
  }

  const telegram = notificationConfig.telegram;
  if (!telegram.valid || String(message.chat.id) === telegram.chatId) {
    return NextResponse.json({ ok: true });
  }

  await replyToUnauthorizedChat(message.chat.id);
  return NextResponse.json({ ok: true });
}
