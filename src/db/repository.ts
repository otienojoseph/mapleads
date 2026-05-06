import { v4 as uuidv4 } from "uuid";
import {
  db,
  type Session,
  type Lead,
  type LeadTag,
  type SessionStatus,
} from "./schema";

// ── Sessions ─────────────────────────────────────────────────

export async function createSession(query: string): Promise<string> {
  const session: Session = {
    id: uuidv4(),
    query,
    status: "running",
    startedAt: new Date(),
    totalExtracted: 0,
    totalFailed: 0,
    failedListings: [],
  };
  await db.sessions.add(session);
  return session.id;
}

export async function completeSession(
  sessionId: string,
  status: SessionStatus,
  totalExtracted: number,
  totalFailed: number,
  failedListings: string[],
): Promise<void> {
  await db.sessions.update(sessionId, {
    status,
    completedAt: new Date(),
    totalExtracted,
    totalFailed,
    failedListings,
  });
}

export async function getAllSessions(): Promise<Session[]> {
  return db.sessions.orderBy("startedAt").reverse().toArray();
}

export async function getSession(
  sessionId: string,
): Promise<Session | undefined> {
  return db.sessions.get(sessionId);
}

export async function deleteSession(sessionId: string): Promise<void> {
  await db.transaction("rw", db.sessions, db.leads, async () => {
    await db.leads.where("sessionId").equals(sessionId).delete();
    await db.sessions.delete(sessionId);
  });
}

// ── Leads ─────────────────────────────────────────────────────

export async function insertLead(
  sessionId: string,
  data: Omit<Lead, "id" | "sessionId" | "tag" | "notes" | "createdAt">,
): Promise<string | null> {
  const existing = await db.leads
    .where("[businessName+address]")
    .equals([data.businessName, data.address])
    .first();
  if (existing) return null;

  const lead: Lead = {
    id: uuidv4(),
    sessionId,
    tag: "new",
    notes: "",
    createdAt: new Date(),
    ...data,
  };
  await db.leads.add(lead);
  return lead.id;
}

export interface LeadFilters {
  sessionId?: string;
  tag?: LeadTag;
  hasEmail?: boolean;
  hasPhone?: boolean;
  hasWebsite?: boolean;
  search?: string;
  sortBy?: keyof Lead;
  sortDirection?: "asc" | "desc";
}

export async function getLeads(filters: LeadFilters = {}): Promise<Lead[]> {
  let collection = filters.sessionId
    ? db.leads.where("sessionId").equals(filters.sessionId)
    : db.leads.toCollection();

  if (filters.tag) {
    collection = collection.filter((l) => l.tag === filters.tag);
  }
  if (filters.hasEmail !== undefined) {
    collection = collection.filter((l) =>
      filters.hasEmail ? l.email !== "" : l.email === "",
    );
  }
  if (filters.hasPhone !== undefined) {
    collection = collection.filter((l) =>
      filters.hasPhone ? l.phone !== "" : l.phone === "",
    );
  }
  if (filters.hasWebsite !== undefined) {
    collection = collection.filter((l) =>
      filters.hasWebsite ? l.website !== "" : l.website === "",
    );
  }
  if (filters.search) {
    const term = filters.search.toLowerCase();
    collection = collection.filter(
      (l) =>
        l.businessName.toLowerCase().includes(term) ||
        l.category.toLowerCase().includes(term),
    );
  }

  const results = await collection.toArray();

  if (filters.sortBy) {
    const key = filters.sortBy;
    results.sort((a, b) => {
      const aVal = a[key] ?? "";
      const bVal = b[key] ?? "";
      if (aVal < bVal) return filters.sortDirection === "desc" ? 1 : -1;
      if (aVal > bVal) return filters.sortDirection === "desc" ? -1 : 1;
      return 0;
    });
  }

  return results;
}

export async function getLeadsBySession(sessionId: string): Promise<Lead[]> {
  return db.leads.where("sessionId").equals(sessionId).toArray();
}

export async function updateLeadTag(
  leadId: string,
  tag: LeadTag,
): Promise<void> {
  await db.leads.update(leadId, { tag });
}

export async function updateLeadNotes(
  leadId: string,
  notes: string,
): Promise<void> {
  await db.leads.update(leadId, { notes });
}

export async function deleteLead(leadId: string): Promise<void> {
  await db.leads.delete(leadId);
}

export async function deleteLeads(leadIds: string[]): Promise<void> {
  await db.leads.bulkDelete(leadIds);
}

// ── CSV Export ────────────────────────────────────────────────

export async function exportLeadsAsCSV(sessionId?: string): Promise<string> {
  const leads = sessionId
    ? await getLeadsBySession(sessionId)
    : await db.leads.toArray();

  const headers = [
    "Business Name",
    "Category",
    "Address",
    "Phone",
    "Website",
    "Email",
    "Email Source",
    "Rating",
    "Review Count",
    "Business Hours",
    "Description",
    "Google Maps URL",
    "Tag",
    "Notes",
    "Scraped At",
  ];

  const escape = (val: unknown): string => {
    const str = String(val ?? "");
    if (str.includes(",") || str.includes('"') || str.includes("\n")) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = leads.map((l) =>
    [
      l.businessName,
      l.category,
      l.address,
      l.phone,
      l.website,
      l.email,
      l.emailSource,
      l.rating,
      l.reviewCount,
      l.businessHours,
      l.description,
      l.mapsUrl,
      l.tag,
      l.notes,
      l.createdAt.toISOString(),
    ]
      .map(escape)
      .join(","),
  );

  return [headers.map(escape).join(","), ...rows].join("\n");
}

export async function downloadLeadsCSV(
  sessionId?: string,
  filename = "mapleads-export.csv",
): Promise<void> {
  const csv = await exportLeadsAsCSV(sessionId);
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

// ── Stats ─────────────────────────────────────────────────────

export async function getSessionStats(sessionId: string) {
  const leads = await getLeadsBySession(sessionId);
  return {
    totalExtracted: leads.length,
    totalFailed: 0,
    failedListings: [] as string[],
    withEmail: leads.filter((l) => l.email !== "").length,
    withPhone: leads.filter((l) => l.phone !== "").length,
    withWebsite: leads.filter((l) => l.website !== "").length,
    emailFromGBP: leads.filter((l) => l.emailSource === "gbp").length,
    emailFromCrawl: leads.filter((l) => l.emailSource === "website_crawl")
      .length,
  };
}
