// ─────────────────────────────────────────────────────────────
// MapLeads — Core Scraper
// ─────────────────────────────────────────────────────────────
// The main scraping loop:
//   1. Collect all listing elements from the results feed
//   2. Auto-scroll to load more results
//   3. For each listing:
//      a. Click it, wait for detail panel to load
//      b. Extract all fields from DOM
//      c. Discover email (GBP → website fallback)
//      d. Normalize phone number
//      e. Insert into IndexedDB (with duplicate check)
//      f. Broadcast LEAD_EXTRACTED to side panel
//   4. On failure: retry with backoff, then skip
//   5. On completion: broadcast SCRAPE_COMPLETE with stats
// ─────────────────────────────────────────────────────────────

import { parsePhoneNumberFromString } from "libphonenumber-js";
import { SELECTORS } from "./selectors";
import { sleep, DELAYS } from "./delays.config";
import { discoverEmail } from "./emailExtractor";
import type { SessionStats } from "@/types";

// ── State ─────────────────────────────────────────────────────
let shouldStop = false;

export function stopScraper() {
  shouldStop = true;
}

// ── Helpers ───────────────────────────────────────────────────

function sendStatus(status: string) {
  chrome.runtime.sendMessage({ type: "SCRAPE_STATUS", status });
}

function sendLeadExtracted(name: string, category: string) {
  chrome.runtime.sendMessage({ type: "LEAD_EXTRACTED", name, category });
}

function readText(
  selector: string,
  context: Document | Element = document,
): string {
  return context.querySelector(selector)?.textContent?.trim() ?? "";
}

function normalizePhone(raw: string): string {
  if (!raw) return "";
  // Try Kenya first (+254), then international
  const parsed =
    parsePhoneNumberFromString(raw, "KE") ?? parsePhoneNumberFromString(raw);
  return parsed?.formatInternational() ?? raw.trim();
}

function getMapsUrl(): string {
  // Capture the canonical Maps URL for this listing
  // Maps updates window.location when a listing is opened
  return window.location.href.split("?")[0];
}

/**
 * Scroll the results feed to load all listings.
 * Google Maps lazy-loads results — we scroll until the
 * "end of results" indicator appears or no new cards load.
 */
async function scrollToLoadAll(
  onProgress: (count: number) => void,
): Promise<Element[]> {
  const feed = document.querySelector(SELECTORS.scrollContainer);
  if (!feed) return [];

  let previousCount = 0;
  let stableRounds = 0;
  const MAX_STABLE_ROUNDS = 3;

  sendStatus("Scrolling to load all results...");

  while (!shouldStop) {
    const cards = document.querySelectorAll(SELECTORS.resultCards);
    onProgress(cards.length);

    // Check for end-of-results marker
    const endMarker = document.querySelector(SELECTORS.endOfResults);
    if (endMarker) break;

    if (cards.length === previousCount) {
      stableRounds++;
      if (stableRounds >= MAX_STABLE_ROUNDS) break; // Nothing new loaded
    } else {
      stableRounds = 0;
    }

    previousCount = cards.length;
    feed.scrollTop = feed.scrollHeight;
    await sleep(DELAYS.betweenScrolls);
  }

  return Array.from(document.querySelectorAll(SELECTORS.resultCards));
}

/**
 * Extract all data fields from the currently open detail panel.
 */
async function extractDetailPanel() {
  const panel = document.querySelector(SELECTORS.detailPanel);
  if (!panel) throw new Error("Detail panel not found");

  const businessName = readText(SELECTORS.businessName, panel);
  if (!businessName)
    throw new Error("Business name not found — panel may not have loaded");

  const category = readText(SELECTORS.category, panel);
  const address = readText(SELECTORS.address, panel);
  const rawPhone = readText(SELECTORS.phone, panel);
  const phone = normalizePhone(rawPhone);

  const websiteEl = panel.querySelector<HTMLAnchorElement>(SELECTORS.website);
  const website = websiteEl?.href ?? "";

  const ratingText = readText(SELECTORS.rating, panel);
  const rating = parseFloat(ratingText) || 0;

  const reviewText = readText(SELECTORS.reviewCount, panel);
  const reviewCount = parseInt(reviewText.replace(/[^0-9]/g, ""), 10) || 0;

  const businessHours = readText(SELECTORS.businessHours, panel);
  const description = readText(SELECTORS.description, panel);
  const mapsUrl = getMapsUrl();

  return {
    businessName,
    category,
    address,
    phone,
    website,
    rating,
    reviewCount,
    businessHours,
    description,
    mapsUrl,
  };
}

/**
 * Wait for the detail panel to load after clicking a listing.
 * Polls until the business name element appears.
 */
async function waitForPanelLoad(
  expectedName?: string,
  timeoutMs = 6000,
): Promise<boolean> {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const nameEl = document.querySelector(SELECTORS.businessName);
    if (nameEl?.textContent?.trim()) {
      // If we know the expected name, verify it matches
      if (
        !expectedName ||
        nameEl.textContent.includes(expectedName.slice(0, 10))
      ) {
        return true;
      }
    }
    await new Promise((r) => setTimeout(r, 150));
  }
  return false;
}

// ── Main scraper loop ─────────────────────────────────────────

  export async function runScraper(query: string): Promise<void> {
    shouldStop = false;

    const sessionRes = await chrome.runtime.sendMessage({ type: "DB_CREATE_SESSION", query });
    const sessionId = sessionRes.id;
    chrome.runtime.sendMessage({ type: "SCRAPE_STARTED", sessionId });

  const failedListings: string[] = [];
  let totalExtracted = 0;
  let totalFailed = 0;

  try {
    // Phase 1: Scroll to load all results
    const cards = await scrollToLoadAll((count) => {
      sendStatus(`Loading results... ${count} found so far`);
    });

    sendStatus(`Found ${cards.length} listings. Starting extraction...`);

    // Phase 2: Click each listing and extract
    for (let i = 0; i < cards.length; i++) {
      if (shouldStop) break;

      const card = cards[i];
      let attempts = 0;
      let succeeded = false;

      while (attempts <= DELAYS.maxRetries && !succeeded) {
        try {
          sendStatus(`Clicking listing ${i + 1} of ${cards.length}...`);

          // Click the listing card
          (card as HTMLElement).click();

          // Wait for panel to load
          await sleep(DELAYS.panelLoad);
          const loaded = await waitForPanelLoad();
          if (!loaded) throw new Error("Panel load timeout");

          sendStatus(`Extracting data from listing ${i + 1}...`);
          const data = await extractDetailPanel();

          sendStatus(`Discovering email for ${data.businessName}...`);
          const { email, source: emailSource } = await discoverEmail(
            data.website,
          );

          // Insert into DB (duplicate check inside)
          const insertRes = await chrome.runtime.sendMessage({
            type: "DB_INSERT_LEAD",
            sessionId,
            data: {
              ...data,
              email,
              emailSource,
            }
          });
          const leadId = insertRes.id;

          if (leadId) {
            totalExtracted++;
            sendLeadExtracted(data.businessName, data.category);
            sendStatus(
              `✓ ${data.businessName} — ${email ? "email found" : "no email"}`,
            );
          } else {
            sendStatus(`⚠ Duplicate skipped: ${data.businessName}`);
          }

          succeeded = true;
        } catch {
          attempts++;
          if (attempts <= DELAYS.maxRetries) {
            sendStatus(
              `Retrying listing ${i + 1} (attempt ${attempts + 1})...`,
            );
            await sleep(DELAYS.retryBackoff);
          } else {
            // All retries exhausted — skip this listing
            const cardName =
              card.querySelector("span")?.textContent?.trim() ??
              `Listing ${i + 1}`;
            failedListings.push(cardName);
            totalFailed++;
            sendStatus(`✗ Skipped: ${cardName}`);
          }
        }
      }

      // Human-like delay between listings
      if (i < cards.length - 1 && !shouldStop) {
        await sleep(DELAYS.betweenListings);
      }
    }
  } finally {
    const status = shouldStop ? "stopped" : "completed";
    await chrome.runtime.sendMessage({
      type: "DB_COMPLETE_SESSION",
      sessionId,
      status,
      totalExtracted,
      totalFailed,
      failedListings,
    });

    const stats: SessionStats = {
      totalExtracted,
      totalFailed,
      failedListings,
      withEmail: 0, // computed from DB by summary view
      withPhone: 0,
      withWebsite: 0,
      emailFromGBP: 0,
      emailFromCrawl: 0,
    };

    // Fetch accurate stats from DB for summary card
    const statsRes = await chrome.runtime.sendMessage({ type: "DB_GET_SESSION_STATS", sessionId });
    const dbStats = statsRes.stats;
    Object.assign(stats, dbStats, { totalFailed, failedListings });

    chrome.runtime.sendMessage({ type: "SCRAPE_COMPLETE", stats });
  }
}
