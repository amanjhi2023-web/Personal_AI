import { useState, useEffect, useRef } from "react";
import { ChatMessage, ActionLog, VirtualWindow } from "./types";
import ArcReactor from "./components/ArcReactor";
import AudioWave from "./components/AudioWave";
import VirtualOS from "./components/VirtualOS";
import ChatInterface from "./components/ChatInterface";
import { Laptop, Cpu, Shield, ShieldCheck, Flame, Power } from "lucide-react";

export default function App() {
  // Assistant custom attributes
  const [assistantName, setAssistantName] = useState("Vexa AI");
  const [activeVoiceURI, setActiveVoiceURI] = useState("");

  // States for Active Core indicators
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isThinking, setIsThinking] = useState(false);
  const [hasError, setHasError] = useState(false);

  // States for dialogue & system history
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([]);
  const [actionLogs, setActionLogs] = useState<ActionLog[]>([]);

  // States for Virtual OS Window stacks
  const [openWindows, setOpenWindows] = useState<VirtualWindow[]>([]);
  const [terminalCommandQueue, setTerminalCommandQueue] = useState<string[]>([]);
  const [isChatOpen, setIsChatOpen] = useState(false);

  // Full-screen HUD System Override animations (Shutdown, Lock, Reboot)
  const [overrideState, setOverrideState] = useState<"NONE" | "SHUTDOWN" | "LOCK" | "BOOT">("BOOT");
  const [bootLogs, setBootLogs] = useState<string[]>([]);

  const recognitionRef = useRef<any>(null);

  // 1. Initial greeting and boot sequence
  useEffect(() => {
    // Holographic booting cycle animation
    const logs = [
      "VEXA CORE BIOS V4.0.0-STAGE2 (C) 2026",
      "SYSCPU_ONLINE: [THREAD_GIGA_RESOLVE] // CORES=8",
      "CORE_RAM: 16384 MB ALLOCATED",
      "CONTAINER_INGRESS: PORT_3000 -> OPEN",
      "FIREWALL: GATEWAY_SECURE // FIREWALL_ACTIVE",
      "SPEECH: WEB_SYNTHESIS_ONLINE",
      "AI_PARSER: HYPER_GEMINI_MODALITIES_OK",
      "SYSTEM OVERVIEW: READY FOR CONTROL SEQUENCE",
    ];

    let currentLogIdx = 0;
    const interval = setInterval(() => {
      if (currentLogIdx < logs.length) {
        setBootLogs((prev) => [...prev, logs[currentLogIdx]]);
        currentLogIdx++;
      } else {
        clearInterval(interval);
        setTimeout(() => {
          setOverrideState("NONE");
          logAction("INFO", "Vexa Core operating systems initialized successfully.");
          speakText("System online. Hello. I am Vexa, your virtual operating assistant. Ready for instructions.");
          setChatHistory([
            {
              id: "greet",
              role: "assistant",
              content: "Vexa operating systems online. Welcome back, Administrator. Ready to completely control your virtual container workspace using natural speech or terminal commands. Try saying 'Open diagnostics' or 'Create a python countdown file'.",
              timestamp: new Date().toLocaleTimeString(),
            },
          ]);
        }, 1200);
      }
    }, 280);

    return () => clearInterval(interval);
  }, []);

  // Helper to log actions
  const logAction = (
    type: "INFO" | "COMMAND" | "FILE" | "SYSTEM" | "ALERT" | "SECURITY",
    message: string
  ) => {
    const newLog: ActionLog = {
      id: `log_${Date.now()}_${Math.random()}`,
      timestamp: new Date().toLocaleTimeString(),
      type,
      message,
    };
    setActionLogs((prev) => [...prev, newLog]);
  };

  // 2. Web Speech Recognition STT Engine
  useEffect(() => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      logAction("ALERT", "STT Engine not natively supported in this browser frame.");
      return;
    }

    const rec = new SpeechRecognition();
    rec.continuous = true;
    rec.interimResults = false;
    rec.lang = "en-US";

    rec.onstart = () => {
      setIsListening(true);
      logAction("INFO", "Continuous voice listening mode initialized.");
    };

    rec.onend = () => {
      setIsListening(false);
      logAction("INFO", "Voice listening channel suspended.");
    };

    rec.onerror = (e: any) => {
      console.error(e);
      setHasError(true);
      setIsListening(false);
      setTimeout(() => setHasError(false), 2000);
    };

    rec.onresult = (e: any) => {
      const resultText = e.results[e.results.length - 1][0].transcript.trim();
      logAction("COMMAND", `Speech Transcribed: "${resultText}"`);

      // Check for Wake Word ("Hey Vexa" or "Vexa")
      const lower = resultText.toLowerCase();
      if (lower.startsWith("hey vexa") || lower.startsWith("vexa")) {
        const cmd = resultText.replace(/^hey\s+vexa\s*/i, "").replace(/^vexa\s*/i, "");
        if (cmd) {
          handleUserCommand(cmd);
        } else {
          speakText("Ready. What is your command?");
        }
      } else {
        // Direct parse if wake word is bypassed or standard listening
        handleUserCommand(resultText);
      }
    };

    recognitionRef.current = rec;
  }, [assistantName]);

  const handleToggleListening = () => {
    if (!recognitionRef.current) return;

    if (isListening) {
      recognitionRef.current.stop();
    } else {
      recognitionRef.current.start();
    }
  };

  // 3. Browser Speech Synthesis TTS Engine
  const speakText = (text: string) => {
    if (!window.speechSynthesis) return;

    window.speechSynthesis.cancel();
    setIsSpeaking(true);

    const utterance = new SpeechSynthesisUtterance(text);
    const availableVoices = window.speechSynthesis.getVoices();

    if (activeVoiceURI) {
      const v = availableVoices.find((voice) => voice.voiceURI === activeVoiceURI);
      if (v) utterance.voice = v;
    } else {
      // Find a female voice by default!
      const femaleKeywords = [
        "google us english",
        "samantha",
        "zira",
        "karen",
        "hazel",
        "moira",
        "tessa",
        "veena",
        "female",
        "woman",
        "en-us",
        "english"
      ];
      
      let foundFemale = availableVoices.find((voice) => {
        const name = voice.name.toLowerCase();
        return name.includes("samantha") || name.includes("zira") || name.includes("google us english") || name.includes("karen");
      });

      if (!foundFemale) {
        foundFemale = availableVoices.find((voice) => {
          const name = voice.name.toLowerCase();
          return femaleKeywords.some(keyword => name.includes(keyword));
        });
      }

      if (foundFemale) {
        utterance.voice = foundFemale;
      }
    }

    utterance.rate = 1.05;
    utterance.pitch = 1.05; // slightly higher pitch for feminine tone

    utterance.onend = () => {
      setIsSpeaking(false);
    };

    utterance.onerror = () => {
      setIsSpeaking(false);
    };

    window.speechSynthesis.speak(utterance);
  };

  // 4. AI Core Parser - Natural Language to Computer Actions
  const handleUserCommand = async (command: string) => {
    if (!command.trim()) return;

    // Add user entry to dialogue history
    const userMsgId = `msg_${Date.now()}`;
    const userMsg: ChatMessage = {
      id: userMsgId,
      role: "user",
      content: command,
      timestamp: new Date().toLocaleTimeString(),
    };
    setChatHistory((prev) => [...prev, userMsg]);

    setIsThinking(true);

    try {
      // Fetch files list for RAG / File editing context
      let filesContext = "No files list available.";
      try {
        const fRes = await fetch("/api/workspace/files");
        if (fRes.ok) {
          const fData = await fRes.json();
          filesContext = JSON.stringify(fData.files || []);
        }
      } catch {
        // Fallback
      }

      let parsedData: any = null;
      const actionsExecuted: string[] = [];
      let isSystemCommand = false;

      const normalizedCommand = command.toLowerCase();
      const systemKeywords = [
        "open", "close", "reboot", "restart", "shutdown", "lock", "volume", "brightness", 
        "create file", "write file", "read file", "delete file", "terminal", "explorer", 
        "editor", "browser", "spotify", "calendar"
      ];
      if (systemKeywords.some(keyword => normalizedCommand.includes(keyword))) {
        isSystemCommand = true;
      }

      if (isSystemCommand) {
        // Query parser endpoint
        const res = await fetch("/api/gemini/parse-command", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ prompt: command, filesContext }),
        });

        if (res.ok) {
          parsedData = await res.json();

          // Synthesize spoken voice feedback
          if (parsedData.voiceResponse) {
            speakText(parsedData.voiceResponse);
          }

          // Execute structural actions list sequentially
          if (parsedData.actions && Array.isArray(parsedData.actions)) {
            for (const action of parsedData.actions) {
              const { type, params } = action;
              logAction("INFO", `Initiating core sequence: ${type}`);

              switch (type) {
                case "OPEN_APP":
                  handleTriggerOpenApp(params.appName);
                  actionsExecuted.push(`OPEN_APP: ${params.appName}`);
                  break;

                case "CLOSE_APP":
                  handleTriggerCloseApp(params.appName);
                  actionsExecuted.push(`CLOSE_APP: ${params.appName}`);
                  break;

                case "OPEN_WEBSITE":
                  handleTriggerOpenApp("browser");
                  actionsExecuted.push(`OPEN_WEBSITE: ${params.url}`);
                  break;

                case "WRITE_FILE":
                  await handleTriggerWriteFile(params.filePath, params.content);
                  actionsExecuted.push(`WRITE_FILE: ${params.filePath}`);
                  break;

                case "READ_FILE":
                  handleOpenFileInExplorer(params.filePath);
                  actionsExecuted.push(`READ_FILE: ${params.filePath}`);
                  break;

                case "EXECUTE_TERMINAL":
                  setTerminalCommandQueue((prev) => [...prev, params.command]);
                  handleTriggerOpenApp("terminal");
                  actionsExecuted.push(`EXECUTE_TERMINAL: ${params.command}`);
                  break;

                case "ADJUST_VOLUME":
                  logAction("SYSTEM", `Synthesizer volume updated to ${params.level}%`);
                  actionsExecuted.push(`VOLUME: ${params.level}%`);
                  break;

                case "ADJUST_BRIGHTNESS":
                  logAction("SYSTEM", `Holograph screen luminance updated to ${params.level}%`);
                  actionsExecuted.push(`BRIGHTNESS: ${params.level}%`);
                  break;

                case "SYSTEM_LOCK":
                  setOverrideState("LOCK");
                  logAction("SECURITY", "Vexa dashboard console locked.");
                  actionsExecuted.push("SYSTEM_LOCK");
                  break;

                case "SYSTEM_SHUTDOWN":
                  setOverrideState("SHUTDOWN");
                  logAction("SECURITY", "Reboot and diagnostic routine triggered.");
                  actionsExecuted.push("SYSTEM_SHUTDOWN");
                  setTimeout(() => {
                    setBootLogs(["RESTARTING VEXA MODULE BIOS..."]);
                    setOverrideState("BOOT");
                    let count = 0;
                    const logs = [
                      "BIO_CHECK: VERIFYING CHECKSUM // OK",
                      "OS_RECOVERY: GATEWAY COMPILING",
                      "WORKSPACE: GRID_CONNECTED",
                      "VEXA CORES OPERATING... ONLINE",
                    ];
                    const t = setInterval(() => {
                      if (count < logs.length) {
                        setBootLogs((prev) => [...prev, logs[count]]);
                        count++;
                      } else {
                        clearInterval(t);
                        setOverrideState("NONE");
                        speakText("System rebooted successfully. Standby.");
                      }
                    }, 400);
                  }, 3500);
                  break;

                default:
                  break;
              }
            }
          }
        } else {
          throw new Error("Parser transmission failure.");
        }
      } else {
        // Standard conversational chat channel mapped exactly to /api/chat requirement
        const chatRes = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ message: command, history: chatHistory }),
        });

        if (chatRes.ok) {
          const chatData = await chatRes.json();
          parsedData = {
            explanation: chatData.response,
            voiceResponse: chatData.response.split(/[.!?]/)[0] || "Dialogue computed.",
          };
          if (parsedData.voiceResponse) {
            speakText(parsedData.voiceResponse);
          }
        } else {
          throw new Error("Chat transmission failure.");
        }
      }

      // Add Vexa assistant reply to chat dialogue list
      const assistantMsg: ChatMessage = {
        id: `msg_${Date.now()}`,
        role: "assistant",
        content: parsedData?.explanation || "Execution complete.",
        timestamp: new Date().toLocaleTimeString(),
        actionsExecuted,
      };
      setChatHistory((prev) => [...prev, assistantMsg]);
    } catch (err: any) {
      setHasError(true);
      setTimeout(() => setHasError(false), 2000);
      const errMessage: ChatMessage = {
        id: `msg_err_${Date.now()}`,
        role: "assistant",
        content: "Error parsing command. Neural gateway offline.",
        timestamp: new Date().toLocaleTimeString(),
      };
      setChatHistory((prev) => [...prev, errMessage]);
    } finally {
      setIsThinking(false);
    }
  };

  // 5. Desktop Command helpers
  const handleTriggerOpenApp = (appName: string) => {
    if (appName === "assistant") {
      setIsChatOpen(true);
      return;
    }

    const labels: Record<string, string> = {
      terminal: "Container Terminal",
      explorer: "File Explorer",
      editor: "VS Code Editor",
      browser: "Web Browser",
      monitor: "System Diagnostics",
      spotify: "Spotify Synth",
      calendar: "Calendar & Tasks",
      office: "Office Assembly",
    };

    setOpenWindows((prev) => {
      const existing = prev.find((w) => w.appName === appName);
      if (existing) {
        return prev.map((w) =>
          w.appName === appName ? { ...w, isOpen: true, isMinimized: false } : w
        );
      }
      const offset = prev.length * 20;
      return [
        ...prev,
        {
          id: `win_${appName}_${Date.now()}`,
          title: labels[appName] || appName,
          appName: appName as any,
          isOpen: true,
          isMaximized: false,
          isMinimized: false,
          position: { x: 40 + offset, y: 40 + offset },
          size: { width: 620, height: 420 },
        },
      ];
    });
  };

  const handleTriggerCloseApp = (appName: string) => {
    if (appName === "assistant") {
      setIsChatOpen(false);
      return;
    }
    setOpenWindows((prev) => prev.filter((w) => w.appName !== appName));
  };

  const handleTriggerWriteFile = async (filePath: string, content: string) => {
    try {
      await fetch("/api/workspace/write", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ filePath, content }),
      });
      logAction("FILE", `Written file automatically via LLM pipeline: ${filePath}`);
    } catch (err) {
      console.error(err);
    }
  };

  const handleOpenFileInExplorer = (filePath: string) => {
    handleTriggerOpenApp("explorer");
    logAction("FILE", `Inspecting filesystem node: ${filePath}`);
  };

  return (
    <div className="flex w-screen h-screen bg-brand-bg text-brand-text overflow-hidden select-none font-sans relative">
      {/* Dynamic scanlines & matrix neon details */}
      <div className="absolute inset-0 grid-bg opacity-40 z-0 pointer-events-none" />

      {/* Primary content grids */}
      <div className="flex-1 flex flex-col md:flex-row h-full min-h-0 relative z-10">
        {/* Core HUD Reactor Control Block */}
        <div className="w-full md:w-[260px] flex flex-col items-center justify-between border-r border-brand-border bg-brand-panel p-4 shrink-0 relative">
          <div className="w-full flex flex-col items-center justify-center pt-4">
            {/* Circular Reactor core widget */}
            <ArcReactor
              isListening={isListening}
              isSpeaking={isSpeaking}
              isThinking={isThinking}
              hasError={hasError}
              onClick={handleToggleListening}
            />

            {/* Sound waves overlay */}
            <div className="w-full mt-4 flex flex-col items-center gap-1">
              <span className="text-[10px] font-mono text-brand-accent/60 uppercase tracking-[0.2em]">
                Neural Voice Channel
              </span>
              <AudioWave active={isListening || isSpeaking} />
            </div>
          </div>

          {/* Action Log Widget shortcuts */}
          <div className="w-full bg-brand-bg/80 border border-brand-border rounded p-3 text-[9px] font-mono leading-relaxed max-h-[140px] overflow-y-auto custom-scrollbar">
            <span className="text-brand-accent font-bold block border-b border-brand-border pb-1 mb-1 uppercase tracking-widest">
              Security Feed
            </span>
            <div className="flex flex-col gap-1 text-brand-muted">
              {actionLogs.slice(-4).map((log) => (
                <div key={log.id} className="truncate">
                  <span className="text-brand-accent/70">[{log.timestamp}]</span> [{log.type}] {log.message}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Desktop HUD Window Simulator Grid */}
        <VirtualOS
          onSetOpenWindows={setOpenWindows}
          openWindows={openWindows}
          onLogAction={logAction}
          terminalCommandQueue={terminalCommandQueue}
          onSetTerminalCommandQueue={setTerminalCommandQueue}
          isChatOpen={isChatOpen}
          onToggleChat={() => setIsChatOpen((prev) => !prev)}
          isThinking={isThinking}
          isSpeaking={isSpeaking}
        />

        {/* Floating Chat/Dialogue Panel */}
        {isChatOpen && (
          <ChatInterface
            chatHistory={chatHistory}
            onSendMessage={handleUserCommand}
            isListening={isListening}
            onToggleListening={handleToggleListening}
            isSpeaking={isSpeaking}
            isThinking={isThinking}
            onToggleSpeaking={() => speakText("Voice synthesizers operating properly. Ready.")}
            actionLogs={actionLogs}
            assistantName={assistantName}
            onSetAssistantName={setAssistantName}
            onSpeechVoiceChange={setActiveVoiceURI}
            onClose={() => setIsChatOpen(false)}
          />
        )}
      </div>

      {/* FULL HUD OVERLAY: BOOT, LOCK, SHUTDOWN ANIMATIONS */}
      {overrideState !== "NONE" && (
        <div className="absolute inset-0 bg-brand-bg z-[999] flex flex-col items-center justify-center p-6 backdrop-blur-md">
          {overrideState === "BOOT" && (
            <div className="max-w-md w-full flex flex-col gap-3 font-mono text-brand-accent text-xs">
              <div className="flex items-center gap-2 text-base font-black tracking-widest border-b border-brand-border pb-2 mb-2 animate-pulse">
                <Laptop className="w-5 h-5 text-brand-accent animate-spin" />
                <span>VEXA OPERATING SYSTEMS CORE BIOS v4.0</span>
              </div>
              <div className="flex flex-col gap-1.5 min-h-[160px] max-h-[220px] overflow-y-auto custom-scrollbar text-brand-text/90">
                {bootLogs.map((log, idx) => (
                  <p key={idx} className="leading-relaxed">
                    &gt;&gt; {log}
                  </p>
                ))}
              </div>
              <span className="text-[10px] text-brand-muted text-center animate-pulse uppercase tracking-widest mt-4">
                Syncing neural modules... Standby
              </span>
            </div>
          )}

          {overrideState === "LOCK" && (
            <div className="flex flex-col items-center gap-4 text-center text-red-400 max-w-sm">
              <Shield className="w-16 h-16 text-red-500 animate-pulse drop-shadow-[0_0_15px_rgba(239,68,68,0.4)]" />
              <div>
                <h2 className="text-lg font-black tracking-widest uppercase text-red-500">
                  Vexa Security Override
                </h2>
                <p className="text-[11px] font-mono text-brand-muted mt-2 leading-relaxed">
                  Dashboard console is securely locked. Core diagnostic engines continue to operate in standard container environments.
                </p>
              </div>
              <button
                onClick={() => {
                  setOverrideState("NONE");
                  logAction("SECURITY", "Vexa console successfully unlocked.");
                  speakText("Security clearance checked. Welcome back, Administrator.");
                }}
                className="mt-2 px-5 py-2 rounded border border-red-500/55 bg-red-950/20 text-red-400 font-bold text-xs font-mono tracking-widest hover:bg-red-950/50 hover:text-white transition-all cursor-pointer"
              >
                REQUEST ACCREDITATION UNLOCK
              </button>
            </div>
          )}

          {overrideState === "SHUTDOWN" && (
            <div className="flex flex-col items-center gap-4 text-center text-orange-400 max-w-sm">
              <Power className="w-16 h-16 text-orange-500 animate-spin drop-shadow-[0_0_15px_rgba(249,115,22,0.4)]" />
              <div>
                <h2 className="text-lg font-black tracking-widest uppercase text-orange-500">
                  Diagnostic Reboot
                </h2>
                <p className="text-[11px] font-mono text-brand-muted mt-2 leading-relaxed">
                  Vexa Core engines are performing a sequence diagnostic flush. Rebooting filesystem cylinders and port bindings.
                </p>
              </div>
              <span className="text-[10px] text-orange-400/70 font-mono animate-pulse uppercase tracking-widest mt-2">
                Flushing system cache...
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
