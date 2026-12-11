// A post counts as read once it has stayed on screen long enough to read it:
// about 200 ms a word (300 words a minute), never under 1.5 s or over 8 s.
export const MS_PER_WORD = 200;
export const MIN_DWELL = 1500;
export const MAX_DWELL = 8000;

export function dwellMs(text) {
  const words = String(text || "").split(/\s+/).filter(Boolean).length;
  return Math.min(MAX_DWELL, Math.max(MIN_DWELL, words * MS_PER_WORD));
}

// Keep the newest entries so storage stays small; the edition is far shorter than this.
export function remember(read, id, at, keep = 1000) {
  if (read[id]) return read;
  const entries = Object.entries({ ...read, [id]: at }).sort((a, b) => b[1] - a[1]);
  return Object.fromEntries(entries.slice(0, keep));
}
