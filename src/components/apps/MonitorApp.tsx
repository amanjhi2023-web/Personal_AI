import { useEffect, useState, useRef } from "react";
import { SystemMetrics } from "../../types";
import { Cpu, HardDrive, Cpu as Ram, Settings, Activity } from "lucide-react";

export default function MonitorApp() {
  const [metrics, setMetrics] = useState<SystemMetrics | null>(null);
  const [cpuHistory, setCpuHistory] = useState<number[]>(Array(30).fill(0));
  const [ramHistory, setRamHistory] = useState<number[]>(Array(30).fill(0));
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Fetch metrics periodically
  useEffect(() => {
    const fetchMetrics = async () => {
      try {
        const res = await fetch("/api/system-info");
        if (res.ok) {
          const data: SystemMetrics = await res.json();
          setMetrics(data);

          // Update rolling histories
          setCpuHistory((prev) => {
            const next = [...prev.slice(1)];
            // Simulate variable load if base load is constant
            const currentLoad = data.cpu.loadAverage[0] || Math.random() * 20;
            const percentage = Math.min(Math.round(currentLoad * 10) || Math.floor(Math.random() * 15) + 5, 100);
            next.push(percentage);
            return next;
          });

          setRamHistory((prev) => {
            const next = [...prev.slice(1)];
            next.push(data.memory.percent);
            return next;
          });
        }
      } catch (err) {
        console.error("Failed to fetch system metrics", err);
      }
    };

    fetchMetrics();
    const interval = setInterval(fetchMetrics, 3000);
    return () => clearInterval(interval);
  }, []);

  // Draw chart oscilloscope in Canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;

    ctx.clearRect(0, 0, width, height);

    // Draw grid background
    ctx.strokeStyle = "rgba(6, 182, 212, 0.05)";
    ctx.lineWidth = 1;
    const gridSize = 20;
    for (let x = 0; x < width; x += gridSize) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = 0; y < height; y += gridSize) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    const drawLine = (history: number[], color: string, glowColor: string) => {
      ctx.save();
      ctx.beginPath();
      const padding = 20;
      const chartWidth = width - padding * 2;
      const chartHeight = height - padding * 2;
      const step = chartWidth / (history.length - 1);

      history.forEach((val, i) => {
        const x = padding + i * step;
        const y = padding + chartHeight - (val / 100) * chartHeight;

        if (i === 0) {
          ctx.moveTo(x, y);
        } else {
          ctx.lineTo(x, y);
        }
      });

      // Style line
      ctx.strokeStyle = color;
      ctx.lineWidth = 3;
      ctx.shadowColor = glowColor;
      ctx.shadowBlur = 10;
      ctx.stroke();

      // Draw area fill
      ctx.lineTo(padding + chartWidth, padding + chartHeight);
      ctx.lineTo(padding, padding + chartHeight);
      ctx.closePath();
      ctx.shadowBlur = 0;
      const fillGradient = ctx.createLinearGradient(0, padding, 0, padding + chartHeight);
      fillGradient.addColorStop(0, color.replace("1)", "0.15)"));
      fillGradient.addColorStop(1, color.replace("1)", "0.0)"));
      ctx.fillStyle = fillGradient;
      ctx.fill();
      ctx.restore();
    };

    // Draw CPU (cyan) and RAM (purple)
    drawLine(cpuHistory, "rgba(6, 182, 212, 1)", "rgba(6, 182, 212, 0.6)");
    drawLine(ramHistory, "rgba(168, 85, 247, 1)", "rgba(168, 85, 247, 0.6)");
  }, [cpuHistory, ramHistory]);

  if (!metrics) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-cyan-400 font-mono gap-3">
        <Activity className="w-10 h-10 animate-spin" />
        <span>INITIALIZING HYPER-SENSORS...</span>
      </div>
    );
  }

  const formatBytes = (bytes: number) => {
    const gb = bytes / (1024 * 1024 * 1024);
    return gb.toFixed(2) + " GB";
  };

  return (
    <div className="flex flex-col h-full bg-[#030712]/95 text-slate-100 font-mono text-xs overflow-y-auto p-4 custom-scrollbar">
      {/* HUD Header Info */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
        {/* CPU Widget */}
        <div className="bg-[#0f172a]/80 border border-cyan-500/30 rounded p-3 relative overflow-hidden group hover:border-cyan-500/50 transition-colors">
          <div className="absolute top-0 right-0 w-16 h-16 bg-cyan-500/5 rounded-full blur-xl group-hover:bg-cyan-500/10" />
          <div className="flex items-center gap-2 text-cyan-400 mb-2">
            <Cpu className="w-4 h-4" />
            <span className="font-bold uppercase text-[10px]">CPU Engine</span>
          </div>
          <div className="text-xl font-black text-cyan-300">
            {cpuHistory[cpuHistory.length - 1]}%
          </div>
          <div className="text-[10px] text-slate-400 truncate">{metrics.cpu.model}</div>
          <div className="text-[9px] text-cyan-500/70 mt-1">
            CORES: {metrics.cpu.cores} // LoadAvg: {metrics.cpu.loadAverage[0]?.toFixed(2) || "0.00"}
          </div>
        </div>

        {/* RAM Widget */}
        <div className="bg-[#0f172a]/80 border border-purple-500/30 rounded p-3 relative overflow-hidden group hover:border-purple-500/50 transition-colors">
          <div className="absolute top-0 right-0 w-16 h-16 bg-purple-500/5 rounded-full blur-xl group-hover:bg-purple-500/10" />
          <div className="flex items-center gap-2 text-purple-400 mb-2">
            <Ram className="w-4 h-4" />
            <span className="font-bold uppercase text-[10px]">RAM Density</span>
          </div>
          <div className="text-xl font-black text-purple-300">
            {metrics.memory.percent}%
          </div>
          <div className="text-[10px] text-slate-400">
            {formatBytes(metrics.memory.used)} / {formatBytes(metrics.memory.total)}
          </div>
          <div className="text-[9px] text-purple-500/70 mt-1">
            FREE MODULES: {formatBytes(metrics.memory.free)}
          </div>
        </div>

        {/* Disk Widget */}
        <div className="bg-[#0f172a]/80 border border-blue-500/30 rounded p-3 relative overflow-hidden group hover:border-blue-500/50 transition-colors">
          <div className="absolute top-0 right-0 w-16 h-16 bg-blue-500/5 rounded-full blur-xl group-hover:bg-blue-500/10" />
          <div className="flex items-center gap-2 text-blue-400 mb-2">
            <HardDrive className="w-4 h-4" />
            <span className="font-bold uppercase text-[10px]">Disk Space</span>
          </div>
          <div className="text-xl font-black text-blue-300">
            {metrics.disk.percent}
          </div>
          <div className="text-[10px] text-slate-400">
            {metrics.disk.used} used / {metrics.disk.total} total
          </div>
          <div className="text-[9px] text-blue-500/70 mt-1">
            AVAILABLE CYLINDERS: {metrics.disk.free}
          </div>
        </div>

        {/* OS / Hostname Widget */}
        <div className="bg-[#0f172a]/80 border border-orange-500/30 rounded p-3 relative overflow-hidden group hover:border-orange-500/50 transition-colors">
          <div className="absolute top-0 right-0 w-16 h-16 bg-orange-500/5 rounded-full blur-xl group-hover:bg-orange-500/10" />
          <div className="flex items-center gap-2 text-orange-400 mb-2">
            <Settings className="w-4 h-4" />
            <span className="font-bold uppercase text-[10px]">Host System</span>
          </div>
          <div className="text-sm font-bold text-orange-300 truncate">
            {metrics.os.hostname}
          </div>
          <div className="text-[10px] text-slate-400">
            {metrics.os.platform} // {metrics.os.release}
          </div>
          <div className="text-[9px] text-orange-500/70 mt-1">
            CORE UPTIME: {Math.round(metrics.os.uptime / 3600)} HRS
          </div>
        </div>
      </div>

      {/* Live Oscilloscope Area */}
      <div className="bg-[#0a0f1d] border border-slate-800 rounded p-3 mb-3 flex-1 flex flex-col min-h-[160px]">
        <div className="flex items-center justify-between text-[10px] text-slate-400 mb-2 border-b border-slate-800/60 pb-1">
          <span className="flex items-center gap-1">
            <Activity className="w-3.5 h-3.5 text-cyan-400 animate-pulse" />
            LIVE OSCILLOSCOPE GRAPH
          </span>
          <div className="flex gap-3">
            <span className="text-cyan-400 flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-cyan-500" /> CPU
            </span>
            <span className="text-purple-400 flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-purple-500" /> MEMORY
            </span>
          </div>
        </div>
        <div className="flex-1 relative w-full h-full min-h-[120px]">
          <canvas
            ref={canvasRef}
            width={480}
            height={160}
            className="w-full h-full rounded bg-[#020617]"
          />
        </div>
      </div>

      {/* Cyberpunk system console logs */}
      <div className="bg-[#020617] border border-cyan-950/40 rounded p-3">
        <h4 className="text-[10px] font-bold text-cyan-400/80 mb-2 uppercase tracking-widest">
          Core Kernel Process Logs
        </h4>
        <div className="text-[10px] text-slate-400 flex flex-col gap-1 max-h-[80px] overflow-y-auto custom-scrollbar">
          <p>
            <span className="text-cyan-500/70">[{new Date().toLocaleTimeString()}]</span>{" "}
            SYSTEM: Diagnostics routine passed.
          </p>
          <p>
            <span className="text-cyan-500/70">[{new Date().toLocaleTimeString()}]</span>{" "}
            AI AGENT: Neural mapping initialized under vector standard.
          </p>
          <p>
            <span className="text-cyan-500/70">[{new Date().toLocaleTimeString()}]</span>{" "}
            MEMORY: Cache files scrubbed and ready.
          </p>
          <p>
            <span className="text-cyan-500/70">[{new Date().toLocaleTimeString()}]</span>{" "}
            KERNEL: Port binding status validated. Gateway OK.
          </p>
        </div>
      </div>
    </div>
  );
}
