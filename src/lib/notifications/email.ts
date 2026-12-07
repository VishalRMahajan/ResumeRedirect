import "server-only";
import nodemailer from "nodemailer";
import { notificationConfig } from "./config";
import { escapeHtml, notificationDetails } from "./format";
import type { ResumeNotificationEvent } from "./types";

function renderEmail(content: string, preheader: string) {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="color-scheme" content="light">
    <meta name="supported-color-schemes" content="light">
    <style>
      @media screen and (max-width: 600px) {
        .email-outer { padding: 20px 10px !important; }
        .email-content { padding: 28px 22px !important; }
      }
    </style>
  </head>
  <body style="margin:0;padding:0;background-color:#F7F2E8;color:#171717;font-family:Inter,Arial,sans-serif;">
    <div style="display:none;font-size:1px;line-height:1px;max-height:0;max-width:0;opacity:0;overflow:hidden;color:#F7F2E8;">${escapeHtml(preheader)}</div>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" bgcolor="#F7F2E8" style="width:100%;border-collapse:collapse;background-color:#F7F2E8;">
      <tr>
        <td class="email-outer" align="center" style="padding:40px 18px;">
          <table role="presentation" width="600" cellspacing="0" cellpadding="0" border="0" bgcolor="#FFFAF1" style="width:100%;max-width:600px;border-collapse:collapse;border:1px solid #DED7CA;background-color:#FFFAF1;">
            <tr>
              <td style="padding:22px 30px;border-bottom:1px solid #DED7CA;">
                <p style="margin:0;color:#171717;font-family:'Space Grotesk',Arial,sans-serif;font-size:14px;font-weight:600;letter-spacing:0.04em;">ResumeRedirect</p>
              </td>
            </tr>
            ${content}
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

function renderTestEmail() {
  return renderEmail(
    `<tr>
      <td class="email-content" style="padding:38px 34px 42px;border-top:2px solid #FF6B4A;">
        <h1 style="margin:0;color:#171717;font-family:'Space Grotesk',Arial,sans-serif;font-size:30px;font-weight:600;line-height:1.2;">Test notification</h1>
        <p style="margin:18px 0 0;color:#68645D;font-family:Inter,Arial,sans-serif;font-size:15px;line-height:1.6;">Email notifications are configured correctly.</p>
      </td>
    </tr>
    <tr>
      <td style="padding:18px 30px;border-top:1px solid #DED7CA;">
        <p style="margin:0;color:#68645D;font-family:Inter,Arial,sans-serif;font-size:13px;">Vishal Mahajan</p>
      </td>
    </tr>`,
    "Test notification. Email notifications are configured correctly.",
  );
}

function renderResumeEmail(event: ResumeNotificationEvent) {
  const { source, date, time, resumeUrl } = notificationDetails(event);
  const safeSubjectSource = source
    .replace(/[\r\n\u0000-\u001f\u007f]/g, "")
    .slice(0, 50);
  const resumeRow = resumeUrl
    ? `<tr>
        <td style="padding:16px 0 0;">
          <p style="margin:0 0 7px;color:#68645D;font-family:'Geist Mono','Courier New',monospace;font-size:10px;letter-spacing:0.08em;">RESUME</p>
          <a href="${escapeHtml(resumeUrl)}" style="color:#171717;font-family:Inter,Arial,sans-serif;font-size:14px;line-height:1.6;text-decoration:underline;word-break:break-all;overflow-wrap:anywhere;">${escapeHtml(resumeUrl)}</a>
        </td>
      </tr>`
    : "";
  const content = `<tr>
      <td class="email-content" style="padding:38px 34px 42px;border-top:2px solid #FF6B4A;">
        <h1 style="margin:0;color:#171717;font-family:'Space Grotesk',Arial,sans-serif;font-size:30px;font-weight:600;line-height:1.2;">Someone opened your resume.</h1>
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="width:100%;border-collapse:collapse;margin-top:30px;">
          <tr>
            <td style="padding:0 0 22px;border-bottom:1px solid #DED7CA;">
              <p style="margin:0 0 8px;color:#68645D;font-family:'Geist Mono','Courier New',monospace;font-size:10px;letter-spacing:0.08em;">SOURCE</p>
              <p style="margin:0;color:#171717;font-family:'Space Grotesk',Arial,sans-serif;font-size:24px;font-weight:500;line-height:1.3;">${escapeHtml(source)}</p>
            </td>
          </tr>
          <tr>
            <td style="padding:18px 0 0;">
              <p style="margin:0 0 7px;color:#68645D;font-family:'Geist Mono','Courier New',monospace;font-size:10px;letter-spacing:0.08em;">DATE</p>
              <p style="margin:0;color:#171717;font-family:Inter,Arial,sans-serif;font-size:14px;line-height:1.6;">${escapeHtml(date)}</p>
            </td>
          </tr>
          <tr>
            <td style="padding:16px 0 0;">
              <p style="margin:0 0 7px;color:#68645D;font-family:'Geist Mono','Courier New',monospace;font-size:10px;letter-spacing:0.08em;">TIME · ASIA/KOLKATA</p>
              <p style="margin:0;color:#171717;font-family:Inter,Arial,sans-serif;font-size:14px;line-height:1.6;">${escapeHtml(time)}</p>
            </td>
          </tr>
          ${resumeRow}
        </table>
      </td>
    </tr>
    <tr>
      <td style="padding:18px 30px;border-top:1px solid #DED7CA;">
        <p style="margin:0;color:#68645D;font-family:Inter,Arial,sans-serif;font-size:13px;">Vishal Mahajan</p>
      </td>
    </tr>`;

  return {
    subject: `Resume opened | ${safeSubjectSource}`,
    html: renderEmail(
      content,
      `Resume link accessed via ${source} at ${time}.`,
    ),
  };
}

export async function sendEmailNotification(event: ResumeNotificationEvent) {
  const { email } = notificationConfig;
  const message = event.isTest
    ? {
        subject: "Test notification | ResumeRedirect",
        html: renderTestEmail(),
      }
    : renderResumeEmail(event);
  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: email.user,
      pass: email.password,
    },
    connectionTimeout: 5000,
    greetingTimeout: 5000,
    socketTimeout: 7000,
  });

  try {
    await transporter.sendMail({
      from: email.user,
      to: email.recipient,
      ...message,
    });
  } catch {
    throw new Error("email_delivery_failed");
  } finally {
    transporter.close();
  }
}
