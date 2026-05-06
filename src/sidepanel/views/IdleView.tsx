import { useState } from "react";

interface Props {
  onManualStart: (query: string) => Promise<void>;
}

export function IdleView({ onManualStart }: Props) {
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleStart = async () => {
    setError("");
    setLoading(true);
    try {
      await onManualStart(query || "Manual Scrape");
      setQuery("");
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("Failed to start scraping.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center p-6 text-center gap-4 h-full">
      <div className="text-5xl">🗺️</div>
      <h2 className="text-lg font-semibold text-gray-800">Ready to scrape</h2>
      <p className="text-sm text-gray-500 leading-relaxed">
        Go to <strong>Google Maps</strong> and search for a business category.
        MapLeads will detect the results automatically.
      </p>

      <div className="w-full mt-6 bg-gray-50 p-4 rounded-xl border border-gray-100">
        <p className="text-sm font-medium text-gray-700 mb-2">
          Or start manually:
        </p>
        <input
          type="text"
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500 mb-3"
          placeholder="Session name (e.g. Plumbers NYC)"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          disabled={loading}
        />
        {error && (
          <p className="text-xs text-red-600 mb-3 text-left">{error}</p>
        )}
        <button
          onClick={handleStart}
          disabled={loading}
          className="w-full bg-green-600 hover:bg-green-700 disabled:bg-green-400 text-white font-semibold py-2 rounded-lg transition-colors text-sm"
        >
          {loading ? "Starting..." : "Start Scraping"}
        </button>
      </div>
    </div>
  );
}
