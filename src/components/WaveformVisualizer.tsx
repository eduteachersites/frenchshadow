import { useEffect, useRef } from "react";

interface WaveformVisualizerProps {
  isPlaying: boolean;
  barCount?: number;
}

export function WaveformVisualizer({
  isPlaying,
  barCount = 20,
}: WaveformVisualizerProps) {
  const barsRef = useRef<(HTMLDivElement | null)[]>([]);
  const animationRef = useRef<number[]>([]);

  useEffect(() => {
    if (isPlaying) {
      barsRef.current.forEach((bar, i) => {
        if (!bar) return;
        const animate = () => {
          const height = Math.random() * 28 + 6;
          bar.style.height = `${height}px`;
          const delay = Math.random() * 150 + 80;
          animationRef.current[i] = window.setTimeout(animate, delay);
        };
        animationRef.current[i] = window.setTimeout(animate, i * 30);
      });
    } else {
      animationRef.current.forEach((id) => clearTimeout(id));
      barsRef.current.forEach((bar) => {
        if (bar) bar.style.height = "6px";
      });
    }

    return () => {
      animationRef.current.forEach((id) => clearTimeout(id));
    };
  }, [isPlaying]);

  return (
    <div className="flex items-center justify-center gap-[3px] h-10">
      {Array.from({ length: barCount }).map((_, i) => (
        <div
          key={i}
          ref={(el) => (barsRef.current[i] = el)}
          className="rounded-full transition-all duration-100"
          style={{
            width: "3px",
            height: "6px",
            backgroundColor: isPlaying ? "#4D96FF" : "rgba(77, 150, 255, 0.25)",
            transition: "background-color 0.3s ease",
          }}
        />
      ))}
    </div>
  );
}
