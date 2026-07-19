import { useEffect, useState } from "react";

interface AudioWaveProps {
  active: boolean;
  colorClass?: string;
  count?: number;
}

export default function AudioWave({
  active,
  colorClass = "bg-brand-accent",
  count = 15,
}: AudioWaveProps) {
  const [heights, setHeights] = useState<number[]>(() =>
    Array(count).fill(4)
  );

  useEffect(() => {
    if (!active) {
      setHeights(Array(count).fill(4));
      return;
    }

    const interval = setInterval(() => {
      setHeights(
        Array(count)
          .fill(0)
          .map(() => Math.floor(Math.random() * 32) + 6)
      );
    }, 90);

    return () => clearInterval(interval);
  }, [active, count]);

  return (
    <div className="flex items-center justify-center gap-[3px] h-10 px-2" id="voice-soundwave">
      {heights.map((h, i) => (
        <div
          key={i}
          className={`w-[3px] rounded-full transition-all duration-100 ${colorClass}`}
          style={{ height: active ? `${h}px` : "4px" }}
        />
      ))}
    </div>
  );
}
