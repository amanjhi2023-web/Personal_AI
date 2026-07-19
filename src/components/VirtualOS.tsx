import React, { useState, useEffect, useRef } from "react";
import { VirtualWindow, ActionLog, FileItem } from "../types";
import {
  Folder,
  Terminal as TermIcon,
  Code,
  Globe,
  Activity,
  Music,
  Calendar,
  FileSpreadsheet,
  HelpCircle,
  Minimize2,
  Maximize2,
  X,
  Wifi,
  WifiOff,
  Bluetooth,
  Volume2,
  Sun,
  Shield,
  Clock,
  Laptop,
  Cpu,
  Bot,
} from "lucide-react";

// Import custom apps
import MonitorApp from "./apps/MonitorApp";
import SpotifyApp from "./apps/SpotifyApp";
import ExplorerApp from "./apps/ExplorerApp";
import TerminalApp from "./apps/TerminalApp";
import EditorApp from "./apps/EditorApp";
import BrowserApp from "./apps/BrowserApp";
import ProductivityApp from "./apps/ProductivityApp";
import OfficeApp from "./apps/OfficeApp";

interface VirtualOSProps {
  onLogAction: (type: "INFO" | "COMMAND" | "FILE" | "SYSTEM" | "ALERT" | "SECURITY", message: string) => void;
  openWindows: VirtualWindow[];
  onSetOpenWindows: React.Dispatch<React.SetStateAction<VirtualWindow[]>>;
  terminalCommandQueue: string[];
  onSetTerminalCommandQueue: React.Dispatch<React.SetStateAction<string[]>>;
  isChatOpen: boolean;
  onToggleChat: () => void;
  isThinking?: boolean;
  isSpeaking?: boolean;
}

export default function VirtualOS({
  onLogAction,
  openWindows,
  onSetOpenWindows,
  terminalCommandQueue,
  onSetTerminalCommandQueue,
  isChatOpen,
  onToggleChat,
  isThinking = false,
  isSpeaking = false,
}: VirtualOSProps) {
  // Desktop Menu bar quick indicators
  const [wifiOn, setWifiOn] = useState(true);
  const [bluetoothOn, setBluetoothOn] = useState(true);
  const [volume, setVolume] = useState(70);
  const [brightness, setBrightness] = useState(90);
  const [activeTab, setActiveTab] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState(new Date());

  // Focus tracking index
  const [focusedWindowId, setFocusedWindowId] = useState<string | null>(null);

  // Editor selected file trigger bridge
  const [editorTargetFile, setEditorTargetFile] = useState("");

  useEffect(() => {
    const clockInterval = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(clockInterval);
  }, []);

  const handleWifiToggle = () => {
    setWifiOn((prev) => {
      const next = !prev;
      onLogAction("SYSTEM", `Wi-Fi state modified to: ${next ? "ONLINE" : "OFFLINE"}`);
      return next;
    });
  };

  const handleBluetoothToggle = () => {
    setBluetoothOn((prev) => {
      const next = !prev;
      onLogAction("SYSTEM", `Bluetooth state modified to: ${next ? "ENABLED" : "DISABLED"}`);
      return next;
    });
  };

  // Launch / Open Window helper
  const handleLaunchApp = (appName: VirtualWindow["appName"] | "assistant", title: string) => {
    if (appName === "assistant") {
      onToggleChat();
      return;
    }

    onSetOpenWindows((prev) => {
      const existing = prev.find((w) => w.appName === appName);
      if (existing) {
        // Bring to front and restore
        setFocusedWindowId(existing.id);
        return prev.map((w) =>
          w.appName === appName ? { ...w, isOpen: true, isMinimized: false } : w
        );
      }

      // Compute centered positioning offsets
      const offset = prev.length * 20;
      const newWin: VirtualWindow = {
        id: `win_${appName}_${Date.now()}`,
        title,
        appName,
        isOpen: true,
        isMaximized: false,
        isMinimized: false,
        position: { x: 40 + offset, y: 40 + offset },
        size: { width: 620, height: 420 },
      };

      setFocusedWindowId(newWin.id);
      onLogAction("INFO", `Opened operating module: ${title}`);
      return [...prev, newWin];
    });
  };

  const handleCloseWindow = (id: string, title: string) => {
    onSetOpenWindows((prev) => prev.filter((w) => w.id !== id));
    onLogAction("INFO", `Closed operating module: ${title}`);
    if (focusedWindowId === id) {
      setFocusedWindowId(null);
    }
  };

  const handleToggleMinimize = (id: string) => {
    onSetOpenWindows((prev) =>
      prev.map((w) => (w.id === id ? { ...w, isMinimized: !w.isMinimized } : w))
    );
  };

  const handleToggleMaximize = (id: string) => {
    onSetOpenWindows((prev) =>
      prev.map((w) => (w.id === id ? { ...w, isMaximized: !w.isMaximized } : w))
    );
  };

  // Dragging states
  const [dragState, setDragState] = useState<{
    winId: string;
    startX: number;
    startY: number;
    posX: number;
    posY: number;
  } | null>(null);

  const handleWindowMouseDown = (id: string, e: React.MouseEvent) => {
    setFocusedWindowId(id);
    const win = openWindows.find((w) => w.id === id);
    if (!win || win.isMaximized) return;

    // Check if dragging from header block
    const target = e.target as HTMLElement;
    if (!target.closest(".window-drag-header")) return;

    setDragState({
      winId: id,
      startX: e.clientX,
      startY: e.clientY,
      posX: win.position.x,
      posY: win.position.y,
    });
  };

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!dragState) return;

      const dx = e.clientX - dragState.startX;
      const dy = e.clientY - dragState.startY;

      onSetOpenWindows((prev) =>
        prev.map((w) =>
          w.id === dragState.winId
            ? {
                ...w,
                position: {
                  x: Math.max(0, dragState.posX + dx),
                  y: Math.max(0, dragState.posY + dy),
                },
              }
            : w
        )
      );
    };

    const handleMouseUp = () => {
      if (dragState) setDragState(null);
    };

    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);
    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  }, [dragState]);

  // Bridges File Explorer click to opening code editor
  const handleOpenFileInEditor = (path: string) => {
    setEditorTargetFile(path);
    handleLaunchApp("editor", "VS Code Editor");
  };

  // Bridges VS Code "Run Script" directly into terminal app!
  const handleExecuteScriptInTerminal = (command: string) => {
    onSetTerminalCommandQueue((prev) => [...prev, command]);
    handleLaunchApp("terminal", "Container Terminal");
  };

  const desktopIcons: Array<{
    appName: VirtualWindow["appName"] | "assistant";
    title: string;
    icon: any;
    color: string;
  }> = [
    { appName: "assistant", title: "Vexa AI", icon: Bot, color: "text-brand-accent animate-pulse" },
    { appName: "explorer", title: "File Explorer", icon: Folder, color: "text-cyan-400" },
    { appName: "terminal", title: "Terminal CLI", icon: TermIcon, color: "text-[#34d399]" },
    { appName: "editor", title: "VS Code Editor", icon: Code, color: "text-blue-400" },
    { appName: "browser", title: "Web Browser", icon: Globe, color: "text-cyan-300" },
    { appName: "monitor", title: "System Diagnostics", icon: Activity, color: "text-purple-400" },
    { appName: "spotify", title: "Spotify Synth", icon: Music, color: "text-emerald-400" },
    { appName: "calendar", title: "Calendar & Tasks", icon: Calendar, color: "text-pink-400" },
    { appName: "office", title: "Office Assembly", icon: FileSpreadsheet, color: "text-orange-400" },
  ];

  return (
    <div className="relative flex-1 bg-brand-bg overflow-hidden flex flex-col min-h-0 select-none">
      {/* Cyberpunk Scanlines overlay effect */}
      <div className="absolute inset-0 grid-bg pointer-events-none select-none opacity-30 z-0" />
      <div className="absolute inset-0 bg-gradient-to-b from-brand-panel/10 to-brand-bg/40 pointer-events-none select-none z-0" />

      {/* Robot Background Icon Overlay - Activated when speaking or thinking */}
      {(isThinking || isSpeaking) && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none select-none z-0 overflow-hidden">
          <div className="relative flex flex-col items-center justify-center animate-pulse duration-[3000ms]">
            {/* Holographic Glowing Rings */}
            <div className="absolute w-[350px] h-[350px] border border-brand-accent/10 rounded-full animate-spin [animation-duration:35s]" />
            <div className="absolute w-[280px] h-[280px] border border-dashed border-brand-accent/15 rounded-full animate-spin [animation-duration:18s] [animation-direction:reverse]" />
            <div className="absolute w-[450px] h-[450px] border border-brand-accent/5 rounded-full" />
            
            {/* Futuristic Robot Face Icon */}
            <div className="flex flex-col items-center gap-4 text-brand-accent/15 drop-shadow-[0_0_30px_rgba(0,242,255,0.12)] scale-110">
              <Bot className="w-48 h-48 stroke-[1] animate-bounce [animation-duration:6s]" />
              <div className="flex flex-col items-center gap-1">
                <span className="text-[10px] font-mono tracking-[0.3em] font-bold text-brand-accent/25 uppercase animate-pulse">
                  VEXA COGNITIVE CORE ACTIVE
                </span>
                <span className="text-[8px] font-mono text-brand-accent/20 tracking-wider">
                  SPEECH_FLOW: SYNAPSE_REACTION_STRICT
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Screen Brightness Overlay simulation */}
      <div
        className="absolute inset-0 bg-black pointer-events-none select-none z-50 mix-blend-multiply"
        style={{ opacity: (100 - brightness) / 100 }}
      />

      {/* 1. HUD Operating Bar (Top Header) */}
      <div className="h-10 bg-brand-panel border-b border-brand-border px-4 flex items-center justify-between z-10 select-none">
        <div className="flex items-center gap-3">
          <Laptop className="w-4 h-4 text-brand-accent animate-pulse" />
          <span className="text-[10px] font-mono font-bold tracking-widest text-brand-accent">
            VEXA CORE V4.0
          </span>
          <span className="text-[9px] font-mono text-brand-muted">// INTEGRATED_CONTAINER</span>
        </div>

        {/* Quick controls menu */}
        <div className="flex items-center gap-5 text-brand-text/90 text-[10px] font-mono">
          {/* Real-time Clock */}
          <div className="flex items-center gap-1.5 text-brand-accent/90">
            <Clock className="w-3.5 h-3.5" />
            <span>{currentTime.toLocaleTimeString()}</span>
          </div>

          {/* Wifi toggle */}
          <button
            onClick={handleWifiToggle}
            className={`flex items-center gap-1 hover:text-brand-accent transition-colors cursor-pointer ${
              wifiOn ? "text-brand-accent" : "text-brand-muted"
            }`}
          >
            {wifiOn ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
            <span className="uppercase text-[9px]">{wifiOn ? "Online" : "Offline"}</span>
          </button>

          {/* Bluetooth toggle */}
          <button
            onClick={handleBluetoothToggle}
            className={`flex items-center gap-1 hover:text-brand-accent transition-colors cursor-pointer ${
              bluetoothOn ? "text-brand-accent" : "text-brand-muted"
            }`}
          >
            <Bluetooth className="w-3.5 h-3.5" />
            <span className="uppercase text-[9px]">{bluetoothOn ? "Bluetooth" : "Disabled"}</span>
          </button>

          {/* Volume control */}
          <div className="flex items-center gap-2">
            <Volume2 className="w-3.5 h-3.5 text-brand-accent/80" />
            <input
              type="range"
              min={0}
              max={100}
              value={volume}
              onChange={(e) => setVolume(Number(e.target.value))}
              className="w-16 accent-brand-accent bg-brand-bg h-1 rounded cursor-pointer"
            />
            <span className="w-5 text-right">{volume}%</span>
          </div>

          {/* Brightness control */}
          <div className="flex items-center gap-2">
            <Sun className="w-3.5 h-3.5 text-brand-accent/80" />
            <input
              type="range"
              min={10}
              max={100}
              value={brightness}
              onChange={(e) => setBrightness(Number(e.target.value))}
              className="w-16 accent-brand-accent bg-brand-bg h-1 rounded cursor-pointer"
            />
            <span className="w-5 text-right">{brightness}%</span>
          </div>
        </div>
      </div>

      {/* 2. Virtual Desktop Workspace Grid Area */}
      <div className="flex-1 relative p-6 z-10 flex select-none min-h-0">
        {/* Desktop Launcher Grid Icons (Left Column) */}
        <div className="flex flex-col flex-wrap gap-4 items-center content-start select-none h-full max-h-[440px] z-10">
          {desktopIcons.map((icon) => {
            const IconComponent = icon.icon;
            return (
              <div
                key={icon.appName}
                onClick={() => handleLaunchApp(icon.appName, icon.title)}
                className="w-20 p-2 rounded border border-transparent hover:border-brand-accent/30 hover:bg-brand-accent-dim/10 hover:backdrop-blur-[1px] text-center cursor-pointer select-none transition-all group flex flex-col items-center gap-2"
              >
                <div className="p-2 rounded bg-brand-panel border border-brand-border group-hover:border-brand-accent/40 shadow-sm text-brand-accent group-hover:scale-105 transition-transform">
                  <IconComponent className="w-5.5 h-5.5" />
                </div>
                <span className="text-[9px] font-mono text-brand-text group-hover:text-brand-accent leading-tight">
                  {icon.title}
                </span>
              </div>
            );
          })}
        </div>

        {/* Floating Vexa AI Assistant Bubble / Orb */}
        <button
          onClick={onToggleChat}
          className={`absolute bottom-6 right-6 z-30 p-3.5 rounded-full border shadow-lg flex items-center justify-center cursor-pointer transition-all duration-300 group ${
            isChatOpen
              ? "bg-brand-accent-dim border-brand-accent text-brand-accent scale-105 shadow-[0_0_15px_rgba(var(--brand-accent-rgb),0.3)]"
              : "bg-brand-panel border-brand-border text-brand-text hover:border-brand-accent hover:text-brand-accent hover:scale-105 hover:shadow-[0_0_15px_rgba(var(--brand-accent-rgb),0.2)]"
          }`}
          title="Toggle Vexa AI Assistant"
        >
          <Bot className={`w-5 h-5 ${isChatOpen ? "animate-pulse" : "group-hover:scale-110"}`} />
          <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-brand-accent rounded-full animate-ping" />
          <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-brand-accent rounded-full" />
        </button>

        {/* 3. Window Manager Render Loop */}
        {openWindows.map((win) => {
          if (!win.isOpen || win.isMinimized) return null;

          const isFocused = focusedWindowId === win.id;

          return (
            <div
              key={win.id}
              onMouseDown={(e) => handleWindowMouseDown(win.id, e)}
              className={`absolute rounded-lg border flex flex-col shadow-xl transition-all duration-75 overflow-hidden backdrop-blur-md ${
                isFocused
                  ? "border-brand-accent/40 bg-brand-panel shadow-[0_0_15px_rgba(0,242,255,0.08)] z-40"
                  : "border-brand-border/80 bg-brand-panel/95 z-20"
              }`}
              style={
                win.isMaximized
                  ? {
                      top: 0,
                      left: 0,
                      width: "100%",
                      height: "100%",
                    }
                  : {
                      top: win.position.y,
                      left: win.position.x,
                      width: win.size.width,
                      height: win.size.height,
                    }
              }
            >
              {/* Window Header Navigation */}
              <div
                className={`window-drag-header h-8 px-3.5 flex items-center justify-between select-none cursor-move text-xs font-mono border-b ${
                  isFocused
                    ? "bg-brand-bg border-brand-accent/20 text-brand-accent"
                    : "bg-brand-bg/80 border-brand-border text-brand-muted"
                }`}
              >
                <div className="flex items-center gap-2 font-bold truncate">
                  <Shield className={`w-3.5 h-3.5 ${isFocused ? "text-brand-accent animate-pulse" : "text-brand-muted"}`} />
                  <span className="uppercase text-[9px] tracking-widest">{win.title}</span>
                </div>

                {/* Header Action buttons */}
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleToggleMinimize(win.id)}
                    className="p-1 rounded hover:bg-brand-bg/80 hover:text-brand-accent transition-colors cursor-pointer"
                  >
                    <Minimize2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => handleToggleMaximize(win.id)}
                    className="p-1 rounded hover:bg-brand-bg/80 hover:text-brand-accent transition-colors cursor-pointer"
                  >
                    <Maximize2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => handleCloseWindow(win.id, win.title)}
                    className="p-1 rounded hover:bg-red-950/40 hover:text-red-400 transition-colors cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Window Inner Content Router */}
              <div className="flex-1 min-h-0">
                {win.appName === "monitor" && <MonitorApp />}
                {win.appName === "spotify" && <SpotifyApp />}
                {win.appName === "explorer" && (
                  <ExplorerApp
                    onOpenFileInEditor={handleOpenFileInEditor}
                    onLogAction={onLogAction}
                  />
                )}
                {win.appName === "terminal" && (
                  <TerminalApp
                    onLogAction={onLogAction}
                    initialCommandQueue={terminalCommandQueue}
                    onCommandQueueConsumed={() => onSetTerminalCommandQueue([])}
                  />
                )}
                {win.appName === "editor" && (
                  <EditorApp
                    initialFilePath={editorTargetFile}
                    onLogAction={onLogAction}
                    onExecuteScript={handleExecuteScriptInTerminal}
                  />
                )}
                {win.appName === "browser" && <BrowserApp />}
                {win.appName === "calendar" && <ProductivityApp />}
                {win.appName === "office" && <OfficeApp onLogAction={onLogAction} />}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
