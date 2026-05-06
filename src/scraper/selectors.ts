// ─────────────────────────────────────────────────────────────
// Google Maps DOM Selectors
// ─────────────────────────────────────────────────────────────
// ALL selectors live here. When Google updates their UI,
// you fix ONE file — nothing else changes.
//
// How to find/verify selectors:
//   1. Open Google Maps, search for something
//   2. Open DevTools → Inspector
//   3. Hover over elements to find stable attributes
//   Prefer: aria-label, data-* attrs, role over class names
//   Avoid: hashed class names like ".DUwDvf" — they change
// ─────────────────────────────────────────────────────────────

export const SELECTORS = {
  // ── Results list (left sidebar) ────────────────────────────

  // The scrollable container holding all result cards
  resultsFeed: '[role="feed"]',

  // Individual result cards inside the feed
  resultCards: '[role="feed"] > div[jsaction]',

  // The "You've reached the end of the list" indicator
  endOfResults: 'span[class*="HlvSq"]',

  // ── Detail panel (right/main panel after clicking a listing)

  // The panel that slides open showing business details
  detailPanel: '[role="main"]',

  // Business name — large heading in the detail panel
  businessName: 'h1[class*="DUwDvf"], h1[class*="fontHeadlineLarge"]',

  // Category (e.g. "Interior Designer")
  category: 'button[jsaction*="category"], [class*="DkEaL"]',

  // Address button/text
  address: '[data-item-id="address"] .fontBodyMedium, [aria-label*="Address"]',

  // Phone number button
  phone: '[data-item-id^="phone"] .fontBodyMedium, [aria-label*="Phone"]',

  // Website link
  website: '[data-item-id="authority"] a[href], a[data-item-id="authority"]',

  // Email (sometimes shown in GBP)
  email:
    '[data-item-id="email"] .fontBodyMedium, [aria-label*="Email"] .fontBodyMedium',

  // Rating (e.g. "4.5")
  rating:
    '[class*="fontDisplayLarge"], span[aria-hidden="true"][class*="ceNzKf"]',

  // Review count (e.g. "(128)")
  reviewCount: '[aria-label*="reviews"], button[jsaction*="reviews"] span',

  // Business hours — the "Open" / "Closed" + hours section
  businessHours: '[aria-label*="hours"] table, [class*="OqCZI"] table',

  // Description / editorial summary
  description: '[class*="PYvSYb"], [class*="HJ0uld"] span',

  // The canonical Maps URL for this listing (from share button or window.location)
  // We capture window.location.href directly in the scraper

  // ── Scroll target ──────────────────────────────────────────
  // The element to scroll inside to load more results
  scrollContainer: '[role="feed"]',
} as const;
