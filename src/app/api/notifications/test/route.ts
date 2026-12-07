import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { getChannelStatus } from "@/lib/notifications/config";
import { sendTestNotification } from "@/lib/notifications/dispatcher";
import type { NotificationChannel } from "@/lib/notifications/types";
import {
  getClientAddress,
  isRateLimited,
} from "@/lib/notifications/rate-limit";
import { readJsonBody } from "@/lib/notifications/read-json-body";

export const runtime = "nodejs";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isValidSecret(provided: unknown, configured: string | undefined) {
  if (typeof provided !== "string" || !configured || configured.length < 32) {
    return false;
  }

  const providedBuffer = Buffer.from(provided);
  const configuredBuffer = Buffer.from(configured);
  return (
    providedBuffer.length === configuredBuffer.length &&
    timingSafeEqual(providedBuffer, configuredBuffer)
  );
}

export async function POST(request: Request) {
  const configuredSecret = process.env.NOTIFICATION_TEST_SECRET;
  if (!configuredSecret || configuredSecret.length < 32) {
    return NextResponse.json(
      { error: "Notification tests are not configured" },
      { status: 503 },
    );
  }

  if (
    isRateLimited(`test-attempt:${getClientAddress(request)}`, 10, 60 * 60_000)
  ) {
    return NextResponse.json(
      { error: "Too many attempts. Try again later." },
      { status: 429 },
    );
  }

  const parsedBody = await readJsonBody(request, 1024);
  if (!parsedBody.ok) {
    return NextResponse.json(
      { error: "Invalid request" },
      { status: parsedBody.reason === "too_large" ? 413 : 400 },
    );
  }
  const body = parsedBody.value;

  if (!isRecord(body) || typeof body.secret !== "string") {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  if (!isValidSecret(body.secret, configuredSecret)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (isRateLimited(`test:${getClientAddress(request)}`, 3, 60 * 60_000)) {
    return NextResponse.json(
      { error: "Test limit reached. Try again later." },
      { status: 429 },
    );
  }

  if (body.channel !== "email" && body.channel !== "telegram") {
    return NextResponse.json({ error: "Invalid channel" }, { status: 400 });
  }

  const channel: NotificationChannel = body.channel;
  if (getChannelStatus(channel) !== "ready") {
    return NextResponse.json(
      { error: "This channel is not enabled and fully configured." },
      { status: 409 },
    );
  }

  try {
    await sendTestNotification(channel);
    return NextResponse.json({ success: true });
  } catch {
    console.error("[notifications] test delivery failed", { channel });
    return NextResponse.json(
      { error: "Test notification could not be delivered." },
      { status: 502 },
    );
  }
}
