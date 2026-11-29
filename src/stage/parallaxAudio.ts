import type { ParallaxBgId } from './backgroundConfig';

export type ParallaxTrackName =
  | 'parallax-kawaii'
  | 'parallax-sky'
  | 'parallax-cavern'
  | 'parallax-kawaii-up'
  | 'parallax-sky-up'
  | 'parallax-cavern-up';

export function getParallaxTrackName(preset: ParallaxBgId): ParallaxTrackName {
  switch (preset) {
    case 'kawaiiPicnic':
      return 'parallax-kawaii';
    case 'dynamicSky':
      return 'parallax-sky';
    case 'darkCavern':
      return 'parallax-cavern';
    case 'kawaiiBalloonRise':
      return 'parallax-kawaii-up';
    case 'dynamicAscent':
      return 'parallax-sky-up';
    case 'darkCavernAscent':
      return 'parallax-cavern-up';
  }
}

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

function addNote(
  left: Float32Array,
  right: Float32Array,
  sampleRate: number,
  startSec: number,
  durSec: number,
  midi: number,
  amp: number,
  pan: number,
  voice: 'bell' | 'marimba' | 'pluck' | 'pad' | 'bass' | 'crystal' | 'clink'
): void {
  const total = left.length;
  const startIdx = Math.floor(startSec * sampleRate);
  const len = Math.floor(durSec * sampleRate);
  const freq = midiToFreq(midi);
  const gainL = amp * Math.cos(((pan + 1) * Math.PI) / 4);
  const gainR = amp * Math.sin(((pan + 1) * Math.PI) / 4);

  for (let i = 0; i < len; i++) {
    const idx = (startIdx + i) % total;
    const t = i / sampleRate;
    const u = i / len;

    let env = 1;
    let sample = 0;

    if (voice === 'bell' || voice === 'crystal') {
      const attack = Math.min(1, t / 0.008);
      const decay = Math.exp(-t * (voice === 'crystal' ? 4.2 : 6.0));
      env = attack * decay * (1 - Math.pow(u, 6));
      const mod = voice === 'crystal' ? 2.75 : 2.0;
      sample =
        Math.sin(2 * Math.PI * freq * t) * 0.72 +
        Math.sin(2 * Math.PI * freq * mod * t) * 0.28 * Math.exp(-t * 9);
    } else if (voice === 'marimba') {
      const attack = Math.min(1, t / 0.006);
      const decay = Math.exp(-t * 8.5);
      env = attack * decay;
      sample =
        Math.sin(2 * Math.PI * freq * t) * 0.8 +
        Math.sin(2 * Math.PI * freq * 4 * t) * 0.2 * Math.exp(-t * 28);
    } else if (voice === 'pluck') {
      const attack = Math.min(1, t / 0.006);
      const decay = Math.exp(-t * 5.2);
      env = attack * decay * (1 - u * 0.4);
      sample =
        Math.sin(2 * Math.PI * freq * t) * 0.65 +
        Math.sin(2 * Math.PI * freq * 2 * t) * 0.25 +
        Math.sin(2 * Math.PI * freq * 3 * t) * 0.1 * Math.exp(-t * 10);
    } else if (voice === 'pad') {
      const fadeIn = Math.min(1, t / 0.14);
      const fadeOut = Math.min(1, (durSec - t) / 0.18);
      env = fadeIn * fadeOut;
      sample =
        Math.sin(2 * Math.PI * freq * t) * 0.65 +
        Math.sin(2 * Math.PI * (freq * 1.003) * t) * 0.25 +
        Math.sin(2 * Math.PI * freq * 2 * t) * 0.1;
    } else if (voice === 'bass') {
      const attack = Math.min(1, t / 0.012);
      const decay = Math.exp(-t * 4.0) * (1 - u * 0.3);
      env = attack * decay;
      sample =
        Math.sin(2 * Math.PI * freq * t) * 0.78 +
        Math.sin(2 * Math.PI * freq * 2 * t) * 0.22 * Math.exp(-t * 10);
    } else {
      const attack = Math.min(1, t / 0.003);
      const decay = Math.exp(-t * 15);
      env = attack * decay;
      sample =
        Math.sin(2 * Math.PI * freq * t) * 0.5 +
        Math.sin(2 * Math.PI * freq * 2.41 * t) * 0.35 +
        Math.sin(2 * Math.PI * freq * 3.87 * t) * 0.15;
    }

    const v = sample * env;
    left[idx] += v * gainL;
    right[idx] += v * gainR;
  }
}

function addSoftNoisePerc(
  left: Float32Array,
  right: Float32Array,
  sampleRate: number,
  startSec: number,
  durSec: number,
  amp: number,
  tone: 'shaker' | 'kick'
): void {
  const total = left.length;
  const startIdx = Math.floor(startSec * sampleRate);
  const len = Math.floor(durSec * sampleRate);
  let seed = (startIdx * 1664525 + 1013904223) >>> 0;

  for (let i = 0; i < len; i++) {
    const idx = (startIdx + i) % total;
    const t = i / sampleRate;
    let v = 0;
    if (tone === 'shaker') {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      const white = (seed / 0xffffffff) * 2 - 1;
      const env = Math.min(1, t / 0.004) * Math.exp(-t * 36);
      v = white * env * amp;
    } else {
      const f = 52 + 88 * Math.exp(-t * 28);
      const env = Math.min(1, t / 0.004) * Math.exp(-t * 14);
      v = Math.sin(2 * Math.PI * f * t) * env * amp;
    }
    left[idx] += v;
    right[idx] += v;
  }
}

export function synthesizeParallaxTrackBuffer(
  ctx: AudioContext,
  track: ParallaxTrackName
): AudioBuffer {
  const sampleRate = ctx.sampleRate || 44100;

  if (track === 'parallax-kawaii') {
    const beat = 0.5;
    const totalSamples = Math.round(16 * beat * sampleRate);
    const buf = ctx.createBuffer(2, totalSamples, sampleRate);
    const L = buf.getChannelData(0);
    const R = buf.getChannelData(1);

    const chords = [
      [60, 64, 67],
      [55, 59, 62],
      [57, 60, 64],
      [53, 57, 60],
    ];
    const bassRoots = [48, 43, 45, 41];
    const melody: Array<[number, number, number]> = [
      [0, 0.45, 76], [0.5, 0.45, 79], [1, 0.45, 84], [1.5, 0.45, 79],
      [2, 0.45, 76], [2.5, 0.45, 74], [3, 0.8, 72],
      [4, 0.45, 74], [4.5, 0.45, 79], [5, 0.45, 83], [5.5, 0.45, 79],
      [6, 0.45, 74], [6.5, 0.45, 76], [7, 0.8, 79],
      [8, 0.45, 81], [8.5, 0.45, 84], [9, 0.45, 88], [9.5, 0.45, 84],
      [10, 0.45, 81], [10.5, 0.45, 79], [11, 0.8, 76],
      [12, 0.45, 77], [12.5, 0.45, 81], [13, 0.45, 84], [13.5, 0.45, 79],
      [14, 0.45, 76], [14.5, 0.45, 74], [15, 0.85, 72],
    ];

    for (let bar = 0; bar < 4; bar++) {
      const bStart = bar * 4;
      for (let b = 0; b < 4; b++) {
        const t = (bStart + b) * beat;
        if (b % 2 === 0) {
          addNote(L, R, sampleRate, t, 0.42, bassRoots[bar], 0.22, -0.1, 'bass');
          addSoftNoisePerc(L, R, sampleRate, t, 0.14, 0.14, 'kick');
        } else {
          for (const n of chords[bar]) {
            addNote(L, R, sampleRate, t, 0.3, n, 0.085, 0.2, 'marimba');
          }
          addSoftNoisePerc(L, R, sampleRate, t, 0.07, 0.055, 'shaker');
        }
        addSoftNoisePerc(L, R, sampleRate, t + beat * 0.5, 0.05, 0.035, 'shaker');
      }
    }

    for (const [step, dur, midi] of melody) {
      addNote(L, R, sampleRate, step * beat, dur * beat, midi, 0.17, -0.15, 'bell');
    }

    return buf;
  }

  if (track === 'parallax-kawaii-up') {
    // 116 BPM buoyant kawaii rising balloon waltz-feel (12 beats = 4 bars of 3/4)
    const beat = 60 / 116;
    const totalSamples = Math.round(12 * beat * sampleRate);
    const buf = ctx.createBuffer(2, totalSamples, sampleRate);
    const L = buf.getChannelData(0);
    const R = buf.getChannelData(1);

    const chords = [
      [65, 69, 72], // F
      [60, 64, 67], // C
      [62, 65, 69], // Dm
      [67, 71, 74], // G
    ];
    const bass = [41, 48, 50, 43];
    const risingLead: Array<[number, number, number]> = [
      [0, 0.45, 77], [0.5, 0.45, 81], [1, 0.45, 84], [1.5, 0.45, 89], [2, 0.85, 88],
      [3, 0.45, 76], [3.5, 0.45, 79], [4, 0.45, 84], [4.5, 0.45, 88], [5, 0.85, 86],
      [6, 0.45, 74], [6.5, 0.45, 77], [7, 0.45, 81], [7.5, 0.45, 86], [8, 0.85, 84],
      [9, 0.45, 79], [9.5, 0.45, 83], [10, 0.45, 86], [10.5, 0.45, 91], [11, 0.9, 89],
    ];

    for (let bar = 0; bar < 4; bar++) {
      const bStart = bar * 3;
      addNote(L, R, sampleRate, bStart * beat, 0.65 * beat, bass[bar], 0.21, 0, 'bass');
      addSoftNoisePerc(L, R, sampleRate, bStart * beat, 0.13, 0.12, 'kick');
      for (const n of chords[bar]) {
        addNote(L, R, sampleRate, (bStart + 1) * beat, 0.45 * beat, n, 0.085, -0.25, 'marimba');
        addNote(L, R, sampleRate, (bStart + 2) * beat, 0.45 * beat, n, 0.085, 0.25, 'marimba');
      }
      addSoftNoisePerc(L, R, sampleRate, (bStart + 1.5) * beat, 0.05, 0.04, 'shaker');
    }

    for (const [step, dur, midi] of risingLead) {
      addNote(L, R, sampleRate, step * beat, dur * beat, midi, 0.165, 0.1, 'bell');
    }

    return buf;
  }

  if (track === 'parallax-sky') {
    const beat = 60 / 124;
    const totalSamples = Math.round(16 * beat * sampleRate);
    const buf = ctx.createBuffer(2, totalSamples, sampleRate);
    const L = buf.getChannelData(0);
    const R = buf.getChannelData(1);

    const chords = [
      [53, 57, 60, 64],
      [60, 64, 67, 71],
      [50, 53, 57, 60],
      [58, 62, 65, 69],
    ];
    const bass = [41, 36, 38, 46];
    const arpPattern = [0, 1, 2, 3, 2, 1, 2, 3];

    for (let bar = 0; bar < 4; bar++) {
      const barTime = bar * 4 * beat;
      for (const n of chords[bar]) {
        addNote(L, R, sampleRate, barTime, 3.85 * beat, n, 0.072, -0.2, 'pad');
      }
      for (let i = 0; i < 8; i++) {
        const t = barTime + i * 0.5 * beat;
        const chordNote = chords[bar][arpPattern[i]] + 12;
        addNote(L, R, sampleRate, t, 0.42 * beat, chordNote, 0.125, i % 2 === 0 ? 0.35 : -0.35, 'pluck');
        if (i % 2 === 0) {
          addNote(L, R, sampleRate, t, 0.55 * beat, bass[bar], 0.19, 0, 'bass');
        }
        if (i % 4 === 0) {
          addSoftNoisePerc(L, R, sampleRate, t, 0.16, 0.16, 'kick');
        }
        if (i % 2 === 1) {
          addSoftNoisePerc(L, R, sampleRate, t, 0.06, 0.045, 'shaker');
        }
      }
    }

    const lead: Array<[number, number, number]> = [
      [0, 1.4, 81], [1.5, 0.9, 84], [2.5, 1.3, 86],
      [4, 1.4, 84], [5.5, 0.9, 81], [6.5, 1.3, 79],
      [8, 1.4, 81], [9.5, 0.9, 86], [10.5, 1.3, 88],
      [12, 1.4, 86], [13.5, 0.9, 84], [14.5, 1.3, 81],
    ];
    for (const [step, dur, midi] of lead) {
      addNote(L, R, sampleRate, step * beat, dur * beat, midi, 0.12, 0.15, 'bell');
    }

    return buf;
  }

  if (track === 'parallax-sky-up') {
    // 128 BPM soaring upward arpeggio progression (G -> D -> Em -> C)
    const beat = 60 / 128;
    const totalSamples = Math.round(16 * beat * sampleRate);
    const buf = ctx.createBuffer(2, totalSamples, sampleRate);
    const L = buf.getChannelData(0);
    const R = buf.getChannelData(1);

    const chords = [
      [55, 59, 62, 66], // Gmaj7
      [50, 54, 57, 61], // Dmaj7
      [52, 55, 59, 62], // Em7
      [48, 52, 55, 59], // Cmaj7
    ];
    const bass = [43, 38, 40, 36];

    for (let bar = 0; bar < 4; bar++) {
      const barTime = bar * 4 * beat;
      for (const n of chords[bar]) {
        addNote(L, R, sampleRate, barTime, 3.85 * beat, n, 0.068, 0.15, 'pad');
      }
      for (let i = 0; i < 8; i++) {
        const t = barTime + i * 0.5 * beat;
        // Ascending arpeggio steps emphasize upward vertical sky ascent
        const note = chords[bar][i % 4] + 12 + (i >= 4 ? 12 : 0);
        addNote(L, R, sampleRate, t, 0.44 * beat, note, 0.12, -0.3 + (i % 4) * 0.2, 'pluck');
        if (i % 2 === 0) {
          addNote(L, R, sampleRate, t, 0.5 * beat, bass[bar], 0.18, 0, 'bass');
        }
        if (i % 4 === 0) {
          addSoftNoisePerc(L, R, sampleRate, t, 0.15, 0.16, 'kick');
        }
        if (i % 2 === 1) {
          addSoftNoisePerc(L, R, sampleRate, t, 0.055, 0.045, 'shaker');
        }
      }
    }

    const soaringLead: Array<[number, number, number]> = [
      [0, 1.2, 79], [1.5, 1.0, 83], [2.5, 1.3, 86],
      [4, 1.2, 85], [5.5, 1.0, 86], [6.5, 1.3, 90],
      [8, 1.2, 83], [9.5, 1.0, 86], [10.5, 1.3, 91],
      [12, 1.2, 88], [13.5, 1.0, 86], [14.5, 1.3, 83],
    ];
    for (const [step, dur, midi] of soaringLead) {
      addNote(L, R, sampleRate, step * beat, dur * beat, midi, 0.125, -0.15, 'bell');
    }

    return buf;
  }

  if (track === 'parallax-cavern-up') {
    // 112 BPM quirky underground elevator groove with ascending crystal chimes
    const beat = 60 / 112;
    const totalSamples = Math.round(16 * beat * sampleRate);
    const buf = ctx.createBuffer(2, totalSamples, sampleRate);
    const L = buf.getChannelData(0);
    const R = buf.getChannelData(1);

    const bassLines = [
      [36, 43, 46, 48], // Cm climb
      [39, 46, 48, 51], // Eb climb
      [41, 48, 51, 53], // Fm climb
      [43, 47, 50, 55], // G7 turnaround
    ];

    for (let bar = 0; bar < 4; bar++) {
      const barTime = bar * 4 * beat;
      addNote(L, R, sampleRate, barTime, 3.8 * beat, bassLines[bar][0] + 12, 0.08, 0, 'pad');

      for (let b = 0; b < 4; b++) {
        const t = barTime + b * beat;
        addNote(L, R, sampleRate, t, 0.55 * beat, bassLines[bar][b], 0.23, -0.12, 'bass');
        addNote(L, R, sampleRate, t + 0.5 * beat, 0.4 * beat, bassLines[bar][b] + 24, 0.12, 0.28, 'marimba');

        addSoftNoisePerc(L, R, sampleRate, t, 0.14, b % 2 === 0 ? 0.15 : 0.08, 'kick');
        if (b === 1 || b === 3) {
          addNote(L, R, sampleRate, t, 0.22 * beat, 79 + b * 2, 0.09, b === 1 ? -0.45 : 0.45, 'clink');
        }
      }
      // Ascending crystal shimmer per bar
      addNote(L, R, sampleRate, barTime + 0.25 * beat, 1.1 * beat, bassLines[bar][0] + 36, 0.11, -0.25, 'crystal');
      addNote(L, R, sampleRate, barTime + 2.25 * beat, 1.2 * beat, bassLines[bar][2] + 36, 0.12, 0.25, 'crystal');
    }

    return buf;
  }

  // parallax-cavern: 108 BPM spooky-yet-comical mystery + crystal shimmer + subtle industrial clink
  const beat = 60 / 108;
  const totalSamples = Math.round(16 * beat * sampleRate);
  const buf = ctx.createBuffer(2, totalSamples, sampleRate);
  const L = buf.getChannelData(0);
  const R = buf.getChannelData(1);

  const bassLines = [
    [38, 45, 38, 41],
    [34, 41, 34, 38],
    [31, 38, 31, 34],
    [33, 40, 37, 40],
  ];
  const crystals: Array<[number, number, number]> = [
    [0.5, 1.3, 86], [2.0, 1.1, 89], [3.5, 1.0, 88],
    [4.5, 1.3, 82], [6.0, 1.1, 86], [7.5, 1.0, 84],
    [8.5, 1.3, 86], [10.0, 1.1, 91], [11.5, 1.0, 89],
    [12.5, 1.3, 88], [14.0, 1.1, 85], [15.5, 0.9, 88],
  ];

  for (let bar = 0; bar < 4; bar++) {
    const barTime = bar * 4 * beat;
    addNote(L, R, sampleRate, barTime, 3.8 * beat, bassLines[bar][0] + 12, 0.085, 0, 'pad');

    for (let b = 0; b < 4; b++) {
      const t = barTime + b * beat;
      addNote(L, R, sampleRate, t, 0.6 * beat, bassLines[bar][b], 0.24, -0.1, 'bass');
      addNote(L, R, sampleRate, t + 0.5 * beat, 0.35 * beat, bassLines[bar][b] + 24, 0.11, 0.25, 'marimba');

      if (b === 0 || b === 2) {
        addSoftNoisePerc(L, R, sampleRate, t, 0.16, 0.16, 'kick');
      }
      if (b === 1 || b === 3) {
        addNote(L, R, sampleRate, t, 0.24 * beat, 76 + (bar % 2) * 3, 0.085, b === 1 ? -0.45 : 0.45, 'clink');
      }
    }
  }

  for (const [step, dur, midi] of crystals) {
    addNote(L, R, sampleRate, step * beat, dur * beat, midi, 0.135, 0.3, 'crystal');
    addNote(L, R, sampleRate, (step + 0.5) * beat, dur * 0.7 * beat, midi + 12, 0.045, -0.35, 'crystal');
  }

  return buf;
}
