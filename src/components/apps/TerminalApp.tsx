import React, { useEffect, useState, useRef } from "react";
import { Terminal, ShieldAlert, Check, X, Play } from "lucide-react";

interface TerminalAppProps {
  onLogAction?: (type: any, message: string) => void;
  // Triggered when terminal receives auto-commands from chat/voice
  initialCommandQueue?: string[];
  onCommandQueueConsumed?: () => void;
}

interface CommandHistoryEntry {
  command: string;
  output: string;
  stderr?: string;
  timestamp: string;
}

export default function TerminalApp({
  onLogAction,
  initialCommandQueue = [],
  onCommandQueueConsumed,
}: TerminalAppProps) {
  const [history, setHistory] = useState<CommandHistoryEntry[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  // Security Wall Overlay
  const [pendingSecurityCommand, setPendingSecurityCommand] = useState<string | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    // Process auto-typed commands from queue
    if (initialCommandQueue.length > 0) {
      const command = initialCommandQueue[0];
      setInput(command);
      if (onCommandQueueConsumed) {
        onCommandQueueConsumed();
      }
    }
  }, [initialCommandQueue]);

  useEffect(() => {
    // Auto-scroll terminal to bottom
    if (containerRef.current) {
      containerRef.current.scrollTop = containerRef.current.scrollHeight;
    }
  }, [history, isLoading]);

  const runCommand = async (commandToRun: string) => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/terminal/execute", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ command: commandToRun }),
      });
      const data = await res.json();

      setHistory((prev) => [
        ...prev,
        {
          command: commandToRun,
          output: data.stdout || "",
          stderr: data.stderr || "",
          timestamp: new Date().toLocaleTimeString(),
        },
      ]);

      if (onLogAction) {
        onLogAction("COMMAND", `Executed terminal command: ${commandToRun}`);
      }
    } catch {
      setHistory((prev) => [
        ...prev,
        {
          command: commandToRun,
          output: "",
          stderr: "TERMINAL DISCONNECT: Failed to transmit sandbox sequence.",
          timestamp: new Date().toLocaleTimeString(),
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedInput = input.trim();
    if (!trimmedInput) return;

    // Check if command is dangerous to invoke the firewall
    const isDangerous =
      /rm\s/i.test(trimmedInput) ||
      /delete/i.test(trimmedInput) ||
      /format/i.test(trimmedInput) ||
      /shutdown/i.test(trimmedInput) ||
      /mv\s/i.test(trimmedInput) ||
      /kill/i.test(trimmedInput) ||
      /unlink/i.test(trimmedInput);

    if (isDangerous) {
      setPendingSecurityCommand(trimmedInput);
      if (onLogAction) {
        onLogAction("SECURITY", `Firewall intercepted potential risk: ${trimmedInput}`);
      }
    } else {
      runCommand(trimmedInput);
    }
    setInput("");
  };

  const handleApproveSecurity = () => {
    if (pendingSecurityCommand) {
      runCommand(pendingSecurityCommand);
      setPendingSecurityCommand(null);
    }
  };

  const handleDenySecurity = () => {
    if (pendingSecurityCommand) {
      setHistory((prev) => [
        ...prev,
        {
          command: pendingSecurityCommand,
          output: "",
          stderr: "ACCESS DENIED: Command terminated by security protocol.",
          timestamp: new Date().toLocaleTimeString(),
        },
      ]);
      setPendingSecurityCommand(null);
    }
  };

  const focusInput = () => {
    if (inputRef.current) {
      inputRef.current.focus();
    }
  };

  return (
    <div
      onClick={focusInput}
      className="flex flex-col h-full bg-[#020617] text-[#10b981] font-mono text-xs p-3 select-text relative cursor-text overflow-hidden"
    >
      {/* Scrollable history log */}
      <div
        ref={containerRef}
        className="flex-1 overflow-y-auto custom-scrollbar flex flex-col gap-2.5 pr-1"
      >
        {/* Terminal Header Greeting */}
        <div className="text-[#34d399]/70 text-[10px] border-b border-[#047857]/30 pb-1.5 mb-2 flex items-center justify-between">
          <span className="flex items-center gap-1.5">
            <Terminal className="w-3.5 h-3.5" />
            NOVA CORE HYPER-CLI TERMINAL [v3.5.0-SANDBOX]
          </span>
          <span>SYS_STATUS: LOCAL_CONTAINER_SECURE</span>
        </div>

        {history.map((h, i) => (
          <div key={i} className="flex flex-col gap-1">
            <div className="flex items-center gap-1">
              <span className="text-cyan-400">nova@workspace:~$</span>
              <span className="text-slate-100 font-bold">{h.command}</span>
            </div>
            {h.output && (
              <pre className="text-slate-300 pl-4 whitespace-pre-wrap leading-relaxed">
                {h.output}
              </pre>
            )}
            {h.stderr && (
              <pre className="text-red-400 pl-4 whitespace-pre-wrap font-bold">
                {h.stderr}
              </pre>
            )}
          </div>
        ))}

        {isLoading && (
          <div className="flex items-center gap-2 text-cyan-400 animate-pulse">
            <span>nova@workspace:~$</span>
            <span className="w-2 h-4 bg-cyan-400 animate-ping" />
            <span className="text-[10px] uppercase">Executing instructions...</span>
          </div>
        )}
      </div>

      {/* Real-time input entry bar */}
      <form onSubmit={handleSubmit} className="flex items-center gap-1 mt-2 border-t border-[#047857]/20 pt-2">
        <span className="text-cyan-400 font-bold">nova@workspace:~$</span>
        <input
          ref={inputRef}
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={isLoading}
          className="flex-1 bg-transparent text-slate-100 outline-none focus:ring-0 border-0 p-0"
          placeholder="Enter shell command..."
          autoComplete="off"
        />
      </form>

      {/* Cyberpunk Action Firewall / Security Overlay */}
      {pendingSecurityCommand && (
        <div className="absolute inset-0 bg-[#020617]/90 flex items-center justify-center p-4 backdrop-blur-sm z-50">
          <div className="bg-[#090d1f] border-2 border-red-500/50 rounded-lg max-w-sm w-full p-4 flex flex-col gap-4 shadow-[0_0_20px_rgba(239,68,68,0.2)]">
            <div className="flex items-center gap-2.5 text-red-400 border-b border-red-500/20 pb-2">
              <ShieldAlert className="w-5 h-5 text-red-500 animate-pulse" />
              <span className="font-bold tracking-widest text-[11px] uppercase">
                Nova Firewall Blockage
              </span>
            </div>

            <div className="text-slate-300 text-[11px] leading-relaxed">
              <span className="text-red-400 font-bold">WARNING:</span> An automatic or manual script is attempting to execute a potentially destructive core system action:
              <pre className="bg-[#030712] border border-red-950 text-red-300 font-bold p-2 rounded mt-2 text-[10px] break-all">
                {pendingSecurityCommand}
              </pre>
            </div>

            <div className="flex gap-2">
              <button
                onClick={handleApproveSecurity}
                className="flex-1 py-1.5 rounded bg-red-600 hover:bg-red-500 text-white flex items-center justify-center gap-1 font-bold text-[10px] transition-all cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" /> AUTHORIZE EXECUTION
              </button>
              <button
                onClick={handleDenySecurity}
                className="flex-1 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center gap-1 font-bold text-[10px] transition-all cursor-pointer"
              >
                <X className="w-3.5 h-3.5" /> DENY & TERMINATE
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
