// ============================================================
// Kora — Audio Visualizer
// Warm amber frequency bars from the AnalyserNode.
// ============================================================

'use client';

import { useEffect, useRef } from 'react';
import { useRadio } from '@/components/RadioProvider';

interface VisualizerProps {
  width?: number;
  height?: number;
  barCount?: number;
  className?: string;
  compact?: boolean;
}

export function Visualizer({
  width = 300,
  height = 60,
  barCount = 32,
  className = '',
  compact = false,
}: VisualizerProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { analyserRef, state } = useRadio();
  const animRef = useRef<number>(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    const analyser = analyserRef.current;
    if (!canvas || !analyser) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const bufferLength = analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);
    const effectiveBarCount = compact ? Math.min(barCount, 12) : barCount;

    function draw() {
      animRef.current = requestAnimationFrame(draw);
      analyser!.getByteFrequencyData(dataArray);
      ctx!.clearRect(0, 0, canvas!.width, canvas!.height);

      const barWidth = canvas!.width / effectiveBarCount;
      const gap = compact ? 1.5 : 2;
      const step = Math.floor(bufferLength / effectiveBarCount);

      for (let i = 0; i < effectiveBarCount; i++) {
        const value = dataArray[i * step];
        const percent = value / 255;
        const barHeight = Math.max(percent * canvas!.height, 2);

        // Warm amber: hsl(36, 80%, 64%) = #e8a849
        const alpha = 0.4 + (percent * 0.6);
        ctx!.fillStyle = `rgba(232, 168, 73, ${alpha})`;

        const x = i * barWidth + gap / 2;
        const y = canvas!.height - barHeight;
        const w = barWidth - gap;
        const radius = 1;

        ctx!.beginPath();
        ctx!.moveTo(x + radius, y);
        ctx!.lineTo(x + w - radius, y);
        ctx!.quadraticCurveTo(x + w, y, x + w, y + radius);
        ctx!.lineTo(x + w, canvas!.height);
        ctx!.lineTo(x, canvas!.height);
        ctx!.lineTo(x, y + radius);
        ctx!.quadraticCurveTo(x, y, x + radius, y);
        ctx!.fill();
      }
    }

    if (state.isPlaying) {
      draw();
    } else {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const barWidth = canvas.width / effectiveBarCount;
      const gap = compact ? 1.5 : 2;
      for (let i = 0; i < effectiveBarCount; i++) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
        const x = i * barWidth + gap / 2;
        ctx.fillRect(x, canvas.height - 2, barWidth - gap, 2);
      }
    }

    return () => cancelAnimationFrame(animRef.current);
  }, [analyserRef, state.isPlaying, barCount, compact]);

  return (
    <canvas
      ref={canvasRef}
      width={width}
      height={height}
      className={className}
    />
  );
}
