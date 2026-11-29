import * as THREE from 'three';

export type BackgroundMode = 'solid' | 'gradient' | 'parallax';
export type GradientDirection = 'vertical' | 'diagonal' | 'radial';
export type ParallaxDirection = 'horizontal' | 'vertical';
export type VerticalScrollDirection = 'up' | 'down';
export type HorizontalScrollDirection = 'left' | 'right';

export type ParallaxBgId =
  | 'kawaiiPicnic'
  | 'dynamicSky'
  | 'darkCavern'
  | 'kawaiiBalloonRise'
  | 'dynamicAscent'
  | 'darkCavernAscent';

export interface BackgroundSettings {
  mode: BackgroundMode;
  solidColor: string;
  gradientFrom: string;
  gradientTo: string;
  gradientDirection: GradientDirection;
  parallaxPreset: ParallaxBgId;
  verticalDirection: VerticalScrollDirection;
  horizontalDirection: HorizontalScrollDirection;
}

export const DEFAULT_BACKGROUND: BackgroundSettings = {
  mode: 'solid',
  solidColor: '#FFFFFF',
  gradientFrom: '#E0F2FE',
  gradientTo: '#FFFFFF',
  gradientDirection: 'vertical',
  parallaxPreset: 'kawaiiPicnic',
  verticalDirection: 'up',
  horizontalDirection: 'left',
};

export function isVerticalParallaxPreset(preset: ParallaxBgId): boolean {
  return (
    preset === 'kawaiiBalloonRise' ||
    preset === 'dynamicAscent' ||
    preset === 'darkCavernAscent'
  );
}

export function isHorizontalParallaxPreset(preset: ParallaxBgId): boolean {
  return (
    preset === 'kawaiiPicnic' ||
    preset === 'dynamicSky' ||
    preset === 'darkCavern'
  );
}

export interface SolidPreset {
  name: string;
  color: string;
}

export interface GradientPreset {
  name: string;
  from: string;
  to: string;
  direction: GradientDirection;
}

export interface ParallaxPresetMeta {
  id: ParallaxBgId;
  name: string;
  subtitle: string;
  musicLabel: string;
  direction: ParallaxDirection;
  previewCss: string;
  isDark: boolean;
}

export const SOLID_BG_PRESETS: SolidPreset[] = [
  { name: 'Pure White', color: '#FFFFFF' },
  { name: 'Light Gray', color: '#F1F5F9' },
  { name: 'Soft Cream', color: '#FEF3C7' },
  { name: 'Sky Blue', color: '#E0F2FE' },
  { name: 'Mint Green', color: '#DCFCE7' },
  { name: 'Soft Pink', color: '#FCE7F3' },
  { name: 'Studio Black', color: '#0F172A' },
];

export const GRADIENT_BG_PRESETS: GradientPreset[] = [
  { name: 'Morning Sky', from: '#BAE6FD', to: '#FFFFFF', direction: 'vertical' },
  { name: 'Warm Sunset', from: '#FDE68A', to: '#FCA5A5', direction: 'diagonal' },
  { name: 'Mint Studio', from: '#A7F3D0', to: '#ECFDF5', direction: 'radial' },
  { name: 'Lavender Blush', from: '#DDD6FE', to: '#FCE7F3', direction: 'diagonal' },
  { name: 'Deep Ocean', from: '#0F172A', to: '#1D4ED8', direction: 'vertical' },
  { name: 'Tropical Gold', from: '#FEF08A', to: '#FB923C', direction: 'radial' },
];

export const PARALLAX_BG_PRESETS: ParallaxPresetMeta[] = [
  {
    id: 'kawaiiPicnic',
    name: 'Pastel Kawaii Picnic',
    subtitle: 'Smiling sun, puffy clouds, sakura petals & gingham meadow',
    musicLabel: 'Pastel Toybox',
    direction: 'horizontal',
    previewCss: 'linear-gradient(180deg, #9BE0FF 0%, #EFF9FF 55%, #86EFAC 84%, #FDA4AF 100%)',
    isDark: false,
  },
  {
    id: 'dynamicSky',
    name: 'Dynamic Sky Flight',
    subtitle: 'Cycling dawn-to-blue sky, rainbow arc & rolling green hills',
    musicLabel: 'Open Sky Breeze',
    direction: 'horizontal',
    previewCss: 'linear-gradient(180deg, #38BDF8 0%, #BAE6FD 46%, #FDE68A 74%, #22C55E 100%)',
    isDark: false,
  },
  {
    id: 'darkCavern',
    name: 'Dark Cavern & Hazard',
    subtitle: 'Slate-indigo cave, glowing crystals, stalactites & hazard stripes',
    musicLabel: 'Cavern Mystery',
    direction: 'horizontal',
    previewCss: 'linear-gradient(180deg, #090D1F 0%, #17153B 58%, #312E81 84%, #FACC15 100%)',
    isDark: true,
  },
  {
    id: 'kawaiiBalloonRise',
    name: 'Pastel Kawaii Sky Rise',
    subtitle: 'Rising hot-air balloons, smiling clouds, petals & gingham ribbons',
    musicLabel: 'Pastel Sky Float',
    direction: 'vertical',
    previewCss: 'linear-gradient(0deg, #FBCFE8 0%, #DCFCE7 42%, #BAE6FD 100%)',
    isDark: false,
  },
  {
    id: 'dynamicAscent',
    name: 'Dynamic Sky Ascent',
    subtitle: 'Upward cloud drift, glowing rainbow aura & soaring birds',
    musicLabel: 'Sky Ascent',
    direction: 'vertical',
    previewCss: 'linear-gradient(0deg, #FEF08A 0%, #BAE6FD 52%, #0284C7 100%)',
    isDark: false,
  },
  {
    id: 'darkCavernAscent',
    name: 'Dark Cavern Shaft Rise',
    subtitle: 'Vertical stone shaft, rising hazard rails, moss & crystals',
    musicLabel: 'Cavern Elevator',
    direction: 'vertical',
    previewCss: 'linear-gradient(0deg, #17153B 0%, #090D1F 60%, #38BDF8 100%)',
    isDark: true,
  },
];

export function getBackgroundCss(bg: BackgroundSettings): string {
  if (bg.mode === 'solid') return bg.solidColor;
  if (bg.mode === 'parallax') {
    const found = PARALLAX_BG_PRESETS.find((item) => item.id === bg.parallaxPreset);
    return found ? found.previewCss : PARALLAX_BG_PRESETS[0].previewCss;
  }
  if (bg.gradientDirection === 'radial') {
    return `radial-gradient(circle, ${bg.gradientFrom}, ${bg.gradientTo})`;
  }
  if (bg.gradientDirection === 'diagonal') {
    return `linear-gradient(135deg, ${bg.gradientFrom}, ${bg.gradientTo})`;
  }
  return `linear-gradient(180deg, ${bg.gradientFrom}, ${bg.gradientTo})`;
}

function srgbToLinear(c: number): number {
  return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

/** WCAG 2.1 relative luminance in [0, 1]. */
export function getHexLuminance(hex: string): number {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return 1;
  const r = srgbToLinear(parseInt(full.slice(0, 2), 16) / 255);
  const g = srgbToLinear(parseInt(full.slice(2, 4), 16) / 255);
  const b = srgbToLinear(parseInt(full.slice(4, 6), 16) / 255);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

const DARK_LUMINANCE_THRESHOLD = 0.28;

export function isBackgroundRegionDark(
  bg: BackgroundSettings,
  region: 'topLeft' | 'bottom'
): boolean {
  if (bg.mode === 'solid') {
    return getHexLuminance(bg.solidColor) < DARK_LUMINANCE_THRESHOLD;
  }
  if (bg.mode === 'parallax') {
    const found = PARALLAX_BG_PRESETS.find((item) => item.id === bg.parallaxPreset);
    return found ? found.isDark : false;
  }
  if (bg.gradientDirection === 'radial') {
    return getHexLuminance(bg.gradientTo) < DARK_LUMINANCE_THRESHOLD;
  }
  const regionHex = region === 'topLeft' ? bg.gradientFrom : bg.gradientTo;
  return getHexLuminance(regionHex) < DARK_LUMINANCE_THRESHOLD;
}

export function isBackgroundDark(bg: BackgroundSettings): boolean {
  return isBackgroundRegionDark(bg, 'topLeft');
}

/**
 * Generates a clean CanvasTexture for WebGL scene.background during gradient video recording.
 */
export function createGradientBackgroundTexture(
  from: string,
  to: string,
  direction: GradientDirection
): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  let grad: CanvasGradient;
  if (direction === 'radial') {
    grad = ctx.createRadialGradient(
      size / 2,
      size / 2,
      size * 0.05,
      size / 2,
      size / 2,
      size * 0.72
    );
  } else if (direction === 'diagonal') {
    grad = ctx.createLinearGradient(0, 0, size, size);
  } else {
    grad = ctx.createLinearGradient(0, 0, 0, size);
  }

  grad.addColorStop(0, from);
  grad.addColorStop(1, to);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}
