import { useState, useEffect } from "react";
import { IdleView } from "./views/IdleView";
import { DetectedView } from "./views/DetectedView";
import { RunningView } from "./views/RunningView";
import { SummaryView } from "./views/SummaryView";
import type { SessionStats } from "@/types";

export type PanelState = "idle" | "detected" | "running" | "summary";
export interface DetectedInfo {
  query: string;
  resultCount: number;
}

export function SidePanel() {
  const [state, setState] = useState<PanelState>("idle");
  const [detected, setDetected] = useState<DetectedInfo | null>(null);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [stats, setStats] = useState<SessionStats | null>(null);
  const [liveStatus, setLiveStatus] = useState("");
  const [liveLeads, setLiveLeads] = useState<
    { name: string; category: string }[]
  >([]);

  useEffect(() => {
    const handler = (message: Record<string, unknown>) => {
      switch (message.type) {
        case "MAPS_SEARCH_DETECTED":
          setDetected({
            query: message.query as string,
            resultCount: message.resultCount as number,
          });
          setState("detected");
          break;
        case "SCRAPE_STARTED":
          setSessionId(message.sessionId as string);
          setLiveLeads([]);
          setLiveStatus("Starting...");
          setState("running");
          break;
        case "SCRAPE_STATUS":
          setLiveStatus(message.status as string);
          break;
        case "LEAD_EXTRACTED":
          setLiveLeads((prev) => [
            {
              name: message.name as string,
              category: message.category as string,
            },
            ...prev,
          ]);
          break;
        case "SCRAPE_COMPLETE":
          setStats(message.stats as SessionStats);
          setState("summary");
          break;
      }
    };
    chrome.runtime.onMessage.addListener(handler);
    return () => chrome.runtime.onMessage.removeListener(handler);
  }, []);

  const handleStart = async () => {
    if (detected) {
      const tabs = await chrome.tabs.query({
        active: true,
        currentWindow: true,
      });
      const tab = tabs[0];
      if (tab && tab.id) {
        chrome.tabs
          .sendMessage(tab.id, {
            type: "START_SCRAPE",
            query: detected.query,
          })
          .catch(console.error);
      }
    }
  };

  const handleManualStart = async (query: string): Promise<void> => {
    // Determine target tab to start scraping
    const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
    const tab = tabs[0];

    if (!tab || !tab.url || !tab.url.includes("google.com/maps")) {
      throw new Error("Please navigate to Google Maps to begin scraping.");
    }

    if (tab.id) {
      // Send directly to the active tab from side panel
      chrome.tabs
        .sendMessage(tab.id, {
          type: "START_SCRAPE",
          query,
        })
        .catch(console.error);
    }
  };

  const handleStop = async () => {
    const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
    const tab = tabs[0];
    if (tab && tab.id) {
      chrome.tabs
        .sendMessage(tab.id, { type: "STOP_SCRAPE" })
        .catch(console.error);
    }
  };
  const handleDashboard = () =>
    chrome.runtime.sendMessage({ type: "OPEN_DASHBOARD", sessionId });
  const handleReset = () => {
    setState("idle");
    setDetected(null);
    setSessionId(null);
    setStats(null);
    setLiveLeads([]);
    setLiveStatus("");
  };

  return (
    <div className="flex flex-col h-screen bg-white">
      <header className="flex items-center px-4 py-3 border-b border-gray-200 bg-green-600">
        <span className="text-white font-bold text-lg">MapLeads</span>
        <span className="ml-auto text-green-200 text-xs">v0.1.0</span>
      </header>
      <main className="flex-1 overflow-y-auto">
        {state === "idle" && <IdleView onManualStart={handleManualStart} />}
        {state === "detected" && detected && (
          <DetectedView
            detected={detected}
            onStart={handleStart}
            onDismiss={handleReset}
          />
        )}
        {state === "running" && (
          <RunningView
            liveStatus={liveStatus}
            liveLeads={liveLeads}
            onStop={handleStop}
          />
        )}
        {state === "summary" && stats && (
          <SummaryView
            stats={stats}
            sessionId={sessionId}
            onOpenDashboard={handleDashboard}
            onNewSearch={handleReset}
          />
        )}
      </main>
    </div>
  );
}
