import type { SessionStats } from "@/types";
import { downloadLeadsCSV } from "@/db";

interface Props {
  stats: SessionStats;
  sessionId: string | null;
  onOpenDashboard: () => void;
  onNewSearch: () => void;
}

export function SummaryView({
  stats,
  sessionId,
  onOpenDashboard,
  onNewSearch,
}: Props) {
  const handleExport = async () => {
    await downloadLeadsCSV(
      sessionId ?? undefined,
      `mapleads-${Date.now()}.csv`,
    );
  };

  return (
    <div className="flex flex-col gap-5 px-5 py-6">
      <div className="flex items-center gap-2 bg-green-50 border border-green-200 rounded-lg px-4 py-3">
        <span className="text-xl">✅</span>
        <div>
          <p className="text-sm font-semibold text-green-800">
            Scraping complete
          </p>
          <p className="text-xs text-green-600 mt-0.5">
            {stats.totalExtracted} leads extracted
            {stats.totalFailed > 0 && `, ${stats.totalFailed} failed`}
          </p>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <StatCard label="Total leads" value={stats.totalExtracted} icon="📋" />
        <StatCard label="With email" value={stats.withEmail} icon="📧" />
        <StatCard label="With phone" value={stats.withPhone} icon="📞" />
        <StatCard label="With website" value={stats.withWebsite} icon="🌐" />
      </div>
      {stats.withEmail > 0 && (
        <div className="bg-gray-50 rounded-lg px-4 py-3 text-xs text-gray-600 space-y-1">
          <p className="font-medium text-gray-700 mb-2">Email sources</p>
          <div className="flex justify-between">
            <span>Google Business Profile</span>
            <span className="font-semibold">{stats.emailFromGBP}</span>
          </div>
          <div className="flex justify-between">
            <span>Website crawl</span>
            <span className="font-semibold">{stats.emailFromCrawl}</span>
          </div>
        </div>
      )}
      {stats.totalFailed > 0 && (
        <div className="bg-red-50 border border-red-100 rounded-lg px-4 py-3">
          <p className="text-xs font-medium text-red-700 mb-1">
            {stats.totalFailed} listing{stats.totalFailed > 1 ? "s" : ""} failed
          </p>
          <ul className="text-xs text-red-500 space-y-0.5">
            {stats.failedListings.slice(0, 5).map((name, i) => (
              <li key={i} className="truncate">
                • {name}
              </li>
            ))}
            {stats.failedListings.length > 5 && (
              <li className="text-red-400">
                +{stats.failedListings.length - 5} more
              </li>
            )}
          </ul>
        </div>
      )}
      <div className="flex flex-col gap-2">
        <button
          onClick={handleExport}
          className="w-full bg-green-600 hover:bg-green-700 text-white font-semibold py-2.5 rounded-lg transition-colors"
        >
          Export CSV
        </button>
        <button
          onClick={onOpenDashboard}
          className="w-full bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium py-2.5 rounded-lg text-sm transition-colors"
        >
          View in Dashboard
        </button>
        <button
          onClick={onNewSearch}
          className="w-full text-gray-400 hover:text-gray-600 font-medium py-2 text-sm transition-colors"
        >
          New search
        </button>
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
  icon,
}: {
  label: string;
  value: number;
  icon: string;
}) {
  return (
    <div className="bg-gray-50 rounded-lg px-3 py-3 flex items-center gap-2">
      <span className="text-lg">{icon}</span>
      <div>
        <p className="text-xl font-bold text-gray-900">{value}</p>
        <p className="text-xs text-gray-500">{label}</p>
      </div>
    </div>
  );
}
