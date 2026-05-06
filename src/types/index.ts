export interface SessionStats {
  totalExtracted: number;
  totalFailed: number;
  failedListings: string[];
  withEmail: number;
  withPhone: number;
  withWebsite: number;
  emailFromGBP: number;
  emailFromCrawl: number;
}

export type MessageType =
  | "MAPS_SEARCH_DETECTED"
  | "START_SCRAPE"
  | "STOP_SCRAPE"
  | "SCRAPE_STARTED"
  | "SCRAPE_STATUS"
  | "LEAD_EXTRACTED"
  | "SCRAPE_COMPLETE"
  | "OPEN_DASHBOARD";
