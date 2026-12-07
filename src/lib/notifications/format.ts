import "server-only";
import { isIP } from "node:net";
import type { ResumeNotificationEvent } from "./types";
import { ResumeConfig } from "../../../ResumeConfig";

const DATE_OPTIONS: Intl.DateTimeFormatOptions = {
  day: "2-digit",
  month: "long",
  year: "numeric",
  timeZone: "Asia/Kolkata",
};
const TIME_OPTIONS: Intl.DateTimeFormatOptions = {
  hour: "2-digit",
  minute: "2-digit",
  hour12: true,
  timeZone: "Asia/Kolkata",
};

function getHostname(value: string) {
  const candidate = value.trim();
  if (!candidate) return "";

  const url = URL.canParse(candidate)
    ? new URL(candidate)
    : URL.canParse(`https://${candidate}`)
      ? new URL(`https://${candidate}`)
      : null;

  return (
    url?.hostname
      .toLowerCase()
      .replace(/^www\./, "")
      .replace(/\.$/, "") ?? ""
  );
}

function isDomainOrSubdomain(hostname: string, domain: string) {
  return (
    Boolean(domain) && (hostname === domain || hostname.endsWith(`.${domain}`))
  );
}

function getPortfolioHostname() {
  return getHostname(ResumeConfig.socialMedia.portfolio ?? "");
}

export function normalizeNotificationSource(source: string) {
  const cleanSource = source
    .normalize("NFKC")
    .replace(/[\u0000-\u001f\u007f]/g, "")
    .trim()
    .slice(0, 80);
  const label = cleanSource.toLowerCase();

  if (!label) return "Unknown";
  if (label === "direct" || label === "unknown") {
    return label === "direct" ? "Direct" : "Unknown";
  }
  if (
    label === "linkedin" ||
    isDomainOrSubdomain(getHostname(cleanSource), "linkedin.com")
  ) {
    return "LinkedIn";
  }
  if (
    label === "github" ||
    isDomainOrSubdomain(getHostname(cleanSource), "github.com")
  ) {
    return "GitHub";
  }
  if (
    label === "portfolio" ||
    isDomainOrSubdomain(getHostname(cleanSource), getPortfolioHostname())
  ) {
    return "Portfolio";
  }
  if (label === "other source") return "Other source";

  const hostname = getHostname(cleanSource);
  if (
    /^[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?$/.test(hostname) &&
    hostname.includes(".")
  ) {
    return isIP(hostname) === 0 ? hostname : "Other source";
  }
  return cleanSource;
}

export function formatNotificationDate(date: Date) {
  return new Intl.DateTimeFormat("en-IN", DATE_OPTIONS).format(date);
}

export function formatNotificationTime(date: Date) {
  const time = new Intl.DateTimeFormat("en-IN", TIME_OPTIONS)
    .format(date)
    .replace(/\b(am|pm)\b/i, (meridiem) => meridiem.toUpperCase());
  return `${time} IST`;
}

export function getResumeUrl() {
  const resumeUrl = ResumeConfig.resumeUrl?.trim();
  if (!resumeUrl || !URL.canParse(resumeUrl)) return null;

  const parsedUrl = new URL(resumeUrl);
  if (
    (parsedUrl.protocol !== "http:" && parsedUrl.protocol !== "https:") ||
    parsedUrl.username ||
    parsedUrl.password
  ) {
    return null;
  }

  return resumeUrl;
}

export function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return entities[character];
  });
}

export function notificationDetails(event: ResumeNotificationEvent) {
  return {
    source: normalizeNotificationSource(event.source),
    date: formatNotificationDate(event.occurredAt),
    time: formatNotificationTime(event.occurredAt),
    resumeUrl: getResumeUrl(),
  };
}
