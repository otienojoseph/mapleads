import { useState, useEffect, useCallback } from "react";
import {
  getAllSessions,
  getLeads,
  updateLeadTag,
  updateLeadNotes,
  deleteSession,
  downloadLeadsCSV,
  type Session,
  type Lead,
  type LeadTag,
  type LeadFilters,
} from "@/db";

export function Dashboard() {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(
    null,
  );
  const [leads, setLeads] = useState<Lead[]>([]);
  const [filters, setFilters] = useState<LeadFilters>({});
  const [search, setSearch] = useState("");
  const [editingNotes, setEditingNotes] = useState<string | null>(null);
  const [notesValue, setNotesValue] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getAllSessions().then((s) => {
      setSessions(s);
      // Check if dashboard was opened with a specific sessionId
      const params = new URLSearchParams(window.location.search);
      const sid = params.get("sessionId");
      setSelectedSessionId(sid ?? (s.length > 0 ? s[0].id : null));
      setLoading(false);
    });
  }, []);

  const loadLeads = useCallback(async () => {
    const result = await getLeads({
      ...filters,
      sessionId: selectedSessionId ?? undefined,
      search,
    });
    setLeads(result);
  }, [selectedSessionId, filters, search]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadLeads();
  }, [loadLeads]);

  const handleTagChange = async (leadId: string, tag: LeadTag) => {
    await updateLeadTag(leadId, tag);
    await loadLeads();
  };

  const handleNotesSave = async (leadId: string) => {
    await updateLeadNotes(leadId, notesValue);
    setEditingNotes(null);
    await loadLeads();
  };

  const handleDeleteSession = async (sessionId: string) => {
    if (!confirm("Delete this session and all its leads?")) return;
    await deleteSession(sessionId);
    const updated = await getAllSessions();
    setSessions(updated);
    setSelectedSessionId(updated.length > 0 ? updated[0].id : null);
  };

  const handleExport = async () => {
    const session = sessions.find((s) => s.id === selectedSessionId);
    const filename = session
      ? `mapleads-${session.query.replace(/\s+/g, "-")}-${Date.now()}.csv`
      : `mapleads-export-${Date.now()}.csv`;
    await downloadLeadsCSV(selectedSessionId ?? undefined, filename);
  };

  if (loading)
    return (
      <div className="flex items-center justify-center h-screen text-gray-400">
        Loading...
      </div>
    );

  return (
    <div className="flex h-screen bg-gray-50">
      {/* Session sidebar */}
      <aside className="w-64 bg-white border-r border-gray-200 flex flex-col shrink-0">
        <div className="px-4 py-4 border-b border-gray-200">
          <span className="font-bold text-green-600 text-lg">MapLeads</span>
          <p className="text-xs text-gray-400 mt-0.5">Lead Dashboard</p>
        </div>
        <div className="flex-1 overflow-y-auto py-2">
          {sessions.length === 0 ? (
            <p className="text-xs text-gray-400 px-4 py-3">No sessions yet.</p>
          ) : (
            sessions.map((s) => (
              <SessionItem
                key={s.id}
                session={s}
                isActive={s.id === selectedSessionId}
                onSelect={() => setSelectedSessionId(s.id)}
                onDelete={() => handleDeleteSession(s.id)}
              />
            ))
          )}
        </div>
      </aside>

      {/* Lead table */}
      <main className="flex-1 flex flex-col overflow-hidden">
        <div className="bg-white border-b border-gray-200 px-6 py-3 flex items-center gap-3 flex-wrap">
          <input
            type="text"
            placeholder="Search name or category..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm w-56 focus:outline-none focus:ring-2 focus:ring-green-500"
          />
          <FilterToggle
            label="Has email"
            active={filters.hasEmail === true}
            onClick={() =>
              setFilters((f) => ({
                ...f,
                hasEmail: f.hasEmail ? undefined : true,
              }))
            }
          />
          <FilterToggle
            label="Has phone"
            active={filters.hasPhone === true}
            onClick={() =>
              setFilters((f) => ({
                ...f,
                hasPhone: f.hasPhone ? undefined : true,
              }))
            }
          />
          <FilterToggle
            label="Has website"
            active={filters.hasWebsite === true}
            onClick={() =>
              setFilters((f) => ({
                ...f,
                hasWebsite: f.hasWebsite ? undefined : true,
              }))
            }
          />
          <span className="ml-auto text-xs text-gray-400">
            {leads.length} lead{leads.length !== 1 ? "s" : ""}
          </span>
          <button
            onClick={handleExport}
            className="bg-green-600 hover:bg-green-700 text-white text-sm font-medium px-4 py-1.5 rounded-lg transition-colors"
          >
            Export CSV
          </button>
        </div>

        <div className="flex-1 overflow-auto">
          {leads.length === 0 ? (
            <div className="flex items-center justify-center h-full text-gray-400 text-sm">
              {sessions.length === 0
                ? "No sessions yet — go scrape something!"
                : "No leads match your filters."}
            </div>
          ) : (
            <table className="w-full text-sm border-collapse">
              <thead className="bg-gray-50 sticky top-0 z-10">
                <tr>
                  {[
                    "Business",
                    "Category",
                    "Phone",
                    "Email",
                    "Website",
                    "Rating",
                    "Tag",
                    "Notes",
                    "Maps",
                  ].map((h) => (
                    <th
                      key={h}
                      className="text-left text-xs font-semibold text-gray-500 uppercase tracking-wide px-4 py-2.5 border-b border-gray-200"
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 bg-white">
                {leads.map((lead) => (
                  <tr
                    key={lead.id}
                    className="hover:bg-gray-50 transition-colors"
                  >
                    <td className="px-4 py-2.5 font-medium text-gray-900 max-w-[180px] truncate">
                      {lead.businessName}
                    </td>
                    <td className="px-4 py-2.5 text-gray-500 max-w-[120px] truncate">
                      {lead.category}
                    </td>
                    <td className="px-4 py-2.5 text-gray-600 whitespace-nowrap">
                      {lead.phone || <span className="text-gray-300">—</span>}
                    </td>
                    <td className="px-4 py-2.5 text-gray-600 max-w-[160px] truncate">
                      {lead.email || <span className="text-gray-300">—</span>}
                    </td>
                    <td className="px-4 py-2.5 max-w-[140px] truncate">
                      {lead.website ? (
                        <a
                          href={lead.website}
                          target="_blank"
                          rel="noreferrer"
                          className="text-blue-500 hover:underline"
                        >
                          {lead.website.replace(/^https?:\/\//, "")}
                        </a>
                      ) : (
                        <span className="text-gray-300">—</span>
                      )}
                    </td>
                    <td className="px-4 py-2.5 whitespace-nowrap">
                      {lead.rating > 0 ? (
                        <span className="text-amber-500 font-medium">
                          ★ {lead.rating.toFixed(1)}
                        </span>
                      ) : (
                        <span className="text-gray-300">—</span>
                      )}
                    </td>
                    <td className="px-4 py-2.5">
                      <TagSelect
                        value={lead.tag}
                        onChange={(tag) => handleTagChange(lead.id, tag)}
                      />
                    </td>
                    <td className="px-4 py-2.5 max-w-[160px]">
                      {editingNotes === lead.id ? (
                        <div className="flex gap-1">
                          <input
                            autoFocus
                            value={notesValue}
                            onChange={(e) => setNotesValue(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") handleNotesSave(lead.id);
                              if (e.key === "Escape") setEditingNotes(null);
                            }}
                            className="border border-gray-300 rounded px-1.5 py-0.5 text-xs w-full focus:outline-none focus:ring-1 focus:ring-green-500"
                          />
                          <button
                            onClick={() => handleNotesSave(lead.id)}
                            className="text-green-600 text-xs font-medium"
                          >
                            ✓
                          </button>
                        </div>
                      ) : (
                        <span
                          onClick={() => {
                            setEditingNotes(lead.id);
                            setNotesValue(lead.notes);
                          }}
                          className="text-gray-500 cursor-text hover:text-gray-700 truncate block"
                          title={lead.notes || "Click to add notes"}
                        >
                          {lead.notes || (
                            <span className="text-gray-300 italic">
                              Add note
                            </span>
                          )}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-2.5">
                      <a
                        href={lead.mapsUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-gray-400 hover:text-green-600 transition-colors"
                        title="Open in Maps"
                      >
                        📍
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </main>
    </div>
  );
}

function SessionItem({
  session,
  isActive,
  onSelect,
  onDelete,
}: {
  session: Session;
  isActive: boolean;
  onSelect: () => void;
  onDelete: () => void;
}) {
  const date = new Date(session.startedAt).toLocaleDateString("en-KE", {
    day: "numeric",
    month: "short",
  });
  return (
    <div
      onClick={onSelect}
      className={`group flex flex-col px-4 py-2.5 cursor-pointer transition-colors ${isActive ? "bg-green-50 border-r-2 border-green-600" : "hover:bg-gray-50"}`}
    >
      <div className="flex items-start justify-between gap-1">
        <p
          className={`text-sm font-medium truncate ${isActive ? "text-green-700" : "text-gray-700"}`}
        >
          {session.query}
        </p>
        <button
          onClick={(e) => {
            e.stopPropagation();
            onDelete();
          }}
          className="opacity-0 group-hover:opacity-100 text-gray-300 hover:text-red-400 text-xs transition-all shrink-0"
        >
          ✕
        </button>
      </div>
      <div className="flex items-center gap-2 mt-0.5">
        <span className="text-xs text-gray-400">{date}</span>
        <span className="text-xs font-medium text-gray-500">
          {session.totalExtracted} leads
        </span>
        {session.status === "running" && (
          <span className="text-xs text-amber-500 font-medium">● Live</span>
        )}
      </div>
    </div>
  );
}

function TagSelect({
  value,
  onChange,
}: {
  value: LeadTag;
  onChange: (tag: LeadTag) => void;
}) {
  const colors: Record<LeadTag, string> = {
    new: "text-gray-500 bg-gray-100",
    contacted: "text-blue-600 bg-blue-50",
    not_interested: "text-red-500 bg-red-50",
  };
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value as LeadTag)}
      className={`text-xs font-medium px-2 py-0.5 rounded-full border-0 cursor-pointer focus:outline-none focus:ring-1 focus:ring-green-500 ${colors[value]}`}
    >
      <option value="new">New</option>
      <option value="contacted">Contacted</option>
      <option value="not_interested">Not interested</option>
    </select>
  );
}

function FilterToggle({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`text-xs px-3 py-1.5 rounded-full border transition-colors font-medium ${active ? "bg-green-600 text-white border-green-600" : "bg-white text-gray-500 border-gray-300 hover:border-green-400"}`}
    >
      {label}
    </button>
  );
}
