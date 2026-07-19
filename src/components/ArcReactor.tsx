import { useEffect, useRef } from "react";

interface ArcReactorProps {
  isListening: boolean;
  isSpeaking: boolean;
  isThinking: boolean;
  hasError: boolean;
  onClick?: () => void;
}

export default function ArcReactor({
  isListening,
  isSpeaking,
  isThinking,
  hasError,
  onClick,
}: ArcReactorProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = canvas.width;
    let height = canvas.height;
    let rotation = 0;
    let pulse = 0;

    const draw = () => {
      ctx.clearRect(0, 0, width, height);

      const cx = width / 2;
      const cy = height / 2;
      const radius = Math.min(width, height) / 2 - 20;

      // Update rotation & pulse speeds based on state
      let speed = 0.005;
      if (isThinking) speed = 0.04;
      if (isSpeaking) speed = 0.02;
      if (isListening) speed = 0.01;

      rotation = (rotation + speed) % (Math.PI * 2);
      pulse += isListening ? 0.08 : 0.03;

      const scale = 1 + Math.sin(pulse) * (isListening ? 0.08 : isThinking ? 0.04 : 0.02);

      // Core glow color
      let color = "rgba(0, 242, 255, "; // geometric balanced cyan
      if (hasError) color = "rgba(239, 68, 68, "; // red
      else if (isListening) color = "rgba(249, 115, 22, "; // orange
      else if (isThinking) color = "rgba(168, 85, 247, "; // purple

      // 1. Draw outer boundary ring
      ctx.beginPath();
      ctx.arc(cx, cy, radius * scale, 0, Math.PI * 2);
      ctx.strokeStyle = color + "0.15)";
      ctx.lineWidth = 4;
      ctx.stroke();

      // 2. Draw HUD dashes on outer circle
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rotation);
      for (let i = 0; i < 24; i++) {
        ctx.rotate((Math.PI * 2) / 24);
        ctx.beginPath();
        ctx.moveTo(0, -(radius * scale - 12));
        ctx.lineTo(0, -(radius * scale));
        ctx.strokeStyle = color + (i % 3 === 0 ? "0.8)" : "0.3)");
        ctx.lineWidth = i % 3 === 0 ? 3 : 1;
        ctx.stroke();
      }
      ctx.restore();

      // 3. Draw inner revolving triangles / energy segments
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(-rotation * 1.5);
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.7 * scale, 0, Math.PI * 2);
      ctx.strokeStyle = color + "0.1)";
      ctx.stroke();

      // Reactor vents
      const vents = 8;
      for (let i = 0; i < vents; i++) {
        ctx.rotate((Math.PI * 2) / vents);
        ctx.beginPath();
        ctx.arc(0, -radius * 0.5 * scale, 10 * scale, 0, Math.PI * 2);
        ctx.fillStyle = color + "0.4)";
        ctx.fill();

        // Vent inner core glow
        ctx.beginPath();
        ctx.arc(0, -radius * 0.5 * scale, 4 * scale, 0, Math.PI * 2);
        ctx.fillStyle = "#ffffff";
        ctx.fill();
      }
      ctx.restore();

      // 4. Central Reactor Core Power Module
      ctx.beginPath();
      ctx.arc(cx, cy, radius * 0.3 * scale, 0, Math.PI * 2);
      const gradient = ctx.createRadialGradient(
        cx,
        cy,
        2,
        cx,
        cy,
        radius * 0.3 * scale
      );
      gradient.addColorStop(0, "#ffffff");
      gradient.addColorStop(0.3, color + "1.0)");
      gradient.addColorStop(0.8, color + "0.3)");
      gradient.addColorStop(1, color + "0.0)");
      ctx.fillStyle = gradient;
      ctx.fill();

      // 5. Speak / dynamic audio voice waves
      if (isSpeaking) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.beginPath();
        const waveCount = 120;
        const baseRadius = radius * 0.45;
        for (let i = 0; i < waveCount; i++) {
          const angle = (i / waveCount) * Math.PI * 2;
          const noise = Math.sin(i * 0.4 + pulse * 2) * Math.cos(i * 0.1) * 15;
          const r = baseRadius + noise;
          const x = Math.cos(angle) * r;
          const y = Math.sin(angle) * r;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.strokeStyle = color + "0.6)";
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
      }

      animationRef.current = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [isListening, isSpeaking, isThinking, hasError]);

  return (
    <div
      className={`relative cursor-pointer transition-transform duration-300 hover:scale-105 active:scale-95 flex items-center justify-center`}
      onClick={onClick}
      id="nova-reactor-avatar"
    >
      <canvas
        ref={canvasRef}
        width={320}
        height={320}
        className="w-full max-w-[320px] aspect-square rounded-full drop-shadow-[0_0_20px_rgba(0,242,255,0.25)]"
      />
      {/* Absolute overlay elements for cyberpunk sci-fi look */}
      <div className="absolute inset-0 flex items-center justify-center flex-col pointer-events-none select-none">
        <span className="text-[10px] font-mono text-brand-accent/60 uppercase tracking-[0.25em] mb-1">
          Nova Core
        </span>
        <span
          className={`text-xs font-mono font-medium tracking-widest uppercase transition-colors duration-300 ${
            hasError
              ? "text-red-400"
              : isListening
              ? "text-orange-400 animate-pulse"
              : isThinking
              ? "text-purple-400 animate-pulse"
              : isSpeaking
              ? "text-brand-accent font-bold"
              : "text-brand-accent/90"
          }`}
        >
          {hasError
            ? "Offline"
            : isListening
            ? "Listening"
            : isThinking
            ? "Syncing"
            : isSpeaking
            ? "Speaking"
            : "Standby"}
        </span>
        <span className="text-[9px] font-mono text-brand-accent/40 mt-1">
          SYS_OK // 100%
        </span>
      </div>
    </div>
  );
}
