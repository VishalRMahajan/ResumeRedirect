# ResumeRedirect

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
- [License](#license)

## Overview

You share your resume with someone but resumes evolve. With traditional links, any updates require resharing. ResumeRedirect solves that. 🔁

Deploy once, share the link, and forget the rest. Any changes you make to your resume will automatically reflect at the same URL without your recipients needing a new link. Plus, a clean UI lets the viewer know the resume is loading and includes fallback contact links in case redirection fails. 💡

## Why ResumeRedirect?

Let's face it sending a direct link to your resume can be limiting:

- You can't update your resume without updating the URL (unless you overwrite the file).
- No branding or personal presence before redirect.
- No way to track or log views (optionally).
- No fallback if the file is unreachable.

**ResumeRedirect** solves all these problems with a beautiful, minimal, and practical solution. Whether you're a student, freelancer, or experienced engineer, it helps you present yourself better and stay in control of your resume link. 🧠💼

## Demo

- Live: [resume.vishalrmahajan.in](https://resume.vishalrmahajan.in?src=GithubRepoReadme)

## Features

- ✨ Auto-redirect with animated loading indicator
- 🌙 Dark-themed, responsive business card UI
- 📩 Independent email and Telegram notifications when the resume redirect is requested
- 📊 Optional Microsoft Clarity analytics
- 🔧 Simple single-file configuration (`ResumeConfig.ts`)
- 📈 SEO optimized for better discoverability
- 📎 Fallback UI shows social/contact links + direct resume link if redirection fails
- 🚀 One-click deploy on Vercel

## Configuration

Configure your resume and profile data in `ResumeConfig.ts`:

```ts
export const ResumeConfig = {
  resumeUrl: "https://drive.google.com/your-resume-link",
  name: "Your Name",
  designation: "Your Role",
  socialMedia: {
    github: "https://github.com/yourusername",
    linkedin: "https://linkedin.com/in/yourusername",
    portfolio: "https://yourportfolio.com",
    twitter: "https://x.com/yourhandle",
    email: "mailto:you@example.com",
  },
  seo: {
    title: "Your Name | Resume",
    description: "Software Developer Resume - Your Name",
  },
};
```

Configure notifications and analytics through environment variables in `.env` or Vercel.

```env
NEXT_PUBLIC_RESUME_URL=https://example.com/resume.pdf
NEXT_PUBLIC_CLARITY_PROJECT_ID=

# Email notifications
EMAIL_NOTIFICATIONS_ENABLED=true
EMAIL_USER=you@example.com
EMAIL_PASSWORD=your_app_password
NOTIFICATION_EMAIL=notify@example.com

# Telegram notifications
TELEGRAM_NOTIFICATIONS_ENABLED=false
TELEGRAM_BOT_TOKEN=
TELEGRAM_CHAT_ID=
TELEGRAM_WEBHOOK_SECRET=
```

Email and Telegram notifications can be enabled independently or together. Create a Telegram bot using [@BotFather](https://t.me/BotFather) and press Start before using it.

### Telegram webhook

The webhook handles incoming messages only to ignore your configured `TELEGRAM_CHAT_ID` and reply to other chats with the requested GIF. It does not process commands. Configure `TELEGRAM_WEBHOOK_SECRET` in `.env.local` or Vercel with at least 32 random characters; generate one with `openssl rand -hex 32`. Register the webhook from a trusted terminal where `TELEGRAM_BOT_TOKEN` and `TELEGRAM_WEBHOOK_SECRET` are set:

```sh
curl --fail-with-body --silent --show-error \
  "https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/setWebhook" \
  --data-urlencode "url=https://your-domain.example/api/telegram/webhook" \
  --data-urlencode "secret_token=${TELEGRAM_WEBHOOK_SECRET}" \
  --data-urlencode 'allowed_updates=["message"]'
```

Replace the example domain with your deployment URL. Keep the bot token and webhook secret server-side. If Telegram cannot send the GIF, the webhook sends the same caption as text.

Microsoft Clarity analytics is optional. Leave its project ID empty to disable it.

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

Set the environment variables for your enabled notification channels in Vercel and redeploy.

## Tech Stack

<p align="left">
  <img src="https://skillicons.dev/icons?i=nextjs,tailwindcss,ts,&perline=14" />
</p>

## License

This project is licensed under the [MIT License](./LICENSE).

<p align="center">
Built with ❤️ by <a href="https://vishalrmahajan.in">Vishal Rajesh Mahajan</a>
</p>
