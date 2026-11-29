import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DEFAULT_BACKGROUND,
  getBackgroundCss,
  isBackgroundDark,
  isBackgroundRegionDark,
  isHorizontalParallaxPreset,
  isVerticalParallaxPreset,
  PARALLAX_BG_PRESETS,
} from './backgroundConfig.ts';
import { getParallaxTrackName } from './parallaxAudio.ts';
import { createParallaxState, stepParallaxState } from './parallaxRenderer.ts';

test('PARALLAX_BG_PRESETS includes all 6 horizontal and vertical parallax scenes with unique tracks', () => {
  const ids = PARALLAX_BG_PRESETS.map((item) => item.id);
  assert.deepEqual(ids, [
    'kawaiiPicnic',
    'dynamicSky',
    'darkCavern',
    'kawaiiBalloonRise',
    'dynamicAscent',
    'darkCavernAscent',
  ]);
  assert.equal(
    PARALLAX_BG_PRESETS.filter((item) => item.direction === 'horizontal').length,
    3
  );
  assert.equal(
    PARALLAX_BG_PRESETS.filter((item) => item.direction === 'vertical').length,
    3
  );
  assert.equal(new Set(ids.map((id) => getParallaxTrackName(id))).size, 6);
});

test('isBackgroundDark identifies darkCavern and darkCavernAscent as dark and pastel/sky themes as light', () => {
  for (const item of PARALLAX_BG_PRESETS) {
    assert.equal(
      isBackgroundDark({
        ...DEFAULT_BACKGROUND,
        mode: 'parallax',
        parallaxPreset: item.id,
      }),
      item.isDark
    );
  }
});

test('isBackgroundRegionDark checks topLeft vs bottom independently for contrasting gradients', () => {
  const darkTopLightBottom = {
    ...DEFAULT_BACKGROUND,
    mode: 'gradient' as const,
    gradientFrom: '#0F172A',
    gradientTo: '#FFFFFF',
    gradientDirection: 'vertical' as const,
  };
  assert.equal(isBackgroundRegionDark(darkTopLightBottom, 'topLeft'), true);
  assert.equal(isBackgroundRegionDark(darkTopLightBottom, 'bottom'), false);
});

test('getBackgroundCss returns non-empty gradient fallback for parallax mode', () => {
  for (const preset of PARALLAX_BG_PRESETS) {
    const css = getBackgroundCss({
      ...DEFAULT_BACKGROUND,
      mode: 'parallax',
      parallaxPreset: preset.id,
    });
    assert.ok(css.includes('linear-gradient'));
  }
});

test('stepParallaxState advances scrollX/scrollY and keeps horizontal & upward particles within bounds', () => {
  const state = createParallaxState();
  for (let i = 0; i < 600; i++) {
    stepParallaxState(state, 1 / 60, 'up', 'left');
  }
  assert.ok(Number.isFinite(state.time) && state.time > 9);
  assert.ok(Number.isFinite(state.scrollX) && state.scrollX > 400);
  assert.ok(Number.isFinite(state.scrollY) && state.scrollY > 400);
  for (const p of state.particles) {
    assert.ok(Number.isFinite(p.x) && p.x >= -0.06 && p.x <= 1.06);
    assert.ok(Number.isFinite(p.y) && p.y >= 0.05 && p.y <= 0.85);
    assert.ok(Number.isFinite(p.upY) && p.upY >= -0.06 && p.upY <= 1.06);
    assert.ok(Number.isFinite(p.rot));
  }
});

test('isVerticalParallaxPreset and isHorizontalParallaxPreset correctly identify vertical vs horizontal scenes', () => {
  assert.equal(isVerticalParallaxPreset('kawaiiBalloonRise'), true);
  assert.equal(isHorizontalParallaxPreset('kawaiiPicnic'), true);
  assert.equal(DEFAULT_BACKGROUND.verticalDirection, 'up');
  assert.equal(DEFAULT_BACKGROUND.horizontalDirection, 'left');
});

test('stepParallaxState supports right horizontal direction by reversing horizontal motion', () => {
  const state = createParallaxState();
  for (let i = 0; i < 600; i++) {
    stepParallaxState(state, 1 / 60, 'up', 'right');
  }
  assert.ok(Number.isFinite(state.time) && state.time > 9);
  // When horizontalDirection is 'right', scrollX decreases negatively
  assert.ok(Number.isFinite(state.scrollX) && state.scrollX < -400);
  for (const p of state.particles) {
    assert.ok(Number.isFinite(p.x) && p.x >= -0.06 && p.x <= 1.06);
    assert.ok(Number.isFinite(p.y) && p.y >= 0.05 && p.y <= 0.85);
  }
});

