export const PAINT_STORAGE_KEY = "paint-canvas-v1";

export function clearPaintSession() {
  if (typeof window === "undefined") return;

  try {
    window.localStorage.removeItem(PAINT_STORAGE_KEY);
  } catch {
    // Storage can be blocked. Nothing else to clear.
  }
}
