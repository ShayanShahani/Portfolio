"use client";

import type React from "react";

import { useEffect, useRef, useState } from "react";
import {
  Circle,
  Download,
  Eraser,
  Highlighter,
  PaintBucket,
  Pen,
  Pipette,
  Redo2,
  Slash,
  Square,
  Trash2,
  Undo2,
} from "lucide-react";
import { PAINT_STORAGE_KEY } from "@/lib/paint-session";

interface PaintProps {
  isDarkMode?: boolean;
}

type Tool =
  | "pen"
  | "marker"
  | "eraser"
  | "fill"
  | "eyedropper"
  | "line"
  | "rect"
  | "ellipse";

type Point = { x: number; y: number };

type Sheet = { width: number; height: number; dpr: number };

const PALETTE = [
  "#111827",
  "#6B7280",
  "#FFFFFF",
  "#EF4444",
  "#F59E0B",
  "#10B981",
  "#3B82F6",
  "#8B5CF6",
];

const PAPER_COLOR = "#F7F5F1";
const MAX_HISTORY = 40;
const HISTORY_PIXEL_BUDGET = 30_000_000;
const FILL_TOLERANCE = 8;
const MIN_STROKE = 1;
const MAX_STROKE = 40;

const isShapeTool = (tool: Tool) =>
  tool === "line" || tool === "rect" || tool === "ellipse";

const TOOL_ORDER: { id: Tool; label: string; shortcut: string }[] = [
  { id: "pen", label: "Pen", shortcut: "B" },
  { id: "marker", label: "Marker", shortcut: "M" },
  { id: "eraser", label: "Eraser", shortcut: "E" },
  { id: "fill", label: "Fill", shortcut: "G" },
  { id: "eyedropper", label: "Eyedropper", shortcut: "I" },
  { id: "line", label: "Line", shortcut: "L" },
  { id: "rect", label: "Rectangle", shortcut: "R" },
  { id: "ellipse", label: "Ellipse", shortcut: "O" },
];

const TOOL_ICONS: Record<Tool, React.ReactNode> = {
  pen: <Pen className="h-[18px] w-[18px]" />,
  marker: <Highlighter className="h-[18px] w-[18px]" />,
  eraser: <Eraser className="h-[18px] w-[18px]" />,
  fill: <PaintBucket className="h-[18px] w-[18px]" />,
  eyedropper: <Pipette className="h-[18px] w-[18px]" />,
  line: <Slash className="h-[18px] w-[18px]" />,
  rect: <Square className="h-[18px] w-[18px]" />,
  ellipse: <Circle className="h-[18px] w-[18px]" />,
};

const TOOL_KEYS: Record<string, Tool> = {
  b: "pen",
  m: "marker",
  e: "eraser",
  g: "fill",
  i: "eyedropper",
  l: "line",
  r: "rect",
  o: "ellipse",
};

function hexToRgba(hex: string): [number, number, number, number] {
  let clean = hex.replace("#", "");

  if (clean.length === 3) {
    clean = clean
      .split("")
      .map((char) => char + char)
      .join("");
  }

  const value = parseInt(clean, 16);

  if (!Number.isFinite(value)) {
    return [0, 0, 0, 255];
  }

  return [(value >> 16) & 255, (value >> 8) & 255, value & 255, 255];
}

function rgbToHex(r: number, g: number, b: number) {
  return `#${[r, g, b]
    .map((channel) => channel.toString(16).padStart(2, "0"))
    .join("")}`.toUpperCase();
}

export default function Paint({ isDarkMode = true }: PaintProps) {
  const [tool, setTool] = useState<Tool>("pen");
  const [color, setColor] = useState(PALETTE[0]);
  const [brushSize, setBrushSize] = useState(8);
  const [opacity, setOpacity] = useState(1);
  const [fillShapes, setFillShapes] = useState(false);
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);

  const wrapperRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const ctxRef = useRef<CanvasRenderingContext2D | null>(null);
  const sheetRef = useRef<Sheet>({ width: 0, height: 0, dpr: 1 });
  const drawingRef = useRef(false);
  const lastPointRef = useRef<Point | null>(null);
  const shapeStartRef = useRef<Point | null>(null);
  const shapeBaseRef = useRef<ImageData | null>(null);
  const undoStackRef = useRef<ImageData[]>([]);
  const redoStackRef = useRef<ImageData[]>([]);

  const toolRef = useRef(tool);
  const colorRef = useRef(color);
  const brushSizeRef = useRef(brushSize);
  const opacityRef = useRef(opacity);
  const fillShapesRef = useRef(fillShapes);

  toolRef.current = tool;
  colorRef.current = color;
  brushSizeRef.current = brushSize;
  opacityRef.current = opacity;
  fillShapesRef.current = fillShapes;

  const updateHistoryFlags = () => {
    setCanUndo(undoStackRef.current.length > 0);
    setCanRedo(redoStackRef.current.length > 0);
  };

  const snapshotCanvas = (): ImageData | null => {
    const canvas = canvasRef.current;
    const ctx = ctxRef.current;

    if (!canvas || !ctx || canvas.width === 0 || canvas.height === 0) {
      return null;
    }

    return ctx.getImageData(0, 0, canvas.width, canvas.height);
  };

  const historyLimit = (snapshot: ImageData) =>
    Math.max(
      3,
      Math.min(
        MAX_HISTORY,
        Math.floor(
          HISTORY_PIXEL_BUDGET / Math.max(1, snapshot.width * snapshot.height),
        ),
      ),
    );

  const pushHistory = () => {
    const snapshot = snapshotCanvas();

    if (!snapshot) return;

    undoStackRef.current = [
      ...undoStackRef.current,
      snapshot,
    ].slice(-historyLimit(snapshot));
    redoStackRef.current = [];
    updateHistoryFlags();
  };

  const persistCanvas = () => {
    const canvas = canvasRef.current;
    const sheet = sheetRef.current;

    if (!canvas || canvas.width === 0 || canvas.height === 0) return;

    try {
      localStorage.setItem(
        PAINT_STORAGE_KEY,
        JSON.stringify({
          v: 2,
          width: sheet.width,
          height: sheet.height,
          dpr: sheet.dpr,
          dataUrl: canvas.toDataURL("image/png"),
        }),
      );
    } catch {
      // Storage can be full or blocked. Drawing still works.
    }
  };

  const applyStrokeStyle = (ctx: CanvasRenderingContext2D, activeTool: Tool) => {
    const { dpr } = sheetRef.current;
    const isEraser = activeTool === "eraser";

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = isEraser
      ? 1
      : activeTool === "marker"
        ? Math.min(opacityRef.current, 0.35)
        : opacityRef.current;
    ctx.strokeStyle = isEraser ? PAPER_COLOR : colorRef.current;
    ctx.fillStyle = isEraser ? PAPER_COLOR : colorRef.current;
    ctx.lineWidth =
      activeTool === "marker"
        ? Math.max(brushSizeRef.current * 1.8, 12)
        : brushSizeRef.current;
  };

  const drawShape = (
    ctx: CanvasRenderingContext2D,
    activeTool: Tool,
    from: Point,
    to: Point,
  ) => {
    const filled = fillShapesRef.current;
    const left = Math.min(from.x, to.x);
    const top = Math.min(from.y, to.y);
    const width = Math.abs(to.x - from.x);
    const height = Math.abs(to.y - from.y);

    ctx.beginPath();

    if (activeTool === "line") {
      ctx.moveTo(from.x, from.y);
      ctx.lineTo(to.x, to.y);
      ctx.stroke();
      return;
    }

    if (activeTool === "rect") {
      if (filled) {
        ctx.fillRect(left, top, width, height);
      } else {
        ctx.strokeRect(left, top, width, height);
      }
      return;
    }

    const centerX = left + width / 2;
    const centerY = top + height / 2;

    ctx.ellipse(
      centerX,
      centerY,
      Math.max(width / 2, 0.5),
      Math.max(height / 2, 0.5),
      0,
      0,
      Math.PI * 2,
    );

    if (filled) {
      ctx.fill();
    } else {
      ctx.stroke();
    }
  };

  const floodFill = (
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    startX: number,
    startY: number,
    fill: [number, number, number, number],
  ): boolean => {
    const startColumn = Math.floor(startX);
    const startRow = Math.floor(startY);

    if (
      startColumn < 0 ||
      startRow < 0 ||
      startColumn >= width ||
      startRow >= height
    ) {
      return false;
    }

    const image = ctx.getImageData(0, 0, width, height);
    const data = image.data;
    const startIndex = (startRow * width + startColumn) * 4;
    const target = [
      data[startIndex],
      data[startIndex + 1],
      data[startIndex + 2],
      data[startIndex + 3],
    ];

    if (
      Math.abs(target[0] - fill[0]) <= FILL_TOLERANCE &&
      Math.abs(target[1] - fill[1]) <= FILL_TOLERANCE &&
      Math.abs(target[2] - fill[2]) <= FILL_TOLERANCE &&
      Math.abs(target[3] - fill[3]) <= FILL_TOLERANCE
    ) {
      return false;
    }

    const matches = (x: number, y: number) => {
      const index = (y * width + x) * 4;

      return (
        Math.abs(data[index] - target[0]) <= FILL_TOLERANCE &&
        Math.abs(data[index + 1] - target[1]) <= FILL_TOLERANCE &&
        Math.abs(data[index + 2] - target[2]) <= FILL_TOLERANCE &&
        Math.abs(data[index + 3] - target[3]) <= FILL_TOLERANCE
      );
    };

    const paint = (x: number, y: number) => {
      const index = (y * width + x) * 4;

      data[index] = fill[0];
      data[index + 1] = fill[1];
      data[index + 2] = fill[2];
      data[index + 3] = fill[3];
    };

    const stack: number[] = [startColumn, startRow];

    while (stack.length > 0) {
      const row = stack.pop() as number;
      let column = stack.pop() as number;

      while (column >= 0 && matches(column, row)) column -= 1;

      column += 1;

      let spanAbove = false;
      let spanBelow = false;

      while (column < width && matches(column, row)) {
        paint(column, row);

        if (row > 0) {
          const above = matches(column, row - 1);

          if (!spanAbove && above) {
            stack.push(column, row - 1);
            spanAbove = true;
          } else if (spanAbove && !above) {
            spanAbove = false;
          }
        }

        if (row < height - 1) {
          const below = matches(column, row + 1);

          if (!spanBelow && below) {
            stack.push(column, row + 1);
            spanBelow = true;
          } else if (spanBelow && !below) {
            spanBelow = false;
          }
        }

        column += 1;
      }
    }

    ctx.putImageData(image, 0, 0);
    return true;
  };

  const sampleColor = (
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
  ): string => {
    const canvas = canvasRef.current;

    if (!canvas) return PAPER_COLOR;

    const pixelX = Math.min(canvas.width - 1, Math.max(0, Math.floor(x)));
    const pixelY = Math.min(canvas.height - 1, Math.max(0, Math.floor(y)));
    const [r, g, b, a] = ctx.getImageData(pixelX, pixelY, 1, 1).data;

    if (a < 10) return PAPER_COLOR;

    return rgbToHex(r, g, b);
  };

  useEffect(() => {
    const wrapper = wrapperRef.current;
    const canvas = canvasRef.current;

    if (!wrapper || !canvas) return;

    let cancelled = false;

    // The drawing lives on a sheet that is independent from the window size.
    // A smaller window scales the sheet down. A bigger window adds paper.
    // The bitmap is never stretched, so drawings stay clean on resize.
    const fitCanvas = () => {
      const sheet = sheetRef.current;

      if (sheet.width <= 0 || sheet.height <= 0) return;

      const scale = Math.min(
        Math.max(1, wrapper.clientWidth) / sheet.width,
        Math.max(1, wrapper.clientHeight) / sheet.height,
      );

      canvas.style.width = `${Math.max(1, sheet.width * scale)}px`;
      canvas.style.height = `${Math.max(1, sheet.height * scale)}px`;
    };

    const initSheet = (width: number, height: number, dpr: number) => {
      sheetRef.current = { width, height, dpr };
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));

      const ctx = canvas.getContext("2d", { willReadFrequently: true });

      if (!ctx) return null;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = PAPER_COLOR;
      ctx.fillRect(0, 0, width, height);
      ctxRef.current = ctx;

      return ctx;
    };

    const extendSheet = (width: number, height: number) => {
      const sheet = sheetRef.current;
      const nextWidth = Math.max(sheet.width, width);
      const nextHeight = Math.max(sheet.height, height);

      if (nextWidth === sheet.width && nextHeight === sheet.height) return;

      const oldCanvas = document.createElement("canvas");

      oldCanvas.width = canvas.width;
      oldCanvas.height = canvas.height;
      oldCanvas.getContext("2d")?.drawImage(canvas, 0, 0);

      const ctx = initSheet(nextWidth, nextHeight, sheet.dpr);

      if (!ctx) return;

      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(oldCanvas, 0, 0);
      ctx.restore();
    };

    const restoreSaved = () => {
      let saved: string | null = null;

      try {
        saved = localStorage.getItem(PAINT_STORAGE_KEY);
      } catch {
        return;
      }

      if (!saved) return;

      let width = sheetRef.current.width;
      let height = sheetRef.current.height;
      let dpr = sheetRef.current.dpr;
      let dataUrl = saved;

      if (saved.startsWith("{")) {
        try {
          const record = JSON.parse(saved) as {
            width?: number;
            height?: number;
            dpr?: number;
            dataUrl?: string;
          };

          if (!record.dataUrl) return;

          width = Math.max(1, Number(record.width) || width);
          height = Math.max(1, Number(record.height) || height);
          dpr = Math.min(2, Math.max(1, Number(record.dpr) || dpr));
          dataUrl = record.dataUrl;
        } catch {
          return;
        }
      }

      const image = new Image();

      image.onload = () => {
        if (cancelled || drawingRef.current) return;

        const ctx = initSheet(width, height, dpr);

        if (!ctx) return;

        ctx.save();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.globalAlpha = 1;
        ctx.fillStyle = PAPER_COLOR;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
        ctx.restore();

        extendSheet(wrapper.clientWidth, wrapper.clientHeight);
        fitCanvas();
      };

      image.src = dataUrl;
    };

    // Start with a sheet that matches the visible stage.
    initSheet(
      Math.max(1, wrapper.clientWidth),
      Math.max(1, wrapper.clientHeight),
      Math.min(window.devicePixelRatio || 1, 2),
    );
    fitCanvas();
    restoreSaved();

    const handleResize = () => {
      if (sheetRef.current.width <= 0 || !ctxRef.current) return;

      if (!drawingRef.current) {
        extendSheet(wrapper.clientWidth, wrapper.clientHeight);
      }

      fitCanvas();
    };

    const observer = new ResizeObserver(handleResize);
    observer.observe(wrapper);

    return () => {
      cancelled = true;
      observer.disconnect();
    };
  }, []);

  const getPoint = (
    canvas: HTMLCanvasElement,
    clientX: number,
    clientY: number,
  ): Point => {
    const rect = canvas.getBoundingClientRect();
    const sheet = sheetRef.current;

    return {
      x: ((clientX - rect.left) / Math.max(1, rect.width)) * sheet.width,
      y: ((clientY - rect.top) / Math.max(1, rect.height)) * sheet.height,
    };
  };

  const handleUndo = () => {
    const undoStack = undoStackRef.current;
    const ctx = ctxRef.current;

    if (undoStack.length === 0 || !ctx) return;

    const current = snapshotCanvas();

    if (!current) return;

    const previous = undoStack[undoStack.length - 1];

    redoStackRef.current = [...redoStackRef.current, current].slice(
      -historyLimit(current),
    );
    undoStackRef.current = undoStack.slice(0, -1);
    ctx.putImageData(previous, 0, 0);
    updateHistoryFlags();
    persistCanvas();
  };

  const handleRedo = () => {
    const redoStack = redoStackRef.current;
    const ctx = ctxRef.current;

    if (redoStack.length === 0 || !ctx) return;

    const current = snapshotCanvas();

    if (!current) return;

    const next = redoStack[redoStack.length - 1];

    undoStackRef.current = [...undoStackRef.current, current].slice(
      -historyLimit(current),
    );
    redoStackRef.current = redoStack.slice(0, -1);
    ctx.putImageData(next, 0, 0);
    updateHistoryFlags();
    persistCanvas();
  };

  const handleClear = () => {
    const canvas = canvasRef.current;
    const ctx = ctxRef.current;

    if (!canvas || !ctx) return;

    pushHistory();

    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.fillStyle = PAPER_COLOR;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.restore();

    updateHistoryFlags();
    persistCanvas();
  };

  const handleSave = () => {
    const canvas = canvasRef.current;

    if (!canvas) return;

    canvas.toBlob((blob) => {
      if (!blob) return;

      const now = new Date();
      const pad = (value: number) => value.toString().padStart(2, "0");
      const stamp = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(
        now.getDate(),
      )}-${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = url;
      link.download = `paint-${stamp}.png`;
      document.body.appendChild(link);
      link.click();
      link.remove();

      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    }, "image/png");
  };

  const changeStrokeSize = (delta: number) => {
    setBrushSize((current) =>
      Math.min(MAX_STROKE, Math.max(MIN_STROKE, current + delta)),
    );
  };

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;

      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }

      const modifier = event.metaKey || event.ctrlKey;
      const key = event.key.toLowerCase();

      if (modifier && key === "z" && !event.shiftKey) {
        event.preventDefault();
        handleUndo();
        return;
      }

      if (modifier && (key === "y" || (key === "z" && event.shiftKey))) {
        event.preventDefault();
        handleRedo();
        return;
      }

      if (modifier && key === "s") {
        event.preventDefault();
        handleSave();
        return;
      }

      if (modifier) return;

      if (TOOL_KEYS[key] && !event.altKey) {
        setTool(TOOL_KEYS[key]);
        return;
      }

      if (key === "f" && !event.altKey) {
        setFillShapes((current) => !current);
        return;
      }

      if (event.key === "[" || event.key === "]") {
        event.preventDefault();
        changeStrokeSize(event.key === "]" ? 1 : -1);
        return;
      }

      if (event.shiftKey && (key === "delete" || key === "backspace")) {
        event.preventDefault();
        handleClear();
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => window.removeEventListener("keydown", handleKeyDown);
  });

  const handlePointerDown = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;

    const canvas = event.currentTarget;
    const ctx = ctxRef.current;

    if (!ctx || canvas.width < 2 || canvas.height < 2) return;

    event.preventDefault();
    canvas.setPointerCapture(event.pointerId);

    const point = getPoint(canvas, event.clientX, event.clientY);
    const activeTool = toolRef.current;
    const { dpr } = sheetRef.current;

    if (activeTool === "eyedropper") {
      const picked = sampleColor(ctx, point.x * dpr, point.y * dpr);

      setColor(picked);
      toolRef.current = "pen";
      setTool("pen");
      return;
    }

    if (activeTool === "fill") {
      pushHistory();

      const filled = floodFill(
        ctx,
        canvas.width,
        canvas.height,
        point.x * dpr,
        point.y * dpr,
        hexToRgba(colorRef.current),
      );

      if (!filled) {
        undoStackRef.current = undoStackRef.current.slice(0, -1);
        updateHistoryFlags();
        return;
      }

      persistCanvas();
      return;
    }

    pushHistory();
    drawingRef.current = true;

    if (isShapeTool(activeTool)) {
      shapeStartRef.current = point;
      shapeBaseRef.current = snapshotCanvas();

      applyStrokeStyle(ctx, activeTool);
      drawShape(ctx, activeTool, point, point);
      return;
    }

    lastPointRef.current = point;
    applyStrokeStyle(ctx, activeTool);

    // A single click leaves a dot.
    ctx.beginPath();
    ctx.moveTo(point.x, point.y);
    ctx.lineTo(point.x + 0.01, point.y + 0.01);
    ctx.stroke();
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;

    const canvas = event.currentTarget;
    const ctx = ctxRef.current;
    const activeTool = toolRef.current;

    if (!ctx) return;

    event.preventDefault();

    if (isShapeTool(activeTool)) {
      const start = shapeStartRef.current;
      const base = shapeBaseRef.current;

      if (!start || !base) return;

      const point = getPoint(canvas, event.clientX, event.clientY);

      ctx.putImageData(base, 0, 0);
      applyStrokeStyle(ctx, activeTool);
      drawShape(ctx, activeTool, start, point);
      return;
    }

    let last = lastPointRef.current;

    if (!last) return;

    const coalesced = event.nativeEvent.getCoalescedEvents?.();
    const samples =
      coalesced && coalesced.length > 0 ? coalesced : [event.nativeEvent];
    const baseWidth =
      activeTool === "marker"
        ? Math.max(brushSizeRef.current * 1.8, 12)
        : brushSizeRef.current;

    applyStrokeStyle(ctx, activeTool);

    for (const sample of samples) {
      const point = getPoint(canvas, sample.clientX, sample.clientY);
      const distance = Math.hypot(point.x - last.x, point.y - last.y);
      const width = Math.max(
        baseWidth * 0.45,
        Math.min(baseWidth * 1.35, baseWidth + (6 - distance) * 0.35),
      );

      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(last.x, last.y);
      ctx.lineTo(point.x, point.y);
      ctx.stroke();

      last = point;
    }

    lastPointRef.current = last;
  };

  const handlePointerEnd = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = event.currentTarget;

    if (canvas.hasPointerCapture(event.pointerId)) {
      canvas.releasePointerCapture(event.pointerId);
    }

    if (!drawingRef.current) return;

    drawingRef.current = false;

    const ctx = ctxRef.current;
    const activeTool = toolRef.current;

    if (ctx && isShapeTool(activeTool)) {
      const start = shapeStartRef.current;
      const base = shapeBaseRef.current;

      if (start && base) {
        const point = getPoint(canvas, event.clientX, event.clientY);

        ctx.putImageData(base, 0, 0);
        applyStrokeStyle(ctx, activeTool);
        drawShape(ctx, activeTool, start, point);
      }

      shapeStartRef.current = null;
      shapeBaseRef.current = null;
    }

    lastPointRef.current = null;
    persistCanvas();
  };

  const chooseColor = (nextColor: string) => {
    setColor(nextColor);

    if (tool === "eraser" || tool === "eyedropper") {
      setTool("pen");
    }
  };

  const headerClass = isDarkMode
    ? "border-zinc-800 bg-zinc-900 text-zinc-100"
    : "border-zinc-200 bg-zinc-50 text-zinc-900";
  const appBgClass = isDarkMode ? "bg-zinc-900" : "bg-zinc-100";
  const toolbarClass = isDarkMode
    ? "border-zinc-800 bg-zinc-900"
    : "border-zinc-200 bg-zinc-50";
  const mutedClass = isDarkMode ? "text-zinc-400" : "text-zinc-500";
  const inactiveToolClass = isDarkMode
    ? "text-zinc-300 hover:bg-white/10"
    : "text-zinc-600 hover:bg-black/5";
  const dividerClass = isDarkMode ? "bg-white/10" : "bg-black/10";
  const swatchRingClass = isDarkMode ? "ring-white/25" : "ring-black/15";
  const swatchOffsetClass = isDarkMode
    ? "ring-offset-zinc-900"
    : "ring-offset-zinc-50";
  const isCustomColor =
    tool !== "eraser" &&
    tool !== "eyedropper" &&
    !PALETTE.some((swatch) => swatch.toLowerCase() === color.toLowerCase());
  const activeSwatchColor =
    tool === "eraser" || tool === "eyedropper" ? "" : color.toLowerCase();
  const widthPreview = Math.max(4, Math.min(28, brushSize));
  const previewColor = tool === "eraser" ? PAPER_COLOR : color;
  const cursorClass =
    tool === "eraser"
      ? "cursor-cell"
      : tool === "fill" || tool === "eyedropper"
        ? "cursor-copy"
        : "cursor-crosshair";

  const toolButtonClass = (active: boolean) =>
    `flex h-8 w-9 items-center justify-center rounded-xl transition ${
      active ? "bg-blue-500 text-white shadow-sm" : inactiveToolClass
    }`;

  return (
    <div className={`flex h-full flex-col ${appBgClass}`}>
      <header
        className={`flex shrink-0 items-center gap-2.5 border-b px-3 py-2 ${headerClass}`}
      >
        <img
          src="/paint.png"
          alt=""
          draggable={false}
          className="h-8 w-8 shrink-0 rounded-lg object-contain"
        />

        <p className="shrink-0 text-sm font-semibold">Paint</p>

        <p
          title="B pen · M marker · E eraser · G fill · L/R/O shapes · I dropper · F filled shapes · [ ] stroke width · autosaves"
          className={`min-w-0 flex-1 truncate text-right text-[11px] leading-tight ${mutedClass}`}
        >
          B pen · M marker · G fill · L/R/O shapes · I dropper · F filled ⇄
          outline · [ ] width
        </p>

        <button
          type="button"
          onClick={handleSave}
          title="Save as PNG (Ctrl+S)"
          className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg bg-blue-500 px-3 text-xs font-semibold text-white shadow-sm transition hover:bg-blue-600 active:bg-blue-700"
        >
          <Download className="h-4 w-4" />
          Save as PNG
        </button>
      </header>

      <div className="flex min-h-0 flex-1">
        <aside
          className={`flex w-[88px] shrink-0 flex-col items-center gap-1 overflow-y-auto border-r px-1.5 py-2 ${toolbarClass}`}
        >
          <div className="grid grid-cols-2 gap-1">
            {TOOL_ORDER.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setTool(item.id)}
                aria-label={`${item.label} (${item.shortcut})`}
                aria-pressed={tool === item.id}
                title={`${item.label} (${item.shortcut})`}
                className={toolButtonClass(tool === item.id)}
              >
                {TOOL_ICONS[item.id]}
              </button>
            ))}
          </div>

          <span className={`my-0.5 h-px w-12 shrink-0 ${dividerClass}`} />

          <div className="grid grid-cols-2 justify-items-center gap-1.5">
            {PALETTE.map((swatch) => {
              const isSelected = activeSwatchColor === swatch.toLowerCase();

              return (
                <button
                  key={swatch}
                  type="button"
                  onClick={() => chooseColor(swatch)}
                  aria-label={`Color ${swatch}`}
                  aria-pressed={isSelected}
                  title={swatch}
                  style={{ backgroundColor: swatch }}
                  className={`h-6 w-6 rounded-full ring-1 transition ${swatchRingClass} ${
                    isSelected
                      ? `ring-2 ring-blue-500 ring-offset-2 ${swatchOffsetClass}`
                      : ""
                  }`}
                />
              );
            })}

            <label
              title="Custom color"
              style={{
                background:
                  "conic-gradient(#ef4444, #f97316, #facc15, #22c55e, #14b8a6, #3b82f6, #8b5cf6, #ec4899, #ef4444)",
              }}
              className={`relative h-6 w-6 cursor-pointer overflow-hidden rounded-full ring-1 transition ${swatchRingClass} ${
                isCustomColor
                  ? `ring-2 ring-blue-500 ring-offset-2 ${swatchOffsetClass}`
                  : ""
              }`}
            >
              <input
                type="color"
                value={color}
                onChange={(event) => chooseColor(event.target.value)}
                aria-label="Custom color"
                className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
              />
            </label>
          </div>

          <span className={`my-0.5 h-px w-12 shrink-0 ${dividerClass}`} />

          <div className="flex w-full flex-col items-center gap-1">
            <span
              aria-hidden="true"
              className={`rounded-full ${
                previewColor === "#FFFFFF" || previewColor === PAPER_COLOR
                  ? "ring-1 ring-black/15"
                  : ""
              }`}
              style={{
                width: widthPreview,
                height: widthPreview,
                backgroundColor: previewColor,
              }}
            />
            <input
              type="range"
              min={MIN_STROKE}
              max={MAX_STROKE}
              value={brushSize}
              onChange={(event) => setBrushSize(Number(event.target.value))}
              aria-label="Stroke width"
              title={`Stroke width ${brushSize} (press [ or ])`}
              className="w-full cursor-pointer accent-blue-500"
            />
            <span className={`text-[10px] tabular-nums ${mutedClass}`}>
              Width {brushSize}
            </span>
          </div>

          <span className={`my-0.5 h-px w-12 shrink-0 ${dividerClass}`} />

          <div className="flex w-full flex-col items-center gap-1">
            <input
              type="range"
              min={0.1}
              max={1}
              step={0.05}
              value={opacity}
              onChange={(event) => setOpacity(Number(event.target.value))}
              aria-label="Opacity"
              title={`Opacity ${Math.round(opacity * 100)}%`}
              className="w-full cursor-pointer accent-blue-500"
            />
            <span className={`text-[10px] tabular-nums ${mutedClass}`}>
              Opacity {Math.round(opacity * 100)}%
            </span>
          </div>

          <span className={`my-0.5 h-px w-12 shrink-0 ${dividerClass}`} />

          <div className="grid grid-cols-2 gap-1">
            <button
              type="button"
              onClick={handleUndo}
              disabled={!canUndo}
              aria-label="Undo (Ctrl+Z)"
              title="Undo (Ctrl+Z)"
              className={`${toolButtonClass(false)} disabled:cursor-not-allowed disabled:opacity-35`}
            >
              <Undo2 className="h-[18px] w-[18px]" />
            </button>

            <button
              type="button"
              onClick={handleRedo}
              disabled={!canRedo}
              aria-label="Redo (Ctrl+Shift+Z)"
              title="Redo (Ctrl+Shift+Z)"
              className={`${toolButtonClass(false)} disabled:cursor-not-allowed disabled:opacity-35`}
            >
              <Redo2 className="h-[18px] w-[18px]" />
            </button>

            <button
              type="button"
              onClick={handleClear}
              aria-label="Clear (Shift+Delete)"
              title="Clear (Shift+Delete)"
              className={toolButtonClass(false)}
            >
              <Trash2 className="h-[18px] w-[18px]" />
            </button>

            <button
              type="button"
              onClick={() => setFillShapes((current) => !current)}
              aria-label="Filled shapes (F)"
              aria-pressed={fillShapes}
              title={
                fillShapes
                  ? "Filled shapes: on (F)"
                  : "Filled shapes: off (F)"
              }
              className={toolButtonClass(fillShapes)}
            >
              <span
                aria-hidden="true"
                className="h-4 w-4 rounded-[4px] border-[1.5px] border-current"
                style={{
                  backgroundColor: fillShapes ? "currentColor" : "transparent",
                }}
              />
            </button>
          </div>
        </aside>

        <div
          ref={wrapperRef}
          className="relative m-3 min-h-0 flex-1 overflow-hidden rounded-2xl bg-[#f7f5f1] shadow-md ring-1 ring-black/10"
        >
          <canvas
            ref={canvasRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerEnd}
            onPointerCancel={handlePointerEnd}
            aria-label="Paint canvas"
            className={`absolute left-1/2 top-1/2 block -translate-x-1/2 -translate-y-1/2 touch-none select-none ${cursorClass}`}
          />
        </div>
      </div>
    </div>
  );
}
