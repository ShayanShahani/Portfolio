export interface WallpaperOption {
  id: string;
  name: string;
  day: string;
  night: string;
  thumbDay: string;
  thumbNight: string;
}

export const DEFAULT_WALLPAPER_ID = "big-sur";

export const WALLPAPERS: WallpaperOption[] = [
  {
    id: "big-sur",
    name: "Big Sur",
    day: "/wallpapers/big-sur-day.webp",
    night: "/wallpapers/big-sur-night.webp",
    thumbDay: "/wallpapers/thumbs/big-sur-day.webp",
    thumbNight: "/wallpapers/thumbs/big-sur-night.webp",
  },
  {
    id: "mojave",
    name: "Mojave",
    day: "/wallpapers/mojave-day.webp",
    night: "/wallpapers/mojave-night.webp",
    thumbDay: "/wallpapers/thumbs/mojave-day.webp",
    thumbNight: "/wallpapers/thumbs/mojave-night.webp",
  },
  {
    id: "monterey",
    name: "Monterey",
    day: "/wallpapers/monterey-day.webp",
    night: "/wallpapers/monterey-night.webp",
    thumbDay: "/wallpapers/thumbs/monterey-day.webp",
    thumbNight: "/wallpapers/thumbs/monterey-night.webp",
  },
  {
    id: "tahoe",
    name: "Tahoe",
    day: "/wallpapers/tahoe-day.webp",
    night: "/wallpapers/tahoe-night.webp",
    thumbDay: "/wallpapers/thumbs/tahoe-day.webp",
    thumbNight: "/wallpapers/thumbs/tahoe-night.webp",
  },
  {
    id: "tahoe-beach",
    name: "Tahoe Beach",
    day: "/wallpapers/tahoe-beach-day.webp",
    night: "/wallpapers/tahoe-beach-night.webp",
    thumbDay: "/wallpapers/thumbs/tahoe-beach-day.webp",
    thumbNight: "/wallpapers/thumbs/tahoe-beach-night.webp",
  },
  {
    id: "golden-gate",
    name: "Golden Gate",
    day: "/wallpapers/golden-gate-day.webp",
    night: "/wallpapers/golden-gate-night.webp",
    thumbDay: "/wallpapers/thumbs/golden-gate-day.webp",
    thumbNight: "/wallpapers/thumbs/golden-gate-night.webp",
  },
];

const WALLPAPER_STORAGE_KEY = "portfolioWallpaper";

export function getWallpaper(wallpaperId: string): WallpaperOption {
  return WALLPAPERS.find((wallpaper) => wallpaper.id === wallpaperId) ?? WALLPAPERS[0];
}

export function readStoredWallpaper(): string {
  if (typeof window === "undefined") return DEFAULT_WALLPAPER_ID;

  const saved = window.localStorage.getItem(WALLPAPER_STORAGE_KEY);

  if (saved === null) return DEFAULT_WALLPAPER_ID;

  return getWallpaper(saved).id;
}

export function writeStoredWallpaper(wallpaperId: string) {
  if (typeof window === "undefined") return;

  window.localStorage.setItem(WALLPAPER_STORAGE_KEY, getWallpaper(wallpaperId).id);
}
