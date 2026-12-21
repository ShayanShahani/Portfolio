export const DEFAULT_VOLUME = 75;

const VOLUME_STORAGE_KEY = "portfolioVolume";
const VOLUME_CHANGE_EVENT = "portfolio:volume-change";

function clampVolume(value: number) {
  return Math.min(100, Math.max(0, Math.round(value)));
}

export function readStoredVolume(): number {
  if (typeof window === "undefined") return DEFAULT_VOLUME;

  const saved = window.localStorage.getItem(VOLUME_STORAGE_KEY);

  if (saved === null) return DEFAULT_VOLUME;

  const parsed = Number.parseInt(saved, 10);

  if (!Number.isFinite(parsed)) return DEFAULT_VOLUME;

  return clampVolume(parsed);
}

export function writeStoredVolume(volume: number) {
  if (typeof window === "undefined") return;

  const safeVolume = clampVolume(volume);

  window.localStorage.setItem(VOLUME_STORAGE_KEY, String(safeVolume));

  window.dispatchEvent(
    new CustomEvent(VOLUME_CHANGE_EVENT, {
      detail: { volume: safeVolume },
    }),
  );
}

export function subscribeToVolume(
  onVolumeChange: (volume: number) => void,
): () => void {
  if (typeof window === "undefined") return () => {};

  const handleVolumeChange = (event: Event) => {
    const volume = (event as CustomEvent<{ volume: number }>).detail?.volume;

    if (typeof volume === "number") {
      onVolumeChange(clampVolume(volume));
    }
  };

  const handleStorage = (event: StorageEvent) => {
    if (event.key !== VOLUME_STORAGE_KEY || event.newValue === null) return;

    const parsed = Number.parseInt(event.newValue, 10);

    if (Number.isFinite(parsed)) {
      onVolumeChange(clampVolume(parsed));
    }
  };

  window.addEventListener(VOLUME_CHANGE_EVENT, handleVolumeChange);
  window.addEventListener("storage", handleStorage);

  return () => {
    window.removeEventListener(VOLUME_CHANGE_EVENT, handleVolumeChange);
    window.removeEventListener("storage", handleStorage);
  };
}
