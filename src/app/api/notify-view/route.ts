import { NextResponse } from "next/server";
import { dispatchResumeNotification } from "@/lib/notifications/dispatcher";
import {
  getClientAddress,
  isRateLimited,
} from "@/lib/notifications/rate-limit";
import { readJsonBody } from "@/lib/notifications/read-json-body";

export const runtime = "nodejs";

const EVENT_ID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export async function POST(request: Request) {
  if (isRateLimited(`view:${getClientAddress(request)}`, 20, 60_000)) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }

  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > 2048) {
    return NextResponse.json({ error: "Request too large" }, { status: 413 });
  }

  const parsedBody = await readJsonBody(request, 2048);
  if (!parsedBody.ok) {
    return NextResponse.json(
      {
        error:
          parsedBody.reason === "too_large"
            ? "Request too large"
            : "Invalid request",
      },
      { status: parsedBody.reason === "too_large" ? 413 : 400 },
    );
  }
  const body = parsedBody.value;

  if (
    !isRecord(body) ||
    typeof body.eventId !== "string" ||
    !EVENT_ID_PATTERN.test(body.eventId) ||
    (body.source !== undefined && typeof body.source !== "string")
  ) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const source =
    typeof body.source === "string"
      ? body.source
          .replace(/[\u0000-\u001f\u007f]/g, "")
          .trim()
          .slice(0, 80) || "Unknown"
      : "Unknown";

  const result = await dispatchResumeNotification({
    eventId: body.eventId,
    source,
    occurredAt: new Date(),
    isTest: false,
  });

  return NextResponse.json({ success: true, duplicate: result.duplicate });
}
