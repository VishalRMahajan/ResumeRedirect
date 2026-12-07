"use client";

import { useState } from "react";
import Link from "next/link";

type ChannelStatus =
  "disabled" | "needs_configuration" | "invalid_configuration" | "ready";

type SettingsPanelProps = {
  email: ChannelStatus;
  telegram: ChannelStatus;
  emailEnabled: boolean;
  telegramEnabled: boolean;
  telegramWebhookReady: boolean;
  testAvailable: boolean;
};

const statusLabels: Record<ChannelStatus, string> = {
  disabled: "Disabled",
  needs_configuration: "Needs configuration",
  invalid_configuration: "Invalid configuration",
  ready: "Ready",
};

function StatusBadge({ status }: { status: ChannelStatus }) {
  const color =
    status === "ready"
      ? "text-teal-800 bg-teal-100"
      : status === "disabled"
        ? "text-stone-700 bg-stone-200"
        : "text-amber-900 bg-amber-100";

  return (
    <span className={`rounded-full px-3 py-1 text-xs font-semibold ${color}`}>
      {statusLabels[status]}
    </span>
  );
}

export default function SettingsPanel({
  email,
  telegram,
  emailEnabled,
  telegramEnabled,
  telegramWebhookReady,
  testAvailable,
}: SettingsPanelProps) {
  const [secret, setSecret] = useState("");
  const [busyChannel, setBusyChannel] = useState<"email" | "telegram" | null>(
    null,
  );
  const [feedback, setFeedback] = useState("");

  async function sendTest(channel: "email" | "telegram") {
    setBusyChannel(channel);
    setFeedback("");
    try {
      const response = await fetch("/api/notifications/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ channel, secret }),
      });
      const result = (await response.json()) as {
        success?: boolean;
        error?: string;
      };
      setFeedback(
        response.ok
          ? `${channel === "email" ? "Email" : "Telegram"} test sent.`
          : result.error || "The test notification failed.",
      );
    } catch {
      setFeedback("Could not reach the notification test endpoint.");
    } finally {
      setBusyChannel(null);
    }
  }

  return (
    <main className="min-h-screen bg-background px-5 py-12 text-foreground sm:px-8">
      <div className="mx-auto max-w-2xl">
        <Link
          href="/"
          className="text-sm font-semibold text-[var(--teal)] underline underline-offset-4"
        >
          ResumeRedirect
        </Link>
        <h1 className="mt-5 text-3xl font-semibold tracking-tight">
          Notification settings
        </h1>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          Notification preferences are controlled by deployment environment
          variables. This page never receives or displays provider credentials.
        </p>

        <section className="mt-8 space-y-4" aria-label="Notification status">
          <div className="rounded-2xl border border-border bg-card p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-semibold">Email notifications</h2>
              <StatusBadge status={email} />
            </div>
            <p className="mt-2 text-sm text-muted-foreground">
              Preference: {emailEnabled ? "enabled" : "disabled"} · Delivery
              readiness reflects the server-side email configuration.
            </p>
            <p className="mt-3 text-sm text-muted-foreground">
              Set <code>EMAIL_NOTIFICATIONS_ENABLED</code> to <code>true</code>{" "}
              or <code>false</code> in your deployment settings, then redeploy.
            </p>
          </div>

          <div className="rounded-2xl border border-border bg-card p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-semibold">Telegram notifications</h2>
              <StatusBadge status={telegram} />
            </div>
            <p className="mt-2 text-sm text-muted-foreground">
              Preference: {telegramEnabled ? "enabled" : "disabled"} ·
              Connection status reflects server-side configuration; Telegram
              delivery is verified by sending a test.
            </p>
            <p className="mt-3 text-sm text-muted-foreground">
              Set <code>TELEGRAM_NOTIFICATIONS_ENABLED</code> to{" "}
              <code>true</code> or <code>false</code> in your deployment
              settings, then redeploy.
            </p>
            <p className="mt-2 text-sm text-muted-foreground">
              Owner-only webhook:{" "}
              {telegramWebhookReady ? "secret configured" : "secret missing"}.
              Configure <code>TELEGRAM_WEBHOOK_SECRET</code> before setting the
              Telegram webhook.
            </p>
          </div>
        </section>

        <section className="mt-6 rounded-2xl border border-border bg-card p-5 sm:p-6">
          <h2 className="text-lg font-semibold">Test delivery</h2>
          {testAvailable ? (
            <>
              <label
                htmlFor="test-secret"
                className="mt-4 block text-sm font-medium"
              >
                Notification test key
              </label>
              <input
                id="test-secret"
                type="password"
                autoComplete="off"
                value={secret}
                onChange={(event) => setSecret(event.target.value)}
                className="mt-2 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[var(--teal)]"
              />
              <div className="mt-4 flex flex-wrap gap-3">
                <button
                  type="button"
                  disabled={
                    !secret || busyChannel !== null || email !== "ready"
                  }
                  onClick={() => void sendTest("email")}
                  className="rounded-lg bg-[var(--teal)] px-4 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {busyChannel === "email" ? "Sending…" : "Test Email"}
                </button>
                <button
                  type="button"
                  disabled={
                    !secret || busyChannel !== null || telegram !== "ready"
                  }
                  onClick={() => void sendTest("telegram")}
                  className="rounded-lg bg-[var(--teal)] px-4 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {busyChannel === "telegram" ? "Sending…" : "Test Telegram"}
                </button>
              </div>
              <p className="mt-3 text-xs text-muted-foreground">
                The key is sent only to this deployment&apos;s test endpoint and
                is not saved in browser storage. Three tests per hour are
                allowed per deployment instance.
              </p>
              {feedback && (
                <p className="mt-3 text-sm" role="status" aria-live="polite">
                  {feedback}
                </p>
              )}
            </>
          ) : (
            <p className="mt-2 text-sm text-muted-foreground">
              Configure <code>NOTIFICATION_TEST_SECRET</code> with at least 32
              random characters to enable protected test buttons.
            </p>
          )}
        </section>

        <section className="mt-6 rounded-2xl border border-border bg-card p-5 sm:p-6">
          <h2 className="text-lg font-semibold">Connect Telegram</h2>
          <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm leading-6 text-muted-foreground">
            <li>Create a bot with @BotFather and keep its token private.</li>
            <li>
              Send <code>/start</code> to your bot before setting a webhook. Use
              the Bot API <code>getUpdates</code> response to find{" "}
              <code>message.from.id</code> and the private{" "}
              <code>message.chat.id</code>; both must be the same owner ID.
            </li>
            <li>
              Add <code>TELEGRAM_BOT_TOKEN</code> and{" "}
              <code>TELEGRAM_OWNER_ID</code>, <code>TELEGRAM_CHAT_ID</code>, and{" "}
              <code>TELEGRAM_WEBHOOK_SECRET</code> to your deployment
              environment. Enable Telegram notifications and redeploy.
            </li>
            <li>
              Register <code>/api/telegram/webhook</code> with Telegram using
              the secret token and only <code>message</code> updates. Use{" "}
              <strong>Test Telegram</strong> above to verify delivery.
            </li>
            <li>
              To unlink, disable Telegram or remove its environment variables
              and redeploy. The owner-only <code>/unlink</code> command shows
              these instructions; it cannot change deployment settings.
            </li>
          </ol>
          <p className="mt-4 text-xs leading-5 text-muted-foreground">
            This stateless template does not support self-registration or store
            linked chats. Only messages from the configured owner in their
            private chat are processed.
          </p>
        </section>
      </div>
    </main>
  );
}
