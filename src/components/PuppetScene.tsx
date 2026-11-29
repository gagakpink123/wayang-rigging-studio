import { OrbitControls } from '@react-three/drei';
import { Canvas, ThreeEvent, useFrame, useThree } from '@react-three/fiber';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import {
  createGradientBackgroundTexture,
  type BackgroundSettings,
} from '../stage/backgroundConfig';
import { getContactShadowTexture } from '../puppet/paperCutout';
import {
  BOTTOM_CENTER_OFFSET_Y,
  computeDraggedLimbAngle,
  createInitialPhysicsState,
  haltPuppetMotion,
  normalizeAngle,
  PC_JUMP_DURATION,
  resetPhysicsState,
  stepPuppetPhysics,
  TOP_CENTER_OFFSET_Y,
  type AnimationPreset,
  type CenterPosition,
  type DragTarget,
  type PcControlInput,
  type PuppetPhysicsState,
} from '../puppet/physics';
import {
  computeBodyJointLocalPos,
  computeLimbMeshOffset,
  computePivotWorldPos,
  LIMB_IDS,
  type LimbId,
  type PuppetRigConfig,
} from '../puppet/rigConfig';
import { scheduleAfterDraw } from '../stage/softwareWebgl';
import { puppetSound } from '../puppet/soundEngine';
import { PaperPartMesh } from './PaperPartMesh';

export interface PuppetSceneProps {
  rigConfig: PuppetRigConfig;
  gravityEnabled: boolean;
  autoCenterEnabled: boolean;
  centerPosition?: CenterPosition;
  lockUpright?: boolean;
  targetBodyX: number | null;
  preset: AnimationPreset;
  background: BackgroundSettings;
  resetPoseSignal: number;
  resetZoomSignal: number;
  haltMotionSignal?: number;
  isRecording: boolean;
  recordFps?: 30 | 60;
  isSoftwareGl: boolean;
  activeVirtualKeys?: ReadonlyArray<string>;
  backdropCanvasRef?: React.RefObject<HTMLCanvasElement | null>;
  onStopPreset: () => void;
  onClearTargetBodyX: () => void;
  onCanvasReady: (canvas: HTMLCanvasElement) => void;
}

const DEFAULT_CAM_TARGET = new THREE.Vector3(0, 2.02, 0);
const DRAG_PLANE = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
const _raycaster = new THREE.Raycaster();
const _ndc = new THREE.Vector2();
const _hitPoint = new THREE.Vector3();

const POSE_CONTROL_CODES = new Set([
  'KeyQ',
  'KeyW',
  'KeyE',
  'KeyA',
  'KeyS',
  'KeyD',
  'KeyU',
  'KeyO',
  'KeyZ',
  'KeyX',
]);

const PC_CONTROL_CODES = new Set([
  'ArrowLeft',
  'ArrowRight',
  'ArrowUp',
  'ArrowDown',
  'KeyJ',
  'KeyL',
  'KeyI',
  'KeyK',
  'Space',
  ...POSE_CONTROL_CODES,
]);

function computeResponsiveFraming(aspect: number): {
  camZ: number;
  camY: number;
  targetY: number;
} {
  const safeAspect = Math.max(0.38, aspect);
  if (safeAspect < 0.85) {
    // Portrait mobile: pull back slightly and shift target lower so the puppet sits centered
    // with generous whitespace between the top controls and the raised bottom motion dock
    const zForPortrait = 2.45 / (Math.tan(THREE.MathUtils.degToRad(20)) * safeAspect);
    return {
      camZ: Math.max(13.8, Math.min(16.2, zForPortrait)),
      camY: 1.9,
      targetY: 1.84,
    };
  }
  // Landscape / desktop framing
  const zForWidth = 1.98 / (Math.tan(THREE.MathUtils.degToRad(20)) * safeAspect);
  return {
    camZ: Math.max(9.1, Math.min(14.6, zForWidth)),
    camY: 2.08,
    targetY: DEFAULT_CAM_TARGET.y,
  };
}

function StageBackground({
  background,
  isRecording,
  backdropCanvasRef,
}: {
  background: BackgroundSettings;
  isRecording: boolean;
  backdropCanvasRef?: React.RefObject<HTMLCanvasElement | null>;
}) {
  const { scene, invalidate } = useThree();
  const parallaxTexRef = useRef<THREE.CanvasTexture | null>(null);

  useEffect(() => {
    let ownedTex: THREE.CanvasTexture | null = null;
    parallaxTexRef.current = null;

    if (isRecording) {
      if (background.mode === 'solid') {
        scene.background = new THREE.Color(background.solidColor);
      } else if (background.mode === 'parallax' && backdropCanvasRef?.current) {
        ownedTex = new THREE.CanvasTexture(backdropCanvasRef.current);
        ownedTex.colorSpace = THREE.SRGBColorSpace;
        ownedTex.needsUpdate = true;
        parallaxTexRef.current = ownedTex;
        scene.background = ownedTex;
      } else {
        ownedTex = createGradientBackgroundTexture(
          background.gradientFrom,
          background.gradientTo,
          background.gradientDirection
        );
        scene.background = ownedTex;
      }
    } else {
      scene.background = null;
    }
    invalidate();

    return () => {
      parallaxTexRef.current = null;
      ownedTex?.dispose();
    };
  }, [background, isRecording, backdropCanvasRef, scene, invalidate]);

  useFrame(() => {
    if (isRecording && background.mode === 'parallax' && parallaxTexRef.current) {
      parallaxTexRef.current.needsUpdate = true;
    }
  });

  return null;
}

function PuppetStageContent({
  rigConfig,
  gravityEnabled,
  autoCenterEnabled,
  centerPosition = 'center',
  lockUpright = false,
  targetBodyX,
  preset,
  background,
  resetPoseSignal,
  resetZoomSignal,
  haltMotionSignal = 0,
  isRecording,
  recordFps = 60,
  isSoftwareGl,
  activeVirtualKeys = [],
  backdropCanvasRef,
  onStopPreset,
  onClearTargetBodyX,
  wrapElRef,
}: Omit<PuppetSceneProps, 'onCanvasReady'> & {
  wrapElRef: React.RefObject<HTMLDivElement | null>;
}) {
  const { camera, gl, size, invalidate } = useThree();
  const controlsRef = useRef<OrbitControlsImpl | null>(null);

  const bodyGroupRef = useRef<THREE.Group | null>(null);
  const contactShadowRef = useRef<THREE.Mesh | null>(null);
  const limbGroupRefs = useRef<Record<LimbId, THREE.Group | null>>({
    tanganKiri: null,
    tanganKanan: null,
    kakiKiri: null,
    kakiKanan: null,
  });

  const physicsRef = useRef<PuppetPhysicsState>(createInitialPhysicsState(rigConfig));
  const rigConfigRef = useRef(rigConfig);
  rigConfigRef.current = rigConfig;
  const presetRef = useRef(preset);
  presetRef.current = preset;
  const onStopPresetRef = useRef(onStopPreset);
  onStopPresetRef.current = onStopPreset;
  const onClearTargetBodyXRef = useRef(onClearTargetBodyX);
  onClearTargetBodyXRef.current = onClearTargetBodyX;

  const pcRef = useRef<{
    keysDown: Set<string>;
    virtualKeysDown: Set<string>;
    virtualPulseUntil: Map<string, number>;
    mouseAction: -1 | 0 | 1 | 'crouch';
    mousePointerDown: boolean;
    mousePulseUntilMs: number;
    jumpElapsed: number | null;
    superJumpActive: boolean;
    superJumpPending: boolean;
    walkTime: number;
    lastDebugAttrAtMs: number;
  }>({
    keysDown: new Set(),
    virtualKeysDown: new Set(),
    virtualPulseUntil: new Map(),
    mouseAction: 0,
    mousePointerDown: false,
    mousePulseUntilMs: 0,
    jumpElapsed: null,
    superJumpActive: false,
    superJumpPending: false,
    walkTime: 0,
    lastDebugAttrAtMs: 0,
  });

  const dragRef = useRef<{
    target: DragTarget;
    grabOffsetX: number;
    grabOffsetY: number;
    grabAngleOffset: number;
    lastTime: number;
    isRotate: boolean;
    pivotWorldX?: number;
    pivotWorldY?: number;
  }>({
    target: null,
    grabOffsetX: 0,
    grabOffsetY: 0,
    grabAngleOffset: 0,
    lastTime: 0,
    isRotate: false,
  });

  const touchRotateRef = useRef<{
    active: boolean;
    initialTouchAngle: number;
    initialBodyAngle: number;
    lastSoundAngle: number;
  }>({
    active: false,
    initialTouchAngle: 0,
    initialBodyAngle: 0,
    lastSoundAngle: 0,
  });

  const [hoveredPart, setHoveredPart] = useState<DragTarget>(null);
  const [activeDrag, setActiveDrag] = useState<DragTarget>(null);

  const presetStartTimeRef = useRef(0);
  const zoomResettingRef = useRef(false);
  const lastFrameMsRef = useRef(performance.now());
  const prevAspectRef = useRef<number | null>(null);
  const prevCenterPosRef = useRef<CenterPosition>(centerPosition);
  const verticalReturnTargetRef = useRef<number | null>(null);

  const contactShadowTex = useMemo(() => getContactShadowTexture(), []);
  const responsiveFraming = useMemo(
    () => computeResponsiveFraming(size.width / Math.max(1, size.height)),
    [size.width, size.height]
  );

  // Sesuaikan jarak kamera otomatis saat pertama kali muat atau ukuran layar perangkat berubah drastis
  useEffect(() => {
    const aspect = size.width / Math.max(1, size.height);
    if (prevAspectRef.current === null || Math.abs(prevAspectRef.current - aspect) > 0.05) {
      prevAspectRef.current = aspect;
      const framing = computeResponsiveFraming(aspect);
      camera.position.set(0, framing.camY, framing.camZ);
      if (controlsRef.current) {
        controlsRef.current.target.set(0, framing.targetY, 0);
        controlsRef.current.update();
      }
      invalidate();
    }
  }, [size.width, size.height, camera, invalidate]);

  // Sinkronisasi kursor
  useEffect(() => {
    if (activeDrag) {
      document.body.style.cursor = 'grabbing';
    } else if (hoveredPart) {
      document.body.style.cursor = 'grab';
    } else {
      document.body.style.cursor = 'default';
    }
    return () => {
      document.body.style.cursor = 'default';
    };
  }, [hoveredPart, activeDrag]);

  // Reset posisi ke awal & tengah layar
  useEffect(() => {
    if (resetPoseSignal === 0) return;
    resetPhysicsState(physicsRef.current, rigConfigRef.current);
    applyTransformsToScene(physicsRef.current);
    puppetSound.play('rivet-click', { volume: 0.45 });
    invalidate();
  }, [resetPoseSignal, invalidate]);

  // Atur suara musik & efek gerakan saat preset berubah
  useEffect(() => {
    presetStartTimeRef.current = performance.now() / 1000;
    if (preset === 'none') {
      puppetSound.stopLoop();
    } else if (preset === 'angguk') {
      puppetSound.stopLoop();
      puppetSound.play('boing-sfx', { volume: 0.65, cooldownMs: 120 });
    } else if (preset === 'tepukTangan') {
      puppetSound.stopLoop();
      puppetSound.play('clap-sfx', { volume: 0.78, cooldownMs: 120 });
    } else if (preset === 'lompat') {
      puppetSound.stopLoop();
      puppetSound.play('jump-whoosh', { volume: 0.72, cooldownMs: 120 });
    } else if (
      preset === 'melambaiKanan' ||
      preset === 'melambaiKiri' ||
      preset === 'kupuKupu' ||
      preset === 'terbang' ||
      preset === 'gelengKepala' ||
      preset === 'pemanasan'
    ) {
      puppetSound.stopLoop();
      puppetSound.play('wave-flutter', { volume: 0.66, cooldownMs: 150 });
    } else if (preset === 'jalan') {
      puppetSound.startLoop('footstep-walk', 1.0, 0.62, false);
    } else if (preset === 'lari') {
      puppetSound.startLoop('footstep-walk', 1.6, 0.68, false);
    } else if (preset === 'jalanTerbalik') {
      puppetSound.startLoop('footstep-walk', 1.18, 0.6, false);
    } else if (preset === 'tendangKiri' || preset === 'tendangKanan') {
      puppetSound.startLoop('hero-groove', 1.04, 0.45, true);
      puppetSound.play('kick-hit', { volume: 0.72, cooldownMs: 120 });
    } else if (preset === 'pukulKiri' || preset === 'pukulKanan') {
      puppetSound.startLoop('hero-groove', 1.12, 0.45, true);
      puppetSound.play('punch-snap', { volume: 0.74, cooldownMs: 120 });
    } else if (preset === 'saltoKiri' || preset === 'saltoKanan') {
      puppetSound.startLoop('hero-groove', 1.0, 0.45, true);
      puppetSound.play('flip-spin', { volume: 0.7, cooldownMs: 150 });
    } else if (preset === 'senam' || preset === 'robotLucu') {
      puppetSound.startLoop('robot-funk', 1.0, 0.5, true);
    } else if (
      preset === 'goyangKocak' ||
      preset === 'jogetItik' ||
      preset === 'pestaGila'
    ) {
      puppetSound.startLoop('duck-boing', 1.0, 0.52, true);
    } else if (preset === 'tiktokPargoy') {
      puppetSound.startLoop('tiktok-pargoy', 1.0, 0.56, true);
    } else if (preset === 'tiktokSlickback') {
      puppetSound.startLoop('tiktok-slickback', 1.0, 0.56, true);
    } else if (preset === 'tiktokJedagJedug') {
      puppetSound.startLoop('tiktok-jedagjedug', 1.0, 0.58, true);
    } else if (preset === 'dangdutKopling') {
      puppetSound.startLoop('dangdut-koplo', 1.0, 0.58, true);
    } else if (preset === 'dangdutKocok') {
      puppetSound.startLoop('dangdut-ngebor', 1.0, 0.58, true);
    } else if (preset === 'dangdutGergaji') {
      puppetSound.startLoop('dangdut-gergaji', 1.0, 0.58, true);
    } else if (preset === 'dangdutCendol') {
      puppetSound.startLoop('dangdut-cendol', 1.0, 0.58, true);
    } else if (preset === 'dangdutPatahPatah') {
      puppetSound.startLoop('dangdut-breakbeat', 1.0, 0.58, true);
    } else if (preset === 'edmSalto') {
      puppetSound.startLoop('edm-salto', 1.0, 0.58, true);
    } else if (preset === 'edmShuffle') {
      puppetSound.startLoop('edm-shuffle', 1.0, 0.58, true);
    } else if (preset === 'edmIndia') {
      puppetSound.startLoop('edm-india', 1.0, 0.58, true);
    } else {
      // Joget memakai tema musik latar pilihan pengguna (Ceria / Klasik / Modern)
      puppetSound.startLoop('theme', 1.0, 0.52, true);
    }
    invalidate();
  }, [preset, invalidate]);

  // Reset zoom ke ukuran pas layar
  useEffect(() => {
    if (resetZoomSignal === 0) return;
    zoomResettingRef.current = true;
    invalidate();
  }, [resetZoomSignal, invalidate]);

  useEffect(() => {
    if (prevCenterPosRef.current !== centerPosition) {
      if (centerPosition === 'center' && autoCenterEnabled) {
        verticalReturnTargetRef.current = rigConfigRef.current.body.baseWorldY;
      } else {
        verticalReturnTargetRef.current = null;
      }
      prevCenterPosRef.current = centerPosition;
    }
    invalidate();
  }, [gravityEnabled, autoCenterEnabled, centerPosition, targetBodyX, background, isRecording, invalidate]);

  const applyTransformsToScene = useCallback((st: PuppetPhysicsState) => {
    if (bodyGroupRef.current) {
      bodyGroupRef.current.position.set(st.bodyX, st.bodyY, rigConfigRef.current.body.z);
      bodyGroupRef.current.rotation.set(0, 0, st.bodyAngle);
    }
    for (const id of LIMB_IDS) {
      const grp = limbGroupRefs.current[id];
      if (grp) {
        grp.rotation.set(0, 0, st.limbs[id].angle);
      }
    }
    if (contactShadowRef.current) {
      const heightAboveFloor = Math.max(0, st.bodyY - rigConfigRef.current.body.baseWorldY);
      const scale = Math.max(0.42, 1 - heightAboveFloor * 0.16);
      const opacity = Math.max(0.05, 0.24 * Math.exp(-heightAboveFloor * 0.45));
      contactShadowRef.current.position.set(st.bodyX, 0.004, -0.05);
      contactShadowRef.current.scale.set(scale, scale * 0.3, 1);
      const mat = contactShadowRef.current.material as THREE.MeshBasicMaterial;
      mat.opacity = opacity;
    }
  }, []);

  // Gestur rotasi 2 touchscreen (memutar objek wayang bebas 360 derajat dengan 2 jari)
  useEffect(() => {
    const el = wrapElRef.current;
    if (!el) return;

    const getTouchAngle = (t0: Touch, t1: Touch) => {
      // Invert deltaY karena koordinat layar browser Y bertambah ke bawah sementara Three.js Y bertambah ke atas
      return Math.atan2(-(t1.clientY - t0.clientY), t1.clientX - t0.clientX);
    };

    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 2) {
        const t0 = e.touches[0];
        const t1 = e.touches[1];
        const angle = getTouchAngle(t0, t1);
        touchRotateRef.current = {
          active: true,
          initialTouchAngle: angle,
          initialBodyAngle: physicsRef.current.bodyAngle,
          lastSoundAngle: physicsRef.current.bodyAngle,
        };
        if (controlsRef.current) {
          controlsRef.current.enabled = false;
        }
        puppetSound.unlockAndPreload();
        puppetSound.play('rivet-click', { volume: 0.35, cooldownMs: 120 });
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (!touchRotateRef.current.active || e.touches.length < 2) return;
      const t0 = e.touches[0];
      const t1 = e.touches[1];
      const angle = getTouchAngle(t0, t1);
      const delta = angle - touchRotateRef.current.initialTouchAngle;
      const nextBodyAngle = normalizeAngle(touchRotateRef.current.initialBodyAngle + delta);

      physicsRef.current.bodyAngle = nextBodyAngle;
      physicsRef.current.velAngle = 0;

      if (Math.abs(nextBodyAngle - touchRotateRef.current.lastSoundAngle) > 0.42) {
        touchRotateRef.current.lastSoundAngle = nextBodyAngle;
        puppetSound.play('paper-swing', { volume: 0.35, cooldownMs: 180 });
      }

      applyTransformsToScene(physicsRef.current);
      invalidate();
    };

    const handleTouchEnd = (e: TouchEvent) => {
      if (touchRotateRef.current.active && e.touches.length < 2) {
        touchRotateRef.current.active = false;
        if (controlsRef.current && dragRef.current.target === null) {
          controlsRef.current.enabled = true;
        }
        invalidate();
      }
    };

    el.addEventListener('touchstart', handleTouchStart, { passive: true });
    el.addEventListener('touchmove', handleTouchMove, { passive: true });
    el.addEventListener('touchend', handleTouchEnd, { passive: true });
    el.addEventListener('touchcancel', handleTouchEnd, { passive: true });

    return () => {
      el.removeEventListener('touchstart', handleTouchStart);
      el.removeEventListener('touchmove', handleTouchMove);
      el.removeEventListener('touchend', handleTouchEnd);
      el.removeEventListener('touchcancel', handleTouchEnd);
    };
  }, [applyTransformsToScene, invalidate, wrapElRef]);

  // Hentikan seluruh gerakan aktif seketika saat tombol Stop All ditekan
  useEffect(() => {
    if (haltMotionSignal === 0) return;
    const pc = pcRef.current;
    pc.keysDown.clear();
    pc.virtualKeysDown.clear();
    pc.virtualPulseUntil.clear();
    pc.mouseAction = 0;
    pc.mousePointerDown = false;
    pc.mousePulseUntilMs = 0;
    pc.jumpElapsed = null;
    pc.superJumpActive = false;
    pc.superJumpPending = false;
    zoomResettingRef.current = false;

    haltPuppetMotion(physicsRef.current, rigConfigRef.current);
    applyTransformsToScene(physicsRef.current);
    puppetSound.stopAll();
    invalidate();
  }, [haltMotionSignal, applyTransformsToScene, invalidate]);

  const clientToWorldXY = useCallback(
    (clientX: number, clientY: number): { x: number; y: number } | null => {
      const rect = gl.domElement.getBoundingClientRect();
      _ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      _ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      _raycaster.setFromCamera(_ndc, camera);
      const hit = _raycaster.ray.intersectPlane(DRAG_PLANE, _hitPoint);
      if (!hit) return null;
      return { x: hit.x, y: hit.y };
    },
    [camera, gl]
  );

  // Kontrol Interaktif PC: Keyboard (Panah / J-K-I-L / Q-W-E-A-S-D-U-O-Z-X / Space)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey
      ) {
        return;
      }
      if (!PC_CONTROL_CODES.has(e.code)) return;

      if (e.code.startsWith('Arrow') || e.code === 'Space') {
        e.preventDefault();
      }
      puppetSound.unlockAndPreload();

      const pc = pcRef.current;
      const firstPress = !pc.keysDown.has(e.code);
      pc.keysDown.add(e.code);

      if (presetRef.current !== 'none') {
        onStopPresetRef.current();
      }
      if (
        e.code === 'ArrowLeft' ||
        e.code === 'ArrowRight' ||
        e.code === 'KeyJ' ||
        e.code === 'KeyL'
      ) {
        onClearTargetBodyXRef.current();
      }
      if ((e.code === 'ArrowUp' || e.code === 'KeyI') && firstPress && pc.jumpElapsed === null) {
        pc.jumpElapsed = 0;
        puppetSound.play('jump-whoosh', { volume: 0.52, cooldownMs: 160 });
      }
      if (e.code === 'Space' && firstPress && !pc.superJumpActive) {
        pc.superJumpPending = true;
        pc.superJumpActive = true;
        puppetSound.play('jump-whoosh', {
          volume: 0.72,
          playbackRate: 1.18,
          cooldownMs: 250,
        });
      }
      if (firstPress && POSE_CONTROL_CODES.has(e.code)) {
        puppetSound.play('paper-swing', { volume: 0.34, cooldownMs: 110 });
      }
      invalidate();
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (pcRef.current.keysDown.delete(e.code)) {
        invalidate();
      }
    };

    const handleBlurOrRelease = () => {
      const pc = pcRef.current;
      pc.keysDown.clear();
      pc.mousePointerDown = false;
      invalidate();
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlurOrRelease);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlurOrRelease);
    };
  }, [invalidate]);

  // Sinkronisasi tombol kontrol virtual di layar agar perilakunya identik dengan keyboard PC
  useEffect(() => {
    const pc = pcRef.current;
    const now = performance.now();
    const nextSet = new Set(activeVirtualKeys);

    for (const code of nextSet) {
      const firstPress = !pc.virtualKeysDown.has(code);
      if (firstPress) {
        puppetSound.unlockAndPreload();
        if (presetRef.current !== 'none') {
          onStopPresetRef.current();
        }
        if (code === 'ArrowLeft' || code === 'ArrowRight' || code === 'KeyJ' || code === 'KeyL') {
          onClearTargetBodyXRef.current();
        }
        if ((code === 'ArrowUp' || code === 'KeyI') && pc.jumpElapsed === null) {
          pc.jumpElapsed = 0;
          puppetSound.play('jump-whoosh', { volume: 0.52, cooldownMs: 160 });
        } else if (code === 'Space' && !pc.superJumpActive) {
          pc.superJumpPending = true;
          pc.superJumpActive = true;
          puppetSound.play('jump-whoosh', {
            volume: 0.72,
            playbackRate: 1.18,
            cooldownMs: 250,
          });
        } else if (POSE_CONTROL_CODES.has(code)) {
          puppetSound.play('paper-swing', { volume: 0.34, cooldownMs: 110 });
          pc.virtualPulseUntil.set(code, now + 420);
        } else if (code === 'ArrowDown' || code === 'ArrowLeft' || code === 'ArrowRight') {
          pc.virtualPulseUntil.set(code, now + 260);
        }
      }
    }

    pc.virtualKeysDown = nextSet;
    invalidate();
  }, [activeVirtualKeys, invalidate]);

  // Left-click mouse in stage area around puppet (Left / Right / Jump / Crouch)
  const handleStagePointerDown = useCallback(
    (e: ThreeEvent<PointerEvent>) => {
      if (e.nativeEvent.button !== 0 || dragRef.current.target !== null) return;

      const cardEl = document.getElementById('angkrek-title-card');
      if (cardEl) {
        const rect = cardEl.getBoundingClientRect();
        if (
          e.nativeEvent.clientX >= rect.left &&
          e.nativeEvent.clientX <= rect.right &&
          e.nativeEvent.clientY >= rect.top &&
          e.nativeEvent.clientY <= rect.bottom
        ) {
          const links = cardEl.querySelectorAll('a');
          for (const linkEl of links) {
            const linkRect = linkEl.getBoundingClientRect();
            if (
              e.nativeEvent.clientX >= linkRect.left &&
              e.nativeEvent.clientX <= linkRect.right &&
              e.nativeEvent.clientY >= linkRect.top &&
              e.nativeEvent.clientY <= linkRect.bottom
            ) {
              window.open(linkEl.href, '_blank', 'noopener,noreferrer');
              break;
            }
          }
          return;
        }
      }

      puppetSound.unlockAndPreload();

      const worldPt = clientToWorldXY(e.nativeEvent.clientX, e.nativeEvent.clientY);
      if (!worldPt) return;

      const st = physicsRef.current;
      const dx = worldPt.x - st.bodyX;
      const dy = worldPt.y - st.bodyY;
      const pc = pcRef.current;

      if (presetRef.current !== 'none') {
        onStopPresetRef.current();
      }

      const now = performance.now();
      if (dy > 1.35 && Math.abs(dx) < Math.max(1.85, dy * 1.15)) {
        // Klik di area sebelah atas wayang -> meloncat halus
        if (pc.jumpElapsed === null) {
          pc.jumpElapsed = 0;
          puppetSound.play('jump-whoosh', { volume: 0.52, cooldownMs: 160 });
        }
        pc.mouseAction = 0;
        pc.mousePointerDown = false;
      } else if (dy < -1.1 && Math.abs(dx) < Math.max(1.85, -dy * 1.15)) {
        // Klik di area sebelah bawah wayang -> jongkok halus
        pc.mouseAction = 'crouch';
        pc.mousePointerDown = true;
        pc.mousePulseUntilMs = now + 360;
      } else if (dx >= 0.22) {
        // Klik di area sebelah kanan wayang -> jalan perlahan ke kanan
        onClearTargetBodyXRef.current();
        pc.mouseAction = 1;
        pc.mousePointerDown = true;
        pc.mousePulseUntilMs = now + 360;
      } else if (dx <= -0.22) {
        // Klik di area sebelah kiri wayang -> jalan perlahan ke kiri
        onClearTargetBodyXRef.current();
        pc.mouseAction = -1;
        pc.mousePointerDown = true;
        pc.mousePulseUntilMs = now + 360;
      }

      invalidate();
    },
    [clientToWorldXY, invalidate]
  );

  useEffect(() => {
    const releaseStageMouse = () => {
      if (pcRef.current.mousePointerDown) {
        pcRef.current.mousePointerDown = false;
        invalidate();
      }
    };
    window.addEventListener('pointerup', releaseStageMouse);
    window.addEventListener('pointercancel', releaseStageMouse);
    return () => {
      window.removeEventListener('pointerup', releaseStageMouse);
      window.removeEventListener('pointercancel', releaseStageMouse);
    };
  }, [invalidate]);

  const startDrag = useCallback(
    (target: Exclude<DragTarget, null>, e: ThreeEvent<PointerEvent>) => {
      e.stopPropagation();
      puppetSound.unlockAndPreload();
      puppetSound.play('rivet-click', { volume: 0.48, cooldownMs: 80 });

      if (preset !== 'none') {
        onStopPreset();
      }

      const worldPt = clientToWorldXY(e.nativeEvent.clientX, e.nativeEvent.clientY);
      if (!worldPt) return;

      const st = physicsRef.current;
      const cfg = rigConfigRef.current;

      if (controlsRef.current) {
        controlsRef.current.enabled = false;
      }

      if (target === 'body') {
        const dx = worldPt.x - st.bodyX;
        const dy = worldPt.y - st.bodyY;
        const localUpPx =
          (-dx * Math.sin(st.bodyAngle) + dy * Math.cos(st.bodyAngle)) * cfg.pixelsPerUnit;
        // Jika klik di bagian atas (kepala, localUpPx > 45) dalam mode Free Rotate, putar dengan titik tumpu bawah perut.
        // Jika klik di bagian badan/torso (localUpPx <= 45), geser posisi wayang.
        const isHeadDrag = localUpPx > 45;
        const isRotateDrag =
          e.nativeEvent.shiftKey || e.nativeEvent.button === 2 || (!lockUpright && isHeadDrag);

        verticalReturnTargetRef.current = null;
        st.velX = 0;
        st.velY = 0;
        st.velAngle = 0;

        const pivotLocalY =
          -(cfg.limbs.kakiKiri.attachPx.y - cfg.body.heightPx / 2) / cfg.pixelsPerUnit;
        const pivotWorldX = st.bodyX - pivotLocalY * Math.sin(st.bodyAngle);
        const pivotWorldY = st.bodyY + pivotLocalY * Math.cos(st.bodyAngle);

        const pointerAngle = Math.atan2(worldPt.y - pivotWorldY, worldPt.x - pivotWorldX);
        dragRef.current = {
          target: 'body',
          grabOffsetX: st.bodyX - worldPt.x,
          grabOffsetY: st.bodyY - worldPt.y,
          grabAngleOffset: pointerAngle - st.bodyAngle,
          lastTime: performance.now(),
          isRotate: isRotateDrag,
          pivotWorldX,
          pivotWorldY,
        };
      } else {
        const pivot = computePivotWorldPos(
          st.bodyX,
          st.bodyY,
          st.bodyAngle,
          cfg.limbs[target],
          cfg
        );
        const pointerAngle = Math.atan2(worldPt.y - pivot.y, worldPt.x - pivot.x);
        st.limbs[target].angularVel = 0;
        dragRef.current = {
          target,
          grabOffsetX: 0,
          grabOffsetY: 0,
          grabAngleOffset: pointerAngle - (st.bodyAngle + st.limbs[target].angle),
          lastTime: performance.now(),
          isRotate: false,
        };
      }

      setActiveDrag(target);
      invalidate();
    },
    [clientToWorldXY, invalidate, onStopPreset, preset, lockUpright]
  );

  useEffect(() => {
    const handlePointerMove = (ev: PointerEvent) => {
      const drag = dragRef.current;
      if (!drag.target) return;

      const worldPt = clientToWorldXY(ev.clientX, ev.clientY);
      if (!worldPt) return;

      const now = performance.now();
      const dt = Math.max(0.008, (now - drag.lastTime) / 1000);
      drag.lastTime = now;

      const st = physicsRef.current;
      const cfg = rigConfigRef.current;

      if (drag.target === 'body') {
        if (ev.shiftKey || drag.isRotate) {
          const pX = drag.pivotWorldX ?? st.bodyX;
          const pY = drag.pivotWorldY ?? st.bodyY;
          const pointerAngle = Math.atan2(worldPt.y - pY, worldPt.x - pX);
          const nextAngle = normalizeAngle(pointerAngle - drag.grabAngleOffset);
          const instOmega = (nextAngle - st.bodyAngle) / dt;
          st.velAngle = st.velAngle * 0.45 + Math.max(-15, Math.min(15, instOmega)) * 0.55;
          st.bodyAngle = nextAngle;

          const pivotLocalY =
            -(cfg.limbs.kakiKiri.attachPx.y - cfg.body.heightPx / 2) / cfg.pixelsPerUnit;
          st.bodyX = pX + pivotLocalY * Math.sin(nextAngle);
          st.bodyY = pY - pivotLocalY * Math.cos(nextAngle);

          if (Math.abs(st.velAngle) > 2.2) {
            puppetSound.play('paper-swing', { volume: 0.35, cooldownMs: 180 });
          }
        } else {
          const nextX = Math.max(
            -cfg.stageHalfWidth,
            Math.min(cfg.stageHalfWidth, worldPt.x + drag.grabOffsetX)
          );
          const nextY = Math.max(
            -0.8,
            Math.min(5.5, worldPt.y + drag.grabOffsetY)
          );

          const instVx = (nextX - st.bodyX) / dt;
          const instVy = (nextY - st.bodyY) / dt;
          st.velX = st.velX * 0.5 + Math.max(-14, Math.min(14, instVx)) * 0.5;
          st.velY = st.velY * 0.5 + Math.max(-14, Math.min(14, instVy)) * 0.5;

          st.bodyX = nextX;
          st.bodyY = nextY;

          if (Math.hypot(st.velX, st.velY) > 4.2) {
            puppetSound.play('paper-swing', { volume: 0.42, cooldownMs: 220 });
          }
        }
      } else {
        const limbCfg = cfg.limbs[drag.target];
        const pivot = computePivotWorldPos(st.bodyX, st.bodyY, st.bodyAngle, limbCfg, cfg);
        const nextAngle = computeDraggedLimbAngle(
          worldPt.x,
          worldPt.y,
          pivot.x,
          pivot.y,
          drag.grabAngleOffset,
          st.bodyAngle,
          limbCfg.minAngle,
          limbCfg.maxAngle
        );

        const instOmega = (nextAngle - st.limbs[drag.target].angle) / dt;
        st.limbs[drag.target].angularVel =
          st.limbs[drag.target].angularVel * 0.45 +
          Math.max(-20, Math.min(20, instOmega)) * 0.55;
        st.limbs[drag.target].angle = nextAngle;

        if (Math.abs(st.limbs[drag.target].angularVel) > 4.5) {
          puppetSound.play('paper-swing', {
            volume: 0.45,
            playbackRate: 0.95 + Math.random() * 0.14,
            cooldownMs: 180,
          });
        }
      }

      applyTransformsToScene(st);
      invalidate();
    };

    const handlePointerUp = () => {
      if (!dragRef.current.target) return;
      const wasTarget = dragRef.current.target;
      dragRef.current.target = null;
      setActiveDrag(null);
      if (controlsRef.current) {
        controlsRef.current.enabled = true;
      }
      if (wasTarget !== 'body' && Math.abs(physicsRef.current.limbs[wasTarget].angularVel) > 2.8) {
        puppetSound.play('paper-swing', { volume: 0.5, cooldownMs: 120 });
      }
      invalidate();
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
  }, [applyTransformsToScene, clientToWorldXY, invalidate]);

  // Software-WebGL render pacing (menggantikan loop 60fps ketika SwiftShader aktif)
  useEffect(() => {
    if (!isSoftwareGl) return;
    let cancelled = false;
    let timerId = 0;

    const scheduleNext = () => {
      if (cancelled) return;
      const st = physicsRef.current;
      const pc = pcRef.current;
      const nowMs = performance.now();
      const activeGoalX =
        targetBodyX !== null ? targetBodyX : rigConfigRef.current.body.baseWorldX;
      const needsHorizontalMove =
        (autoCenterEnabled || targetBodyX !== null) &&
        Math.abs(st.bodyX - activeGoalX) > 0.008;
      const activeGoalY =
        verticalReturnTargetRef.current ??
        (autoCenterEnabled && centerPosition === 'top'
          ? rigConfigRef.current.body.baseWorldY + TOP_CENTER_OFFSET_Y
          : autoCenterEnabled && centerPosition === 'bottom'
            ? rigConfigRef.current.body.baseWorldY + BOTTOM_CENTER_OFFSET_Y
            : null);
      const needsVerticalMove =
        activeGoalY !== null && Math.abs(st.bodyY - activeGoalY) > 0.015;
      let hasActiveVirtualPulse = false;
      for (const until of pc.virtualPulseUntil.values()) {
        if (nowMs < until) {
          hasActiveVirtualPulse = true;
          break;
        }
      }
      const hasPcActive =
        pc.keysDown.size > 0 ||
        pc.virtualKeysDown.size > 0 ||
        hasActiveVirtualPulse ||
        pc.mousePointerDown ||
        nowMs < pc.mousePulseUntilMs ||
        pc.jumpElapsed !== null ||
        pc.superJumpActive;
      const isMoving =
        isRecording ||
        preset !== 'none' ||
        zoomResettingRef.current ||
        dragRef.current.target !== null ||
        needsHorizontalMove ||
        needsVerticalMove ||
        hasPcActive ||
        (gravityEnabled &&
          (!st.isGrounded ||
            Math.abs(st.velX) > 0.02 ||
            Math.abs(st.velY) > 0.02 ||
            Math.abs(st.velAngle) > 0.02 ||
            LIMB_IDS.some((id) => Math.abs(st.limbs[id].angularVel) > 0.02)));

      if (isMoving) {
        timerId = scheduleAfterDraw(
          gl,
          () => {
            if (!cancelled) {
              invalidate();
              scheduleNext();
            }
          },
          isRecording ? (recordFps === 60 ? 16 : 33) : 70
        );
      } else {
        timerId = window.setTimeout(scheduleNext, 140);
      }
    };

    if (isRecording) {
      invalidate();
    }
    scheduleNext();
    return () => {
      cancelled = true;
      window.clearTimeout(timerId);
    };
  }, [isSoftwareGl, isRecording, recordFps, gravityEnabled, autoCenterEnabled, centerPosition, targetBodyX, preset, gl, invalidate]);

  useFrame((_, rawDelta) => {
    const nowMs = performance.now();
    const measuredDt = (nowMs - lastFrameMsRef.current) / 1000;
    lastFrameMsRef.current = nowMs;
    const dt = isSoftwareGl ? Math.min(0.035, Math.max(0.016, measuredDt)) : rawDelta;
    const elapsedPreset = nowMs / 1000 - presetStartTimeRef.current;

    // Hitung batas layar dinamis berdasar FOV & rasio layar agar wayang tidak keluar layar
    const halfH = camera.position.z * Math.tan(THREE.MathUtils.degToRad(20));
    const halfW = halfH * (size.width / Math.max(1, size.height));
    const screenHalfWidth = Math.max(0.85, Math.min(rigConfigRef.current.stageHalfWidth, halfW - 1.15));
    const screenMaxJumpY = DEFAULT_CAM_TARGET.y + halfH - 2.15;

    // Evaluasi input kontrol interaktif PC (Keyboard Fisik, Tombol Layar Virtual, & Klik Mouse)
    const pc = pcRef.current;
    for (const [code, until] of pc.virtualPulseUntil.entries()) {
      if (nowMs >= until && !pc.virtualKeysDown.has(code)) {
        pc.virtualPulseUntil.delete(code);
      }
    }
    const isPressed = (code: string) =>
      pc.keysDown.has(code) ||
      pc.virtualKeysDown.has(code) ||
      (pc.virtualPulseUntil.get(code) ?? 0) > nowMs;

    const mouseActive = pc.mousePointerDown || nowMs < pc.mousePulseUntilMs;
    if (!mouseActive && pc.mouseAction !== 0) {
      pc.mouseAction = 0;
    }

    const keyLeft = isPressed('ArrowLeft') || isPressed('KeyJ') || (mouseActive && pc.mouseAction === -1);
    const keyRight = isPressed('ArrowRight') || isPressed('KeyL') || (mouseActive && pc.mouseAction === 1);
    const moveDir: -1 | 0 | 1 = keyRight && !keyLeft ? 1 : keyLeft && !keyRight ? -1 : 0;
    const crouch = isPressed('ArrowDown') || isPressed('KeyK') || (mouseActive && pc.mouseAction === 'crouch');
    const jumpHeld = isPressed('ArrowUp') || isPressed('KeyI');

    if (moveDir !== 0) {
      pc.walkTime += dt;
      if (preset === 'none') {
        puppetSound.play('footstep-walk', { volume: 0.22, playbackRate: 1.08, cooldownMs: 420 });
      }
    }

    if (pc.jumpElapsed !== null) {
      pc.jumpElapsed += dt;
      if (pc.jumpElapsed >= PC_JUMP_DURATION) {
        if (jumpHeld) {
          pc.jumpElapsed = 0;
          puppetSound.play('jump-whoosh', { volume: 0.48, cooldownMs: 200 });
        } else {
          pc.jumpElapsed = null;
        }
      }
    }

    const lieZ = isPressed('KeyZ');
    const lieX = isPressed('KeyX');
    const lieSide: -1 | 0 | 1 = lieZ && !lieX ? -1 : lieX && !lieZ ? 1 : 0;
    const leanU = isPressed('KeyU');
    const leanO = isPressed('KeyO');
    const leanDir: -1 | 0 | 1 = leanU && !leanO ? -1 : leanO && !leanU ? 1 : 0;

    const pcInput: PcControlInput = {
      moveDir,
      crouch,
      jumpElapsed: pc.jumpElapsed,
      superJumpActive: pc.superJumpActive,
      superJumpTrigger: pc.superJumpPending,
      raiseArmLeft: isPressed('KeyQ'),
      raiseArmRight: isPressed('KeyW'),
      raiseBothArms: isPressed('KeyE'),
      raiseLegLeft: isPressed('KeyA'),
      raiseLegRight: isPressed('KeyS'),
      raiseBothLegs: isPressed('KeyD'),
      leanDir,
      lieSide,
      walkTime: pc.walkTime,
      screenHalfWidth,
      screenMaxJumpY,
    };

    const events = stepPuppetPhysics(
      physicsRef.current,
      rigConfigRef.current,
      {
        gravityEnabled,
        autoCenterEnabled,
        centerPosition,
        lockUpright,
        targetBodyX,
        targetBodyY: verticalReturnTargetRef.current,
        pcInput,
        preset,
        presetTime: elapsedPreset,
        dragTarget: dragRef.current.target,
      },
      dt
    );

    if (
      verticalReturnTargetRef.current !== null &&
      Math.abs(physicsRef.current.bodyY - verticalReturnTargetRef.current) < 0.015
    ) {
      verticalReturnTargetRef.current = null;
    }

    if (pc.superJumpPending) {
      pc.superJumpPending = false;
    } else if (
      pc.superJumpActive &&
      physicsRef.current.isGrounded &&
      physicsRef.current.velY <= 0.05 &&
      physicsRef.current.bodyY < rigConfigRef.current.body.baseWorldY + 0.65
    ) {
      pc.superJumpActive = false;
    }

    if (preset === 'none') {
      if (events.landedImpact > 1.0) {
        puppetSound.play('stage-land', {
          volume: Math.min(0.8, 0.25 + events.landedImpact * 0.08),
          cooldownMs: 140,
        });
      } else if (events.maxLimbSpeed > 6.5 && dragRef.current.target === null) {
        puppetSound.play('paper-swing', { volume: 0.35, cooldownMs: 260 });
      }
    } else if (dragRef.current.target === null) {
      if (preset === 'angguk') {
        puppetSound.play('boing-sfx', { volume: 0.46, cooldownMs: 560 });
      } else if (preset === 'tepukTangan') {
        puppetSound.play('clap-sfx', { volume: 0.7, cooldownMs: 420 });
      } else if (preset === 'gelengKepala') {
        puppetSound.play('boing-sfx', { volume: 0.42, playbackRate: 1.24, cooldownMs: 520 });
      } else if (preset === 'pemanasan') {
        puppetSound.play('paper-swing', { volume: 0.42, cooldownMs: 560 });
      } else if (preset === 'tendangKiri' || preset === 'tendangKanan') {
        puppetSound.play('kick-hit', { volume: 0.68, cooldownMs: 740 });
      } else if (preset === 'pukulKiri' || preset === 'pukulKanan') {
        puppetSound.play('punch-snap', { volume: 0.7, cooldownMs: 475 });
      } else if (preset === 'saltoKiri' || preset === 'saltoKanan') {
        puppetSound.play('flip-spin', { volume: 0.64, cooldownMs: 1210 });
      } else if (preset === 'edmSalto' && physicsRef.current.bodyY > rigConfigRef.current.body.baseWorldY + 0.6) {
        puppetSound.play('flip-spin', { volume: 0.52, cooldownMs: 1650 });
      } else if (preset === 'lompat') {
        puppetSound.play('jump-whoosh', { volume: 0.56, cooldownMs: 690 });
      } else if (preset === 'jogetItik' || preset === 'pestaGila') {
        puppetSound.play('boing-sfx', { volume: 0.44, playbackRate: 1.18, cooldownMs: 900 });
      }
    }

    applyTransformsToScene(physicsRef.current);

    // Sinkronkan atribut DOM ringan untuk verifikasi otomatis state kanvas 3D
    if (wrapElRef.current && nowMs - pc.lastDebugAttrAtMs > 90) {
      pc.lastDebugAttrAtMs = nowMs;
      const st = physicsRef.current;
      wrapElRef.current.dataset.puppetX = st.bodyX.toFixed(2);
      wrapElRef.current.dataset.puppetY = st.bodyY.toFixed(2);
      wrapElRef.current.dataset.puppetAngle = st.bodyAngle.toFixed(2);
      wrapElRef.current.dataset.pcMove = String(moveDir);
      wrapElRef.current.dataset.pcCrouch = crouch ? '1' : '0';
      wrapElRef.current.dataset.pcJump = pc.jumpElapsed !== null ? '1' : '0';
      wrapElRef.current.dataset.pcSuperJump = pc.superJumpActive ? '1' : '0';
    }

    if (zoomResettingRef.current && controlsRef.current) {
      const targetPos = new THREE.Vector3(0, responsiveFraming.camY, responsiveFraming.camZ);
      const targetLookAt = new THREE.Vector3(0, responsiveFraming.targetY, 0);
      const dampAlpha = 1 - Math.exp(-8.5 * dt);
      camera.position.lerp(targetPos, dampAlpha);
      controlsRef.current.target.lerp(targetLookAt, dampAlpha);
      controlsRef.current.update();

      if (camera.position.distanceTo(targetPos) < 0.015) {
        camera.position.copy(targetPos);
        controlsRef.current.target.copy(targetLookAt);
        controlsRef.current.update();
        zoomResettingRef.current = false;
      }
    }
  });

  const ppu = rigConfig.pixelsPerUnit;
  const bodyW = rigConfig.body.widthPx / ppu;
  const bodyH = rigConfig.body.heightPx / ppu;

  return (
    <>
      <StageBackground
        background={background}
        isRecording={isRecording}
        backdropCanvasRef={backdropCanvasRef}
      />

      {/* Putar 3D & geser 3D dinonaktifkan; hanya cubit / scroll zoom yang aktif */}
      <OrbitControls
        ref={controlsRef}
        target={[DEFAULT_CAM_TARGET.x, DEFAULT_CAM_TARGET.y, DEFAULT_CAM_TARGET.z]}
        enableRotate={false}
        enablePan={false}
        enableZoom={true}
        zoomSpeed={0.9}
        enableDamping={!isSoftwareGl}
        dampingFactor={0.08}
        minDistance={3.2}
        maxDistance={18.5}
        onStart={() => {
          zoomResettingRef.current = false;
        }}
        onChange={() => {
          if (isSoftwareGl) invalidate();
        }}
      />

      {/* Bidang latar panggung tak terlihat untuk deteksi klik kiri mouse (kiri/kanan/atas/bawah) */}
      <mesh position={[0, 2, -0.4]} onPointerDown={handleStagePointerDown}>
        <planeGeometry args={[80, 80]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>

      {/* Bayangan kontak lembut halus di bawah sepatu wayang */}
      <mesh
        ref={contactShadowRef}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[rigConfig.body.baseWorldX, 0.004, -0.05]}
        scale={[1, 0.3, 1]}
        renderOrder={1}
      >
        <planeGeometry args={[2.0, 2.0]} />
        <meshBasicMaterial
          map={contactShadowTex}
          transparent
          opacity={0.22}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>

      {/* Grup Induk Wayang Kertas: Badan + Kepala */}
      <group
        ref={bodyGroupRef}
        position={[rigConfig.body.baseWorldX, rigConfig.body.baseWorldY, rigConfig.body.z]}
      >
        <PaperPartMesh
          textureUrl={rigConfig.body.textureUrl}
          widthWorld={bodyW}
          heightWorld={bodyH}
          thickness={rigConfig.paperThickness}
          shadowOpacity={0.08}
          onPartPointerDown={(e) => startDrag('body', e)}
          onPartHover={(hovered) => setHoveredPart(hovered ? 'body' : null)}
          onTextureReady={() => invalidate()}
        />

        {/* Keempat Anggota Tubuh terikat pada klep besi badan yang sudah terkunci presisi */}
        {LIMB_IDS.map((limbId) => {
          const limb = rigConfig.limbs[limbId];
          const jointPos = computeBodyJointLocalPos(
            limb.attachPx,
            rigConfig.body.widthPx,
            rigConfig.body.heightPx,
            limb.zOffset,
            ppu
          );
          const meshOffset = computeLimbMeshOffset(
            limb.pivotPx,
            limb.widthPx,
            limb.heightPx,
            ppu
          );

          return (
            <group
              key={limbId}
              ref={(el) => {
                limbGroupRefs.current[limbId] = el;
              }}
              position={jointPos}
            >
              <PaperPartMesh
                textureUrl={limb.textureUrl}
                widthWorld={limb.widthPx / ppu}
                heightWorld={limb.heightPx / ppu}
                thickness={rigConfig.paperThickness}
                position={meshOffset}
                shadowOpacity={0.16}
                onPartPointerDown={(e) => startDrag(limbId, e)}
                onPartHover={(hovered) => setHoveredPart(hovered ? limbId : null)}
                onTextureReady={() => invalidate()}
              />
            </group>
          );
        })}
      </group>
    </>
  );
}

export function PuppetScene(props: PuppetSceneProps) {
  const [contextLost, setContextLost] = useState(false);
  const wrapElRef = useRef<HTMLDivElement | null>(null);

  return (
    <div
      ref={wrapElRef}
      data-testid="puppet-canvas-wrap"
      className="relative h-full w-full select-none bg-transparent"
    >
      {contextLost ? (
        <div className="flex h-full w-full flex-col items-center justify-center p-6 text-center">
          <img
            src={props.rigConfig.body.textureUrl}
            alt="Paper Puppet"
            className="mb-3 max-h-64 object-contain"
          />
          <p className="text-sm font-semibold text-[#1C1917] dark:text-stone-100">
            3D view is reloading...
          </p>
        </div>
      ) : (
        <Canvas
          frameloop={props.isSoftwareGl ? 'demand' : 'always'}
          dpr={props.isSoftwareGl ? 1 : [1, 1.5]}
          camera={{
            fov: 40,
            near: 0.1,
            far: 60,
            position: [0, 2.08, 9.1],
          }}
          gl={{
            antialias: !props.isSoftwareGl,
            alpha: true,
            powerPreference: 'high-performance',
            toneMapping: THREE.NoToneMapping,
            preserveDrawingBuffer: true,
          }}
          onCreated={({ gl }) => {
            gl.outputColorSpace = THREE.SRGBColorSpace;
            gl.toneMapping = THREE.NoToneMapping;
            gl.setClearColor(0x000000, 0);
            props.onCanvasReady(gl.domElement);

            gl.domElement.addEventListener('webglcontextlost', (e) => {
              e.preventDefault();
              setContextLost(true);
            });
            gl.domElement.addEventListener('webglcontextrestored', () => {
              setContextLost(false);
            });
          }}
        >
          <PuppetStageContent {...props} wrapElRef={wrapElRef} />
        </Canvas>
      )}
    </div>
  );
}
