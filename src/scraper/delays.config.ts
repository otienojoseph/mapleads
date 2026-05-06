// All timing values in milliseconds.
// Tune here if Google starts rate-limiting you.

export const DELAYS = {
  // Between clicking one listing and the next
  betweenListings: { min: 2000, max: 5000 },

  // Wait after clicking a listing for the detail panel to load
  panelLoad: { min: 1500, max: 3000 },

  // Between scroll actions while loading more results
  betweenScrolls: { min: 800, max: 2000 },

  // Extra jitter added to any action (Option C — randomized + jitter)
  jitter: { min: 50, max: 400 },

  // How long to wait for an email fetch from a website
  emailFetchTimeout: 8000,

  // Retry backoff on failure
  retryBackoff: { min: 3000, max: 7000 },

  // Max retries per listing before skipping
  maxRetries: 2,
} as const;

/** Return a random integer between min and max (inclusive) */
export function randomDelay(range: { min: number; max: number }): number {
  return Math.floor(Math.random() * (range.max - range.min + 1)) + range.min;
}

/** Sleep for a random duration within a range, plus jitter */
export async function sleep(range: {
  min: number;
  max: number;
}): Promise<void> {
  const base = randomDelay(range);
  const jitter = randomDelay(DELAYS.jitter);
  await new Promise((resolve) => setTimeout(resolve, base + jitter));
}
