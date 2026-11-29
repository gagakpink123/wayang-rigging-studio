import {
  Activity,
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  AudioWaveform,
  Bird,
  Bot,
  Disc,
  Disc3,
  Drum,
  Feather,
  Flame,
  FlipVertical2,
  Footprints,
  Guitar,
  Hand,
  Headphones,
  HeartPulse,
  MoveHorizontal,
  MoveVertical,
  Orbit,
  PartyPopper,
  Plane,
  Radio,
  Rocket,
  RotateCcw,
  RotateCw,
  Shield,
  Shuffle,
  Smile,
  Sparkles,
  Sun,
  Swords,
  Waves,
  Wind,
  Zap,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { type AnimationPreset } from '../puppet/physics';

interface ControlDockProps {
  visible: boolean;
  isLandscape: boolean;
  isDarkStage: boolean;
  activeLane: 'left' | 'center' | 'right';
  onMoveLeft: () => void;
  onMoveCenter: () => void;
  onMoveRight: () => void;
  preset: AnimationPreset;
  onSelectPreset: (preset: AnimationPreset) => void;
  activeVirtualKeys: ReadonlyArray<string>;
  onVirtualKeyChange: (code: string, pressed: boolean) => void;
}

function PoseSilhouette({
  variant,
}: {
  variant: 'Q' | 'W' | 'E' | 'A' | 'S' | 'D' | 'U' | 'O' | 'Z' | 'X';
}) {
  // Siluet ikon wayang mini 16x16 untuk merepresentasikan pose keyboard Q/W/E/A/S/D/U/O/Z/X
  switch (variant) {
    case 'Q':
      return (
        <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 sm:h-4 sm:w-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="8" cy="3.2" r="1.4" />
          <path d="M8 5v4.5M8 6.3 3.2 3.2M8 6.3l3.2 2.4M8 9.5l-2 4.2M8 9.5l2 4.2" />
        </svg>
      );
    case 'W':
      return (
        <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 sm:h-4 sm:w-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="8" cy="3.2" r="1.4" />
          <path d="M8 5v4.5M8 6.3 4.8 8.7M8 6.3l4.8-3.1M8 9.5l-2 4.2M8 9.5l2 4.2" />
        </svg>
      );
    case 'E':
      return (
        <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 sm:h-4 sm:w-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="8" cy="3.2" r="1.4" />
          <path d="M8 5v4.5M8 6.5 3.3 3.1M8 6.5l4.7-3.4M8 9.5l-2 4.2M8 9.5l2 4.2" />
        </svg>
      );
    case 'A':
      return (
        <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 sm:h-4 sm:w-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="8" cy="3.2" r="1.4" />
          <path d="M8 5v4.3M5 7.5h6M8 9.3l-4.5-1.1M8 9.3l2 4.4" />
        </svg>
      );
    case 'S':
      return (
        <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 sm:h-4 sm:w-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="8" cy="3.2" r="1.4" />
          <path d="M8 5v4.3M5 7.5h6M8 9.3l-2 4.4M8 9.3l4.5-1.1" />
        </svg>
      );
    case 'D':
      return (
        <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 sm:h-4 sm:w-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="8" cy="3.2" r="1.4" />
          <path d="M8 5v4.2M5 7.4h6M8 9.2 3.2 8.1M8 9.2l4.8-1.1" />
        </svg>
      );
    case 'U':
      return (
        <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 sm:h-4 sm:w-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="5.2" cy="3.4" r="1.4" />
          <path d="M6 5l2.4 4.8M4.6 7.4l4-1M8.4 9.8l-2 4M8.4 9.8l2.5 3.6" />
        </svg>
      );
    case 'O':
      return (
        <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 sm:h-4 sm:w-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="10.8" cy="3.4" r="1.4" />
          <path d="M10 5 7.6 9.8M11.4 7.4l-4-1M7.6 9.8l-2.5 3.6M7.6 9.8l2 4" />
        </svg>
      );
    case 'Z':
      return (
        <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 sm:h-4 sm:w-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="3.2" cy="10.2" r="1.4" />
          <path d="M5 10.6h5.5M5.4 10.6 3.5 7.8M10.5 10.6l3-1.4M10.5 10.6l2.8 1.7" />
        </svg>
      );
    case 'X':
      return (
        <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 sm:h-4 sm:w-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12.8" cy="10.2" r="1.4" />
          <path d="M11 10.6H5.5M10.6 10.6l1.9-2.8M5.5 10.6l-3-1.4M5.5 10.6l-2.8 1.7" />
        </svg>
      );
  }
}

function ClapIcon() {
  return (
    <svg
      viewBox="0 0 16 16"
      className="h-3.5 w-3.5 sm:h-4 sm:w-4"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M5.2 2.8a1.2 1.2 0 0 0-2.4 0v4.2a1.2 1.2 0 0 0 2.4 0V2.8z" />
      <path d="M10.8 4.2a1.2 1.2 0 0 0-2.4 0v4.2a1.2 1.2 0 0 0 2.4 0V4.2z" />
      <path d="M2.8 7.2a4 4 0 0 0 8 0" />
      <path d="M13.2 5.8 14.5 7l-1.3 1.2" />
      <path d="M1.5 7h.8" />
    </svg>
  );
}

interface KeyControlDef {
  code: string;
  label: string;
  renderIcon: () => ReactNode;
}

const KEYBOARD_NAV_CONTROLS: KeyControlDef[] = [
  { code: 'ArrowLeft', label: 'Walk Left (Left Arrow / J)', renderIcon: () => <ArrowLeft className="h-3.5 w-3.5" /> },
  { code: 'ArrowRight', label: 'Walk Right (Right Arrow / L)', renderIcon: () => <ArrowRight className="h-3.5 w-3.5" /> },
  { code: 'ArrowUp', label: 'Jump (Up Arrow / I)', renderIcon: () => <ArrowUp className="h-3.5 w-3.5" /> },
  { code: 'ArrowDown', label: 'Crouch (Down Arrow / K)', renderIcon: () => <ArrowDown className="h-3.5 w-3.5" /> },
  { code: 'Space', label: 'Super High Jump (Space)', renderIcon: () => <Rocket className="h-3.5 w-3.5" /> },
];

const KEYBOARD_POSE_CONTROLS: KeyControlDef[] = [
  { code: 'KeyQ', label: 'Raise Left Arm (Q)', renderIcon: () => <PoseSilhouette variant="Q" /> },
  { code: 'KeyW', label: 'Raise Right Arm (W)', renderIcon: () => <PoseSilhouette variant="W" /> },
  { code: 'KeyE', label: 'Raise Both Arms (E)', renderIcon: () => <PoseSilhouette variant="E" /> },
  { code: 'KeyA', label: 'Raise Left Leg (A)', renderIcon: () => <PoseSilhouette variant="A" /> },
  { code: 'KeyS', label: 'Raise Right Leg (S)', renderIcon: () => <PoseSilhouette variant="S" /> },
  { code: 'KeyD', label: 'Raise Both Legs (D)', renderIcon: () => <PoseSilhouette variant="D" /> },
  { code: 'KeyU', label: 'Lean Left (U)', renderIcon: () => <PoseSilhouette variant="U" /> },
  { code: 'KeyO', label: 'Lean Right (O)', renderIcon: () => <PoseSilhouette variant="O" /> },
  { code: 'KeyZ', label: 'Lie Down Left (Z)', renderIcon: () => <PoseSilhouette variant="Z" /> },
  { code: 'KeyX', label: 'Lie Down Right (X)', renderIcon: () => <PoseSilhouette variant="X" /> },
];

interface MotionDef {
  id: Exclude<AnimationPreset, 'none'>;
  label: string;
  renderIcon: () => ReactNode;
}

const BASIC_MOTIONS: MotionDef[] = [
  { id: 'angguk', label: 'Nod', renderIcon: () => <Smile className="h-3.5 w-3.5" /> },
  { id: 'gelengKepala', label: 'Shake Head', renderIcon: () => <MoveHorizontal className="h-3.5 w-3.5" /> },
  { id: 'tepukTangan', label: 'Clap Hands', renderIcon: () => <ClapIcon /> },
  { id: 'pemanasan', label: 'Body Warm-Up', renderIcon: () => <HeartPulse className="h-3.5 w-3.5" /> },
  { id: 'melambaiKiri', label: 'Wave Left', renderIcon: () => <Hand className="h-3.5 w-3.5 -scale-x-100" /> },
  { id: 'melambaiKanan', label: 'Wave Right', renderIcon: () => <Hand className="h-3.5 w-3.5" /> },
  { id: 'kupuKupu', label: 'Butterfly Wings', renderIcon: () => <Feather className="h-3.5 w-3.5" /> },
  { id: 'jalan', label: 'Walk', renderIcon: () => <Footprints className="h-3.5 w-3.5" /> },
  { id: 'lari', label: 'Run', renderIcon: () => <Wind className="h-3.5 w-3.5" /> },
  { id: 'lompat', label: 'Jump', renderIcon: () => <MoveVertical className="h-3.5 w-3.5" /> },
  { id: 'pukulKiri', label: 'Punch Left', renderIcon: () => <Swords className="h-3.5 w-3.5 -scale-x-100" /> },
  { id: 'pukulKanan', label: 'Punch Right', renderIcon: () => <Swords className="h-3.5 w-3.5" /> },
  { id: 'tendangKiri', label: 'Kick Left', renderIcon: () => <Zap className="h-3.5 w-3.5 -scale-x-100" /> },
  { id: 'tendangKanan', label: 'Kick Right', renderIcon: () => <Zap className="h-3.5 w-3.5" /> },
];

const VARIATION_MOTIONS: MotionDef[] = [
  { id: 'joget', label: 'Dance', renderIcon: () => <Disc3 className="h-3.5 w-3.5" /> },
  { id: 'senam', label: 'Aerobics', renderIcon: () => <Activity className="h-3.5 w-3.5" /> },
  { id: 'silat', label: 'Martial Arts', renderIcon: () => <Shield className="h-3.5 w-3.5" /> },
  { id: 'terbang', label: 'Fly', renderIcon: () => <Plane className="h-3.5 w-3.5" /> },
  { id: 'goyangKocak', label: 'Funny Wiggle', renderIcon: () => <Sparkles className="h-3.5 w-3.5" /> },
  { id: 'jogetItik', label: 'Duck Dance', renderIcon: () => <Bird className="h-3.5 w-3.5" /> },
  { id: 'robotLucu', label: 'Cute Robot', renderIcon: () => <Bot className="h-3.5 w-3.5" /> },
  { id: 'saltoKiri', label: 'Cartwheel Left', renderIcon: () => <RotateCcw className="h-3.5 w-3.5" /> },
  { id: 'saltoKanan', label: 'Cartwheel Right', renderIcon: () => <RotateCw className="h-3.5 w-3.5" /> },
  { id: 'jalanTerbalik', label: 'Upside-Down Walk', renderIcon: () => <FlipVertical2 className="h-3.5 w-3.5" /> },
  { id: 'pestaGila', label: 'Crazy Party', renderIcon: () => <PartyPopper className="h-3.5 w-3.5" /> },
];

const TIKTOK_MOTIONS: MotionDef[] = [
  { id: 'tiktokPargoy', label: 'TikTok Viral: Pargoy Dance', renderIcon: () => <Flame className="h-3.5 w-3.5" /> },
  { id: 'tiktokSlickback', label: 'TikTok Viral: Slickback', renderIcon: () => <Waves className="h-3.5 w-3.5" /> },
  { id: 'tiktokJedagJedug', label: 'TikTok Viral: Beat Drop', renderIcon: () => <Radio className="h-3.5 w-3.5" /> },
];

const DANGDUT_MOTIONS: MotionDef[] = [
  { id: 'dangdutKopling', label: 'Dangdut Remix: Clutch Pull', renderIcon: () => <Drum className="h-3.5 w-3.5" /> },
  { id: 'dangdutKocok', label: 'Dangdut Remix: Drilling Move', renderIcon: () => <Disc className="h-3.5 w-3.5" /> },
  { id: 'dangdutGergaji', label: 'Dangdut Remix: Sawing Move', renderIcon: () => <Guitar className="h-3.5 w-3.5" /> },
  { id: 'dangdutCendol', label: 'Dangdut Remix: Cendol Groove', renderIcon: () => <AudioWaveform className="h-3.5 w-3.5" /> },
  { id: 'dangdutPatahPatah', label: 'Dangdut Remix: Breakbeat Koplo', renderIcon: () => <Headphones className="h-3.5 w-3.5" /> },
];

const EDM_MOTIONS: MotionDef[] = [
  { id: 'edmSalto', label: 'EDM Dance: Salto Rave', renderIcon: () => <Orbit className="h-3.5 w-3.5" /> },
  { id: 'edmShuffle', label: 'EDM Dance: Shuffle', renderIcon: () => <Shuffle className="h-3.5 w-3.5" /> },
  { id: 'edmIndia', label: 'EDM Dance: Indian Bhangra', renderIcon: () => <Sun className="h-3.5 w-3.5" /> },
];

const ICON_BTN_BASE =
  'inline-flex h-6 w-6 sm:h-7 sm:w-7 items-center justify-center rounded-lg border transition-colors shrink-0 select-none touch-none focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#C2410C]';

const GROUP_STYLES = {
  lane: {
    idle: 'border-stone-400/35 bg-stone-100/75 text-stone-700 hover:bg-stone-200/80 dark:border-stone-500/35 dark:bg-stone-800/75 dark:text-stone-200 dark:hover:bg-stone-700/80',
    active: 'border-stone-700 bg-stone-700 text-white',
    centerActive: 'border-stone-500/60 bg-stone-200/85 text-stone-900 dark:border-stone-400/50 dark:bg-stone-700/85 dark:text-stone-100',
  },
  nav: {
    idle: 'border-sky-400/35 bg-sky-50/75 text-sky-700 hover:bg-sky-100/85 dark:border-sky-500/35 dark:bg-sky-950/55 dark:text-sky-200 dark:hover:bg-sky-900/70',
    active: 'border-sky-600 bg-sky-600 text-white',
  },
  pose: {
    idle: 'border-indigo-400/35 bg-indigo-50/75 text-indigo-700 hover:bg-indigo-100/85 dark:border-indigo-500/35 dark:bg-indigo-950/55 dark:text-indigo-200 dark:hover:bg-indigo-900/70',
    active: 'border-indigo-600 bg-indigo-600 text-white',
  },
  basic: {
    idle: 'border-emerald-400/35 bg-emerald-50/75 text-emerald-700 hover:bg-emerald-100/85 dark:border-emerald-500/35 dark:bg-emerald-950/55 dark:text-emerald-200 dark:hover:bg-emerald-900/70',
    active: 'border-emerald-600 bg-emerald-600 text-white',
  },
  variation: {
    idle: 'border-orange-400/35 bg-orange-50/75 text-orange-800 hover:bg-orange-100/85 dark:border-orange-500/35 dark:bg-orange-950/55 dark:text-orange-200 dark:hover:bg-orange-900/70',
    active: 'border-[#C2410C] bg-[#C2410C] text-white',
  },
  tiktok: {
    idle: 'border-rose-400/35 bg-rose-50/75 text-rose-700 hover:bg-rose-100/85 dark:border-rose-500/35 dark:bg-rose-950/55 dark:text-rose-200 dark:hover:bg-rose-900/70',
    active: 'border-rose-600 bg-rose-600 text-white',
  },
  dangdut: {
    idle: 'border-amber-400/35 bg-amber-50/75 text-amber-800 hover:bg-amber-100/85 dark:border-amber-500/35 dark:bg-amber-950/55 dark:text-amber-200 dark:hover:bg-amber-900/70',
    active: 'border-amber-600 bg-amber-600 text-white',
  },
  edm: {
    idle: 'border-purple-400/35 bg-purple-50/75 text-purple-700 hover:bg-purple-100/85 dark:border-purple-500/35 dark:bg-purple-950/55 dark:text-purple-200 dark:hover:bg-purple-900/70',
    active: 'border-purple-600 bg-purple-600 text-white',
  },
};

export function ControlDock({
  visible,
  isLandscape,
  isDarkStage,
  activeLane,
  onMoveLeft,
  onMoveCenter,
  onMoveRight,
  preset,
  onSelectPreset,
  activeVirtualKeys,
  onVirtualKeyChange,
}: ControlDockProps) {
  if (!visible) return null;

  const activeKeySet = new Set(activeVirtualKeys);

  const renderKeyButton = (
    { code, label, renderIcon }: KeyControlDef,
    tone: { idle: string; active: string }
  ) => {
    const pressed = activeKeySet.has(code);
    return (
      <button
        key={code}
        type="button"
        aria-label={label}
        title={label}
        aria-pressed={pressed}
        onPointerDown={() => onVirtualKeyChange(code, true)}
        onPointerUp={() => onVirtualKeyChange(code, false)}
        onPointerLeave={() => onVirtualKeyChange(code, false)}
        onPointerCancel={() => onVirtualKeyChange(code, false)}
        className={`${ICON_BTN_BASE} ${pressed ? tone.active : tone.idle}`}
      >
        {renderIcon()}
      </button>
    );
  };

  const renderMotionButton = (
    { id, label, renderIcon }: MotionDef,
    tone: { idle: string; active: string }
  ) => {
    const active = preset === id;
    return (
      <button
        key={id}
        type="button"
        onClick={() => onSelectPreset(active ? 'none' : id)}
        aria-label={label}
        title={label}
        aria-pressed={active}
        className={`${ICON_BTN_BASE} ${active ? tone.active : tone.idle}`}
      >
        {renderIcon()}
      </button>
    );
  };

  const dockBorderClass = isDarkStage ? 'border-white/20' : 'border-stone-900/20';
  const vDividerClass = isDarkStage ? 'bg-white/20' : 'bg-stone-900/20';
  const renderDivider = (key: string) => (
    <span
      key={key}
      aria-hidden="true"
      className={`mx-[1px] sm:mx-0.5 h-4 sm:h-5 w-px shrink-0 ${vDividerClass}`}
    />
  );

  return (
    <div
      className={`pointer-events-none fixed inset-x-0 z-20 flex flex-col items-center px-1.5 sm:px-3 ${
        isLandscape ? 'bottom-1.5 sm:bottom-2' : 'bottom-6'
      }`}
    >
      <section
        aria-label="Puppet Motion Menu"
        data-testid="control-dock"
        className={`pointer-events-auto w-fit max-w-full rounded-2xl border ${dockBorderClass} bg-transparent px-1.5 py-1 sm:px-2 sm:py-1.5`}
      >
        <div className="flex flex-wrap-reverse items-center justify-center gap-[2px] sm:gap-1">
          {isLandscape && (
            <>
              <button
                type="button"
                onClick={onMoveLeft}
                aria-label="Shift Left"
                title="Shift Left"
                aria-pressed={activeLane === 'left'}
                className={`${ICON_BTN_BASE} ${
                  activeLane === 'left' ? GROUP_STYLES.lane.active : GROUP_STYLES.lane.idle
                }`}
              >
                <AlignLeft className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={onMoveCenter}
                aria-label="Return to Center Screen"
                title="Center Screen"
                aria-pressed={activeLane === 'center'}
                className={`${ICON_BTN_BASE} ${
                  activeLane === 'center' ? GROUP_STYLES.lane.centerActive : GROUP_STYLES.lane.idle
                }`}
              >
                <AlignCenter className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={onMoveRight}
                aria-label="Shift Right"
                title="Shift Right"
                aria-pressed={activeLane === 'right'}
                className={`${ICON_BTN_BASE} ${
                  activeLane === 'right' ? GROUP_STYLES.lane.active : GROUP_STYLES.lane.idle
                }`}
              >
                <AlignRight className="h-3.5 w-3.5" />
              </button>
              {renderDivider('div-lane')}
            </>
          )}

          {KEYBOARD_NAV_CONTROLS.map((ctrl) => renderKeyButton(ctrl, GROUP_STYLES.nav))}
          {renderDivider('div-nav')}
          {KEYBOARD_POSE_CONTROLS.map((ctrl) => renderKeyButton(ctrl, GROUP_STYLES.pose))}
          {renderDivider('div-pose')}
          {BASIC_MOTIONS.map((motion) => renderMotionButton(motion, GROUP_STYLES.basic))}
          {renderDivider('div-basic')}
          {VARIATION_MOTIONS.map((motion) => renderMotionButton(motion, GROUP_STYLES.variation))}
          {renderDivider('div-var')}
          {TIKTOK_MOTIONS.map((motion) => renderMotionButton(motion, GROUP_STYLES.tiktok))}
          {renderDivider('div-tiktok')}
          {DANGDUT_MOTIONS.map((motion) => renderMotionButton(motion, GROUP_STYLES.dangdut))}
          {renderDivider('div-dangdut')}
          {EDM_MOTIONS.map((motion) => renderMotionButton(motion, GROUP_STYLES.edm))}
        </div>
      </section>
    </div>
  );
}
