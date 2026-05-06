interface Props {
  liveStatus: string;
  liveLeads: { name: string; category: string }[];
  onStop: () => void;
}

export function RunningView({ liveStatus, liveLeads, onStop }: Props) {
  return (
    <div className="flex flex-col h-full">
      <div className="px-4 py-3 bg-amber-50 border-b border-amber-200">
        <div className="flex items-center gap-2">
          <span className="relative flex h-2.5 w-2.5 shrink-0">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-amber-500" />
          </span>
          <p className="text-xs text-amber-800 font-medium truncate">
            {liveStatus}
          </p>
        </div>
      </div>
      <div className="flex items-center justify-between px-4 py-2 border-b border-gray-100">
        <span className="text-xs text-gray-500 font-medium">Live feed</span>
        <span className="text-xs font-bold text-green-600">
          {liveLeads.length} extracted
        </span>
      </div>
      <div className="flex-1 overflow-y-auto divide-y divide-gray-50">
        {liveLeads.length === 0 ? (
          <div className="flex items-center justify-center py-10 text-gray-400 text-sm">
            Waiting for first result...
          </div>
        ) : (
          liveLeads.map((lead, i) => (
            <div key={i} className="flex items-center gap-3 px-4 py-2.5">
              <span className="text-base">🏢</span>
              <div className="min-w-0">
                <p className="text-sm font-medium text-gray-800 truncate">
                  {lead.name}
                </p>
                <p className="text-xs text-gray-400 truncate">
                  {lead.category}
                </p>
              </div>
            </div>
          ))
        )}
      </div>
      <div className="px-4 py-3 border-t border-gray-200">
        <button
          onClick={onStop}
          className="w-full bg-red-50 hover:bg-red-100 text-red-600 font-semibold py-2.5 rounded-lg border border-red-200 text-sm transition-colors"
        >
          Stop Scraping
        </button>
      </div>
    </div>
  );
}
