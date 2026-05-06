import { detectSearchQuery, countResults } from "./detector";
import { runScraper, stopScraper } from "@/scraper/scraper";

console.log("[MapLeads] Content script loaded.");

let lastDetectedQuery = "";

function watchForSearch() {
  const observer = new MutationObserver(() => {
    const query = detectSearchQuery();
    if (query && query !== lastDetectedQuery) {
      lastDetectedQuery = query;
      // Small delay to let results render
      setTimeout(() => {
        const resultCount = countResults();
        chrome.runtime.sendMessage({
          type: "MAPS_SEARCH_DETECTED",
          query,
          resultCount,
        });
      }, 1500);
    }
  });

  observer.observe(document.body, { childList: true, subtree: true });
}

chrome.runtime.onMessage.addListener((message) => {
  switch (message.type) {
    case "START_SCRAPE":
      runScraper(message.query);
      break;
    case "STOP_SCRAPE":
      stopScraper();
      break;
  }
});

watchForSearch();
