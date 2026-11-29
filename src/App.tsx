import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ControlDock } from './components/ControlDock';
import { ParallaxBackdrop } from './components/ParallaxBackdrop';
import { PuppetScene } from './components/PuppetScene';
import { SettingsModal } from './components/SettingsModal';
import { TopBar } from './components/TopBar';
import { type AnimationPreset, type CenterPosition } from './puppet/physics';
import { DEFAULT_RIG_CONFIG } from './puppet/rigConfig';
import { puppetSound, type BgmTheme } from './puppet/soundEngine';
import {
  DEFAULT_BACKGROUND,
  getBackgroundCss,
  isBackgroundRegionDark,
  isHorizontalParallaxPreset,
  isVerticalParallaxPreset,
  type BackgroundSettings,
} from './stage/backgroundConfig';
import { detectSoftwareWebGL } from './stage/softwareWebgl';
import {
  DEFAULT_RECORDING_SETTINGS,
  startCanvasMp4Recording,
  type ActiveRecorder,
  type RecordingSettings,
} from './stage/videoRecorder';

type ThemeMode = 'light' | 'dark';

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export default function App() {
  const isSoftwareGl = useMemo(() => detectSoftwareWebGL(), []);
  const rigConfig = DEFAULT_RIG_CONFIG;

  const [themeMode, setThemeMode] = useState<ThemeMode>('light');
  const [gravityEnabled, setGravityEnabled] = useState(true);
  const [autoCenterEnabled, setAutoCenterEnabled] = useState(true);
  const [centerPosition, setCenterPosition] = useState<CenterPosition>('center');
  const [lockUpright, setLockUpright] = useState(true);
  const [targetBodyX, setTargetBodyX] = useState<number | null>(null);
  const [preset, setPreset] = useState<AnimationPreset>('none');
  const [background, setBackground] = useState<BackgroundSettings>(DEFAULT_BACKGROUND);
  const [uiVisible, setUiVisible] = useState(true);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [isLandscape, setIsLandscape] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth > window.innerHeight : true
  );
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [bgmEnabled, setBgmEnabled] = useState(true);
  const [bgmTheme, setBgmTheme] = useState<BgmTheme>('ceria');
  const [isMuted, setIsMuted] = useState(false);
  const [recordingSettings, setRecordingSettings] = useState<RecordingSettings>(
    DEFAULT_RECORDING_SETTINGS
  );
  const [isRecording, setIsRecording] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [recordNotice, setRecordNotice] = useState<string | null>(null);
  const [recordError, setRecordError] = useState<string | null>(null);
  const [resetPoseSignal, setResetPoseSignal] = useState(0);
  const [resetZoomSignal, setResetZoomSignal] = useState(0);
  const [haltMotionSignal, setHaltMotionSignal] = useState(0);
  const [activeVirtualKeys, setActiveVirtualKeys] = useState<string[]>([]);

  const canvasElRef = useRef<HTMLCanvasElement | null>(null);
  const backdropCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const recorderRef = useRef<ActiveRecorder | null>(null);

  // Deteksi orientasi landscape/portrait secara responsif
  useEffect(() => {
    const updateOrientation = () => {
      const landscape = window.innerWidth > window.innerHeight;
      setIsLandscape(landscape);
      if (!landscape) {
        setTargetBodyX(null);
      }
    };
    window.addEventListener('resize', updateOrientation);
    return () => window.removeEventListener('resize', updateOrientation);
  }, []);

  // Sinkronisasi kelas dark mode pada elemen root
  useEffect(() => {
    document.documentElement.classList.toggle('dark', themeMode === 'dark');
  }, [themeMode]);

  // Sinkronisasi status layar penuh browser
  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Pintasan keyboard 'H' untuk menyembunyikan/menampilkan seluruh UI & judul
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (e.key === 'h' || e.key === 'H') {
        setUiVisible((prev) => !prev);
        setSettingsOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Penghitung durasi rekaman video
  useEffect(() => {
    if (!isRecording) {
      setRecordSeconds(0);
      return;
    }
    const timer = window.setInterval(() => {
      setRecordSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isRecording]);

  useEffect(() => {
    if (!recordNotice) return;
    const t = window.setTimeout(() => setRecordNotice(null), 6000);
    return () => window.clearTimeout(t);
  }, [recordNotice]);

  // Sinkronisasi musik latar parallax ketika mode parallax dipilih
  useEffect(() => {
    puppetSound.setParallaxBgm(
      background.mode === 'parallax' ? background.parallaxPreset : null
    );
  }, [background.mode, background.parallaxPreset]);

  // Preload aset MP3 pada sentuhan/klik pertama
  useEffect(() => {
    const unlock = () => {
      puppetSound.unlockAndPreload();
      window.removeEventListener('pointerdown', unlock);
    };
    window.addEventListener('pointerdown', unlock, { passive: true });
    return () => window.removeEventListener('pointerdown', unlock);
  }, []);

  // Pastikan perekam video dibatalkan bersih jika komponen di-unmount
  useEffect(() => {
    return () => {
      recorderRef.current?.cancel();
      recorderRef.current = null;
    };
  }, []);

  // Lepaskan semua tombol virtual layar jika jendela kehilangan fokus
  useEffect(() => {
    const clearVirtual = () => setActiveVirtualKeys([]);
    window.addEventListener('blur', clearVirtual);
    return () => window.removeEventListener('blur', clearVirtual);
  }, []);

  const handleVirtualKeyChange = useCallback((code: string, pressed: boolean) => {
    setActiveVirtualKeys((prev) => {
      const exists = prev.includes(code);
      if (pressed && !exists) return [...prev, code];
      if (!pressed && exists) return prev.filter((item) => item !== code);
      return prev;
    });
  }, []);

  const handleToggleGravity = useCallback((enabled: boolean) => {
    puppetSound.unlockAndPreload();
    setGravityEnabled(enabled);
    setLockUpright(enabled);
    if (enabled) {
      setPreset('none');
    }
  }, []);

  const isHorizParallaxActive =
    background.mode === 'parallax' && isHorizontalParallaxPreset(background.parallaxPreset);

  const handleToggleHorizontalDirection = useCallback(() => {
    setBackground((prev) => ({
      ...prev,
      horizontalDirection: prev.horizontalDirection === 'right' ? 'left' : 'right',
    }));
  }, []);

  const handleToggleAutoCenter = useCallback(() => {
    puppetSound.unlockAndPreload();
    setAutoCenterEnabled((prev) => {
      const next = !prev;
      if (next) setTargetBodyX(null);
      return next;
    });
  }, []);

  const handleMoveLeft = useCallback(() => {
    puppetSound.unlockAndPreload();
    puppetSound.play('footstep-walk', { volume: 0.42, cooldownMs: 180 });
    setTargetBodyX((prev) => {
      const base = prev ?? rigConfig.body.baseWorldX;
      return clamp(base - 1.35, -2.7, 2.7);
    });
  }, [rigConfig.body.baseWorldX]);

  const handleMoveCenter = useCallback(() => {
    puppetSound.unlockAndPreload();
    puppetSound.play('paper-swing', { volume: 0.32, cooldownMs: 180 });
    setTargetBodyX(rigConfig.body.baseWorldX);
  }, [rigConfig.body.baseWorldX]);

  const handleMoveRight = useCallback(() => {
    puppetSound.unlockAndPreload();
    puppetSound.play('footstep-walk', { volume: 0.42, cooldownMs: 180 });
    setTargetBodyX((prev) => {
      const base = prev ?? rigConfig.body.baseWorldX;
      return clamp(base + 1.35, -2.7, 2.7);
    });
  }, [rigConfig.body.baseWorldX]);

  const handleSelectPreset = useCallback((nextPreset: AnimationPreset) => {
    puppetSound.unlockAndPreload();
    setPreset(nextPreset);
  }, []);

  const handleResetPose = useCallback(() => {
    puppetSound.unlockAndPreload();
    setPreset('none');
    setTargetBodyX(null);
    setResetPoseSignal((n) => n + 1);
  }, []);

  const handleResetZoom = useCallback(() => {
    setResetZoomSignal((n) => n + 1);
  }, []);

  const handleToggleFullscreen = useCallback(async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      setIsFullscreen((prev) => !prev);
    }
  }, []);

  const handleToggleBgm = useCallback(() => {
    puppetSound.unlockAndPreload();
    setBgmEnabled((prev) => {
      const next = !prev;
      puppetSound.setBgmEnabled(next);
      return next;
    });
  }, []);

  const handleChangeBgmTheme = useCallback((theme: BgmTheme) => {
    puppetSound.unlockAndPreload();
    setBgmTheme(theme);
    puppetSound.setBgmTheme(theme);
  }, []);

  const handleToggleMute = useCallback(() => {
    puppetSound.unlockAndPreload();
    setIsMuted((prev) => {
      const next = !prev;
      puppetSound.setMuted(next);
      return next;
    });
  }, []);

  const handleToggleRecord = useCallback(async () => {
    puppetSound.unlockAndPreload();
    setRecordError(null);
    setRecordNotice(null);

    if (isRecording && recorderRef.current) {
      const active = recorderRef.current;
      recorderRef.current = null;
      setIsRecording(false);
      setIsExporting(true);
      try {
        const result = await active.stopAndSave();
        if (result.usedFallback && result.notice) {
          setRecordNotice(result.notice);
        }
      } catch (err) {
        console.error(err);
        const msg = err instanceof Error ? err.message : 'Failed to save video.';
        setRecordError(msg);
      } finally {
        setIsExporting(false);
      }
      return;
    }

    const canvas = canvasElRef.current;
    if (!canvas) {
      setRecordError('Canvas is not ready.');
      return;
    }

    try {
      const audioStream = recordingSettings.includeAudio
        ? await puppetSound.prepareRecordingAudioStream()
        : null;
      const activeRecorder = startCanvasMp4Recording(canvas, audioStream, recordingSettings);
      recorderRef.current = activeRecorder;
      setIsRecording(true);
      if (
        recordingSettings.format === 'mp4' &&
        !activeRecorder.diagnostic.nativeMp4Supported &&
        activeRecorder.diagnostic.warningMessage
      ) {
        setRecordNotice(activeRecorder.diagnostic.warningMessage);
      }
    } catch (err) {
      console.error(err);
      const msg =
        err instanceof Error ? err.message : 'Browser does not support canvas recording.';
      setRecordError(msg);
    }
  }, [isRecording, recordingSettings]);

  const handleStopAll = useCallback(() => {
    puppetSound.stopAll();
    setBgmEnabled(false);
    setPreset('none');
    setActiveVirtualKeys([]);
    if (isRecording && recorderRef.current) {
      void handleToggleRecord();
    }
    setHaltMotionSignal((n) => n + 1);
  }, [isRecording, handleToggleRecord]);

  const handleToggleTheme = useCallback(() => {
    setThemeMode((prev) => {
      const next: ThemeMode = prev === 'light' ? 'dark' : 'light';
      setBackground((bg) => {
        if (bg.mode !== 'solid') return bg;
        const upper = bg.solidColor.toUpperCase();
        if (next === 'dark' && upper === '#FFFFFF') {
          return { ...bg, solidColor: '#0F172A' };
        }
        if (next === 'light' && upper === '#0F172A') {
          return { ...bg, solidColor: '#FFFFFF' };
        }
        return bg;
      });
      return next;
    });
  }, []);

  const activeLane: 'left' | 'center' | 'right' =
    targetBodyX !== null && targetBodyX < rigConfig.body.baseWorldX - 0.3
      ? 'left'
      : targetBodyX !== null && targetBodyX > rigConfig.body.baseWorldX + 0.3
        ? 'right'
        : 'center';

  const topLeftDark = isBackgroundRegionDark(background, 'topLeft');
  const bottomDark = isBackgroundRegionDark(background, 'bottom');

  const isVerticalParallaxActive =
    background.mode === 'parallax' && isVerticalParallaxPreset(background.parallaxPreset);

  const handleToggleVerticalDirection = useCallback(() => {
    setBackground((prev) => ({
      ...prev,
      verticalDirection: prev.verticalDirection === 'down' ? 'up' : 'down',
    }));
  }, []);

  return (
    <main
      data-theme={themeMode}
      data-landscape={isLandscape ? 'true' : 'false'}
      data-autocenter={autoCenterEnabled ? 'true' : 'false'}
      data-center-position={centerPosition}
      data-lock-upright={lockUpright ? 'true' : 'false'}
      data-bgm={bgmEnabled ? 'on' : 'off'}
      data-bgm-theme={bgmTheme}
      data-muted={isMuted ? 'true' : 'false'}
      data-recording={isRecording ? 'true' : 'false'}
      data-preset={preset}
      data-background-mode={background.mode}
      data-parallax-preset={background.mode === 'parallax' ? background.parallaxPreset : 'none'}
      data-vertical-direction={background.verticalDirection || 'up'}
      data-ui-visible={uiVisible ? 'true' : 'false'}
      className="relative h-dvh w-screen overflow-hidden"
      style={{ background: getBackgroundCss(background) }}
    >
      {/* Animated Parallax Stage Backdrop (z-[1], behind title window z-[5] and puppet WebGL z-10) */}
      <ParallaxBackdrop
        background={background}
        isSoftwareGl={isSoftwareGl}
        onCanvasChange={(canvas) => {
          backdropCanvasRef.current = canvas;
        }}
      />

      {/* 3D Paper Puppet Scene (Canvas at z-10 with transparent background so z-[5] title window shows behind puppet) */}
      <div className="absolute inset-0 z-10 h-full w-full">
        <PuppetScene
          rigConfig={rigConfig}
          gravityEnabled={gravityEnabled}
          autoCenterEnabled={autoCenterEnabled}
          centerPosition={centerPosition}
          lockUpright={lockUpright}
          targetBodyX={targetBodyX}
          preset={preset}
          background={background}
          resetPoseSignal={resetPoseSignal}
          resetZoomSignal={resetZoomSignal}
          haltMotionSignal={haltMotionSignal}
          isRecording={isRecording}
          recordFps={recordingSettings.fps}
          isSoftwareGl={isSoftwareGl}
          activeVirtualKeys={activeVirtualKeys}
          backdropCanvasRef={backdropCanvasRef}
          onStopPreset={() => setPreset('none')}
          onClearTargetBodyX={() => setTargetBodyX(null)}
          onCanvasReady={(canvas) => {
            canvasElRef.current = canvas;
          }}
        />
      </div>

      {/* Top-Left Title Card & Top-Right Action Bar */}
      <TopBar
        uiVisible={uiVisible}
        darkStage={topLeftDark}
        themeMode={themeMode}
        isFullscreen={isFullscreen}
        bgmEnabled={bgmEnabled}
        isMuted={isMuted}
        isRecording={isRecording}
        isExporting={isExporting}
        recordSeconds={recordSeconds}
        recordFormat={recordingSettings.format}
        settingsOpen={settingsOpen}
        recordNotice={recordNotice}
        recordError={recordError}
        hasActiveActivity={
          preset !== 'none' || activeVirtualKeys.length > 0 || isRecording
        }
        isVerticalParallaxActive={isVerticalParallaxActive}
        verticalDirection={background.verticalDirection || 'up'}
        onToggleVerticalDirection={handleToggleVerticalDirection}
        isHorizParallaxActive={isHorizParallaxActive}
        horizontalDirection={background.horizontalDirection || 'left'}
        onToggleHorizontalDirection={handleToggleHorizontalDirection}
        onShowUi={() => setUiVisible(true)}
        onHideUi={() => {
          setUiVisible(false);
          setSettingsOpen(false);
        }}
        onStopAll={handleStopAll}
        onToggleBgm={handleToggleBgm}
        onToggleMute={handleToggleMute}
        onToggleRecord={handleToggleRecord}
        onToggleTheme={handleToggleTheme}
        onToggleFullscreen={handleToggleFullscreen}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      {/* Floating Settings Window */}
      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        gravityEnabled={gravityEnabled}
        onToggleGravity={handleToggleGravity}
        autoCenterEnabled={autoCenterEnabled}
        onToggleAutoCenter={handleToggleAutoCenter}
        centerPosition={centerPosition}
        onChangeCenterPosition={setCenterPosition}
        lockUpright={lockUpright}
        onChangeLockUpright={setLockUpright}
        onResetPose={handleResetPose}
        onResetZoom={handleResetZoom}
        bgmTheme={bgmTheme}
        onChangeBgmTheme={handleChangeBgmTheme}
        recordingSettings={recordingSettings}
        onChangeRecordingSettings={setRecordingSettings}
        background={background}
        onChangeBackground={setBackground}
      />

      {/* Motion Dock */}
      <ControlDock
        visible={uiVisible}
        isLandscape={isLandscape}
        isDarkStage={bottomDark}
        activeLane={activeLane}
        onMoveLeft={handleMoveLeft}
        onMoveCenter={handleMoveCenter}
        onMoveRight={handleMoveRight}
        preset={preset}
        onSelectPreset={handleSelectPreset}
        activeVirtualKeys={activeVirtualKeys}
        onVirtualKeyChange={handleVirtualKeyChange}
      />
    </main>
  );
}
