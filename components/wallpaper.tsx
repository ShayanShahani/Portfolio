import { getWallpaper } from "@/lib/wallpapers";

export default function Wallpaper({
  isDarkMode,
  wallpaperId,
}: {
  isDarkMode: boolean;
  wallpaperId: string;
}) {
  const wallpaper = getWallpaper(wallpaperId);

  return (
    <div
      className="absolute inset-0 overflow-hidden bg-black"
      aria-hidden="true"
    >
      <img
        src={wallpaper.day}
        alt=""
        decoding="async"
        draggable={false}
        className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ${
          isDarkMode ? "opacity-0" : "opacity-100"
        }`}
      />
      <img
        src={wallpaper.night}
        alt=""
        decoding="async"
        draggable={false}
        className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ${
          isDarkMode ? "opacity-100" : "opacity-0"
        }`}
      />
    </div>
  );
}
