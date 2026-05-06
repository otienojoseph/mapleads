import type { DetectedInfo } from "../SidePanel";

interface Props {
  detected: DetectedInfo;
  onStart: () => void;
  onDismiss: () => void;
}

export function DetectedView({ detected, onStart, onDismiss }: Props) {
  return (
    <div className="flex flex-col gap-5 px-5 py-6">
      <div className="flex items-center gap-2 bg-green-50 border border-green-200 rounded-lg px-4 py-3">
        <span className="text-green-600 text-lg">📍</span>
        <div>
          <p className="text-xs text-green-700 font-medium uppercase tracking-wide">
            Search detected
          </p>
          <p className="text-sm font-semibold text-gray-800 mt-0.5 truncate">
            {detected.query}
          </p>
        </div>
      </div>
      <div className="text-center">
        <span className="text-4xl font-bold text-gray-900">
          {detected.resultCount > 0 ? `~${detected.resultCount}` : "?"}
        </span>
        <p className="text-sm text-gray-500 mt-1">businesses found</p>
      </div>
      <p className="text-xs text-gray-500 text-center leading-relaxed">
        MapLeads will click each listing, extract full details, and discover
        emails.
      </p>
      <div className="flex flex-col gap-2">
        <button
          onClick={onStart}
          className="w-full bg-green-600 hover:bg-green-700 text-white font-semibold py-2.5 rounded-lg transition-colors"
        >
          Start Scraping
        </button>
        <button
          onClick={onDismiss}
          className="w-full bg-gray-100 hover:bg-gray-200 text-gray-600 font-medium py-2 rounded-lg text-sm transition-colors"
        >
          Dismiss
        </button>
      </div>
    </div>
  );
}
