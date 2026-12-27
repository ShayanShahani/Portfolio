"use client";

import type React from "react";

import { useEffect, useRef, useState } from "react";
import { Minus, X } from "lucide-react";
import type { AppWindow } from "@/types";
import Notes from "@/components/apps/notes";
import Photos from "@/components/apps/photos";
import Contacts from "@/components/apps/contacts";
import GitHub from "@/components/apps/github";
import Safari from "@/components/apps/safari";
import VSCode from "@/components/apps/vscode";
import FaceTime from "@/components/apps/facetime";
import Terminal from "@/components/apps/terminal";
import Mail from "@/components/apps/mail";
import YouTube from "@/components/apps/youtube";
import Spotify from "@/components/apps/spotify";
import Snake from "@/components/apps/snake";
import Weather from "@/components/apps/weather";
import Settings from "@/components/apps/settings";
import Paint from "@/components/apps/paint";

type AppComponentProps = {
  isDarkMode?: boolean;
  onClose?: () => void;
  onToggleDarkMode?: () => void;
  brightness?: number;
  onBrightnessChange?: (value: number) => void;
  wallpaperId?: string;
  onWallpaperChange?: (id: string) => void;
};

const componentMap: Record<string, React.ComponentType<AppComponentProps>> = {
  Notes,
  Photos,
  Contacts,
  GitHub,
  Safari,
  VSCode,
  FaceTime,
  Terminal,
  Mail,
  YouTube,
  Spotify,
  Snake,
  Weather,
  Settings,
  Paint,
};

interface WindowProps {
  window: AppWindow;
  isActive: boolean;
  onClose: () => void;
  onMinimize: () => void;
  onFocus: () => void;
  isDarkMode: boolean;
  onToggleDarkMode: () => void;
  brightness: number;
  onBrightnessChange: (value: number) => void;
  wallpaperId: string;
  onWallpaperChange: (id: string) => void;
}

const MIN_WIDTH = 300;
const MIN_HEIGHT = 200;
const MENUBAR_HEIGHT = 26;
const BOTTOM_SAFE_AREA = 12;
const WINDOW_ANIMATION_MS = 180;

type AnimationState = "opening" | "idle" | "minimizing" | "closing";

type Frame = {
  x: number;
  y: number;
  width: number;
  height: number;
};

type Interaction = {
  frame: Frame;
  frameRequestId: number | null;
};

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

export default function Window({
  window: appWindow,
  isActive,
  onClose,
  onMinimize,
  onFocus,
  isDarkMode,
  onToggleDarkMode,
  brightness,
  onBrightnessChange,
  wallpaperId,
  onWallpaperChange,
}: WindowProps) {
  const [position, setPosition] = useState(appWindow.position);
  const [size, setSize] = useState(appWindow.size);
  const [isMaximized, setIsMaximized] = useState(false);
  const [preMaximizeState, setPreMaximizeState] = useState({
    position: appWindow.position,
    size: appWindow.size,
  });
  const [animationState, setAnimationState] =
    useState<AnimationState>("opening");

  const windowElRef = useRef<HTMLDivElement>(null);
  const animationTimeoutRef = useRef<number | null>(null);
  const interactionRef = useRef<Interaction | null>(null);

  const AppComponent = componentMap[appWindow.component];
  const isAnimating =
    animationState === "opening" ||
    animationState === "minimizing" ||
    animationState === "closing";

  useEffect(() => {
    const animationFrame = window.requestAnimationFrame(() => {
      setAnimationState("idle");
    });

    return () => {
      window.cancelAnimationFrame(animationFrame);

      if (animationTimeoutRef.current !== null) {
        window.clearTimeout(animationTimeoutRef.current);
      }
    };
  }, []);

  useEffect(() => {
    return () => {
      const interaction = interactionRef.current;

      if (interaction?.frameRequestId != null) {
        window.cancelAnimationFrame(interaction.frameRequestId);
      }

      document.body.classList.remove("is-window-interacting");
    };
  }, []);

  const applyFrameToDom = () => {
    const interaction = interactionRef.current;
    const element = windowElRef.current;

    if (!interaction || !element) return;

    interaction.frameRequestId = null;

    const { frame } = interaction;

    element.style.transform = `translate3d(${frame.x}px, ${frame.y}px, 0)`;
    element.style.width = `${frame.width}px`;
    element.style.height = `${frame.height}px`;
  };

  const scheduleFrame = () => {
    const interaction = interactionRef.current;

    if (!interaction || interaction.frameRequestId !== null) return;

    interaction.frameRequestId =
      window.requestAnimationFrame(applyFrameToDom);
  };

  const beginInteraction = (
    event: React.PointerEvent,
    mode: "drag" | "resize",
    direction: string | null,
  ) => {
    event.preventDefault();
    event.stopPropagation();

    const pointerId = event.pointerId;
    const startPointer = { x: event.clientX, y: event.clientY };
    const startFrame: Frame = {
      x: position.x,
      y: position.y,
      width: size.width,
      height: size.height,
    };
    const dragOffset = {
      x: event.clientX - position.x,
      y: event.clientY - position.y,
    };

    interactionRef.current = {
      frame: { ...startFrame },
      frameRequestId: null,
    };

    const element = windowElRef.current;

    if (element) {
      element.style.willChange = "transform";
    }

    document.body.classList.add("is-window-interacting");

    try {
      (event.currentTarget as HTMLElement).setPointerCapture(pointerId);
    } catch {
      // Pointer capture can fail if the pointer is already released.
    }

    const handlePointerMove = (moveEvent: PointerEvent) => {
      if (moveEvent.pointerId !== pointerId) return;

      const interaction = interactionRef.current;

      if (!interaction) return;

      const frame = interaction.frame;
      const viewportWidth = globalThis.window.innerWidth;
      const viewportHeight =
        globalThis.window.innerHeight - BOTTOM_SAFE_AREA;

      if (mode === "drag") {
        const maxX = viewportWidth - frame.width;
        const maxY = viewportHeight - frame.height;

        frame.x = clamp(
          moveEvent.clientX - dragOffset.x,
          0,
          Math.max(0, maxX),
        );
        frame.y = clamp(
          moveEvent.clientY - dragOffset.y,
          MENUBAR_HEIGHT,
          Math.max(MENUBAR_HEIGHT, maxY),
        );
      } else if (direction) {
        const dx = moveEvent.clientX - startPointer.x;
        const dy = moveEvent.clientY - startPointer.y;

        const startLeft = startFrame.x;
        const startTop = startFrame.y;
        const startRight = startFrame.x + startFrame.width;
        const startBottom = startFrame.y + startFrame.height;

        let nextLeft = startLeft;
        let nextTop = startTop;
        let nextRight = startRight;
        let nextBottom = startBottom;

        if (direction.includes("e")) {
          nextRight = clamp(
            startRight + dx,
            startLeft + MIN_WIDTH,
            viewportWidth,
          );
        }

        if (direction.includes("s")) {
          nextBottom = clamp(
            startBottom + dy,
            startTop + MIN_HEIGHT,
            viewportHeight,
          );
        }

        if (direction.includes("w")) {
          nextLeft = clamp(startLeft + dx, 0, startRight - MIN_WIDTH);
        }

        if (direction.includes("n")) {
          nextTop = clamp(
            startTop + dy,
            MENUBAR_HEIGHT,
            startBottom - MIN_HEIGHT,
          );
        }

        frame.x = nextLeft;
        frame.y = nextTop;
        frame.width = nextRight - nextLeft;
        frame.height = nextBottom - nextTop;
      }

      scheduleFrame();
    };

    const finish = (endEvent: PointerEvent) => {
      if (endEvent.pointerId !== pointerId) return;

      const interaction = interactionRef.current;

      if (!interaction) return;

      if (interaction.frameRequestId !== null) {
        window.cancelAnimationFrame(interaction.frameRequestId);
      }

      applyFrameToDom();

      const finalFrame = interaction.frame;

      globalThis.window.removeEventListener("pointermove", handlePointerMove);
      globalThis.window.removeEventListener("pointerup", finish);
      globalThis.window.removeEventListener("pointercancel", finish);

      document.body.classList.remove("is-window-interacting");

      interactionRef.current = null;

      if (element) {
        element.style.willChange = "";
      }

      setPosition({ x: finalFrame.x, y: finalFrame.y });
      setSize({ width: finalFrame.width, height: finalFrame.height });
    };

    globalThis.window.addEventListener("pointermove", handlePointerMove);
    globalThis.window.addEventListener("pointerup", finish);
    globalThis.window.addEventListener("pointercancel", finish);
  };

  const handleTitleBarPointerDown = (event: React.PointerEvent) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    if (isMaximized || isAnimating) return;

    if ((event.target as HTMLElement).closest(".window-controls")) {
      return;
    }

    onFocus();
    beginInteraction(event, "drag", null);
  };

  const handleResizePointerDown = (
    event: React.PointerEvent,
    direction: string,
  ) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    if (isMaximized || isAnimating) return;

    onFocus();
    beginInteraction(event, "resize", direction);
  };

  const handleClose = () => {
    if (animationState !== "idle") return;

    setAnimationState("closing");

    animationTimeoutRef.current = window.setTimeout(() => {
      onClose();
    }, WINDOW_ANIMATION_MS);
  };

  const handleMinimize = () => {
    if (animationState !== "idle") return;

    setAnimationState("minimizing");

    animationTimeoutRef.current = window.setTimeout(() => {
      onMinimize();
    }, WINDOW_ANIMATION_MS);
  };

  const toggleMaximize = () => {
    if (isAnimating) return;

    if (isMaximized) {
      setPosition(preMaximizeState.position);
      setSize(preMaximizeState.size);
    } else {
      setPreMaximizeState({ position, size });

      const availableHeight = globalThis.window.innerHeight - MENUBAR_HEIGHT;

      setPosition({ x: 0, y: MENUBAR_HEIGHT });
      setSize({
        width: globalThis.window.innerWidth,
        height: availableHeight - 70,
      });
    }

    setIsMaximized((currentValue) => !currentValue);
  };

  const liveFrame = interactionRef.current?.frame;
  const renderedFrame: Frame = liveFrame ?? {
    x: position.x,
    y: position.y,
    width: size.width,
    height: size.height,
  };

  const titleBarClass = isDarkMode
    ? isActive
      ? "bg-gray-800"
      : "bg-gray-900"
    : isActive
      ? "bg-gray-200"
      : "bg-gray-100";

  const contentBgClass = isDarkMode ? "bg-gray-900" : "bg-white";
  const textClass = isDarkMode ? "text-white" : "text-gray-800";

  const animationClass =
    animationState === "idle"
      ? "opacity-100 scale-100 translate-y-0"
      : animationState === "minimizing"
        ? "opacity-0 scale-75 translate-y-24"
        : animationState === "closing"
          ? "opacity-0 scale-95 translate-y-2"
          : "opacity-0 scale-95 translate-y-4";

  return (
    <div
      ref={windowElRef}
      className={`absolute left-0 top-0 ${isActive ? "z-10" : "z-0"}`}
      style={{
        transform: `translate3d(${renderedFrame.x}px, ${renderedFrame.y}px, 0)`,
        width: `${renderedFrame.width}px`,
        height: `${renderedFrame.height}px`,
      }}
      onPointerDown={onFocus}
    >
      <div
        className={`relative flex h-full w-full flex-col overflow-hidden rounded-lg shadow-2xl transition-[opacity,transform] duration-200 ease-out ${animationClass} ${
          isActive ? "shadow-2xl" : "shadow-lg"
        }`}
        style={{ transformOrigin: "bottom center" }}
      >
        <div
          className={`h-8 shrink-0 touch-none select-none flex items-center px-3 ${titleBarClass}`}
          onPointerDown={handleTitleBarPointerDown}
        >
          <div className="window-controls group flex items-center space-x-2 mr-4">
            <TrafficLightButton
              colorClass="bg-red-500 hover:bg-red-500"
              icon={<X className="h-2.5 w-2.5 stroke-[3]" />}
              iconClass="text-red-950"
              onClick={handleClose}
              label="Close window"
            />

            <TrafficLightButton
              colorClass="bg-yellow-500 hover:bg-yellow-500"
              icon={<Minus className="h-2.5 w-2.5 stroke-[3]" />}
              iconClass="text-yellow-950"
              onClick={handleMinimize}
              label="Minimize window"
            />

            <TrafficLightButton
              colorClass="bg-green-500 hover:bg-green-500"
              icon={<MacMaximizeIcon />}
              iconClass="text-green-950"
              onClick={toggleMaximize}
              label={isMaximized ? "Restore window" : "Maximize window"}
            />
          </div>

          <div
            className={`flex-1 text-center text-sm font-medium truncate ${textClass}`}
          >
            {appWindow.title}
          </div>

          <div className="w-16" />
        </div>

        <div className={`${contentBgClass} min-h-0 flex-1 overflow-auto`}>
          {AppComponent ? (
            <AppComponent
              isDarkMode={isDarkMode}
              onClose={handleClose}
              onToggleDarkMode={onToggleDarkMode}
              brightness={brightness}
              onBrightnessChange={onBrightnessChange}
              wallpaperId={wallpaperId}
              onWallpaperChange={onWallpaperChange}
            />
          ) : (
            <div className="p-4">Content not available</div>
          )}
        </div>

        {!isMaximized && (
          <>
            <div
              className="absolute top-0 left-0 w-4 h-4 cursor-nw-resize z-20 touch-none"
              onPointerDown={(event) => handleResizePointerDown(event, "nw")}
            />
            <div
              className="absolute top-0 right-0 w-4 h-4 cursor-ne-resize z-20 touch-none"
              onPointerDown={(event) => handleResizePointerDown(event, "ne")}
            />
            <div
              className="absolute bottom-0 left-0 w-4 h-4 cursor-sw-resize z-20 touch-none"
              onPointerDown={(event) => handleResizePointerDown(event, "sw")}
            />
            <div
              className="absolute bottom-0 right-0 w-4 h-4 cursor-se-resize z-20 touch-none"
              onPointerDown={(event) => handleResizePointerDown(event, "se")}
            />

            <div
              className="absolute top-0 left-4 right-4 h-2 cursor-n-resize z-20 touch-none"
              onPointerDown={(event) => handleResizePointerDown(event, "n")}
            />
            <div
              className="absolute bottom-0 left-4 right-4 h-2 cursor-s-resize z-20 touch-none"
              onPointerDown={(event) => handleResizePointerDown(event, "s")}
            />
            <div
              className="absolute left-0 top-4 bottom-4 w-2 cursor-w-resize z-20 touch-none"
              onPointerDown={(event) => handleResizePointerDown(event, "w")}
            />
            <div
              className="absolute right-0 top-4 bottom-4 w-2 cursor-e-resize z-20 touch-none"
              onPointerDown={(event) => handleResizePointerDown(event, "e")}
            />
          </>
        )}
      </div>
    </div>
  );
}

function TrafficLightButton({
  colorClass,
  icon,
  iconClass,
  onClick,
  label,
}: {
  colorClass: string;
  icon: React.ReactNode;
  iconClass: string;
  onClick?: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      className={`flex h-3.5 w-3.5 items-center justify-center rounded-full ${colorClass}`}
      onClick={onClick}
      aria-label={label}
    >
      <span
        className={`flex items-center justify-center opacity-0 transition-opacity group-hover:opacity-100 ${iconClass}`}
      >
        {icon}
      </span>
    </button>
  );
}

function MacMaximizeIcon() {
  return (
    <svg
      viewBox="0 0 10 10"
      className="h-2.5 w-2.5 fill-current"
      aria-hidden="true"
    >
      <path d="M2 1h5.2L1 7.2V2a1 1 0 0 1 1-1Z" />
      <path d="M8 9H2.8L9 2.8V8a1 1 0 0 1-1 1Z" />
    </svg>
  );
}
