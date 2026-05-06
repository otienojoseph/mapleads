import {
  createSession,
  insertLead,
  completeSession,
  getSessionStats,
} from "../db/repository";

chrome.runtime.onInstalled.addListener(() => {
  console.log("[MapLeads] Installed.");
});

// Open side panel when extension icon is clicked
chrome.sidePanel
  .setPanelBehavior({ openPanelOnActionClick: true })
  .catch(console.error);

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  switch (message.type) {
    // Content script → side panel
    case "MAPS_SEARCH_DETECTED":
    case "SCRAPE_STARTED":
    case "SCRAPE_STATUS":
    case "LEAD_EXTRACTED":
    case "SCRAPE_COMPLETE":
      chrome.runtime.sendMessage(message).catch(() => {});
      break;

    // DB operations from content script
    case "DB_CREATE_SESSION":
      createSession(message.query)
        .then((id) => sendResponse({ id }))
        .catch((err) => sendResponse({ error: err.message }));
      return true;

    case "DB_INSERT_LEAD":
      insertLead(message.sessionId, message.data)
        .then((id) => sendResponse({ id }))
        .catch((err) => sendResponse({ error: err.message }));
      return true;

    case "DB_COMPLETE_SESSION":
      completeSession(
        message.sessionId,
        message.status,
        message.totalExtracted,
        message.totalFailed,
        message.failedListings
      )
        .then(() => sendResponse({ ok: true }))
        .catch((err) => sendResponse({ error: err.message }));
      return true;

    case "DB_GET_SESSION_STATS":
      getSessionStats(message.sessionId)
        .then((stats) => sendResponse({ stats }))
        .catch((err) => sendResponse({ error: err.message }));
      return true;

    // Open dashboard tab
    case "OPEN_DASHBOARD": {
      const base = chrome.runtime.getURL("src/dashboard/index.html");
      const url = message.sessionId
        ? `${base}?sessionId=${message.sessionId}`
        : base;
      chrome.tabs.create({ url });
      break;
    }
  }
  sendResponse({ ok: true });
  return true;
});
