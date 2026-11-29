import type { ParallaxBgId } from './backgroundConfig';

export interface ParallaxParticle {
  x: number;
  y: number;
  upY: number;
  speed: number;
  upSpeed: number;
  size: number;
  phase: number;
  rot: number;
  rotSpeed: number;
  tintIdx: number;
}

export interface ParallaxState {
  time: number;
  scrollX: number;
  scrollY: number;
  particles: ParallaxParticle[];
}

const PARTICLE_COUNT = 28;

export function createParallaxState(): ParallaxState {
  const particles: ParallaxParticle[] = [];
  for (let i = 0; i < PARTICLE_COUNT; i++) {
    const s1 = ((i * 73 + 19) % 97) / 97;
    const s2 = ((i * 41 + 11) % 89) / 89;
    const s3 = ((i * 29 + 7) % 53) / 53;
    particles.push({
      x: s1,
      y: 0.06 + s2 * 0.74,
      upY: s2,
      speed: 0.025 + s3 * 0.045,
      upSpeed: 0.055 + s3 * 0.075,
      size: 0.65 + ((i * 17) % 10) * 0.075,
      phase: s1 * Math.PI * 2,
      rot: s2 * Math.PI * 2,
      rotSpeed: (i % 2 === 0 ? 1 : -1) * (0.6 + s3 * 0.9),
      tintIdx: i % 4,
    });
  }
  return {
    time: 0,
    scrollX: 0,
    scrollY: 0,
    particles,
  };
}

export function stepParallaxState(
  state: ParallaxState,
  rawDt: number,
  verticalDirection: 'up' | 'down' = 'up',
  horizontalDirection: 'left' | 'right' = 'left'
): void {
  const dt = Math.min(Math.max(rawDt, 0), 0.1);
  state.time += dt;

  const hSign = horizontalDirection === 'right' ? -1 : 1;
  state.scrollX += dt * 42 * hSign;

  const vSign = verticalDirection === 'down' ? -1 : 1;
  state.scrollY += dt * 44 * vSign;

  for (const p of state.particles) {
    p.x -= p.speed * dt * hSign;
    p.y += Math.sin(state.time * 1.4 + p.phase) * 0.008 * dt + 0.006 * dt;
    p.upY -= p.upSpeed * dt * vSign;
    p.rot += p.rotSpeed * dt * hSign;

    if (p.x < -0.06) p.x = 1.06;
    else if (p.x > 1.06) p.x = -0.06;

    if (p.y > 0.85) p.y = 0.05;

    if (p.upY < -0.06) p.upY = 1.06;
    else if (p.upY > 1.06) p.upY = -0.06;
  }
}

function safeMod(value: number, span: number): number {
  return ((value % span) + span) % span;
}

function lerpColor(hexA: string, hexB: string, t: number): string {
  const u = Math.max(0, Math.min(1, t));
  const ar = parseInt(hexA.slice(1, 3), 16);
  const ag = parseInt(hexA.slice(3, 5), 16);
  const ab = parseInt(hexA.slice(5, 7), 16);
  const br = parseInt(hexB.slice(1, 3), 16);
  const bg = parseInt(hexB.slice(3, 5), 16);
  const bb = parseInt(hexB.slice(5, 7), 16);
  const r = Math.round(ar + (br - ar) * u);
  const g = Math.round(ag + (bg - ag) * u);
  const b = Math.round(ab + (bb - ab) * u);
  return `rgb(${r}, ${g}, ${b})`;
}

function wrapUp(value: number, span: number, margin: number): number {
  const m = safeMod(value, span);
  return m - margin;
}

function drawRollingHillLayer(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  baseY: number,
  amp: number,
  wavelength: number,
  offsetPx: number,
  fillTop: string,
  fillBottom: string,
  strokeColor?: string
): void {
  const grad = ctx.createLinearGradient(0, baseY - amp, 0, h);
  grad.addColorStop(0, fillTop);
  grad.addColorStop(1, fillBottom);

  ctx.beginPath();
  ctx.moveTo(0, h);
  const step = Math.max(12, Math.round(w / 44));
  for (let x = 0; x <= w + step; x += step) {
    const wx = x + offsetPx;
    const y =
      baseY +
      Math.sin((wx / wavelength) * Math.PI * 2) * amp +
      Math.cos((wx / (wavelength * 0.55)) * Math.PI * 2) * (amp * 0.32);
    ctx.lineTo(x, y);
  }
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fillStyle = grad;
  ctx.fill();

  if (strokeColor) {
    ctx.beginPath();
    for (let x = 0; x <= w + step; x += step) {
      const wx = x + offsetPx;
      const y =
        baseY +
        Math.sin((wx / wavelength) * Math.PI * 2) * amp +
        Math.cos((wx / (wavelength * 0.55)) * Math.PI * 2) * (amp * 0.32);
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

function drawCuteCloud(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  withFace: boolean,
  tint = '#FFFFFF',
  shadow = '#DBEAFE'
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  ctx.fillStyle = shadow;
  ctx.beginPath();
  ctx.arc(-28, 7, 22, 0, Math.PI * 2);
  ctx.arc(0, 0, 28, 0, Math.PI * 2);
  ctx.arc(28, 7, 21, 0, Math.PI * 2);
  ctx.roundRect(-38, 5, 76, 22, 11);
  ctx.fill();

  ctx.fillStyle = tint;
  ctx.beginPath();
  ctx.arc(-26, 3, 21, 0, Math.PI * 2);
  ctx.arc(0, -4, 27, 0, Math.PI * 2);
  ctx.arc(26, 3, 20, 0, Math.PI * 2);
  ctx.roundRect(-36, 2, 72, 21, 10);
  ctx.fill();

  if (withFace) {
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.arc(-10, 4, 2.3, 0, Math.PI * 2);
    ctx.arc(10, 4, 2.3, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(251, 113, 133, 0.55)';
    ctx.beginPath();
    ctx.ellipse(-16, 8.5, 4.2, 2.4, 0, 0, Math.PI * 2);
    ctx.ellipse(16, 8.5, 4.2, 2.4, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 6.2, 3.8, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  }

  ctx.restore();
}

function drawKawaiiSun(
  ctx: CanvasRenderingContext2D,
  sunX: number,
  sunY: number,
  sunR: number,
  time: number
): void {
  ctx.save();
  ctx.translate(sunX, sunY);

  const glow = ctx.createRadialGradient(0, 0, sunR * 0.8, 0, 0, sunR * 2.1);
  glow.addColorStop(0, 'rgba(254, 240, 138, 0.75)');
  glow.addColorStop(1, 'rgba(254, 240, 138, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, sunR * 2.1, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.rotate(time * 0.22);
  ctx.strokeStyle = '#FACC15';
  ctx.lineWidth = 0.11 * sunR;
  ctx.lineCap = 'round';
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * sunR * 1.18, Math.sin(a) * sunR * 1.18);
    ctx.lineTo(Math.cos(a) * sunR * 1.44, Math.sin(a) * sunR * 1.44);
    ctx.stroke();
  }
  ctx.restore();

  ctx.fillStyle = '#FDE047';
  ctx.strokeStyle = '#F59E0B';
  ctx.lineWidth = 0.06 * sunR;
  ctx.beginPath();
  ctx.arc(0, 0, sunR, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#78350F';
  ctx.beginPath();
  ctx.arc(-sunR * 0.3, -sunR * 0.08, 0.086 * sunR, 0, Math.PI * 2);
  ctx.arc(sunR * 0.3, -sunR * 0.08, 0.086 * sunR, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(251, 113, 133, 0.65)';
  ctx.beginPath();
  ctx.ellipse(-sunR * 0.48, sunR * 0.14, 0.15 * sunR, 0.09 * sunR, 0, 0, Math.PI * 2);
  ctx.ellipse(sunR * 0.48, sunR * 0.14, 0.15 * sunR, 0.09 * sunR, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#78350F';
  ctx.lineWidth = 0.066 * sunR;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(0, sunR * 0.1, sunR * 0.24, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  ctx.restore();
}

function drawSmallFlower(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  petalColor: string
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = '#22C55E';
  ctx.lineWidth = Math.max(1.5, r * 0.25);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, r * 1.9);
  ctx.stroke();

  ctx.fillStyle = petalColor;
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * r * 0.65, Math.sin(a) * r * 0.65, r * 0.45, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = '#FACC15';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawKawaiiBalloon(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  colorMain: string,
  colorStripe: string
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Ropes
  ctx.strokeStyle = '#B45309';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(-10, 22);
  ctx.lineTo(-7, 34);
  ctx.moveTo(10, 22);
  ctx.lineTo(7, 34);
  ctx.stroke();

  // Basket
  ctx.fillStyle = '#FCD34D';
  ctx.strokeStyle = '#B45309';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(-9, 34, 18, 12, 3);
  ctx.fill();
  ctx.stroke();

  // Envelope
  ctx.fillStyle = colorMain;
  ctx.beginPath();
  ctx.arc(0, -2, 24, 0, Math.PI * 2);
  ctx.fill();

  // Center vertical stripe
  ctx.fillStyle = colorStripe;
  ctx.beginPath();
  ctx.ellipse(0, -2, 10, 24, 0, 0, Math.PI * 2);
  ctx.fill();

  // Cute kawaii eyes & smile
  ctx.fillStyle = '#334155';
  ctx.beginPath();
  ctx.arc(-6, -3, 2, 0, Math.PI * 2);
  ctx.arc(6, -3, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(0, -1, 3, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();

  ctx.restore();
}

function drawKawaiiPicnic(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  state: ParallaxState
): void {
  const unit = Math.max(0.65, Math.min(1.35, Math.min(w, h) / 760));

  const skyGrad = ctx.createLinearGradient(0, 0, 0, h * 0.82);
  skyGrad.addColorStop(0, '#9BE0FF');
  skyGrad.addColorStop(0.45, '#EFF9FF');
  skyGrad.addColorStop(0.75, '#DCFCE7');
  skyGrad.addColorStop(1, '#BBF7D0');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, w, h);

  drawKawaiiSun(ctx, w * 0.73, h < 700 ? h * 0.21 : h * 0.19, 36 * unit, state.time);

  const cloudCount = 5;
  const span = w + 320;
  for (let i = 0; i < cloudCount; i++) {
    const speed = 0.28 + (i % 3) * 0.12;
    const rawX = safeMod(i * (span / cloudCount) - state.scrollX * speed, span);
    const cx = rawX - 160;
    const cy = h * (0.14 + (i % 3) * 0.085) + Math.sin(state.time * 0.8 + i) * 4;
    drawCuteCloud(ctx, cx, cy, (0.72 + (i % 2) * 0.22) * unit, i % 2 === 0);
  }

  const farHillY = h * 0.72;
  const midHillY = h * 0.79;
  const floorHeight = Math.max(46, Math.round(h * 0.11));
  const floorTopY = h - floorHeight;

  drawRollingHillLayer(
    ctx, w, h, farHillY, 24 * unit, Math.max(360, w * 0.55), state.scrollX * 0.35,
    '#A7F3D0', '#6EE7B7', 'rgba(52, 211, 153, 0.45)'
  );
  drawRollingHillLayer(
    ctx, w, h, midHillY, 20 * unit, Math.max(290, w * 0.42), state.scrollX * 0.68,
    '#86EFAC', '#4ADE80', 'rgba(34, 197, 94, 0.45)'
  );

  const flowerColors = ['#F9A8D4', '#FEF08A', '#FFFFFF', '#C4B5FD'];
  const flowerSpacing = 78;
  const flowerSpan = Math.ceil(w / flowerSpacing) * flowerSpacing + flowerSpacing * 2;
  const nearHillWave = Math.max(290, w * 0.42);
  const nearOffset = state.scrollX * 0.68;
  for (let i = 0; i < Math.ceil(flowerSpan / flowerSpacing); i++) {
    const rawFx = safeMod(i * flowerSpacing - nearOffset, flowerSpan) - flowerSpacing;
    const wx = rawFx + nearOffset;
    const hillSurfaceY =
      midHillY +
      Math.sin((wx / nearHillWave) * Math.PI * 2) * (20 * unit) +
      Math.cos((wx / (nearHillWave * 0.55)) * Math.PI * 2) * (20 * unit * 0.32);
    const fy = Math.min(floorTopY - 8, hillSurfaceY + 12 + (i % 3) * 8);
    drawSmallFlower(ctx, rawFx, fy, (5.5 + (i % 2) * 1.5) * unit, flowerColors[i % flowerColors.length]);
  }

  ctx.fillStyle = '#FFF5F7';
  ctx.fillRect(0, floorTopY, w, floorHeight);

  const cell = Math.max(16, Math.round(22 * unit));
  const ginghamShift = safeMod(state.scrollX * 1.15, cell * 2);

  ctx.fillStyle = 'rgba(251, 113, 133, 0.28)';
  for (let y = floorTopY; y < h; y += cell * 2) {
    ctx.fillRect(0, y, w, cell);
  }
  ctx.fillStyle = 'rgba(251, 113, 133, 0.30)';
  for (let x = -cell * 2 - ginghamShift; x < w + cell * 2; x += cell * 2) {
    ctx.fillRect(x, floorTopY, cell, floorHeight);
  }
  ctx.fillStyle = '#FDA4AF';
  ctx.fillRect(0, floorTopY, w, 3);

  const petalTints = ['#FBCFE8', '#F9A8D4', '#FCE7F3', '#BAE6FD'];
  for (const p of state.particles) {
    const px = p.x * w;
    const py = p.y * (floorTopY - 10);
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(p.rot);
    ctx.fillStyle = petalTints[p.tintIdx];
    ctx.globalAlpha = 0.85;
    if (p.tintIdx === 3) {
      ctx.beginPath();
      ctx.arc(0, 0, 3.2 * p.size * unit, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.ellipse(0, 0, 6.5 * p.size * unit, 3.8 * p.size * unit, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawKawaiiBalloonRise(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  state: ParallaxState
): void {
  const unit = Math.max(0.65, Math.min(1.35, Math.min(w, h) / 760));

  // 1. Soft pastel gradient (baby blue top -> creamy cloud white -> fresh mint & blush bottom)
  const skyGrad = ctx.createLinearGradient(0, 0, 0, h);
  skyGrad.addColorStop(0, '#93C5FD');
  skyGrad.addColorStop(0.45, '#EFF9FF');
  skyGrad.addColorStop(0.78, '#DCFCE7');
  skyGrad.addColorStop(1, '#FCE7F3');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, w, h);

  // 2. Smiling Kawaii Sun
  drawKawaiiSun(ctx, w * 0.74, h * 0.18, 34 * unit, state.time);

  // 3. Far-layer cute clouds rising gently from bottom to top
  const vSpan = h + 280;
  for (let i = 0; i < 6; i++) {
    const speed = 0.42 + (i % 3) * 0.18;
    const cy = wrapUp(i * (vSpan / 6) - state.scrollY * speed, vSpan, 140);
    const cx = w * (0.14 + ((i * 37) % 72) / 100) + Math.sin(state.time * 0.8 + i) * 10;
    drawCuteCloud(ctx, cx, cy, (0.64 + (i % 2) * 0.22) * unit, i % 2 === 0);
  }

  // 4. Mid-layer pastel kawaii hot-air balloons rising from bottom to top
  const balloonPalettes = [
    ['#F9A8D4', '#FDF2F8'],
    ['#A7F3D0', '#FEF08A'],
    ['#C4B5FD', '#FCE7F3'],
    ['#BAE6FD', '#FDE68A'],
  ];
  const bSpan = h + 320;
  for (let i = 0; i < 4; i++) {
    const speed = 0.65 + (i % 2) * 0.25;
    const by = wrapUp(i * (bSpan / 4) - state.scrollY * speed, bSpan, 160);
    const lane = i % 2 === 0 ? 0.18 + i * 0.05 : 0.72 + (i - 1) * 0.04;
    const bx = w * lane + Math.sin(state.time * 1.1 + i * 2) * 12;
    const [c1, c2] = balloonPalettes[i];
    drawKawaiiBalloon(ctx, bx, by, (0.85 + (i % 2) * 0.2) * unit, c1, c2);
  }

  // 5. Side pink-and-white gingham picnic ribbons scrolling from bottom to top
  const ribbonW = Math.max(18, Math.round(w * 0.032));
  const cell = Math.max(12, Math.round(16 * unit));
  const period = cell * 2;
  const ginghamShift = ((state.scrollY * 1.25) % period + period) % period;
  for (const xStart of [0, w - ribbonW]) {
    ctx.fillStyle = '#FFF5F7';
    ctx.fillRect(xStart, 0, ribbonW, h);
    ctx.fillStyle = 'rgba(251, 113, 133, 0.3)';
    for (let x = xStart; x < xStart + ribbonW; x += cell * 2) {
      ctx.fillRect(x, 0, Math.min(cell, xStart + ribbonW - x), h);
    }
    ctx.fillStyle = 'rgba(251, 113, 133, 0.32)';
    for (let y = -cell * 2 - ginghamShift; y < h + cell * 2; y += cell * 2) {
      ctx.fillRect(xStart, y, ribbonW, cell);
    }
  }
  ctx.fillStyle = '#FDA4AF';
  ctx.fillRect(ribbonW, 0, 2, h);
  ctx.fillRect(w - ribbonW - 2, 0, 2, h);

  // 6. Near-layer rising sakura petals & pastel sparkles (bottom -> top)
  const petalTints = ['#FBCFE8', '#F9A8D4', '#FDE047', '#BAE6FD'];
  for (const p of state.particles) {
    const px = p.x * (w - ribbonW * 2) + ribbonW + Math.sin(state.time * 1.5 + p.phase) * 14;
    const py = p.upY * h;
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(p.rot);
    ctx.fillStyle = petalTints[p.tintIdx];
    ctx.globalAlpha = 0.85;
    if (p.tintIdx >= 2) {
      ctx.beginPath();
      ctx.arc(0, 0, 3.6 * p.size * unit, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.ellipse(0, 0, 6.5 * p.size * unit, 3.8 * p.size * unit, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function getEvolvingSkyColors(time: number): { top: string; mid: string; low: string } {
  // Smooth cycle: Clear Sky Blue -> Rose/Warm Dawn -> Golden Glow -> Clear Sky Blue (never muddy olive)
  const phase = (Math.sin(time * 0.25) + 1) * 0.5;
  if (phase < 0.5) {
    const u = phase * 2;
    return {
      top: lerpColor('#38BDF8', '#6366F1', u * 0.45),
      mid: lerpColor('#BAE6FD', '#FBCFE8', u * 0.72),
      low: lerpColor('#F0F9FF', '#FEF3C7', u * 0.8),
    };
  }
  const u = (phase - 0.5) * 2;
  return {
    top: lerpColor('#6366F1', '#F97316', u * 0.55),
    mid: lerpColor('#FBCFE8', '#FDE68A', u * 0.85),
    low: lerpColor('#FEF3C7', '#FFFBEB', u * 0.85),
  };
}

function drawDynamicSky(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  state: ParallaxState
): void {
  const unit = Math.max(0.65, Math.min(1.35, Math.min(w, h) / 760));

  const sky = getEvolvingSkyColors(state.time);

  const skyGrad = ctx.createLinearGradient(0, 0, 0, h);
  skyGrad.addColorStop(0, sky.top);
  skyGrad.addColorStop(0.5, sky.mid);
  skyGrad.addColorStop(1, sky.low);
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, w, h);

  const rainbowX = w * 0.5;
  const rainbowY = h * 0.72;
  const rainbowBaseR = Math.min(w * 0.46, h * 0.54);
  const rainbowBands = [
    'rgba(248, 113, 113, 0.34)',
    'rgba(251, 146, 60, 0.34)',
    'rgba(250, 204, 21, 0.34)',
    'rgba(74, 222, 128, 0.34)',
    'rgba(56, 189, 248, 0.34)',
    'rgba(167, 139, 250, 0.34)',
  ];
  const bandW = Math.max(6, 11 * unit);
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 0; i < rainbowBands.length; i++) {
    ctx.beginPath();
    ctx.arc(rainbowX, rainbowY, rainbowBaseR - i * bandW, Math.PI * 1.08, Math.PI * 1.92);
    ctx.strokeStyle = rainbowBands[i];
    ctx.lineWidth = bandW;
    ctx.stroke();
  }
  ctx.restore();

  const cloudCount = 6;
  const span = w + 340;
  for (let i = 0; i < cloudCount; i++) {
    const speed = 0.45 + (i % 3) * 0.24;
    const rawX = safeMod(i * (span / cloudCount) - state.scrollX * speed, span);
    const cx = rawX - 170;
    const cy = h * (0.15 + (i % 4) * 0.11);
    drawCuteCloud(ctx, cx, cy, (0.68 + (i % 3) * 0.18) * unit, false, '#FFFFFF', 'rgba(255,255,255,0.45)');
  }

  ctx.strokeStyle = 'rgba(30, 41, 59, 0.42)';
  ctx.lineWidth = 2 * unit;
  ctx.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    const bSpan = w + 200;
    const rawBx = safeMod(i * (bSpan / 4) - state.scrollX * 0.72, bSpan);
    const bx = rawBx - 100;
    const by = h * (0.24 + (i % 2) * 0.12) + Math.sin(state.time * 3 + i) * 5;
    const flap = Math.sin(state.time * 7 + i * 2) * 4 * unit;
    ctx.beginPath();
    ctx.moveTo(bx - 9 * unit, by - flap);
    ctx.quadraticCurveTo(bx - 4 * unit, by - 5 * unit, bx, by);
    ctx.quadraticCurveTo(bx + 4 * unit, by - 5 * unit, bx + 9 * unit, by - flap);
    ctx.stroke();
  }

  drawRollingHillLayer(ctx, w, h, h * 0.74, 28 * unit, Math.max(380, w * 0.6), state.scrollX * 0.45, '#6EE7B7', '#34D399');
  drawRollingHillLayer(ctx, w, h, h * 0.82, 24 * unit, Math.max(300, w * 0.46), state.scrollX * 0.9, '#34D399', '#10B981');
  drawRollingHillLayer(ctx, w, h, h * 0.9, 18 * unit, Math.max(240, w * 0.36), state.scrollX * 1.45, '#22C55E', '#15803D', 'rgba(255, 255, 255, 0.25)');
}

function drawDynamicAscent(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  state: ParallaxState
): void {
  const unit = Math.max(0.65, Math.min(1.35, Math.min(w, h) / 760));

  // 1. Evolving sky gradient (crisp blue <-> rose dawn <-> golden warmth)
  const sky = getEvolvingSkyColors(state.time + 0.4);

  const skyGrad = ctx.createLinearGradient(0, 0, 0, h);
  skyGrad.addColorStop(0, sky.top);
  skyGrad.addColorStop(0.55, sky.mid);
  skyGrad.addColorStop(1, sky.low);
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, w, h);

  // 2. Far-layer rainbow arcs drifting gently from bottom to top
  const rainbowBands = [
    'rgba(248, 113, 113, 0.30)',
    'rgba(251, 146, 60, 0.30)',
    'rgba(250, 204, 21, 0.30)',
    'rgba(74, 222, 128, 0.30)',
    'rgba(56, 189, 248, 0.30)',
    'rgba(167, 139, 250, 0.30)',
  ];
  const rSpan = h * 1.15;
  const ry = wrapUp(h * 0.72 - state.scrollY * 0.38, rSpan, 0) + h * 0.08;
  const baseR = Math.min(w * 0.44, h * 0.45);
  const bandW = Math.max(5, 9.5 * unit);
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 0; i < rainbowBands.length; i++) {
    ctx.beginPath();
    ctx.arc(w * 0.5, ry, baseR - i * bandW, Math.PI * 1.08, Math.PI * 1.92);
    ctx.strokeStyle = rainbowBands[i];
    ctx.lineWidth = bandW;
    ctx.stroke();
  }
  ctx.restore();

  // 3. Multi-speed cloud banks rising from bottom to top
  const cSpan = h + 320;
  for (let i = 0; i < 8; i++) {
    const plane = i % 3;
    const speed = plane === 0 ? 0.45 : plane === 1 ? 0.85 : 1.35;
    const cy = wrapUp(i * (cSpan / 8) - state.scrollY * speed, cSpan, 160);
    const cx = w * (0.1 + ((i * 43) % 80) / 100);
    const scale = (plane === 0 ? 0.55 : plane === 1 ? 0.78 : 1.05) * unit;
    drawCuteCloud(
      ctx,
      cx,
      cy,
      scale,
      false,
      plane === 2 ? '#FFFFFF' : 'rgba(255,255,255,0.86)',
      'rgba(255,255,255,0.4)'
    );
  }

  // 4. Soaring birds rising smoothly through the open sky
  ctx.strokeStyle = 'rgba(30, 41, 59, 0.42)';
  ctx.lineWidth = 2 * unit;
  ctx.lineCap = 'round';
  const bSpan = h + 220;
  for (let i = 0; i < 4; i++) {
    const by = wrapUp(i * (bSpan / 4) - state.scrollY * 0.95, bSpan, 110);
    const bx = w * (0.2 + i * 0.19) + Math.sin(state.time * 1.8 + i) * 16;
    const flap = Math.sin(state.time * 7 + i * 2) * 4 * unit;
    ctx.beginPath();
    ctx.moveTo(bx - 9 * unit, by - flap);
    ctx.quadraticCurveTo(bx - 4 * unit, by - 5 * unit, bx, by);
    ctx.quadraticCurveTo(bx + 4 * unit, by - 5 * unit, bx + 9 * unit, by - flap);
    ctx.stroke();
  }

  // 5. Crisp upward wind streaks emphasizing fast vertical flight
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
  ctx.lineWidth = 1.6 * unit;
  for (const p of state.particles) {
    const sx = p.x * w;
    const sy = p.upY * h;
    const len = (14 + p.size * 18) * unit;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx, sy + len);
    ctx.stroke();
  }
}

function drawStoneMasonryStrip(
  ctx: CanvasRenderingContext2D,
  w: number,
  yStart: number,
  height: number,
  scrollPx: number,
  blockW: number,
  blockH: number,
  fromTop: boolean
): void {
  ctx.save();
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(0, yStart, w, height);

  const rows = Math.ceil(height / blockH) + 1;
  for (let r = 0; r < rows; r++) {
    const stagger = (r % 2) * (blockW * 0.5);
    const shift = safeMod(scrollPx + stagger, blockW);
    const by = fromTop ? yStart + r * blockH : yStart + height - (r + 1) * blockH;

    for (let x = -blockW - shift; x < w + blockW; x += blockW) {
      const shade = ((Math.floor((x + scrollPx + stagger) / blockW) + r) & 1) === 0 ? '#1E293B' : '#26334A';
      ctx.fillStyle = shade;
      ctx.beginPath();
      ctx.roundRect(x + 1.5, by + 1.5, blockW - 3, blockH - 3, 4);
      ctx.fill();

      ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawVerticalStoneWall(
  ctx: CanvasRenderingContext2D,
  xStart: number,
  wallW: number,
  h: number,
  scrollPx: number,
  blockW: number,
  blockH: number
): void {
  ctx.save();
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(xStart, 0, wallW, h);

  const cols = Math.max(1, Math.ceil(wallW / blockW));
  for (let c = 0; c < cols; c++) {
    const stagger = (c % 2) * (blockH * 0.5);
    const shift = ((scrollPx + stagger) % blockH + blockH) % blockH;
    const bx = xStart + c * blockW;
    const bw = Math.min(blockW, xStart + wallW - bx);

    for (let y = -blockH - shift; y < h + blockH; y += blockH) {
      const shade = ((Math.floor((y + scrollPx + stagger) / blockH) + c) & 1) === 0 ? '#1E293B' : '#26334A';
      ctx.fillStyle = shade;
      ctx.beginPath();
      ctx.roundRect(bx + 1.5, y + 1.5, bw - 3, blockH - 3, 4);
      ctx.fill();
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawCavernSparkles(
  ctx: CanvasRenderingContext2D,
  xMin: number,
  xMax: number,
  yMin: number,
  yMax: number,
  unit: number,
  state: ParallaxState,
  verticalRise: boolean
): void {
  const sparkColors = ['#38BDF8', '#A78BFA', '#2DD4BF', '#FDE047'];
  const spanX = Math.max(1, xMax - xMin);
  const spanY = Math.max(1, yMax - yMin);

  for (const p of state.particles) {
    const px = xMin + p.x * spanX;
    const py = yMin + (verticalRise ? p.upY : p.y) * spanY;
    const pulse = 0.45 + 0.55 * Math.sin(state.time * 3.4 + p.phase);
    const r = 4.2 * p.size * unit * pulse;

    ctx.save();
    ctx.translate(px, py);
    ctx.fillStyle = sparkColors[p.tintIdx];
    ctx.globalAlpha = 0.35 + 0.6 * pulse;
    ctx.beginPath();
    ctx.moveTo(0, -r * 1.6);
    ctx.lineTo(r * 0.45, -r * 0.45);
    ctx.lineTo(r * 1.6, 0);
    ctx.lineTo(r * 0.45, r * 0.45);
    ctx.lineTo(0, r * 1.6);
    ctx.lineTo(-r * 0.45, r * 0.45);
    ctx.lineTo(-r * 1.6, 0);
    ctx.lineTo(-r * 0.45, -r * 0.45);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

function drawDarkCavern(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  state: ParallaxState
): void {
  const unit = Math.max(0.65, Math.min(1.35, Math.min(w, h) / 760));

  const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
  bgGrad.addColorStop(0, '#090D1F');
  bgGrad.addColorStop(0.52, '#131336');
  bgGrad.addColorStop(1, '#17153B');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, w, h);

  const mistSpan = w + 380;
  for (let i = 0; i < 4; i++) {
    const rawMx = safeMod(i * (mistSpan / 4) - state.scrollX * (0.22 + i * 0.06), mistSpan);
    const mx = rawMx - 190;
    const my = h * (0.34 + (i % 2) * 0.24);
    const mistGrad = ctx.createRadialGradient(mx, my, 12, mx, my, 155 * unit);
    mistGrad.addColorStop(0, i % 2 === 0 ? 'rgba(56, 189, 248, 0.10)' : 'rgba(139, 92, 246, 0.10)');
    mistGrad.addColorStop(1, 'rgba(15, 23, 42, 0)');
    ctx.fillStyle = mistGrad;
    ctx.beginPath();
    ctx.arc(mx, my, 155 * unit, 0, Math.PI * 2);
    ctx.fill();
  }

  drawRollingHillLayer(ctx, w, h, h * 0.78, 30 * unit, Math.max(320, w * 0.5), state.scrollX * 0.42, '#1E1B4B', '#0F172A');

  const ceilH = Math.max(34, Math.round(h * 0.065));
  const floorH = Math.max(48, Math.round(h * 0.105));
  const floorY = h - floorH;
  const blockW = Math.round(44 * unit);
  const blockH = Math.round(22 * unit);

  drawStoneMasonryStrip(ctx, w, 0, ceilH, state.scrollX * 0.9, blockW, blockH, true);
  drawStoneMasonryStrip(ctx, w, floorY, floorH, state.scrollX * 1.15, blockW, blockH, false);

  const stripeW = Math.round(18 * unit);
  const stripeH = Math.max(6, Math.round(8 * unit));
  const stripeShift = safeMod(state.scrollX * 1.15, stripeW * 2);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, floorY, w, stripeH);
  ctx.clip();
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(0, floorY, w, stripeH);
  ctx.fillStyle = 'rgba(250, 204, 21, 0.78)';
  for (let x = -stripeW * 2 - stripeShift; x < w + stripeW * 2; x += stripeW * 2) {
    ctx.beginPath();
    ctx.moveTo(x, floorY + stripeH);
    ctx.lineTo(x + stripeW * 0.5, floorY);
    ctx.lineTo(x + stripeW * 1.4, floorY);
    ctx.lineTo(x + stripeW * 0.9, floorY + stripeH);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  const stalStep = Math.round(86 * unit);
  const stalSpan = Math.ceil(w / stalStep) * stalStep + stalStep * 2;
  const stalShift = safeMod(state.scrollX * 0.9, stalSpan);
  for (let i = 0; i < Math.ceil(stalSpan / stalStep); i++) {
    const sx = safeMod(i * stalStep - stalShift + stalSpan, stalSpan) - stalStep;
    const sw = (16 + (i % 3) * 6) * unit;
    const sh = (30 + (i % 4) * 14) * unit;

    ctx.fillStyle = i % 2 === 0 ? '#1E293B' : '#283548';
    ctx.beginPath();
    ctx.moveTo(sx - sw, ceilH - 2);
    ctx.lineTo(sx + sw, ceilH - 2);
    ctx.lineTo(sx + ((i % 3) - 1) * 3, ceilH + sh);
    ctx.closePath();
    ctx.fill();

    if (i % 2 === 0) {
      ctx.fillStyle = '#16A34A';
      ctx.beginPath();
      ctx.arc(sx - sw * 0.4, ceilH + 1, 7 * unit, 0, Math.PI);
      ctx.arc(sx + sw * 0.25, ceilH + 1, 5.5 * unit, 0, Math.PI);
      ctx.fill();
    }
  }

  const stagStep = Math.round(104 * unit);
  const stagSpan = Math.ceil(w / stagStep) * stagStep + stagStep * 2;
  const stagShift = safeMod(state.scrollX * 1.15, stagSpan);
  for (let i = 0; i < Math.ceil(stagSpan / stagStep); i++) {
    const sx = safeMod(i * stagStep - stagShift + stagSpan, stagSpan) - stagStep;
    const sw = (15 + (i % 3) * 5) * unit;
    const sh = (24 + (i % 3) * 14) * unit;

    ctx.fillStyle = i % 2 === 0 ? '#1E293B' : '#334155';
    ctx.beginPath();
    ctx.moveTo(sx - sw, floorY + 1);
    ctx.lineTo(sx + sw, floorY + 1);
    ctx.lineTo(sx, floorY - sh);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#22C55E';
    ctx.beginPath();
    ctx.arc(sx - sw * 0.45, floorY, 6 * unit, Math.PI, Math.PI * 2);
    ctx.arc(sx + sw * 0.35, floorY, 5 * unit, Math.PI, Math.PI * 2);
    ctx.fill();

    if (i % 2 === 1) {
      ctx.fillStyle = i % 4 === 1 ? '#38BDF8' : '#A78BFA';
      ctx.beginPath();
      ctx.moveTo(sx + sw * 0.45, floorY);
      ctx.lineTo(sx + sw * 0.72, floorY - 17 * unit);
      ctx.lineTo(sx + sw * 1.0, floorY);
      ctx.closePath();
      ctx.fill();
    }
  }

  drawCavernSparkles(ctx, 0, w, ceilH + 14, floorY - 14, unit, state, false);
}

function drawDarkCavernAscent(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  state: ParallaxState
): void {
  const unit = Math.max(0.65, Math.min(1.35, Math.min(w, h) / 760));

  // 1. Deep slate-indigo shaft backdrop
  const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
  bgGrad.addColorStop(0, '#090D1F');
  bgGrad.addColorStop(0.5, '#131336');
  bgGrad.addColorStop(1, '#17153B');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, w, h);

  // 2. Far-layer background cavern cross-beams & shadow mist rising from bottom to top
  const mistSpan = h + 320;
  for (let i = 0; i < 4; i++) {
    const my = wrapUp(i * (mistSpan / 4) - state.scrollY * (0.28 + i * 0.05), mistSpan, 160);
    const mx = w * (0.28 + (i % 2) * 0.44);
    const mistGrad = ctx.createRadialGradient(mx, my, 12, mx, my, 160 * unit);
    mistGrad.addColorStop(0, i % 2 === 0 ? 'rgba(56, 189, 248, 0.11)' : 'rgba(139, 92, 246, 0.11)');
    mistGrad.addColorStop(1, 'rgba(15, 23, 42, 0)');
    ctx.fillStyle = mistGrad;
    ctx.beginPath();
    ctx.arc(mx, my, 160 * unit, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle silhouette rock ribs drifting upward behind the puppet
  const ribSpan = h + 280;
  for (let i = 0; i < 4; i++) {
    const ry = wrapUp(i * (ribSpan / 4) - state.scrollY * 0.45, ribSpan, 140);
    ctx.fillStyle = 'rgba(30, 27, 75, 0.55)';
    ctx.fillRect(0, ry, w, Math.round(18 * unit));
  }

  // 3. Left & right tiered stone masonry cavern walls scrolling bottom -> top
  const wallW = Math.max(26, Math.round(w * 0.065));
  const blockW = Math.max(22, Math.round(wallW * 0.52));
  const blockH = Math.round(28 * unit);

  drawVerticalStoneWall(ctx, 0, wallW, h, state.scrollY * 1.1, blockW, blockH);
  drawVerticalStoneWall(ctx, w - wallW, wallW, h, state.scrollY * 1.1, blockW, blockH);

  // 4. Industrial-hazard vertical chevron rails along the inner wall edges (bottom -> top)
  const railW = Math.max(6, Math.round(8 * unit));
  const stripeH = Math.round(18 * unit);
  const stripePeriod = stripeH * 2;
  const stripeShift = ((state.scrollY * 1.15) % stripePeriod + stripePeriod) % stripePeriod;
  for (const rx of [wallW, w - wallW - railW]) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(rx, 0, railW, h);
    ctx.clip();
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(rx, 0, railW, h);
    ctx.fillStyle = 'rgba(250, 204, 21, 0.78)';
    for (let y = -stripeH * 2 - stripeShift; y < h + stripeH * 2; y += stripeH * 2) {
      ctx.beginPath();
      ctx.moveTo(rx, y + stripeH);
      ctx.lineTo(rx + railW, y + stripeH * 0.35);
      ctx.lineTo(rx + railW, y + stripeH * 1.25);
      ctx.lineTo(rx, y + stripeH * 1.9);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // 5. Protruding wall stalactite-rock teeth, moss tufts & glowing crystals scrolling bottom -> top
  const toothStep = Math.round(96 * unit);
  const toothSpan = Math.ceil(h / toothStep) * toothStep + toothStep * 2;
  const toothShift = ((state.scrollY * 1.1) % toothSpan + toothSpan) % toothSpan;

  for (let i = 0; i < Math.ceil(toothSpan / toothStep); i++) {
    const ty = ((i * toothStep - toothShift + toothSpan) % toothSpan) - toothStep;
    const baseH = (16 + (i % 3) * 5) * unit;
    const reach = (20 + (i % 4) * 9) * unit;

    // Left wall rock tooth + moss + crystal
    ctx.fillStyle = i % 2 === 0 ? '#1E293B' : '#334155';
    ctx.beginPath();
    ctx.moveTo(wallW + railW - 1, ty - baseH);
    ctx.lineTo(wallW + railW - 1, ty + baseH);
    ctx.lineTo(wallW + railW + reach, ty);
    ctx.closePath();
    ctx.fill();

    // Right wall rock tooth
    ctx.beginPath();
    ctx.moveTo(w - wallW - railW + 1, ty - baseH + 14 * unit);
    ctx.lineTo(w - wallW - railW + 1, ty + baseH + 14 * unit);
    ctx.lineTo(w - wallW - railW - reach, ty + 14 * unit);
    ctx.closePath();
    ctx.fill();

    if (i % 2 === 0) {
      ctx.fillStyle = '#22C55E';
      ctx.beginPath();
      ctx.arc(wallW + railW + 1, ty - baseH * 0.45, 5.5 * unit, -Math.PI * 0.5, Math.PI * 0.5);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(w - wallW - railW - 1, ty + baseH * 0.45, 5.5 * unit, Math.PI * 0.5, Math.PI * 1.5);
      ctx.fill();
    } else {
      ctx.fillStyle = i % 4 === 1 ? '#38BDF8' : '#A78BFA';
      ctx.beginPath();
      ctx.moveTo(wallW + railW, ty + baseH * 0.4);
      ctx.lineTo(wallW + railW + 16 * unit, ty + baseH * 0.65);
      ctx.lineTo(wallW + railW, ty + baseH * 0.9);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(w - wallW - railW, ty - baseH * 0.1);
      ctx.lineTo(w - wallW - railW - 16 * unit, ty + baseH * 0.15);
      ctx.lineTo(w - wallW - railW, ty + baseH * 0.4);
      ctx.closePath();
      ctx.fill();
    }
  }

  // 6. Glowing crystal sparkles rising smoothly from bottom to top
  drawCavernSparkles(ctx, wallW + railW + 16, w - wallW - railW - 16, 12, h - 12, unit, state, true);
}

export function drawParallaxBackground(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  preset: ParallaxBgId,
  state: ParallaxState
): void {
  if (width <= 0 || height <= 0) return;
  switch (preset) {
    case 'kawaiiPicnic':
      drawKawaiiPicnic(ctx, width, height, state);
      break;
    case 'dynamicSky':
      drawDynamicSky(ctx, width, height, state);
      break;
    case 'darkCavern':
      drawDarkCavern(ctx, width, height, state);
      break;
    case 'kawaiiBalloonRise':
      drawKawaiiBalloonRise(ctx, width, height, state);
      break;
    case 'dynamicAscent':
      drawDynamicAscent(ctx, width, height, state);
      break;
    case 'darkCavernAscent':
      drawDarkCavernAscent(ctx, width, height, state);
      break;
  }
}
