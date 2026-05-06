// ─────────────────────────────────────────────────────────────
// Email Extractor
// Strategy:
//   1. Primary   — read email directly from GBP detail panel DOM
//   2. Fallback  — fetch the business website, regex-scan homepage
// ─────────────────────────────────────────────────────────────

import { SELECTORS } from "./selectors";
import { DELAYS } from "./delays.config";
import type { EmailSource } from "@/db/schema";

// Regex that matches most common email formats
const EMAIL_REGEX = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;

// Domains to skip when crawling (login walls, social, etc.)
const SKIP_DOMAINS = [
  "facebook.com",
  "instagram.com",
  "twitter.com",
  "x.com",
  "linkedin.com",
  "youtube.com",
  "tiktok.com",
  "google.com",
  "apple.com",
  "microsoft.com",
];

// Emails to ignore (generic/spam traps)
const IGNORE_EMAILS = [
  "example@",
  "test@",
  "noreply@",
  "no-reply@",
  "donotreply@",
  "support@example",
  "admin@example",
];

function isValidEmail(email: string): boolean {
  if (IGNORE_EMAILS.some((prefix) => email.toLowerCase().startsWith(prefix))) {
    return false;
  }
  // Must have a real TLD
  const parts = email.split("@");
  if (parts.length !== 2) return false;
  const domain = parts[1];
  return domain.includes(".") && domain.length > 3;
}

function extractEmailsFromText(text: string): string[] {
  const matches = text.match(EMAIL_REGEX) ?? [];
  return [...new Set(matches)].filter(isValidEmail);
}

/**
 * Try to read email directly from the GBP detail panel DOM.
 */
export function extractEmailFromGBP(): string {
  const el = document.querySelector(SELECTORS.email);
  if (!el) return "";
  const text = el.textContent?.trim() ?? "";
  const emails = extractEmailsFromText(text);
  return emails[0] ?? "";
}

/**
 * Fetch the business website homepage and scan for emails.
 * Returns empty string if none found or fetch fails.
 */
export async function extractEmailFromWebsite(
  websiteUrl: string,
): Promise<string> {
  if (!websiteUrl) return "";

  try {
    const url = new URL(websiteUrl);

    // Skip non-crawlable domains
    if (SKIP_DOMAINS.some((d) => url.hostname.includes(d))) {
      return "";
    }

    const controller = new AbortController();
    const timeout = setTimeout(
      () => controller.abort(),
      DELAYS.emailFetchTimeout,
    );

    const response = await fetch(websiteUrl, {
      signal: controller.signal,
      headers: {
        // Appear as a normal browser request
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
        Accept: "text/html",
      },
    });

    clearTimeout(timeout);

    if (!response.ok) return "";

    const html = await response.text();

    // Extract from mailto: links first (most reliable)
    const mailtoMatches = html.match(/mailto:([^"'\s?&>]+)/gi) ?? [];
    const mailtoEmails = mailtoMatches
      .map((m) =>
        m
          .replace(/^mailto:/i, "")
          .split("?")[0]
          .trim(),
      )
      .filter(isValidEmail);

    if (mailtoEmails.length > 0) return mailtoEmails[0];

    // Fall back to raw text regex scan
    // Strip HTML tags first for cleaner matching
    const stripped = html.replace(/<[^>]+>/g, " ");
    const emails = extractEmailsFromText(stripped);
    return emails[0] ?? "";
  } catch {
    // Fetch failed (timeout, CORS, network error) — return empty
    return "";
  }
}

/**
 * Master email discovery function.
 * Returns both the email string and its source.
 */
export async function discoverEmail(
  websiteUrl: string,
): Promise<{ email: string; source: EmailSource }> {
  // 1. Try GBP panel
  const gbpEmail = extractEmailFromGBP();
  if (gbpEmail) return { email: gbpEmail, source: "gbp" };

  // 2. Fallback: crawl website homepage
  const crawledEmail = await extractEmailFromWebsite(websiteUrl);
  if (crawledEmail) return { email: crawledEmail, source: "website_crawl" };

  return { email: "", source: "none" };
}
