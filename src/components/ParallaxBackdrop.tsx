import { useEffect, useRef } from 'react';
import type { BackgroundSettings } from '../stage/backgroundConfig';
import {
  createParallaxState,
  drawParallaxBackground,
  stepParallaxState,
} from '../stage/parallaxRenderer';

interface ParallaxBackdropProps {
  background: BackgroundSettings;
  isSoftwareGl: boolean;
  onCanvasChange: (canvas: HTMLCanvasElement | null) => void;
}

export function ParallaxBackdrop({
  background,
  isSoftwareGl,
  onCanvasChange,
}: ParallaxBackdropProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef(createParallaxState());
  const active = background.mode === 'parallax';
  const preset = background.parallaxPreset;
  const verticalDirection = background.verticalDirection || 'up';
  const verticalDirRef = useRef(verticalDirection);
  verticalDirRef.current = verticalDirection;
  const horizontalDirection = background.horizontalDirection || 'left';
  const horizontalDirRef = useRef(horizontalDirection);
  horizontalDirRef.current = horizontalDirection;

  useEffect(() => {
    if (!active) {
      onCanvasChange(null);
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    onCanvasChange(canvas);

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTime = performance.now();
    let lastDrawTime = 0;
    const minFrameMs = isSoftwareGl ? 55 : 14;

    const syncCanvasSize = () => {
      const dpr = isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);
      const w = Math.max(1, window.innerWidth);
      const h = Math.max(1, window.innerHeight);
      const targetW = Math.round(w * dpr);
      const targetH = Math.round(h * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
      return { w, h, dpr };
    };

    const drawFrame = (now: number, force = false) => {
      const dt = (now - lastTime) / 1000;
      lastTime = now;
      stepParallaxState(
        stateRef.current,
        dt,
        verticalDirRef.current,
        horizontalDirRef.current
      );

      if (!force && now - lastDrawTime < minFrameMs) {
        return;
      }
      lastDrawTime = now;

      const { w, h, dpr } = syncCanvasSize();
      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawParallaxBackground(ctx, w, h, preset, stateRef.current);
      ctx.restore();
    };

    drawFrame(lastTime, true);

    const tick = (now: number) => {
      drawFrame(now, false);
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);

    const onResize = () => {
      drawFrame(performance.now(), true);
    };
    window.addEventListener('resize', onResize);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      onCanvasChange(null);
    };
  }, [active, preset, isSoftwareGl, onCanvasChange]);

  if (!active) return null;

  return (
    <canvas
      ref={canvasRef}
      data-testid="parallax-backdrop-canvas"
      data-parallax-preset={preset}
      data-vertical-direction={verticalDirection}
      data-horizontal-direction={horizontalDirection}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[1] h-full w-full"
    />
  );
}
