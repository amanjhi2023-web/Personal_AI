import { useState, useRef, useEffect } from "react";
import { Play, Square, Volume2, Music, SkipForward, SkipBack, Disc } from "lucide-react";

interface Track {
  id: string;
  title: string;
  artist: string;
  duration: string;
  frequencies: number[];
}

export default function SpotifyApp() {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);
  const [volume, setVolume] = useState(40);
  const [bars, setBars] = useState<number[]>(Array(18).fill(4));

  const audioCtxRef = useRef<AudioContext | null>(null);
  const synthIntervalRef = useRef<any>(null);

  const playlist: Track[] = [
    {
      id: "1",
      title: "Nova Cyber Arpeggio",
      artist: "Nova Core",
      duration: "3:45",
      frequencies: [261.63, 293.66, 329.63, 349.23, 392.0, 440.0, 493.88], // C, D, E, F, G, A, B
    },
    {
      id: "2",
      title: "Holographic Beats",
      artist: "Grid Runner",
      duration: "4:12",
      frequencies: [110.0, 130.81, 146.83, 164.81, 196.0, 220.0], // Bass synth
    },
    {
      id: "3",
      title: "JARVIS Ambient Engine",
      artist: "Stark Tech",
      duration: "5:30",
      frequencies: [440.0, 493.88, 523.25, 587.33, 659.25], // Chill high drone
    },
  ];

  const currentTrack = playlist[currentTrackIndex];

  // Synth sound generator utilizing Web Audio API
  const startSynth = () => {
    if (synthIntervalRef.current) return;

    try {
      // Create audio context
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      const ctx = new AudioCtx();
      audioCtxRef.current = ctx;

      let step = 0;
      synthIntervalRef.current = setInterval(() => {
        if (!ctx || ctx.state === "closed") return;

        // Sequence oscillator notes
        const osc = ctx.createOscillator();
        const gainNode = ctx.createGain();

        const notes = currentTrack.frequencies;
        const currentNote = notes[step % notes.length];
        step++;

        // Select synth wave type based on track
        if (currentTrackIndex === 0) {
          osc.type = "sawtooth";
        } else if (currentTrackIndex === 1) {
          osc.type = "triangle";
        } else {
          osc.type = "sine";
        }

        osc.frequency.setValueAtTime(currentNote, ctx.currentTime);

        // Control volume level
        const currentGain = (volume / 100) * 0.1; // Cap sound at reasonable level
        gainNode.gain.setValueAtTime(currentGain, ctx.currentTime);
        // Exponential decay for clean tone
        gainNode.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.8);

        osc.connect(gainNode);
        gainNode.connect(ctx.destination);

        osc.start();
        osc.stop(ctx.currentTime + 0.85);

        // Visualizer bars jump
        setBars(
          Array(18)
            .fill(0)
            .map(() => Math.floor(Math.random() * 24) + 4)
        );
      }, 350);
    } catch (err) {
      console.warn("Audio Context not supported in this iframe environment", err);
    }
  };

  const stopSynth = () => {
    if (synthIntervalRef.current) {
      clearInterval(synthIntervalRef.current);
      synthIntervalRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close();
      audioCtxRef.current = null;
    }
    setBars(Array(18).fill(4));
  };

  useEffect(() => {
    if (isPlaying) {
      startSynth();
    } else {
      stopSynth();
    }
    return () => stopSynth();
  }, [isPlaying, currentTrackIndex, volume]);

  const handlePlayToggle = () => {
    setIsPlaying(!isPlaying);
  };

  const handleNext = () => {
    const wasPlaying = isPlaying;
    setIsPlaying(false);
    setTimeout(() => {
      setCurrentTrackIndex((prev) => (prev + 1) % playlist.length);
      if (wasPlaying) setIsPlaying(true);
    }, 100);
  };

  const handlePrev = () => {
    const wasPlaying = isPlaying;
    setIsPlaying(false);
    setTimeout(() => {
      setCurrentTrackIndex((prev) => (prev - 1 + playlist.length) % playlist.length);
      if (wasPlaying) setIsPlaying(true);
    }, 100);
  };

  return (
    <div className="flex flex-col h-full bg-[#050b18]/95 font-mono text-slate-100 text-xs p-4 overflow-y-auto custom-scrollbar">
      {/* Player Frame */}
      <div className="bg-[#0f172a]/90 border border-cyan-500/20 rounded p-4 flex flex-col items-center justify-center gap-3 relative overflow-hidden mb-4">
        {/* Revolving CD */}
        <div className="relative">
          <div
            className={`w-28 h-28 rounded-full border-4 border-slate-700/60 flex items-center justify-center bg-[#020617] relative shadow-[0_0_20px_rgba(6,182,212,0.15)] ${
              isPlaying ? "animate-spin" : ""
            }`}
            style={{ animationDuration: "5s" }}
          >
            <Disc className="w-16 h-16 text-cyan-500/70" />
            <div className="w-8 h-8 rounded-full bg-[#050b18] border-2 border-slate-600 flex items-center justify-center absolute">
              <div className="w-2.5 h-2.5 rounded-full bg-cyan-400" />
            </div>
          </div>
        </div>

        {/* Track Title */}
        <div className="text-center">
          <div className="text-sm font-bold text-cyan-300">{currentTrack.title}</div>
          <div className="text-[10px] text-slate-400 mt-0.5">{currentTrack.artist}</div>
        </div>

        {/* Audio Visualizer Bars */}
        <div className="flex items-end justify-center gap-1 h-12 w-full max-w-xs mt-1 border-b border-slate-800/50 pb-1">
          {bars.map((h, i) => (
            <div
              key={i}
              className="w-1.5 rounded-t bg-gradient-to-t from-cyan-600 to-cyan-300 transition-all duration-100"
              style={{ height: `${(h / 32) * 100}%` }}
            />
          ))}
        </div>

        {/* Player Controls */}
        <div className="flex items-center gap-5 mt-2">
          <button
            onClick={handlePrev}
            className="p-1.5 rounded-full border border-slate-700 hover:border-cyan-500 hover:text-cyan-400 transition-colors"
          >
            <SkipBack className="w-4 h-4" />
          </button>
          <button
            onClick={handlePlayToggle}
            className="p-3 rounded-full bg-cyan-500 hover:bg-cyan-400 text-[#020617] hover:scale-105 active:scale-95 transition-all shadow-[0_0_15px_rgba(6,182,212,0.4)]"
          >
            {isPlaying ? <Square className="w-5 h-5 fill-current" /> : <Play className="w-5 h-5 fill-current" />}
          </button>
          <button
            onClick={handleNext}
            className="p-1.5 rounded-full border border-slate-700 hover:border-cyan-500 hover:text-cyan-400 transition-colors"
          >
            <SkipForward className="w-4 h-4" />
          </button>
        </div>

        {/* Volume Controller */}
        <div className="flex items-center gap-2 w-full max-w-xs mt-2 text-[10px] text-slate-400">
          <Volume2 className="w-3.5 h-3.5 text-cyan-400/80" />
          <input
            type="range"
            min={0}
            max={100}
            value={volume}
            onChange={(e) => setVolume(Number(e.target.value))}
            className="w-full accent-cyan-400 bg-slate-800 h-1 rounded"
          />
          <span className="w-6 text-right">{volume}%</span>
        </div>
      </div>

      {/* Playlist Selector */}
      <div className="bg-[#0b1329]/80 border border-slate-800 rounded p-3 flex-1">
        <h4 className="text-[10px] text-cyan-400/80 font-bold mb-2 uppercase tracking-wider flex items-center gap-1.5">
          <Music className="w-3.5 h-3.5" /> NOVA MUSIC ARSENAL
        </h4>
        <div className="flex flex-col gap-1.5">
          {playlist.map((track, idx) => (
            <div
              key={track.id}
              onClick={() => {
                setCurrentTrackIndex(idx);
                setIsPlaying(true);
              }}
              className={`flex items-center justify-between p-2 rounded cursor-pointer transition-all border ${
                idx === currentTrackIndex
                  ? "bg-cyan-950/20 border-cyan-500/40 text-cyan-300"
                  : "bg-slate-900/40 border-transparent hover:bg-slate-900/80 hover:border-slate-800 text-slate-300"
              }`}
            >
              <div>
                <div className="font-bold">{track.title}</div>
                <div className="text-[9px] text-slate-500 mt-0.5">{track.artist}</div>
              </div>
              <span className="text-[10px] text-slate-500">{track.duration}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
