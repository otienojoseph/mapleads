export function detectSearchQuery(): string | null {
  const url = window.location.href;

  const searchMatch = url.match(/\/maps\/search\/([^/@]+)/);
  if (searchMatch) {
    return decodeURIComponent(searchMatch[1].replace(/\+/g, " ")).trim();
  }

  const qMatch = url.match(/[?&]q=([^&]+)/);
  if (qMatch) {
    return decodeURIComponent(qMatch[1].replace(/\+/g, " ")).trim();
  }

  return null;
}

export function countResults(): number {
  return document.querySelectorAll('[role="feed"] > div[jsaction]').length;
}
