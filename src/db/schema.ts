import Dexie, { type Table } from "dexie";

export type EmailSource = "gbp" | "website_crawl" | "none";
export type LeadTag = "new" | "contacted" | "not_interested";
export type SessionStatus = "running" | "completed" | "stopped" | "failed";

export interface Session {
  id: string;
  query: string;
  status: SessionStatus;
  startedAt: Date;
  completedAt?: Date;
  totalExtracted: number;
  totalFailed: number;
  failedListings: string[];
}

export interface Lead {
  id: string;
  sessionId: string;
  businessName: string;
  category: string;
  address: string;
  phone: string;
  website: string;
  email: string;
  rating: number;
  reviewCount: number;
  businessHours: string;
  description: string;
  mapsUrl: string;
  emailSource: EmailSource;
  tag: LeadTag;
  notes: string;
  createdAt: Date;
}

class MapLeadsDatabase extends Dexie {
  sessions!: Table<Session, string>;
  leads!: Table<Lead, string>;

  constructor() {
    super("MapLeadsDB");
    this.version(1).stores({
      sessions: "id, status, startedAt",
      leads: [
        "id",
        "sessionId",
        "tag",
        "emailSource",
        "rating",
        "createdAt",
        "[businessName+address]",
      ].join(", "),
    });
  }
}

export const db = new MapLeadsDatabase();
