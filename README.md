<h1 align="center">
  ResumeRedirect
</h1>

ResumeRedirect is a lightweight and modern solution for sharing your resume via a persistent link with built-in branding, fallback links, and optional email and Telegram notifications. Perfect for developers who frequently update their resumes but want a single link that stays consistent. 🚀📄

## Demo

https://github.com/user-attachments/assets/6f566a5e-778b-4161-8390-92b995f057ea

## Table of Contents

- [Overview](#overview)
- [Why ResumeRedirect?](#why-resumeredirect)
- [Demo](#demo)
- [Features](#features)
- [Configuration](#configuration)
- [Getting Started](#getting-started)
- [Deployment](#deployment)
- [Tech Stack](#tech-stack)
- [Screenshots](#screenshots)
- [License](#license)

## Overview

You share your resume with someone but resumes evolve. With traditional links, any updates require resharing. ResumeRedirect solves that. 🔁

Deploy once, share the link, and forget the rest. Any changes you make to your resume will automatically reflect at the same URL without your recipients needing a new link. Plus, a clean UI lets the viewer know the resume is loading and includes fallback contact links in case redirection fails. 💡

## Why ResumeRedirect?

Let’s face it sending a direct link to your resume can be limiting:

- You can't update your resume without updating the URL (unless you overwrite the file).
- No branding or personal presence before redirect.
- No way to track or log views (optionally).
- No fallback if the file is unreachable.

**ResumeRedirect** solves all these problems with a beautiful, minimal, and practical solution. Whether you’re a student, freelancer, or experienced engineer, it helps you present yourself better and stay in control of your resume link. 🧠💼

## Demo

- Live: [resume.vishalrmahajan.in](https://resume.vishalrmahajan.in?src=GithubRepoReadme)

## Features

- ✨ Auto-redirect with animated loading indicator
- 🌙 Dark-themed, responsive business card UI
- 📩 Independent email and Telegram notifications when the resume redirect is requested
- 🔧 Simple single-file configuration (`ResumeConfig.ts`)
- 📈 SEO optimized for better discoverability
- 📎 Fallback UI shows social/contact links + direct resume link if redirection fails
- 🚀 One-click deploy on Vercel

## Configuration

Configure your resume and profile data in `ResumeConfig.ts`:

```ts
export const ResumeConfig = {
  resumeUrl: 'https://drive.google.com/your-resume-link',
  name: 'Your Name',
  designation: 'Your Role',
  socialMedia: {
    github: 'https://github.com/yourusername',
    linkedin: 'https://linkedin.com/in/yourusername',
    portfolio: 'https://yourportfolio.com',
    twitter: 'https://x.com/yourhandle',
    email: 'mailto:you@example.com',
  },
  seo: {
    title: 'Your Name | Resume',
    description: 'Software Developer Resume - Your Name',
  },
};
```

Notification preferences and provider credentials are server-side environment variables (do not add secrets to `ResumeConfig.ts` or `NEXT_PUBLIC_*` variables). Email and Telegram can be independently enabled, or both can be enabled:

```env
NEXT_PUBLIC_RESUME_URL=https://example.com/resume.pdf

# Email is enabled by default; set false to turn it off.
EMAIL_NOTIFICATIONS_ENABLED=true
EMAIL_USER=you@example.com
EMAIL_PASSWORD=your_app_password
NOTIFICATION_EMAIL=notify@example.com

# Telegram is off by default.
TELEGRAM_NOTIFICATIONS_ENABLED=false
TELEGRAM_BOT_TOKEN=
TELEGRAM_CHAT_ID=
TELEGRAM_OWNER_ID=
TELEGRAM_WEBHOOK_SECRET=

# Optional: protects the notification test buttons on /settings.
NOTIFICATION_TEST_SECRET=
```

`EMAIL_USER` and `EMAIL_PASSWORD` are needed when email notifications are enabled. `NOTIFICATION_EMAIL` is optional and defaults to `EMAIL_USER`. To use Telegram, enable it and provide `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`, and the numeric `TELEGRAM_OWNER_ID`. For this private-bot setup, the owner ID and private chat ID must match. `TELEGRAM_WEBHOOK_SECRET` is required for the owner-only webhook and must contain at least 32 URL-safe characters. Missing or malformed values are reported in `/settings`; credentials are never sent to the browser. The example values are also in `.env.example`.

### Telegram setup

1. In Telegram, create a bot with [@BotFather](https://t.me/BotFather) and copy its token. Keep the token private.
2. Send `/start` to your new bot **before configuring a webhook**.
3. Use Telegram's official Bot API `getUpdates` method with your token to find `message.from.id` and `message.chat.id` for that `/start` message. For example, from a trusted local shell where `TELEGRAM_BOT_TOKEN` is set:

   ```sh
   curl --silent "https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/getUpdates"
   ```

   Set `TELEGRAM_OWNER_ID` to `message.from.id` and `TELEGRAM_CHAT_ID` to `message.chat.id`. For private owner-only access, the two values must be identical. Do not enter the bot token in the `/settings` page or share the `getUpdates` response. If `getUpdates` reports an active webhook, use Telegram's `deleteWebhook` method before retrieving updates (only if you are authorized to replace that webhook).

4. Configure `TELEGRAM_BOT_TOKEN`, `TELEGRAM_OWNER_ID`, `TELEGRAM_CHAT_ID`, `TELEGRAM_WEBHOOK_SECRET`, and `TELEGRAM_NOTIFICATIONS_ENABLED=true` in your server environment, then redeploy. Generate a webhook secret with `openssl rand -hex 32`.
5. Register your deployed `https://your-domain.vercel.app/api/telegram/webhook` using Telegram's `setWebhook` API. From a trusted local shell with the token and secret set, run:

   ```sh
   curl --fail-with-body --silent --show-error \
     "https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/setWebhook" \
     --data-urlencode "url=https://your-domain.vercel.app/api/telegram/webhook" \
     --data-urlencode "secret_token=${TELEGRAM_WEBHOOK_SECRET}" \
     --data-urlencode 'allowed_updates=["message"]'
   ```

   The app rejects requests without Telegram's `X-Telegram-Bot-Api-Secret-Token` header and processes commands only when both the sender ID and private chat ID match `TELEGRAM_OWNER_ID`.

6. Open `/settings`, configure `NOTIFICATION_TEST_SECRET` with at least 32 random characters, and use **Test Telegram** to verify delivery. A test key can be generated with `openssl rand -hex 32`.

There is no public self-registration or persistent account-linking flow. The owner and chat are provisioned through server-side environment variables because this stateless template has no database for single-use tokens or durable linking. The owner-only `/unlink` command explains how to disable Telegram; it cannot change Vercel environment variables. To unlink, remove the Telegram variables or set `TELEGRAM_NOTIFICATIONS_ENABLED=false`, then redeploy. Telegram allows only one webhook URL per bot, so use a separate bot per deployment or a dedicated shared webhook gateway; do not point the same bot at multiple project deployments.

### Notification settings and testing

`/settings` shows whether each channel is disabled, ready, or needs attention. Preferences are intentionally controlled by deployment environment variables; the page does not display misleading on-page toggles. Change `EMAIL_NOTIFICATIONS_ENABLED` and/or `TELEGRAM_NOTIFICATIONS_ENABLED` and redeploy to switch among email-only, Telegram-only, both, or neither.

The test buttons require `NOTIFICATION_TEST_SECRET` and a configured, enabled channel. Enter the test key in the page; it is sent only to the same-origin test endpoint and is not stored in browser storage. Test requests and webhook updates are rate-limited per server instance. Resume events are sent through separate providers; a provider failure does not block the other channel or the browser redirect. Duplicate event IDs are suppressed in-process, and the redirect sends only one event per page load; cross-instance deduplication is not persistent without a data store. Notifications report that a redirect was requested, not that the resume file was read or downloaded.

### Vercel deployment

In the Vercel project, open **Settings → Environment Variables** and add the variables for your enabled notification channels. Mark email passwords, bot tokens, webhook secrets, and the test key as sensitive. Apply variables to the desired environments and redeploy after changing them. Do not prefix secrets with `NEXT_PUBLIC_`. Configure the Telegram webhook URL as `https://<your-domain>/api/telegram/webhook` and keep its secret header value identical to `TELEGRAM_WEBHOOK_SECRET`.

### Troubleshooting

- **Telegram `chat not found`:** Send `/start` to your bot and confirm `TELEGRAM_CHAT_ID` is the numeric chat ID from that bot's `getUpdates` result.
- **Telegram `Unauthorized`:** Recheck `TELEGRAM_BOT_TOKEN`; rotate it with @BotFather if it was exposed.
- **Telegram webhook returns unauthorized:** Confirm `TELEGRAM_WEBHOOK_SECRET` matches the `secret_token` used with `setWebhook`.
- **Telegram owner commands are ignored:** Check that `TELEGRAM_OWNER_ID` and `TELEGRAM_CHAT_ID` are the same numeric private-chat ID, and that webhook `allowed_updates` includes `message`.
- **Webhook conflict across projects:** A Telegram bot has one webhook destination. Use separate bots or route updates through one shared webhook service.
- **No Telegram messages:** Confirm `TELEGRAM_NOTIFICATIONS_ENABLED=true`, both Telegram variables are set, and redeploy. Check `/settings` and use **Test Telegram**.
- **Email not delivered:** Check `EMAIL_USER`, `EMAIL_PASSWORD` (Gmail app password), recipient configuration, and `EMAIL_NOTIFICATIONS_ENABLED`. Review server-side deployment logs for the safe channel error code.
- **Test controls unavailable:** Set a private `NOTIFICATION_TEST_SECRET` of at least 32 characters and redeploy.
- **Configuration changed but status is stale:** Verify the variables in the correct Vercel environment and redeploy the latest deployment.

## Getting Started

### 1. Clone the Repository

```bash
git clone https://github.com/VishalRMahajan/ResumeRedirect.git
cd ResumeRedirect
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Run the Project

```bash
npm run dev
```

Please consider starring the repository if you find this useful 🌟

## Deployment

Deploy with Vercel:

<p align="center">
  <a href="https://vercel.com/new/project?template=https://github.com/VishalRMahajan/ResumeRedirect">
    <img src="https://vercel.com/button" alt="Deploy to Vercel" />
  </a>
</p>

Set the environment variables for your enabled channels in Vercel before or after deployment, then redeploy. The resume redirect remains available even when notifications are unconfigured or a provider is unavailable.

## Tech Stack

<p align="left">
  <img src="https://skillicons.dev/icons?i=nextjs,tailwindcss,ts,&perline=14" />
</p>

## License

This project is licensed under the [MIT License](./LICENSE).

<p align="center">
Built with ❤️ by <a href="https://vishalrmahajan.in"> Vishal Rajesh Mahajan</a>
</p>
