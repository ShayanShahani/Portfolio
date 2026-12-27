"use client";

import type React from "react";

import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import {
  Github,
  Linkedin,
  Mail,
  Menu,
  Moon,
  Star,
  Sun,
  X,
  Youtube,
} from "lucide-react";
import { projects } from "@/lib/projects";

interface MobilePortfolioProps {
  isDarkMode: boolean;
  onToggleDarkMode: () => void;
}

type MobilePage = "home" | "blog" | "projects" | "about" | "uses";

export default function MobilePortfolio({
  isDarkMode,
  onToggleDarkMode,
}: MobilePortfolioProps) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState<MobilePage>("home");
  const pageRef = useRef<HTMLElement>(null);
  const revealCleanupRef = useRef<(() => void) | null>(null);

  const isHomePage = currentPage === "home";

  useEffect(() => {
    if (!isMenuOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsMenuOpen(false);
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isMenuOpen]);

  useEffect(() => {
    return () => {
      revealCleanupRef.current?.();
    };
  }, []);

  const pageClass = isDarkMode
    ? "bg-[#050505] text-white"
    : "bg-[#f5efe6] text-zinc-950";

  const headerClass = isDarkMode
    ? "bg-[#050505] text-white"
    : "bg-[#f5efe6] text-zinc-950";

  const footerClass = isDarkMode
    ? "bg-[#111827] text-white"
    : "bg-[#e7dccd] text-zinc-950";

  const menuClass = isDarkMode
    ? "border-white/10 bg-[#101624] text-white"
    : "border-black/10 bg-white/80 text-zinc-950";

  const mutedText = isDarkMode ? "text-zinc-300" : "text-zinc-700";
  const footerMutedText = isDarkMode ? "text-zinc-400" : "text-zinc-600";

  const logoSrc = isDarkMode ? "/favicon-dark.svg" : "/favicon-light.svg";
  const profileSrc = isDarkMode
    ? "/ProfilePictureDark.webp"
    : "/ProfilePictureLight.webp";

  const openLink = (url: string) => {
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const goToPage = (page: MobilePage) => {
    setCurrentPage(page);
    setIsMenuOpen(false);
    window.scrollTo(0, 0);
  };

  const handleThemeToggle = () => {
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const page = pageRef.current;

    revealCleanupRef.current?.();
    revealCleanupRef.current = null;

    if (!page || prefersReducedMotion) {
      onToggleDarkMode();
      return;
    }

    const rect = page.getBoundingClientRect();

    // Freeze a copy of the page as a fixed layer in the viewport.
    const createLayer = (zIndex: number, background: string) => {
      const layer = document.createElement("div");
      layer.className = "theme-reveal-layer";
      layer.setAttribute("aria-hidden", "true");
      layer.style.top = `${rect.top}px`;
      layer.style.left = `${rect.left}px`;
      layer.style.width = `${rect.width}px`;
      layer.style.height = `${rect.height}px`;
      layer.style.zIndex = `${zIndex}`;
      layer.style.background = background;

      const snapshot = page.cloneNode(true) as HTMLElement;
      snapshot.style.position = "absolute";
      snapshot.style.top = "0";
      snapshot.style.left = "0";
      snapshot.style.width = `${rect.width}px`;
      snapshot.style.height = `${rect.height}px`;
      snapshot.style.minHeight = `${rect.height}px`;
      snapshot.style.pointerEvents = "none";
      layer.appendChild(snapshot);
      document.body.appendChild(layer);

      return layer;
    };

    const oldBackground = isDarkMode ? "#050505" : "#f5efe6";
    const newBackground = isDarkMode ? "#f5efe6" : "#050505";

    // Old theme stays visible on the base layer.
    const baseLayer = createLayer(2147483645, oldBackground);

    // Switch the live page to the new theme.
    flushSync(() => {
      onToggleDarkMode();
    });

    // New theme grows from the top right corner over the old layer.
    const revealLayer = createLayer(2147483646, newBackground);

    // Use a pixel radius that covers the visible screen, not a percentage
    // of the page height. Taller pages made the circle grow faster.
    const revealRadius = Math.ceil(
      Math.hypot(
        rect.width,
        Math.max(window.innerHeight, window.innerHeight - rect.top),
      ) + 2,
    );
    revealLayer.style.setProperty(
      "--theme-reveal-radius",
      `${revealRadius}px`,
    );
    revealLayer.classList.add("theme-reveal-circle");

    let timeoutId = 0;

    const cleanup = () => {
      window.clearTimeout(timeoutId);
      baseLayer.remove();
      revealLayer.remove();
      if (revealCleanupRef.current === cleanup) {
        revealCleanupRef.current = null;
      }
    };

    revealLayer.addEventListener("animationend", cleanup, { once: true });
    timeoutId = window.setTimeout(cleanup, 1200);
    revealCleanupRef.current = cleanup;
  };

  const sendEmail = () => {
    window.location.href = "mailto:shayangeek@gmail.com";
  };

  return (
    <main
      ref={pageRef}
      className={`mobile-portfolio-font flex min-h-svh flex-col overflow-x-hidden ${pageClass}`}
    >
      <style>
        {`
          @keyframes mobileTextIn {
            from {
              opacity: 0;
              transform: translateY(18px);
            }
            to {
              opacity: 1;
              transform: translateY(0);
            }
          }

          @keyframes mobileImageIn {
            from {
              opacity: 0;
              transform: scale(0.94);
            }
            to {
              opacity: 1;
              transform: scale(1);
            }
          }

          .mobile-text-in {
            animation: mobileTextIn 700ms ease-out both;
          }

          .mobile-image-in {
            animation: mobileImageIn 700ms ease-out both;
          }
        `}
      </style>

      {isMenuOpen && (
        <button
          type="button"
          aria-label="Close menu"
          tabIndex={-1}
          onClick={() => setIsMenuOpen(false)}
          className="fixed inset-0 z-30 cursor-default"
        />
      )}

      <header className={`relative z-40 shrink-0 ${headerClass}`}>
        <div className="mx-auto max-w-3xl px-5 py-2.5">
          <nav className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => goToPage("home")}
              className="flex items-center"
              aria-label="Go to home"
            >
              <img
                src={logoSrc}
                alt="Shayan logo"
                className="h-11 w-11 object-contain"
              />
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleThemeToggle}
                className="flex h-10 w-10 items-center justify-center rounded-md transition hover:bg-white/10"
                aria-label="Toggle theme"
              >
                {isDarkMode ? (
                  <Sun className="h-5 w-5 text-yellow-300" />
                ) : (
                  <Moon className="h-5 w-5" />
                )}
              </button>

              <button
                type="button"
                onClick={() => setIsMenuOpen((currentValue) => !currentValue)}
                className="flex h-10 w-10 items-center justify-center rounded-md transition hover:bg-white/10"
                aria-expanded={isMenuOpen}
                aria-label="Toggle menu"
              >
                {isMenuOpen ? (
                  <X className="h-7 w-7" />
                ) : (
                  <Menu className="h-7 w-7" />
                )}
              </button>
            </div>
          </nav>

          {isMenuOpen && (
            <div
              className={`mt-3 rounded-2xl border px-4 py-3 text-center shadow-xl ${menuClass}`}
            >
              <MenuItem
                label="BLOG"
                active={currentPage === "blog"}
                onClick={() => goToPage("blog")}
              />
              <MenuItem
                label="PROJECTS"
                active={currentPage === "projects"}
                onClick={() => goToPage("projects")}
              />
              <MenuItem
                label="ABOUT"
                active={currentPage === "about"}
                onClick={() => goToPage("about")}
              />
              <MenuItem
                label="USES"
                active={currentPage === "uses"}
                onClick={() => goToPage("uses")}
              />
            </div>
          )}
        </div>
      </header>

      <section className="flex-1">
        {isHomePage ? (
          <div className="flex min-h-[calc(100svh-7rem)] items-center justify-center px-5 py-8 text-center">
            <div className="mx-auto max-w-2xl">
              <div className="mobile-image-in mx-auto mb-8 h-[min(54vw,17rem)] w-[min(54vw,17rem)] overflow-hidden rounded-full">
                <img
                  src={profileSrc}
                  alt="Shayan Shahani"
                  className="h-full w-full object-cover"
                  decoding="async"

                />
              </div>

              <div className="mobile-text-in mobile-home-text">
                <p
                  className={`mx-auto max-w-xl text-[15px] font-medium leading-8 sm:text-lg ${mutedText}`}
                >
                  I&apos;m Shayan, a Software Engineer based in Tehran,
                  passionate about building clean, efficient, and impactful
                  software solutions.
                </p>

                <p
                  className={`mx-auto mt-4 max-w-xl text-[15px] font-medium leading-8 sm:text-lg ${mutedText}`}
                >
                  I enjoy turning ideas into products, solving complex problems,
                  and continuously learning new technologies.
                </p>
              </div>
            </div>
          </div>
        ) : (
          <MobileInnerPage
            page={currentPage}
            isDarkMode={isDarkMode}
            mutedText={mutedText}
          />
        )}
      </section>

      <footer className={`shrink-0 py-2 ${footerClass}`}>
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-5 gap-y-2 px-4 sm:px-6">
          <div
            className="flex items-center justify-center gap-4"
            aria-label="Social links"
          >
            <SocialButton
              label="GitHub"
              onClick={() => openLink("https://github.com/ShayanShahani")}
            >
              <Github className="h-5 w-5" />
            </SocialButton>

            <SocialButton
              label="LinkedIn"
              onClick={() =>
                openLink("https://www.linkedin.com/in/shayan-shahani/")
              }
            >
              <Linkedin className="h-5 w-5" />
            </SocialButton>

            <SocialButton label="Email" onClick={sendEmail}>
              <Mail className="h-5 w-5" />
            </SocialButton>

            <SocialButton
              label="YouTube"
              onClick={() =>
                openLink("https://www.youtube.com/@shayan.shahani")
              }
            >
              <Youtube className="h-5 w-5" />
            </SocialButton>
          </div>

          <div className={`text-sm ${footerMutedText} sm:ml-auto`}>
            Copyright © 2026{" "}
            <button
              type="button"
              onClick={() => goToPage("home")}
              className={`font-medium ${
                isDarkMode
                  ? "text-zinc-100 hover:text-zinc-300"
                  : "text-zinc-950 hover:text-zinc-600"
              }`}
            >
              Shayan
            </button>
          </div>
        </div>
      </footer>
    </main>
  );
}

function MenuItem({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`block w-full rounded-xl px-3 py-3 text-sm font-semibold uppercase tracking-[0.25em] transition ${
        active ? "bg-white/10" : "hover:bg-white/10"
      }`}
    >
      {label}
    </button>
  );
}

function MobileInnerPage({
  page,
  isDarkMode,
  mutedText,
}: {
  page: Exclude<MobilePage, "home">;
  isDarkMode: boolean;
  mutedText: string;
}) {
  if (page === "projects") {
    return (
      <ProjectsMobilePage isDarkMode={isDarkMode} mutedText={mutedText} />
    );
  }

  if (page === "about") {
    return <AboutMobilePage isDarkMode={isDarkMode} mutedText={mutedText} />;
  }

  const content = {
    blog: {
      title: "Blog",
      emoji: "✍🏻",
      text: "A place for notes, ideas and lessons learned in my journey.",
    },
    projects: {
      title: "Projects",
      emoji: "🚀",
      text: "A collection of products, experiments, workflow tools, and interfaces I have built or improved.",
    },
    uses: {
      title: "Uses",
      emoji: "🛠️",
      text: "Tools, apps, technologies, and setup details that help me design, build, and ship software.",
    },
  }[page];

  return (
    <div className="flex min-h-[70svh] items-center justify-center px-5 py-10 text-center">
      <div
        className={`mx-auto max-w-xl rounded-3xl border p-7 shadow-xl ${
          isDarkMode
            ? "border-white/10 bg-white/[0.04]"
            : "border-black/10 bg-white/80"
        }`}
      >
        <div className="mb-5 text-5xl">{content.emoji}</div>

        <h1 className="text-3xl font-bold tracking-tight">{content.title}</h1>

        <p className={`mt-5 text-base leading-8 ${mutedText}`}>
          {content.text}
        </p>

        <p className={`mt-6 text-sm ${mutedText}`}>
          This page is gradually being completed.
        </p>
      </div>
    </div>
  );
}

function ProjectsMobilePage({
  isDarkMode,
  mutedText,
}: {
  isDarkMode: boolean;
  mutedText: string;
}) {
  const cardClass = isDarkMode
    ? "border-white/10 bg-white/[0.04]"
    : "border-black/10 bg-white/80";

  const chipClass = isDarkMode
    ? "bg-white/10 text-zinc-200"
    : "bg-black/5 text-zinc-700";

  return (
    <div className="mx-auto max-w-xl px-5 py-10">
      <h2
        className={`text-center text-3xl font-bold uppercase ${
          isDarkMode ? "text-zinc-400" : "text-zinc-600"
        }`}
      >
        Projects
      </h2>

      <p className={`mx-auto mt-4 max-w-md text-center text-base leading-8 ${mutedText}`}>
        A collection of products, experiments, workflow tools, and interfaces
        I have built or improved.
      </p>

      <div className="mt-8 space-y-5">
        {projects.map((project) => (
          <article
            key={project.id}
            className={`rounded-2xl border p-5 shadow-xl ${cardClass}`}
          >
            <span className="inline-flex rounded-full bg-blue-500/10 px-3 py-1 text-xs font-medium text-blue-500">
              {project.tag}
            </span>

            <h3 className="mt-3 text-xl font-semibold tracking-tight">
              {project.title}
            </h3>

            <p className={`mt-2 text-sm leading-7 ${mutedText}`}>
              {project.description}
            </p>

            <div className="mt-4 flex flex-wrap gap-2">
              {project.tags.map((tag) => (
                <span
                  key={tag}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-medium ${chipClass}`}
                >
                  {tag}
                </span>
              ))}
            </div>

            <a
              href={project.url}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-500 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-blue-600"
            >
              <Github className="h-4 w-4" />
              View on GitHub
            </a>
          </article>
        ))}
      </div>
    </div>
  );
}

function AboutMobilePage({
  isDarkMode,
  mutedText,
}: {
  isDarkMode: boolean;
  mutedText: string;
}) {
  const profileSrc = "/AboutPicture.webp";

  return (
    <div className="mx-auto max-w-4xl px-5 py-10">
      <h2
        className={`text-center text-3xl font-bold uppercase ${
          isDarkMode ? "text-zinc-400" : "text-zinc-600"
        }`}
      >
        About me
      </h2>

      <AboutDivider isDarkMode={isDarkMode} />

      <div className="mt-8 flex flex-col items-center">
        <h1 className="mb-8 text-center text-4xl font-semibold tracking-tight">
          Hello ! I&apos;m Shayan
        </h1>

        <div className="mb-8 w-full text-center">
          <img
            src={profileSrc}
            alt="Shayan Shahani"
            className="mx-auto h-auto max-w-full rounded-3xl"

          />
        </div>

        <div className={`space-y-6 text-base leading-8 ${mutedText}`}>
          <p>
            I&apos;m a software engineer passionate about building products that
            are both useful and enjoyable to use. I&apos;ve worked across the
            full stack, designing and developing web applications, business
            process automation systems, and enterprise solutions with a strong
            focus on scalability, maintainability, and user experience.
          </p>

          <p>
            Lately, much of my curiosity revolves around Artificial
            Intelligence, automation, and developer tools. I enjoy exploring how
            emerging technologies can improve the way we build software and make
            everyday work more efficient. I&apos;m a firm believer that great
            engineering is not only about writing code, but also about
            continuously learning, sharing ideas, and staying curious.
          </p>

          <p>
            When I&apos;m away from the keyboard, you&apos;ll probably find me
            playing video games, watching movies or TV series, following
            basketball, or going down internet rabbit holes about the latest
            tech trends. I love deep conversations, ambitious ideas, and the
            excitement of discovering something new.
          </p>
        </div>
      </div>
    </div>
  );
}

function AboutDivider({ isDarkMode }: { isDarkMode: boolean }) {
  const lineClass = isDarkMode ? "bg-zinc-600" : "bg-zinc-400";
  const iconClass = isDarkMode ? "text-zinc-400" : "text-zinc-600";

  return (
    <div className="mx-auto mt-5 flex max-w-xs items-center justify-center gap-4">
      <div className={`h-px flex-1 ${lineClass}`} />

      <Star className={`h-4 w-4 fill-current ${iconClass}`} />

      <div className={`h-px flex-1 ${lineClass}`} />
    </div>
  );
}

function SocialButton({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="transition hover:scale-110"
      aria-label={label}
      title={label}
    >
      {children}
    </button>
  );
}
