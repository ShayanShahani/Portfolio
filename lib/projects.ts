export interface PortfolioProject {
  id: string;
  title: string;
  tag: string;
  description: string;
  tags: string[];
  url: string;
}

export const projects: PortfolioProject[] = [
  {
    id: "video-audio-transcriber",
    title: "Video Audio Transcriber",
    tag: "Python · AI",
    description:
      "Turns recorded meetings into clean, timestamped transcripts with local Whisper models. Pick a model, language, and CPU or CUDA. Includes a Windows desktop app with setup scripts and versioned releases.",
    tags: ["Python", "faster-whisper", "Windows app", "Versioned · v1.0.0"],
    url: "https://github.com/ShayanShahani/video-audio-transcriber",
  },
  {
    id: "macos-portfolio",
    title: "macOS Portfolio",
    tag: "Portfolio",
    description:
      "An interactive desktop-style portfolio with draggable windows, synced settings, Control Center, many apps, and macOS-inspired UI details.",
    tags: ["Next.js", "React", "TypeScript", "Tailwind"],
    url: "https://github.com/ShayanShahani/Portfolio",
  },
];
