import {
  AlertTriangle,
  AlignCenterHorizontal,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Magnet,
  Music,
  RotateCcw,
  Video,
  Volume2,
  VolumeX,
  X,
  ZoomOut,
} from 'lucide-react';
import {
  GRADIENT_BG_PRESETS,
  PARALLAX_BG_PRESETS,
  SOLID_BG_PRESETS,
  type BackgroundSettings,
  type GradientDirection,
} from '../stage/backgroundConfig';
import { puppetSound, type BgmTheme } from '../puppet/soundEngine';
import {
  checkRecordingSupport,
  type RecordingFps,
  type RecordingFormat,
  type RecordingQuality,
  type RecordingSettings,
} from '../stage/videoRecorder';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  gravityEnabled: boolean;
  onToggleGravity: (enabled: boolean) => void;
  autoCenterEnabled: boolean;
  onToggleAutoCenter: () => void;
  centerPosition?: 'center' | 'top' | 'bottom';
  onChangeCenterPosition?: (pos: 'center' | 'top' | 'bottom') => void;
  lockUpright?: boolean;
  onChangeLockUpright?: (lock: boolean) => void;
  onResetPose: () => void;
  onResetZoom: () => void;
  bgmTheme: BgmTheme;
  onChangeBgmTheme: (theme: BgmTheme) => void;
  recordingSettings: RecordingSettings;
  onChangeRecordingSettings: (next: RecordingSettings) => void;
  background: BackgroundSettings;
  onChangeBackground: (bg: BackgroundSettings) => void;
}

const BGM_THEMES: Array<{ id: BgmTheme; label: string; desc: string }> = [
  { id: 'ceria', label: 'Cheerful', desc: 'Lively & Playful' },
  { id: 'klasik', label: 'Classic', desc: 'Warm Gamelan' },
  { id: 'modern', label: 'Modern', desc: 'Catchy Electro' },
];

const VIDEO_FORMATS: Array<{ id: RecordingFormat; label: string }> = [
  { id: 'mp4', label: 'MP4' },
  { id: 'webm', label: 'WebM' },
];

const VIDEO_FPS_OPTIONS: Array<{ id: RecordingFps; label: string }> = [
  { id: 60, label: '60 FPS' },
  { id: 30, label: '30 FPS' },
];

const VIDEO_QUALITIES: Array<{ id: RecordingQuality; label: string }> = [
  { id: 'low', label: 'Light' },
  { id: 'medium', label: 'Standard' },
  { id: 'high', label: 'High' },
];

const DIRECTIONS: Array<{ id: GradientDirection; label: string }> = [
  { id: 'vertical', label: 'Vertical' },
  { id: 'diagonal', label: 'Diagonal' },
  { id: 'radial', label: 'Radial' },
];

export function SettingsModal({
  open,
  onClose,
  gravityEnabled,
  onToggleGravity,
  autoCenterEnabled,
  onToggleAutoCenter,
  centerPosition = 'center',
  onChangeCenterPosition,
  lockUpright = true,
  onChangeLockUpright,
  onResetPose,
  onResetZoom,
  bgmTheme,
  onChangeBgmTheme,
  recordingSettings,
  onChangeRecordingSettings,
  background,
  onChangeBackground,
}: SettingsModalProps) {
  const recordingSupport = checkRecordingSupport();

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-black/25 p-3"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="App Settings"
        onClick={(e) => e.stopPropagation()}
        className="max-h-[86dvh] w-full max-w-[440px] overflow-y-auto rounded-2xl border border-stone-300/80 bg-white/90 p-3.5 shadow-2xl dark:border-stone-700/80 dark:bg-stone-900/92"
      >
        <div className="mb-3 flex items-center justify-between border-b border-stone-200/80 pb-2 dark:border-stone-700/80">
          <h2 className="text-xs font-bold tracking-tight text-stone-900 dark:text-stone-100 sm:text-sm">
            Settings
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Settings"
            className="inline-flex items-center gap-1 rounded-lg border border-stone-300/80 bg-white/80 px-2 py-1 text-[11px] font-semibold text-stone-700 hover:bg-stone-100 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-200 dark:hover:bg-stone-700"
          >
            <X className="h-3.5 w-3.5" />
            <span>Close</span>
          </button>
        </div>

        {/* Section 1: Physics & Controls */}
        <div className="mb-3 space-y-2">
          <p className="text-[10px] font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400">
            Physics &amp; Controls
          </p>
          <div className="flex flex-wrap items-center gap-1.5">
            <div
              role="group"
              aria-label="Gravity Physics Mode"
              className="flex items-center gap-0.5 rounded-lg bg-stone-200/80 p-0.5 dark:bg-stone-800"
            >
              <button
                type="button"
                onClick={() => {
                  onToggleGravity(true);
                  onChangeLockUpright?.(true);
                }}
                aria-pressed={gravityEnabled}
                className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold transition-colors ${
                  gravityEnabled
                    ? 'bg-white text-stone-900 shadow-xs dark:bg-stone-700 dark:text-stone-100'
                    : 'text-stone-600 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-100'
                }`}
              >
                <Magnet className="h-3 w-3 text-[#C2410C]" />
                <span>Gravity</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onToggleGravity(false);
                  onChangeLockUpright?.(false);
                }}
                aria-pressed={!gravityEnabled}
                className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold transition-colors ${
                  !gravityEnabled
                    ? 'bg-white text-stone-900 shadow-xs dark:bg-stone-700 dark:text-stone-100'
                    : 'text-stone-600 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-100'
                }`}
              >
                <span>Rigid Pose</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => onChangeLockUpright?.(!lockUpright)}
              aria-pressed={lockUpright}
              title={lockUpright ? 'Wayang terkunci tegak (Klik untuk bebas putar 360°)' : 'Wayang bebas diputar 2 jari / drag (Klik untuk kunci tegak)'}
              className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-semibold transition-colors ${
                lockUpright
                  ? 'border-stone-300/80 bg-white/80 text-stone-700 hover:bg-stone-100 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-200'
                  : 'border-[#C2410C] bg-[#C2410C]/15 text-[#9A3412] dark:bg-[#C2410C]/25 dark:text-orange-200'
              }`}
            >
              <span>{lockUpright ? 'Upright Lock' : 'Free Rotate'}</span>
            </button>

            <div
              role="group"
              aria-label="Centering Position Mode"
              className="flex items-center gap-0.5 rounded-lg bg-stone-200/80 p-0.5 dark:bg-stone-800"
            >
              <button
                type="button"
                onClick={() => {
                  if (!autoCenterEnabled) onToggleAutoCenter();
                  onChangeCenterPosition?.('center');
                }}
                aria-pressed={autoCenterEnabled && centerPosition === 'center'}
                className={`rounded-md px-2 py-1 text-[11px] font-semibold transition-colors ${
                  autoCenterEnabled && centerPosition === 'center'
                    ? 'bg-white text-stone-900 shadow-xs dark:bg-stone-700 dark:text-stone-100'
                    : 'text-stone-600 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-100'
                }`}
              >
                Always Center
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!autoCenterEnabled) onToggleAutoCenter();
                  onChangeCenterPosition?.('top');
                }}
                aria-pressed={autoCenterEnabled && centerPosition === 'top'}
                className={`rounded-md px-2 py-1 text-[11px] font-semibold transition-colors ${
                  autoCenterEnabled && centerPosition === 'top'
                    ? 'bg-white text-stone-900 shadow-xs dark:bg-stone-700 dark:text-stone-100'
                    : 'text-stone-600 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-100'
                }`}
              >
                Top Center
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!autoCenterEnabled) onToggleAutoCenter();
                  onChangeCenterPosition?.('bottom');
                }}
                aria-pressed={autoCenterEnabled && centerPosition === 'bottom'}
                className={`rounded-md px-2 py-1 text-[11px] font-semibold transition-colors ${
                  autoCenterEnabled && centerPosition === 'bottom'
                    ? 'bg-white text-stone-900 shadow-xs dark:bg-stone-700 dark:text-stone-100'
                    : 'text-stone-600 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-100'
                }`}
              >
                Bottom Center
              </button>
              <button
                type="button"
                onClick={() => {
                  if (autoCenterEnabled) onToggleAutoCenter();
                }}
                aria-pressed={!autoCenterEnabled}
                className={`rounded-md px-2 py-1 text-[11px] font-semibold transition-colors ${
                  !autoCenterEnabled
                    ? 'bg-white text-stone-900 shadow-xs dark:bg-stone-700 dark:text-stone-100'
                    : 'text-stone-600 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-100'
                }`}
              >
                Off
              </button>
            </div>

            <button
              type="button"
              onClick={onResetPose}
              className="inline-flex items-center gap-1 rounded-lg border border-stone-300/80 bg-white/80 px-2.5 py-1 text-[11px] font-semibold text-stone-900 hover:bg-stone-100 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100 dark:hover:bg-stone-700"
            >
              <RotateCcw className="h-3 w-3" />
              <span>Reset Pose</span>
            </button>

            <button
              type="button"
              onClick={onResetZoom}
              className="inline-flex items-center gap-1 rounded-lg border border-stone-300/80 bg-white/80 px-2.5 py-1 text-[11px] font-semibold text-stone-700 hover:bg-stone-100 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-200 dark:hover:bg-stone-700"
            >
              <ZoomOut className="h-3 w-3" />
              <span>Reset Zoom</span>
            </button>
          </div>
        </div>

        {/* Section 2: Background Music Themes (3 Tracks) */}
        <div className="mb-3 space-y-2 border-t border-stone-200/80 pt-2.5 dark:border-stone-700/80">
          <div className="flex items-center gap-1.5">
            <Music className="h-3.5 w-3.5 text-[#C2410C]" />
            <p className="text-[10px] font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400">
              Background Music
            </p>
          </div>
          <div
            role="radiogroup"
            aria-label="Choose Background Music Theme"
            className="grid grid-cols-3 gap-1.5"
          >
            {BGM_THEMES.map((item) => {
              const selected = bgmTheme === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => onChangeBgmTheme(item.id)}
                  className={`flex flex-col items-start rounded-lg border px-2.5 py-1.5 text-left transition-colors ${
                    selected
                      ? 'border-[#C2410C] bg-[#C2410C] text-white shadow-xs'
                      : 'border-stone-300/80 bg-white/80 text-stone-900 hover:bg-stone-100 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100 dark:hover:bg-stone-700'
                  }`}
                >
                  <span className="text-[11px] font-bold leading-tight">{item.label}</span>
                  <span
                    className={`text-[9px] leading-tight ${
                      selected ? 'text-orange-100' : 'text-stone-500 dark:text-stone-400'
                    }`}
                  >
                    {item.desc}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Section 3: Video Recording Output */}
        <div className="mb-3 space-y-2 border-t border-stone-200/80 pt-2.5 dark:border-stone-700/80">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <Video className="h-3.5 w-3.5 text-[#DC2626]" />
              <p className="text-[10px] font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400">
                Video Recording Output
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                onChangeRecordingSettings({
                  ...recordingSettings,
                  includeAudio: !recordingSettings.includeAudio,
                })
              }
              aria-pressed={recordingSettings.includeAudio}
              className={`inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[10px] font-semibold transition-colors ${
                recordingSettings.includeAudio
                  ? 'border-[#C2410C]/70 bg-orange-50/90 text-[#9A3412] dark:border-orange-700 dark:bg-orange-950/60 dark:text-orange-200'
                  : 'border-stone-300/80 bg-white/80 text-stone-600 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-300'
              }`}
            >
              {recordingSettings.includeAudio ? (
                <Volume2 className="h-3 w-3" />
              ) : (
                <VolumeX className="h-3 w-3" />
              )}
              <span>{recordingSettings.includeAudio ? 'With Audio' : 'No Audio'}</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <div
              role="group"
              aria-label="Video Output Format"
              className="flex items-center gap-0.5 rounded-lg bg-stone-200/80 p-0.5 dark:bg-stone-800"
            >
              {VIDEO_FORMATS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={recordingSettings.format === item.id}
                  onClick={() =>
                    onChangeRecordingSettings({ ...recordingSettings, format: item.id })
                  }
                  className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                    recordingSettings.format === item.id
                      ? 'bg-white text-stone-900 shadow-xs dark:bg-stone-700 dark:text-stone-100'
                      : 'text-stone-600 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-100'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div
              role="group"
              aria-label="Video Frame Rate"
              className="flex items-center gap-0.5 rounded-lg bg-stone-200/80 p-0.5 dark:bg-stone-800"
            >
              {VIDEO_FPS_OPTIONS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={recordingSettings.fps === item.id}
                  onClick={() =>
                    onChangeRecordingSettings({ ...recordingSettings, fps: item.id })
                  }
                  className={`rounded-md px-2 py-1 text-[11px] font-semibold transition-colors ${
                    recordingSettings.fps === item.id
                      ? 'bg-white text-stone-900 shadow-xs dark:bg-stone-700 dark:text-stone-100'
                      : 'text-stone-600 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-100'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div
              role="group"
              aria-label="Video Bitrate Quality"
              className="flex items-center gap-0.5 rounded-lg bg-stone-200/80 p-0.5 dark:bg-stone-800"
            >
              {VIDEO_QUALITIES.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={recordingSettings.quality === item.id}
                  onClick={() =>
                    onChangeRecordingSettings({ ...recordingSettings, quality: item.id })
                  }
                  className={`rounded-md px-2 py-1 text-[11px] font-semibold transition-colors ${
                    recordingSettings.quality === item.id
                      ? 'bg-white text-stone-900 shadow-xs dark:bg-stone-700 dark:text-stone-100'
                      : 'text-stone-600 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-100'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {!recordingSupport.nativeMp4Supported &&
            recordingSettings.format === 'mp4' &&
            recordingSupport.warningMessage && (
              <div
                role="status"
                className="flex items-start justify-between gap-2 rounded-lg border border-amber-300/85 bg-amber-50/90 px-2.5 py-1.5 text-[11px] leading-snug text-amber-900 dark:border-amber-700/80 dark:bg-amber-950/75 dark:text-amber-200"
              >
                <div className="flex items-start gap-1.5">
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
                  <span>{recordingSupport.warningMessage}</span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onChangeRecordingSettings({ ...recordingSettings, format: 'webm' })
                  }
                  className="shrink-0 rounded-md border border-amber-400/80 bg-white px-2 py-0.5 text-[10px] font-bold text-amber-900 hover:bg-amber-100 dark:border-amber-600 dark:bg-amber-900/70 dark:text-amber-100 dark:hover:bg-amber-800/80"
                >
                  Choose WebM
                </button>
              </div>
            )}
        </div>

        {/* Section 4: Stage Background */}
        <div className="space-y-2 border-t border-stone-200/80 pt-2.5 dark:border-stone-700/80">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[10px] font-bold uppercase tracking-wider text-stone-500 dark:text-stone-400">
              Stage Background
            </p>
            <div
              role="tablist"
              aria-label="Stage Background Type"
              className="flex items-center gap-1 rounded-lg bg-stone-200/80 p-0.5 dark:bg-stone-800"
            >
              <button
                type="button"
                role="tab"
                aria-selected={background.mode === 'solid'}
                onClick={() => onChangeBackground({ ...background, mode: 'solid' })}
                className={`rounded-md px-2 py-0.5 text-[11px] font-semibold transition-colors ${
                  background.mode === 'solid'
                    ? 'bg-white text-stone-900 shadow-xs dark:bg-stone-700 dark:text-stone-100'
                    : 'text-stone-600 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-100'
                }`}
              >
                Solid
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={background.mode === 'gradient'}
                onClick={() => onChangeBackground({ ...background, mode: 'gradient' })}
                className={`rounded-md px-2 py-0.5 text-[11px] font-semibold transition-colors ${
                  background.mode === 'gradient'
                    ? 'bg-white text-stone-900 shadow-xs dark:bg-stone-700 dark:text-stone-100'
                    : 'text-stone-600 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-100'
                }`}
              >
                Gradient
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={background.mode === 'parallax'}
                onClick={() => {
                  puppetSound.unlockAndPreload();
                  onChangeBackground({ ...background, mode: 'parallax' });
                }}
                className={`rounded-md px-2 py-0.5 text-[11px] font-semibold transition-colors ${
                  background.mode === 'parallax'
                    ? 'bg-white text-stone-900 shadow-xs dark:bg-stone-700 dark:text-stone-100'
                    : 'text-stone-600 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-100'
                }`}
              >
                Parallax
              </button>
            </div>
          </div>

          {background.mode === 'solid' ? (
            <div className="flex flex-wrap items-center gap-1.5">
              {SOLID_BG_PRESETS.map((item) => {
                const selected =
                  background.solidColor.toUpperCase() === item.color.toUpperCase();
                return (
                  <button
                    key={item.color}
                    type="button"
                    title={item.name}
                    aria-label={`Color ${item.name}`}
                    aria-pressed={selected}
                    onClick={() =>
                      onChangeBackground({
                        ...background,
                        mode: 'solid',
                        solidColor: item.color,
                      })
                    }
                    className={`h-7 w-7 rounded-lg border transition-transform hover:scale-105 ${
                      selected
                        ? 'border-[#C2410C] ring-2 ring-[#C2410C]/40'
                        : 'border-stone-300 dark:border-stone-600'
                    }`}
                    style={{ backgroundColor: item.color }}
                  />
                );
              })}
              <label className="ml-auto inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-stone-300/80 bg-stone-100/80 px-2 py-1 text-[11px] font-semibold text-stone-900 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-100">
                <span>Pick</span>
                <input
                  type="color"
                  aria-label="Custom Solid Color"
                  value={background.solidColor}
                  onChange={(e) =>
                    onChangeBackground({
                      ...background,
                      mode: 'solid',
                      solidColor: e.target.value,
                    })
                  }
                  className="h-4 w-5 cursor-pointer border-0 bg-transparent p-0"
                />
              </label>
            </div>
          ) : background.mode === 'parallax' ? (
            <div className="space-y-3">
              {/* Horizontal Scroll Section with Arrow Direction Controls */}
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <div className="flex items-center gap-1.5">
                    <p className="text-[10px] font-semibold text-stone-500 dark:text-stone-400">
                      Horizontal Scroll
                    </p>
                    <span className="text-[9px] font-medium text-stone-400 dark:text-stone-500">
                      {background.horizontalDirection === 'right'
                        ? '(Kiri ke Kanan →)'
                        : '(Kanan ke Kiri ←)'}
                    </span>
                  </div>

                  <div
                    role="radiogroup"
                    aria-label="Pilihan Arah Gerakan Panah Horisontal"
                    className="flex items-center gap-0.5 rounded-lg bg-stone-200/80 p-0.5 dark:bg-stone-800"
                  >
                    <button
                      type="button"
                      role="radio"
                      data-testid="parallax-hdir-left"
                      aria-checked={background.horizontalDirection !== 'right'}
                      aria-label="Gerakan dari Kanan ke Kiri (Right to Left)"
                      title="Gerakan dari kanan ke kiri (Right to Left)"
                      onClick={() =>
                        onChangeBackground({
                          ...background,
                          horizontalDirection: 'left',
                        })
                      }
                      className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-semibold transition-colors ${
                        background.horizontalDirection !== 'right'
                          ? 'bg-white text-stone-900 shadow-xs dark:bg-stone-700 dark:text-stone-100'
                          : 'text-stone-600 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-100'
                      }`}
                    >
                      <ArrowLeft className="h-3 w-3 text-[#C2410C]" />
                      <span>Kanan ke Kiri (←)</span>
                    </button>
                    <button
                      type="button"
                      role="radio"
                      data-testid="parallax-hdir-right"
                      aria-checked={background.horizontalDirection === 'right'}
                      aria-label="Gerakan dari Kiri ke Kanan (Left to Right)"
                      title="Gerakan dari kiri ke kanan (Left to Right)"
                      onClick={() =>
                        onChangeBackground({
                          ...background,
                          horizontalDirection: 'right',
                        })
                      }
                      className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-semibold transition-colors ${
                        background.horizontalDirection === 'right'
                          ? 'bg-white text-stone-900 shadow-xs dark:bg-stone-700 dark:text-stone-100'
                          : 'text-stone-600 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-100'
                      }`}
                    >
                      <ArrowRight className="h-3 w-3 text-[#C2410C]" />
                      <span>Kiri ke Kanan (→)</span>
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  {PARALLAX_BG_PRESETS.filter((item) => item.direction === 'horizontal').map(
                    (item) => {
                      const selected = background.parallaxPreset === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          data-testid={`parallax-option-${item.id}`}
                          aria-pressed={selected}
                          onClick={() => {
                            puppetSound.unlockAndPreload();
                            onChangeBackground({
                              ...background,
                              mode: 'parallax',
                              parallaxPreset: item.id,
                            });
                          }}
                          className={`flex w-full items-center gap-2.5 rounded-xl border px-2.5 py-1.5 text-left transition-colors ${
                            selected
                              ? 'border-[#C2410C] bg-orange-50/90 text-stone-900 dark:bg-orange-950/60 dark:text-orange-100'
                              : 'border-stone-200/80 bg-white/75 text-stone-700 hover:bg-stone-100 dark:border-stone-700/80 dark:bg-stone-800/75 dark:text-stone-200 dark:hover:bg-stone-800'
                          }`}
                        >
                          <span
                            className="h-9 w-9 shrink-0 rounded-lg border border-black/15 shadow-xs dark:border-white/15"
                            style={{ background: item.previewCss }}
                          />
                          <span className="min-w-0 flex-1">
                            <span className="flex items-center justify-between gap-1.5">
                              <span className="truncate text-[11px] font-bold">
                                {item.name}
                              </span>
                              <span className="shrink-0 rounded bg-stone-200/80 px-1.5 py-0.5 text-[9px] font-semibold text-stone-700 dark:bg-stone-700 dark:text-stone-200">
                                Music: {item.musicLabel}
                              </span>
                            </span>
                            <span className="mt-0.5 block truncate text-[10px] text-stone-500 dark:text-stone-400">
                              {item.subtitle}
                            </span>
                          </span>
                        </button>
                      );
                    }
                  )}
                </div>
              </div>

              {/* Vertical Scroll Section with Arrow Direction Controls */}
              <div className="space-y-1.5 border-t border-stone-200/60 pt-2 dark:border-stone-800">
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <div className="flex items-center gap-1.5">
                    <p className="text-[10px] font-semibold text-stone-500 dark:text-stone-400">
                      Vertical Scroll
                    </p>
                    <span className="text-[9px] font-medium text-stone-400 dark:text-stone-500">
                      {background.verticalDirection === 'down'
                        ? '(Atas ke Bawah ↓)'
                        : '(Bawah ke Atas ↑)'}
                    </span>
                  </div>

                  <div
                    role="radiogroup"
                    aria-label="Pilihan Arah Gerakan Panah Vertikal"
                    className="flex items-center gap-0.5 rounded-lg bg-stone-200/80 p-0.5 dark:bg-stone-800"
                  >
                    <button
                      type="button"
                      role="radio"
                      data-testid="parallax-dir-up"
                      aria-checked={background.verticalDirection !== 'down'}
                      aria-label="Gerakan dari Bawah ke Atas (Upward)"
                      title="Gerakan dari bawah ke atas (Upward)"
                      onClick={() =>
                        onChangeBackground({
                          ...background,
                          verticalDirection: 'up',
                        })
                      }
                      className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-semibold transition-colors ${
                        background.verticalDirection !== 'down'
                          ? 'bg-white text-stone-900 shadow-xs dark:bg-stone-700 dark:text-stone-100'
                          : 'text-stone-600 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-100'
                      }`}
                    >
                      <ArrowUp className="h-3 w-3 text-[#C2410C]" />
                      <span>Bawah ke Atas (↑)</span>
                    </button>
                    <button
                      type="button"
                      role="radio"
                      data-testid="parallax-dir-down"
                      aria-checked={background.verticalDirection === 'down'}
                      aria-label="Gerakan dari Atas ke Bawah (Downward)"
                      title="Gerakan dari atas ke bawah (Downward)"
                      onClick={() =>
                        onChangeBackground({
                          ...background,
                          verticalDirection: 'down',
                        })
                      }
                      className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-semibold transition-colors ${
                        background.verticalDirection === 'down'
                          ? 'bg-white text-stone-900 shadow-xs dark:bg-stone-700 dark:text-stone-100'
                          : 'text-stone-600 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-100'
                      }`}
                    >
                      <ArrowDown className="h-3 w-3 text-[#C2410C]" />
                      <span>Atas ke Bawah (↓)</span>
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  {PARALLAX_BG_PRESETS.filter((item) => item.direction === 'vertical').map(
                    (item) => {
                      const selected = background.parallaxPreset === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          data-testid={`parallax-option-${item.id}`}
                          aria-pressed={selected}
                          onClick={() => {
                            puppetSound.unlockAndPreload();
                            onChangeBackground({
                              ...background,
                              mode: 'parallax',
                              parallaxPreset: item.id,
                            });
                          }}
                          className={`flex w-full items-center gap-2.5 rounded-xl border px-2.5 py-1.5 text-left transition-colors ${
                            selected
                              ? 'border-[#C2410C] bg-orange-50/90 text-stone-900 dark:bg-orange-950/60 dark:text-orange-100'
                              : 'border-stone-200/80 bg-white/75 text-stone-700 hover:bg-stone-100 dark:border-stone-700/80 dark:bg-stone-800/75 dark:text-stone-200 dark:hover:bg-stone-800'
                          }`}
                        >
                          <span
                            className="h-9 w-9 shrink-0 rounded-lg border border-black/15 shadow-xs dark:border-white/15"
                            style={{ background: item.previewCss }}
                          />
                          <span className="min-w-0 flex-1">
                            <span className="flex items-center justify-between gap-1.5">
                              <span className="truncate text-[11px] font-bold">
                                {item.name}
                              </span>
                              <span className="shrink-0 rounded bg-stone-200/80 px-1.5 py-0.5 text-[9px] font-semibold text-stone-700 dark:bg-stone-700 dark:text-stone-200">
                                Music: {item.musicLabel}
                              </span>
                            </span>
                            <span className="mt-0.5 block truncate text-[10px] text-stone-500 dark:text-stone-400">
                              {item.subtitle}
                            </span>
                          </span>
                        </button>
                      );
                    }
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="grid grid-cols-3 gap-1.5">
                {GRADIENT_BG_PRESETS.map((item) => {
                  const active =
                    background.gradientFrom.toUpperCase() === item.from.toUpperCase() &&
                    background.gradientTo.toUpperCase() === item.to.toUpperCase() &&
                    background.gradientDirection === item.direction;
                  const cssGrad =
                    item.direction === 'radial'
                      ? `radial-gradient(circle, ${item.from}, ${item.to})`
                      : item.direction === 'diagonal'
                        ? `linear-gradient(135deg, ${item.from}, ${item.to})`
                        : `linear-gradient(180deg, ${item.from}, ${item.to})`;

                  return (
                    <button
                      key={item.name}
                      type="button"
                      onClick={() =>
                        onChangeBackground({
                          ...background,
                          mode: 'gradient',
                          gradientFrom: item.from,
                          gradientTo: item.to,
                          gradientDirection: item.direction,
                        })
                      }
                      className={`flex items-center gap-1.5 rounded-lg border px-2 py-1.5 text-left text-[11px] font-medium transition-colors ${
                        active
                          ? 'border-[#C2410C] bg-orange-50/90 text-stone-900 dark:bg-orange-950/60 dark:text-orange-100'
                          : 'border-stone-200/80 bg-white/75 text-stone-700 hover:bg-stone-100 dark:border-stone-700/80 dark:bg-stone-800/75 dark:text-stone-200 dark:hover:bg-stone-800'
                      }`}
                    >
                      <span
                        className="h-4 w-4 shrink-0 rounded border border-black/15 dark:border-white/15"
                        style={{ background: cssGrad }}
                      />
                      <span className="truncate">{item.name}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div className="flex items-center gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-medium text-stone-600 dark:text-stone-300">
                    <span>Top</span>
                    <input
                      type="color"
                      aria-label="Gradient Start Color"
                      value={background.gradientFrom}
                      onChange={(e) =>
                        onChangeBackground({
                          ...background,
                          mode: 'gradient',
                          gradientFrom: e.target.value,
                        })
                      }
                      className="h-5 w-6 cursor-pointer rounded border border-stone-300 bg-transparent p-0 dark:border-stone-600"
                    />
                  </label>
                  <label className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-medium text-stone-600 dark:text-stone-300">
                    <span>Bottom</span>
                    <input
                      type="color"
                      aria-label="Gradient End Color"
                      value={background.gradientTo}
                      onChange={(e) =>
                        onChangeBackground({
                          ...background,
                          mode: 'gradient',
                          gradientTo: e.target.value,
                        })
                      }
                      className="h-5 w-6 cursor-pointer rounded border border-stone-300 bg-transparent p-0 dark:border-stone-600"
                    />
                  </label>
                </div>

                <div className="flex items-center gap-1 rounded-lg bg-stone-200/70 p-0.5 dark:bg-stone-800">
                  {DIRECTIONS.map((dir) => (
                    <button
                      key={dir.id}
                      type="button"
                      onClick={() =>
                        onChangeBackground({
                          ...background,
                          mode: 'gradient',
                          gradientDirection: dir.id,
                        })
                      }
                      className={`rounded-md px-2 py-0.5 text-[10px] font-semibold transition-colors ${
                        background.gradientDirection === dir.id
                          ? 'bg-white text-stone-900 shadow-xs dark:bg-stone-700 dark:text-stone-100'
                          : 'text-stone-600 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-100'
                      }`}
                    >
                      {dir.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
