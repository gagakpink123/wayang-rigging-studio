import type { ParallaxBgId } from '../stage/backgroundConfig';
import {
  getParallaxTrackName,
  synthesizeParallaxTrackBuffer,
  type ParallaxTrackName,
} from '../stage/parallaxAudio';

export type BgmTheme = 'ceria' | 'klasik' | 'modern';

export type SoundEffectName =
  | 'paper-swing'
  | 'rivet-click'
  | 'stage-land'
  | 'jump-whoosh'
  | 'wave-flutter'
  | 'kick-hit'
  | 'punch-snap'
  | 'flip-spin'
  | 'footstep-walk'
  | 'boing-sfx'
  | 'hero-groove'
  | 'duck-boing'
  | 'robot-funk'
  | 'bgm-ceria'
  | 'bgm-klasik'
  | 'bgm-modern'
  | 'tiktok-pargoy'
  | 'tiktok-slickback'
  | 'tiktok-jedagjedug'
  | 'clap-sfx'
  | 'dangdut-koplo'
  | 'dangdut-ngebor'
  | 'dangdut-gergaji'
  | 'dangdut-cendol'
  | 'dangdut-breakbeat'
  | 'edm-salto'
  | 'edm-shuffle'
  | 'edm-india';

export type LoopSoundName =
  | 'hero-groove'
  | 'footstep-walk'
  | 'duck-boing'
  | 'robot-funk'
  | 'bgm-ceria'
  | 'bgm-klasik'
  | 'bgm-modern'
  | 'tiktok-pargoy'
  | 'tiktok-slickback'
  | 'tiktok-jedagjedug'
  | 'dangdut-koplo'
  | 'dangdut-ngebor'
  | 'dangdut-gergaji'
  | 'dangdut-cendol'
  | 'dangdut-breakbeat'
  | 'edm-salto'
  | 'edm-shuffle'
  | 'edm-india';

const SOUND_PATHS: Record<SoundEffectName, string> = {
  'paper-swing': '/assets/audio/paper-swing.mp3',
  'rivet-click': '/assets/audio/rivet-click.mp3',
  'stage-land': '/assets/audio/stage-land.mp3',
  'jump-whoosh': '/assets/audio/jump-whoosh.mp3',
  'wave-flutter': '/assets/audio/wave-flutter.mp3',
  'kick-hit': '/assets/audio/kick-hit.mp3',
  'punch-snap': '/assets/audio/punch-snap.mp3',
  'flip-spin': '/assets/audio/flip-spin.mp3',
  'footstep-walk': '/assets/audio/footstep-walk.mp3',
  'boing-sfx': '/assets/audio/boing-sfx.mp3',
  'hero-groove': '/assets/audio/hero-groove.mp3',
  'duck-boing': '/assets/audio/duck-boing.mp3',
  'robot-funk': '/assets/audio/robot-funk.mp3',
  'bgm-ceria': '/assets/audio/bgm-ceria.mp3',
  'bgm-klasik': '/assets/audio/bgm-klasik.mp3',
  'bgm-modern': '/assets/audio/bgm-modern.mp3',
  'tiktok-pargoy': '/assets/audio/tiktok-pargoy.mp3',
  'tiktok-slickback': '/assets/audio/tiktok-slickback.mp3',
  'tiktok-jedagjedug': '/assets/audio/tiktok-jedagjedug.mp3',
  'clap-sfx': '/assets/audio/clap-sfx.mp3',
  'dangdut-koplo': '/assets/audio/dangdut-koplo.mp3',
  'dangdut-ngebor': '/assets/audio/dangdut-ngebor.mp3',
  'dangdut-gergaji': '/assets/audio/dangdut-gergaji.mp3',
  'dangdut-cendol': '/assets/audio/dangdut-cendol.mp3',
  'dangdut-breakbeat': '/assets/audio/dangdut-breakbeat.mp3',
  'edm-salto': '/assets/audio/edm-salto.mp3',
  'edm-shuffle': '/assets/audio/edm-shuffle.mp3',
  'edm-india': '/assets/audio/edm-india.mp3',
};

type ResolvedLoopName = LoopSoundName | ParallaxTrackName;

interface DesiredLoop {
  name: LoopSoundName | 'theme';
  rate: number;
  volume: number;
  isBgm: boolean;
}

class PuppetSoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private streamDest: MediaStreamAudioDestinationNode | null = null;
  private buffers = new Map<SoundEffectName, AudioBuffer>();
  private parallaxBuffers = new Map<ParallaxTrackName, AudioBuffer>();
  private loadingPromise: Promise<void> | null = null;
  private muted = false;
  private bgmEnabled = true;
  private bgmTheme: BgmTheme = 'ceria';
  private parallaxBgm: ParallaxBgId | null = null;
  private lastPlayedAt: Partial<Record<SoundEffectName, number>> = {};
  private loopSource: AudioBufferSourceNode | null = null;
  private activeLoopName: ResolvedLoopName | null = null;
  private presetLoop: DesiredLoop | null = null;
  private activeOneShots = new Set<AudioBufferSourceNode>();

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 1.0, this.ctx.currentTime, 0.02);
    }
    this.syncActiveLoop();
  }

  public setBgmEnabled(enabled: boolean): void {
    this.bgmEnabled = enabled;
    this.syncActiveLoop();
  }

  public setBgmTheme(theme: BgmTheme): void {
    this.bgmTheme = theme;
    this.syncActiveLoop();
  }

  public setParallaxBgm(preset: ParallaxBgId | null): void {
    if (this.parallaxBgm === preset) return;
    this.parallaxBgm = preset;
    this.syncActiveLoop();
  }

  private getThemeTrackName(): ResolvedLoopName {
    if (this.parallaxBgm) {
      return getParallaxTrackName(this.parallaxBgm);
    }
    return `bgm-${this.bgmTheme}`;
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.channelCount = 2;
      this.masterGain.channelCountMode = 'explicit';
      this.masterGain.gain.value = this.muted ? 0 : 1.0;

      // Soft limiter stereo menjaga suara bertenaga tanpa distorsi saat SFX & musik bersamaan
      const compressor = this.ctx.createDynamicsCompressor();
      compressor.threshold.value = -6;
      compressor.knee.value = 10;
      compressor.ratio.value = 4;
      compressor.attack.value = 0.003;
      compressor.release.value = 0.12;
      this.masterGain.connect(compressor);
      compressor.connect(this.ctx.destination);

      if (typeof this.ctx.createMediaStreamDestination === 'function') {
        this.streamDest = this.ctx.createMediaStreamDestination();
        this.streamDest.channelCount = 2;
        this.streamDest.channelCountMode = 'explicit';
        compressor.connect(this.streamDest);

        // Keepalive hening menjaga clock stream audio stereo tetap aktif & sinkron dari t=0 saat merekam
        if (typeof this.ctx.createConstantSource === 'function') {
          const keepAlive = this.ctx.createConstantSource();
          keepAlive.channelCount = 2;
          keepAlive.offset.value = 0;
          keepAlive.connect(this.streamDest);
          keepAlive.start();
        }
      }
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public async preloadAll(): Promise<void> {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (this.loadingPromise) return this.loadingPromise;

    this.loadingPromise = Promise.all(
      (Object.keys(SOUND_PATHS) as SoundEffectName[]).map(async (name) => {
        try {
          const resp = await fetch(SOUND_PATHS[name]);
          if (!resp.ok) return;
          const arr = await resp.arrayBuffer();
          const decoded = await ctx.decodeAudioData(arr);
          this.buffers.set(name, decoded);
        } catch {
          // Abaikan sebelum interaksi user
        }
      })
    ).then(() => undefined);

    return this.loadingPromise;
  }

  public unlockAndPreload(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    void this.preloadAll().then(() => {
      this.syncActiveLoop();
    });
  }

  public async prepareRecordingAudioStream(): Promise<MediaStream | null> {
    const ctx = this.ensureContext();
    if (!ctx) return null;
    if (ctx.state === 'suspended') {
      try {
        await ctx.resume();
      } catch {
        // Tetap lanjutkan jika browser membatasi resume
      }
    }
    return this.streamDest ? this.streamDest.stream : null;
  }

  public play(
    name: SoundEffectName,
    options: { volume?: number; playbackRate?: number; cooldownMs?: number } = {}
  ): void {
    if (this.muted) return;
    const now = performance.now();
    const cooldown = options.cooldownMs ?? 90;
    const prev = this.lastPlayedAt[name] ?? 0;
    if (now - prev < cooldown) return;
    this.lastPlayedAt[name] = now;

    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const buffer = this.buffers.get(name);
    if (!buffer) {
      void this.preloadAll();
      return;
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.playbackRate.value = options.playbackRate ?? 1.0;

    const gain = ctx.createGain();
    gain.gain.value = Math.min(1.0, (options.volume ?? 0.72) * 1.25);

    src.connect(gain);
    gain.connect(this.masterGain);
    this.activeOneShots.add(src);
    src.onended = () => {
      this.activeOneShots.delete(src);
      try {
        src.disconnect();
        gain.disconnect();
      } catch {
        // Already disconnected
      }
    };
    src.start(0);
  }

  private stopActiveLoopNode(): void {
    if (this.loopSource) {
      try {
        this.loopSource.stop();
        this.loopSource.disconnect();
      } catch {
        // Already stopped
      }
      this.loopSource = null;
      this.activeLoopName = null;
    }
  }

  private getResolvedTarget(): { name: ResolvedLoopName; rate: number; volume: number } | null {
    if (this.muted) return null;
    if (this.presetLoop) {
      if (!this.presetLoop.isBgm) {
        return {
          name: this.presetLoop.name === 'theme' ? this.getThemeTrackName() : this.presetLoop.name,
          rate: this.presetLoop.rate,
          volume: Math.min(1.0, this.presetLoop.volume * 1.45),
        };
      }
      if (!this.bgmEnabled) return null;
      return {
        name: this.presetLoop.name === 'theme' ? this.getThemeTrackName() : this.presetLoop.name,
        rate: this.presetLoop.rate,
        volume: Math.min(1.0, this.presetLoop.volume * 1.55),
      };
    }
    return this.bgmEnabled
      ? { name: this.getThemeTrackName(), rate: 1.0, volume: 0.65 }
      : null;
  }

  private resolveLoopBuffer(ctx: AudioContext, name: ResolvedLoopName): AudioBuffer | undefined {
    if (name.startsWith('parallax-')) {
      const pName = name as ParallaxTrackName;
      let buf = this.parallaxBuffers.get(pName);
      if (!buf) {
        buf = synthesizeParallaxTrackBuffer(ctx, pName);
        this.parallaxBuffers.set(pName, buf);
      }
      return buf;
    }
    return this.buffers.get(name as SoundEffectName);
  }

  private syncActiveLoop(): void {
    const target = this.getResolvedTarget();
    if (!target) {
      this.stopActiveLoopNode();
      return;
    }

    if (this.loopSource && this.activeLoopName === target.name) {
      this.loopSource.playbackRate.value = target.rate;
      return;
    }

    this.stopActiveLoopNode();
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const buffer = this.resolveLoopBuffer(ctx, target.name);
    if (!buffer) {
      void this.preloadAll().then(() => {
        const latest = this.getResolvedTarget();
        if (latest && latest.name === target.name && !this.loopSource) {
          this.syncActiveLoop();
        }
      });
      return;
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    src.playbackRate.value = target.rate;

    const gain = ctx.createGain();
    gain.gain.value = target.volume;

    src.connect(gain);
    gain.connect(this.masterGain);
    src.start(0);
    this.loopSource = src;
    this.activeLoopName = target.name;
  }

  public startLoop(
    name: LoopSoundName | 'theme',
    playbackRate = 1.0,
    volume = 0.44,
    isBgm = true
  ): void {
    this.presetLoop = { name, rate: playbackRate, volume, isBgm };
    this.syncActiveLoop();
  }

  public stopLoop(): void {
    this.presetLoop = null;
    this.syncActiveLoop();
  }

  public stopAll(): void {
    this.presetLoop = null;
    this.bgmEnabled = false;
    this.stopActiveLoopNode();
    for (const src of this.activeOneShots) {
      try {
        src.onended = null;
        src.stop();
        src.disconnect();
      } catch {
        // Already stopped
      }
    }
    this.activeOneShots.clear();
  }
}

export const puppetSound = new PuppetSoundEngine();
