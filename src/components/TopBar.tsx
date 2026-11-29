import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Eye,
  EyeOff,
  Loader2,
  Maximize2,
  Minimize2,
  Moon,
  Music,
  OctagonX,
  SlidersHorizontal,
  Square,
  Sun,
  Video,
  Volume2,
  VolumeX,
} from 'lucide-react';

interface TopBarProps {
  uiVisible: boolean;
  darkStage: boolean;
  themeMode: 'light' | 'dark';
  isFullscreen: boolean;
  bgmEnabled: boolean;
  isMuted: boolean;
  isRecording: boolean;
  isExporting: boolean;
  recordSeconds: number;
  recordFormat: string;
  settingsOpen: boolean;
  recordNotice: string | null;
  recordError: string | null;
  hasActiveActivity?: boolean;
  isVerticalParallaxActive?: boolean;
  verticalDirection?: 'up' | 'down';
  onToggleVerticalDirection?: () => void;
  isHorizParallaxActive?: boolean;
  horizontalDirection?: 'left' | 'right';
  onToggleHorizontalDirection?: () => void;
  onShowUi: () => void;
  onHideUi: () => void;
  onStopAll: () => void;
  onToggleBgm: () => void;
  onToggleMute: () => void;
  onToggleRecord: () => void;
  onToggleTheme: () => void;
  onToggleFullscreen: () => void;
  onOpenSettings: () => void;
}

function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function TopBar({
  uiVisible,
  darkStage,
  themeMode,
  isFullscreen,
  bgmEnabled,
  isMuted,
  isRecording,
  isExporting,
  recordSeconds,
  recordFormat,
  settingsOpen,
  recordNotice,
  recordError,
  hasActiveActivity = false,
  isVerticalParallaxActive = false,
  verticalDirection = 'up',
  onToggleVerticalDirection,
  isHorizParallaxActive = false,
  horizontalDirection = 'left',
  onToggleHorizontalDirection,
  onShowUi,
  onHideUi,
  onStopAll,
  onToggleBgm,
  onToggleMute,
  onToggleRecord,
  onToggleTheme,
  onToggleFullscreen,
  onOpenSettings,
}: TopBarProps) {
  if (!uiVisible) {
    return (
      <div className="pointer-events-none fixed top-2.5 right-2.5 z-30 sm:top-4 sm:right-5">
        <button
          type="button"
          onClick={onShowUi}
          aria-label="Show Title and Menus"
          title="Show Title & Menus (H)"
          className="pointer-events-auto inline-flex h-8 w-8 items-center justify-center rounded-lg border border-stone-300/80 bg-white/75 text-stone-900 shadow-sm transition-colors hover:bg-white/95 dark:border-stone-700/80 dark:bg-stone-900/75 dark:text-stone-100 dark:hover:bg-stone-900/95"
        >
          <Eye className="h-4 w-4 text-[#C2410C]" />
        </button>
      </div>
    );
  }

  return (
    <>
      {/* Top-Left Title & Info Window (z-[5] - visually behind the 3D puppet) */}
      <aside
        id="angkrek-title-card"
        data-testid="angkrek-title-card"
        data-contrast={darkStage ? 'dark' : 'light'}
        className={`pointer-events-auto fixed top-2.5 left-2.5 sm:top-4 sm:left-5 z-[5] max-w-[200px] sm:max-w-[296px] rounded-xl border bg-transparent px-2.5 py-1.5 sm:px-3 sm:py-2 select-none transition-colors ${
          darkStage
            ? 'border-white/20 [text-shadow:0_1px_2px_rgba(0,0,0,0.7)]'
            : 'border-stone-900/20 [text-shadow:0_1px_2px_rgba(255,255,255,0.75)]'
        }`}
      >
        <h1
          className={`text-[11px] font-bold leading-snug tracking-tight sm:text-xs ${
            darkStage ? 'text-white' : 'text-stone-950'
          }`}
        >
          Angkrek Puppet Simulator
        </h1>
        <p
          className={`mt-0.5 text-[9px] leading-snug sm:text-[10px] ${
            darkStage ? 'text-stone-200' : 'text-stone-800'
          }`}
        >
          Drag puppet · Scroll to zoom
          <br />
          PC: Arrows/IJKL · QWAS/ED/UO/ZX · Space
        </p>
        <div
          className={`mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 border-t pt-1 text-[9px] font-medium leading-tight sm:text-[10px] ${
            darkStage
              ? 'border-white/15 text-stone-200'
              : 'border-stone-900/15 text-stone-800'
          }`}
        >
          <span>
            by <span className="font-semibold">Adnan Jogja</span>
          </span>
          <span aria-hidden="true" className="opacity-45">
            ·
          </span>
          <a
            href="https://instagram.com/adnanjogja"
            target="_blank"
            rel="noreferrer"
            aria-label="Instagram @adnanjogja"
            className={`font-semibold underline-offset-2 hover:underline ${
              darkStage ? 'text-amber-300' : 'text-[#9A3412]'
            }`}
          >
            Instagram
          </a>
          <span aria-hidden="true" className="opacity-45">
            ·
          </span>
          <a
            href="https://www.threads.com/@adnanjogja"
            target="_blank"
            rel="noreferrer"
            aria-label="Threads @adnanjogja"
            className={`font-semibold underline-offset-2 hover:underline ${
              darkStage ? 'text-amber-300' : 'text-[#9A3412]'
            }`}
          >
            Threads
          </a>
        </div>
      </aside>

      {/* Top-Right Action Bar & Notices */}
      <header className="pointer-events-none fixed top-2.5 right-2.5 z-20 flex max-w-[calc(100vw-220px)] flex-col items-end gap-1.5 sm:top-4 sm:right-5 sm:max-w-none">
        <div className="pointer-events-auto flex flex-wrap items-center justify-end gap-1">
          {/* Quick Toggle for Vertical Parallax Direction */}
          {isVerticalParallaxActive && onToggleVerticalDirection && (
            <button
              type="button"
              onClick={onToggleVerticalDirection}
              data-testid="quick-toggle-vdir"
              aria-label={
                verticalDirection === 'down'
                  ? 'Arah Parallax: Atas ke Bawah (Klik untuk ganti ke Bawah ke Atas)'
                  : 'Arah Parallax: Bawah ke Atas (Klik untuk ganti ke Atas ke Bawah)'
              }
              title={
                verticalDirection === 'down'
                  ? 'Arah Parallax: Atas ke Bawah (↓). Klik untuk balik arah'
                  : 'Arah Parallax: Bawah ke Atas (↑). Klik untuk balik arah'
              }
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#C2410C]/60 bg-orange-50/90 px-2 text-[11px] font-bold text-[#9A3412] shadow-xs transition-colors hover:bg-orange-100/95 dark:border-orange-700/70 dark:bg-orange-950/80 dark:text-orange-200 shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C2410C]"
            >
              {verticalDirection === 'down' ? (
                <>
                  <ArrowDown className="h-3.5 w-3.5 text-[#C2410C]" />
                  <span className="hidden sm:inline">Turun (↓)</span>
                </>
              ) : (
                <>
                  <ArrowUp className="h-3.5 w-3.5 text-[#C2410C]" />
                  <span className="hidden sm:inline">Naik (↑)</span>
                </>
              )}
            </button>
          )}

          {/* Quick Toggle for Horizontal Parallax Direction */}
          {isHorizParallaxActive && onToggleHorizontalDirection && (
            <button
              type="button"
              onClick={onToggleHorizontalDirection}
              data-testid="quick-toggle-hdir"
              aria-label={
                horizontalDirection === 'right'
                  ? 'Arah Horisontal: Kiri ke Kanan (→)'
                  : 'Arah Horisontal: Kanan ke Kiri (←)'
              }
              title={
                horizontalDirection === 'right'
                  ? 'Arah Parallax: Kiri ke Kanan (→). Klik untuk balik arah'
                  : 'Arah Parallax: Kanan ke Kiri (←). Klik untuk balik arah'
              }
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#C2410C]/60 bg-orange-50/90 px-2 text-[11px] font-bold text-[#9A3412] shadow-xs transition-colors hover:bg-orange-100/95 dark:border-orange-700/70 dark:bg-orange-950/80 dark:text-orange-200 shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C2410C]"
            >
              {horizontalDirection === 'right' ? (
                <>
                  <ArrowRight className="h-3.5 w-3.5 text-[#C2410C]" />
                  <span className="hidden sm:inline">Kanan (→)</span>
                </>
              ) : (
                <>
                  <ArrowLeft className="h-3.5 w-3.5 text-[#C2410C]" />
                  <span className="hidden sm:inline">Kiri (←)</span>
                </>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={onStopAll}
            aria-label="Stop All"
            title="Stop All Activities & Music"
            data-testid="stop-all-btn"
            className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border shadow-xs transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 ${
              hasActiveActivity
                ? 'border-red-600 bg-red-600 text-white hover:bg-red-700 dark:border-red-500 dark:bg-red-600'
                : 'border-red-400/50 bg-red-50/85 text-red-700 hover:bg-red-100/95 dark:border-red-500/50 dark:bg-red-950/70 dark:text-red-300 dark:hover:bg-red-900/80'
            }`}
          >
            <OctagonX className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={onToggleBgm}
            aria-pressed={bgmEnabled}
            aria-label={bgmEnabled ? 'Turn Off Background Music' : 'Turn On Background Music'}
            title={bgmEnabled ? 'Background Music: Active' : 'Background Music: Muted'}
            className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border shadow-xs transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C2410C] ${
              bgmEnabled
                ? 'border-[#C2410C]/60 bg-orange-50/85 text-[#9A3412] hover:bg-orange-100/90 dark:border-orange-700/70 dark:bg-orange-950/70 dark:text-orange-200'
                : 'border-stone-300/80 bg-white/75 text-stone-600 hover:bg-white/95 dark:border-stone-700/80 dark:bg-stone-900/75 dark:text-stone-400'
            }`}
          >
            <Music className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            aria-pressed={!isMuted}
            aria-label={isMuted ? 'Unmute All Audio' : 'Mute All Audio'}
            title={isMuted ? 'All Audio: Muted' : 'All Audio: Active'}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-stone-300/80 bg-white/75 text-stone-900 shadow-xs transition-colors hover:bg-white/95 dark:border-stone-700/80 dark:bg-stone-900/75 dark:text-stone-100 dark:hover:bg-stone-900/95 shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C2410C]"
          >
            {isMuted ? (
              <VolumeX className="h-4 w-4 text-stone-500 dark:text-stone-400" />
            ) : (
              <Volume2 className="h-4 w-4 text-[#C2410C]" />
            )}
          </button>

          {isRecording && (
            <span
              aria-live="polite"
              className="font-mono-tabular rounded-lg border border-red-300 bg-red-50/90 px-1.5 py-1 text-[10px] font-bold text-[#DC2626] dark:border-red-800 dark:bg-red-950/85 dark:text-red-300"
            >
              {formatDuration(recordSeconds)}
            </span>
          )}

          <button
            type="button"
            onClick={onToggleRecord}
            disabled={isExporting}
            aria-pressed={isRecording}
            aria-label={
              isRecording
                ? `Stop Recording ${formatDuration(recordSeconds)}`
                : isExporting
                  ? `Saving Video ${recordFormat.toUpperCase()}`
                  : 'Record Video'
            }
            title={
              isRecording
                ? `Stop Recording (${formatDuration(recordSeconds)})`
                : isExporting
                  ? `Saving ${recordFormat.toUpperCase()}...`
                  : 'Record Video'
            }
            className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border shadow-xs transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C2410C] ${
              isRecording
                ? 'border-[#DC2626] bg-[#DC2626] text-white hover:bg-[#B91C1C]'
                : 'border-stone-300/80 bg-white/75 text-stone-900 hover:bg-white/95 dark:border-stone-700/80 dark:bg-stone-900/75 dark:text-stone-100 dark:hover:bg-stone-900/95'
            } disabled:opacity-60`}
          >
            {isRecording ? (
              <Square className="h-3.5 w-3.5 fill-current animate-pulse" />
            ) : isExporting ? (
              <Loader2 className="h-4 w-4 animate-spin text-[#C2410C]" />
            ) : (
              <Video className="h-4 w-4 text-[#DC2626]" />
            )}
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-pressed={themeMode === 'dark'}
            aria-label={themeMode === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            title={themeMode === 'dark' ? 'Light Mode' : 'Dark Mode'}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-stone-300/80 bg-white/75 text-stone-900 shadow-xs transition-colors hover:bg-white/95 dark:border-stone-700/80 dark:bg-stone-900/75 dark:text-stone-100 dark:hover:bg-stone-900/95 shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C2410C]"
          >
            {themeMode === 'dark' ? (
              <Sun className="h-4 w-4 text-amber-400" />
            ) : (
              <Moon className="h-4 w-4 text-stone-700" />
            )}
          </button>

          <button
            type="button"
            onClick={onToggleFullscreen}
            aria-pressed={isFullscreen}
            aria-label={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
            title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-stone-300/80 bg-white/75 text-stone-900 shadow-xs transition-colors hover:bg-white/95 dark:border-stone-700/80 dark:bg-stone-900/75 dark:text-stone-100 dark:hover:bg-stone-900/95 shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C2410C]"
          >
            {isFullscreen ? (
              <Minimize2 className="h-4 w-4 text-[#C2410C]" />
            ) : (
              <Maximize2 className="h-4 w-4 text-stone-600 dark:text-stone-300" />
            )}
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            aria-expanded={settingsOpen}
            aria-label="Settings"
            title="Settings"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-stone-300/80 bg-white/75 text-stone-900 shadow-xs transition-colors hover:bg-white/95 dark:border-stone-700/80 dark:bg-stone-900/75 dark:text-stone-100 dark:hover:bg-stone-900/95 shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C2410C]"
          >
            <SlidersHorizontal className="h-4 w-4 text-[#C2410C]" />
          </button>

          <button
            type="button"
            onClick={onHideUi}
            aria-label="Hide Title and Menus"
            title="Hide Title & Menus (H)"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-stone-300/80 bg-white/75 text-stone-900 shadow-xs transition-colors hover:bg-white/95 dark:border-stone-700/80 dark:bg-stone-900/75 dark:text-stone-100 dark:hover:bg-stone-900/95 shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C2410C]"
          >
            <EyeOff className="h-4 w-4 text-stone-600 dark:text-stone-300" />
          </button>
        </div>

        {recordNotice && (
          <p className="pointer-events-auto rounded-lg border border-emerald-300/80 bg-emerald-50/90 px-2 py-1 text-right text-[11px] font-medium text-emerald-800 dark:border-emerald-700/80 dark:bg-emerald-950/85 dark:text-emerald-200">
            {recordNotice}
          </p>
        )}
        {recordError && (
          <p className="pointer-events-auto rounded-lg border border-red-300/80 bg-red-50/90 px-2 py-1 text-right text-[11px] font-medium text-red-700 dark:border-red-700/80 dark:bg-red-950/85 dark:text-red-200">
            {recordError}
          </p>
        )}
      </header>
    </>
  );
}
