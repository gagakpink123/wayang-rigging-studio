import {
  evaluatePresetPose,
  type AnimationPreset,
  type PresetPose,
} from './presets';
import {
  computeLowestPuppetY,
  computePivotWorldPos,
  LIMB_IDS,
  type LimbId,
  type PuppetRigConfig,
} from './rigConfig';

export { evaluatePresetPose, type AnimationPreset, type PresetPose };

export type DragTarget = 'body' | LimbId | null;

export interface PcControlInput {
  moveDir: -1 | 0 | 1;
  crouch: boolean;
  jumpElapsed: number | null;
  superJumpActive?: boolean;
  superJumpTrigger?: boolean;
  raiseArmLeft: boolean;
  raiseArmRight: boolean;
  raiseBothArms?: boolean;
  raiseLegLeft: boolean;
  raiseLegRight: boolean;
  raiseBothLegs?: boolean;
  leanDir?: -1 | 0 | 1;
  lieSide?: -1 | 0 | 1;
  walkTime: number;
  screenHalfWidth?: number;
  screenMaxJumpY?: number;
}

export const PC_JUMP_DURATION = 0.62;
export const PC_SUPER_JUMP_VELOCITY = 21.0;

export interface LimbMotionState {
  angle: number;
  angularVel: number;
}

export interface PuppetPhysicsState {
  bodyX: number;
  bodyY: number;
  bodyAngle: number;
  velX: number;
  velY: number;
  velAngle: number;
  limbs: Record<LimbId, LimbMotionState>;
  prevPivotWorld: Record<LimbId, { x: number; y: number }>;
  prevPivotVel: Record<LimbId, { vx: number; vy: number }>;
  isGrounded: boolean;
}

export type CenterPosition = 'center' | 'top' | 'bottom';

export interface PhysicsStepOptions {
  gravityEnabled: boolean;
  autoCenterEnabled?: boolean;
  centerPosition?: CenterPosition;
  lockUpright?: boolean;
  targetBodyX?: number | null;
  targetBodyY?: number | null;
  pcInput?: PcControlInput;
  preset: AnimationPreset;
  presetTime: number;
  dragTarget: DragTarget;
}

export interface PhysicsStepEvents {
  landedImpact: number;
  maxLimbSpeed: number;
}

export const WORLD_GRAVITY = 18.0;
export const TOP_CENTER_OFFSET_Y = 0.62;
export const BOTTOM_CENTER_OFFSET_Y = -1.25;
const FLOOR_RESTITUTION = 0.26;
const BODY_RESTORE_STIFFNESS = 14.0;
const BODY_RESTORE_DAMPING = 5.5;
const CENTER_SPRING_STIFFNESS = 12.5;
const CENTER_SPRING_DAMPING = 7.1;
const SUBSTEPS = 2;

export function createInitialPhysicsState(config: PuppetRigConfig): PuppetPhysicsState {
  const bodyX = config.body.baseWorldX;
  const bodyY = config.body.baseWorldY;
  const bodyAngle = 0;

  const prevPivotWorld = {} as Record<LimbId, { x: number; y: number }>;
  const prevPivotVel = {} as Record<LimbId, { vx: number; vy: number }>;

  for (const id of LIMB_IDS) {
    prevPivotWorld[id] = computePivotWorldPos(bodyX, bodyY, bodyAngle, config.limbs[id], config);
    prevPivotVel[id] = { vx: 0, vy: 0 };
  }

  return {
    bodyX,
    bodyY,
    bodyAngle,
    velX: 0,
    velY: 0,
    velAngle: 0,
    limbs: {
      tanganKiri: { angle: 0, angularVel: 0 },
      tanganKanan: { angle: 0, angularVel: 0 },
      kakiKiri: { angle: 0, angularVel: 0 },
      kakiKanan: { angle: 0, angularVel: 0 },
    },
    prevPivotWorld,
    prevPivotVel,
    isGrounded: true,
  };
}

export function resetPhysicsState(state: PuppetPhysicsState, config: PuppetRigConfig): void {
  state.bodyX = config.body.baseWorldX;
  state.bodyY = config.body.baseWorldY;
  state.bodyAngle = 0;
  state.velX = 0;
  state.velY = 0;
  state.velAngle = 0;
  state.isGrounded = true;

  for (const id of LIMB_IDS) {
    state.limbs[id].angle = 0;
    state.limbs[id].angularVel = 0;
    state.prevPivotWorld[id] = computePivotWorldPos(
      state.bodyX,
      state.bodyY,
      state.bodyAngle,
      config.limbs[id],
      config
    );
    state.prevPivotVel[id] = { vx: 0, vy: 0 };
  }
}

export function haltPuppetMotion(state: PuppetPhysicsState, config: PuppetRigConfig): void {
  state.velX = 0;
  state.velY = 0;
  state.velAngle = 0;

  if (Math.abs(state.bodyAngle) > Math.PI) {
    state.bodyAngle = normalizeAngle(state.bodyAngle);
  }

  for (const id of LIMB_IDS) {
    state.limbs[id].angularVel = 0;
    state.prevPivotWorld[id] = computePivotWorldPos(
      state.bodyX,
      state.bodyY,
      state.bodyAngle,
      config.limbs[id],
      config
    );
    state.prevPivotVel[id] = { vx: 0, vy: 0 };
  }

  const lowestY = computeLowestPuppetY(
    state.bodyY,
    state.bodyAngle,
    getLimbAngleRecord(state),
    config
  );
  if (lowestY < config.floorY) {
    state.bodyY += config.floorY - lowestY;
  }
  state.isGrounded = lowestY <= config.floorY + 0.03;
}

function getLimbAngleRecord(state: PuppetPhysicsState): Record<LimbId, number> {
  return {
    tanganKiri: state.limbs.tanganKiri.angle,
    tanganKanan: state.limbs.tanganKanan.angle,
    kakiKiri: state.limbs.kakiKiri.angle,
    kakiKanan: state.limbs.kakiKanan.angle,
  };
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export function normalizeAngle(angle: number): number {
  let a = angle % (Math.PI * 2);
  if (a > Math.PI) a -= Math.PI * 2;
  if (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export function stepPuppetPhysics(
  state: PuppetPhysicsState,
  config: PuppetRigConfig,
  options: PhysicsStepOptions,
  rawDt: number
): PhysicsStepEvents {
  const dtTotal = Math.min(Math.max(rawDt, 0.0001), 0.045);
  const events: PhysicsStepEvents = { landedImpact: 0, maxLimbSpeed: 0 };

  const autoCenterEnabled = options.autoCenterEnabled ?? true;
  const hasExplicitTarget = options.targetBodyX !== undefined && options.targetBodyX !== null;
  const hasExplicitTargetY = options.targetBodyY !== undefined && options.targetBodyY !== null;
  const centerPosition = options.centerPosition ?? 'center';
  const defaultBaseY = config.body.baseWorldY;
  const centerOffsetY =
    autoCenterEnabled && centerPosition === 'top'
      ? TOP_CENTER_OFFSET_Y
      : autoCenterEnabled && centerPosition === 'bottom'
        ? BOTTOM_CENTER_OFFSET_Y
        : 0;
  const anchorY = hasExplicitTargetY ? options.targetBodyY! : defaultBaseY + centerOffsetY;
  const effectiveFloorY =
    autoCenterEnabled && centerPosition === 'bottom'
      ? config.floorY + BOTTOM_CENTER_OFFSET_Y
      : config.floorY;

  const boundHalfWidth = clamp(
    options.pcInput?.screenHalfWidth ?? config.stageHalfWidth,
    0.8,
    config.stageHalfWidth
  );
  const anchorX = clamp(
    hasExplicitTarget ? options.targetBodyX! : config.body.baseWorldX,
    -boundHalfWidth,
    boundHalfWidth
  );
  const pc = options.pcInput;

  // Mode animasi preset berirama (jika tidak sedang di-drag)
  if (options.preset !== 'none' && options.dragTarget === null) {
    const pose = evaluatePresetPose(options.preset, options.presetTime);
    const baseCenterX = autoCenterEnabled || hasExplicitTarget ? anchorX : state.bodyX;
    const baseCenterY =
      hasExplicitTargetY || autoCenterEnabled ? anchorY : defaultBaseY;
    const targetX = clamp(
      baseCenterX + pose.bodyXOffset,
      -boundHalfWidth,
      boundHalfWidth
    );
    const targetY = baseCenterY + pose.bodyYOffset;
    const alpha = 1 - Math.exp(-14 * dtTotal);

    state.velX = (targetX - state.bodyX) / dtTotal;
    state.velY = (targetY - state.bodyY) / dtTotal;
    state.velAngle = (pose.bodyAngle - state.bodyAngle) / dtTotal;

    state.bodyX += (targetX - state.bodyX) * alpha;
    state.bodyY += (targetY - state.bodyY) * alpha;
    state.bodyAngle += (pose.bodyAngle - state.bodyAngle) * alpha;

    for (const id of LIMB_IDS) {
      const targetAngle = pose.limbs[id];
      const nextAngle =
        state.limbs[id].angle + (targetAngle - state.limbs[id].angle) * alpha;
      state.limbs[id].angularVel = (nextAngle - state.limbs[id].angle) / dtTotal;
      state.limbs[id].angle = nextAngle;
      state.prevPivotWorld[id] = computePivotWorldPos(
        state.bodyX,
        state.bodyY,
        state.bodyAngle,
        config.limbs[id],
        config
      );
      state.prevPivotVel[id] = { vx: state.velX, vy: state.velY };
      events.maxLimbSpeed = Math.max(events.maxLimbSpeed, Math.abs(state.limbs[id].angularVel));
    }

    const lowestY = computeLowestPuppetY(
      state.bodyY,
      state.bodyAngle,
      getLimbAngleRecord(state),
      config
    );
    if (lowestY < effectiveFloorY) {
      state.bodyY += effectiveFloorY - lowestY;
    }
    state.isGrounded = lowestY <= effectiveFloorY + 0.03;
    return events;
  }

  // Normalisasi sudut badan saat keluar dari preset salto
  if (Math.abs(state.bodyAngle) > Math.PI) {
    state.bodyAngle = normalizeAngle(state.bodyAngle);
  }

  const hasPcAction = Boolean(
    pc &&
      (pc.moveDir !== 0 ||
        pc.crouch ||
        pc.jumpElapsed !== null ||
        pc.superJumpActive ||
        pc.superJumpTrigger ||
        pc.raiseArmLeft ||
        pc.raiseArmRight ||
        pc.raiseBothArms ||
        pc.raiseLegLeft ||
        pc.raiseLegRight ||
        pc.raiseBothLegs ||
        (pc.leanDir ?? 0) !== 0 ||
        (pc.lieSide ?? 0) !== 0)
  );

  // Mode pose kaku / melayang (gravitasi nonaktif & tidak ada input PC aktif)
  if (!options.gravityEnabled && !hasPcAction) {
    if (options.dragTarget !== 'body') {
      if (autoCenterEnabled || hasExplicitTarget || hasExplicitTargetY) {
        const centerAlpha = 1 - Math.exp(-7.5 * dtTotal);
        if (autoCenterEnabled || hasExplicitTarget) {
          state.bodyX += (anchorX - state.bodyX) * centerAlpha;
        }
        if (
          hasExplicitTargetY ||
          (autoCenterEnabled && (centerPosition === 'top' || centerPosition === 'bottom'))
        ) {
          state.bodyY += (anchorY - state.bodyY) * centerAlpha;
        }
      }
      state.velX = 0;
      state.velY = 0;
      state.velAngle = 0;
    }
    for (const id of LIMB_IDS) {
      if (options.dragTarget !== id) {
        state.limbs[id].angularVel = 0;
      } else {
        events.maxLimbSpeed = Math.max(events.maxLimbSpeed, Math.abs(state.limbs[id].angularVel));
      }
      state.prevPivotWorld[id] = computePivotWorldPos(
        state.bodyX,
        state.bodyY,
        state.bodyAngle,
        config.limbs[id],
        config
      );
      state.prevPivotVel[id] = { vx: 0, vy: 0 };
    }
    return events;
  }

  // Peluncuran loncat sangat tinggi (SPACE) sampai keluar layar lalu jatuh kembali
  if (pc?.superJumpTrigger && options.dragTarget !== 'body') {
    state.velY = PC_SUPER_JUMP_VELOCITY;
    state.isGrounded = false;
  }

  // Target pose tambahan dari kontrol PC (Q/W/E/A/S/D, U/O, Z/X, Jalan, Jongkok, Meloncat, Space)
  const limbPdTargets: Partial<Record<LimbId, { angle: number; stiffness: number; damping: number }>> =
    {};

  if (pc && options.dragTarget === null) {
    const lieSide = pc.lieSide ?? 0;

    if (pc.moveDir !== 0 && lieSide === 0) {
      const w = pc.walkTime * 6.8;
      limbPdTargets.tanganKiri = { angle: 0.78 + Math.sin(w) * 0.36, stiffness: 42, damping: 11 };
      limbPdTargets.tanganKanan = { angle: -0.78 + Math.sin(w) * 0.36, stiffness: 42, damping: 11 };
      limbPdTargets.kakiKiri = { angle: 0.1 - Math.sin(w) * 0.44, stiffness: 48, damping: 11.5 };
      limbPdTargets.kakiKanan = { angle: -0.1 - Math.sin(w) * 0.44, stiffness: 48, damping: 11.5 };
    }

    if (lieSide === -1) {
      // Z: Terbaring dengan kepala di sisi kiri layar, tangan kiri di samping kepala
      limbPdTargets.tanganKiri = { angle: -1.42, stiffness: 52, damping: 12.5 };
      limbPdTargets.tanganKanan = { angle: -1.1, stiffness: 46, damping: 12 };
      limbPdTargets.kakiKiri = { angle: 0.08, stiffness: 46, damping: 12 };
      limbPdTargets.kakiKanan = { angle: -0.08, stiffness: 46, damping: 12 };
    } else if (lieSide === 1) {
      // X: Terbaring dengan kepala di sisi kanan layar, tangan kanan di samping kepala
      limbPdTargets.tanganKanan = { angle: 1.42, stiffness: 52, damping: 12.5 };
      limbPdTargets.tanganKiri = { angle: 1.1, stiffness: 46, damping: 12 };
      limbPdTargets.kakiKiri = { angle: 0.08, stiffness: 46, damping: 12 };
      limbPdTargets.kakiKanan = { angle: -0.08, stiffness: 46, damping: 12 };
    } else if (pc.superJumpActive && !state.isGrounded) {
      // Pose roket/terbang saat meloncat sangat tinggi keluar layar
      limbPdTargets.tanganKiri = { angle: -0.95, stiffness: 54, damping: 12 };
      limbPdTargets.tanganKanan = { angle: 0.95, stiffness: 54, damping: 12 };
      limbPdTargets.kakiKiri = { angle: -0.22, stiffness: 44, damping: 11 };
      limbPdTargets.kakiKanan = { angle: 0.22, stiffness: 44, damping: 11 };
    } else if (pc.crouch) {
      if (pc.moveDir === 0) {
        limbPdTargets.tanganKiri = { angle: 0.58, stiffness: 46, damping: 12 };
        limbPdTargets.tanganKanan = { angle: -0.58, stiffness: 46, damping: 12 };
      }
      limbPdTargets.kakiKiri = { angle: -0.72, stiffness: 54, damping: 12.5 };
      limbPdTargets.kakiKanan = { angle: 0.72, stiffness: 54, damping: 12.5 };
    } else if (pc.jumpElapsed !== null) {
      const u = clamp(pc.jumpElapsed / PC_JUMP_DURATION, 0, 1);
      const tuck = Math.sin(u * Math.PI);
      limbPdTargets.tanganKiri = { angle: 0.85 - 1.35 * tuck, stiffness: 44, damping: 11 };
      limbPdTargets.tanganKanan = { angle: -0.85 + 1.35 * tuck, stiffness: 44, damping: 11 };
      limbPdTargets.kakiKiri = { angle: -0.32 * tuck, stiffness: 44, damping: 11 };
      limbPdTargets.kakiKanan = { angle: 0.32 * tuck, stiffness: 44, damping: 11 };
    }

    // Override per anggota tubuh untuk Q/W/E (tangan) & A/S/D (kaki) berdasar sudut pandang penonton
    const wantArmL = pc.raiseArmLeft || Boolean(pc.raiseBothArms);
    const wantArmR = pc.raiseArmRight || Boolean(pc.raiseBothArms);
    const wantLegL = pc.raiseLegLeft || Boolean(pc.raiseBothLegs);
    const wantLegR = pc.raiseLegRight || Boolean(pc.raiseBothLegs);

    if (wantArmL) {
      limbPdTargets.tanganKiri = { angle: -0.95, stiffness: 64, damping: 13 };
    }
    if (wantArmR) {
      limbPdTargets.tanganKanan = { angle: 0.95, stiffness: 64, damping: 13 };
    }
    if (wantLegL) {
      limbPdTargets.kakiKiri = { angle: -1.25, stiffness: 64, damping: 13 };
    }
    if (wantLegR) {
      limbPdTargets.kakiKanan = { angle: 1.25, stiffness: 64, damping: 13 };
    }
  }

  // Simulasi gravitasi nyata dengan sub-stepping + kontrol PC halus
  const subDt = dtTotal / SUBSTEPS;

  for (let step = 0; step < SUBSTEPS; step++) {
    // 1. Integrasi badan utama (jika tidak sedang di-drag)
    if (options.dragTarget !== 'body') {
      const moveDir = pc?.moveDir ?? 0;
      const lieSide = pc?.lieSide ?? 0;
      const leanDir = pc?.leanDir ?? 0;
      const isSuperJumping = Boolean(pc?.superJumpActive);
      const isJumping = !isSuperJumping && pc?.jumpElapsed != null;
      const isCrouching = !isSuperJumping && lieSide === 0 && Boolean(pc?.crouch);

      const activeBaseY = defaultBaseY + centerOffsetY;

      if (isJumping && pc?.jumpElapsed != null) {
        const u = clamp(pc.jumpElapsed / PC_JUMP_DURATION, 0, 1);
        const arc = Math.sin(u * Math.PI);
        const maxDelta = Math.max(
          0.5,
          (pc.screenMaxJumpY ?? activeBaseY + 1.4) - activeBaseY
        );
        const targetJumpY = activeBaseY + Math.min(1.18, maxDelta) * arc;
        const jumpFollow = 1 - Math.exp(-16 * subDt);
        const nextY = state.bodyY + (targetJumpY - state.bodyY) * jumpFollow;
        state.velY = (nextY - state.bodyY) / subDt;
        state.bodyY = nextY;
      } else if (isCrouching) {
        const crouchY = activeBaseY - 0.36;
        const crouchFollow = 1 - Math.exp(-12 * subDt);
        const nextY = state.bodyY + (crouchY - state.bodyY) * crouchFollow;
        state.velY = (nextY - state.bodyY) / subDt;
        state.bodyY = nextY;
      } else if (
        centerPosition === 'top' &&
        autoCenterEnabled &&
        !isSuperJumping &&
        !isCrouching &&
        !isJumping
      ) {
        const centerAccelY =
          -CENTER_SPRING_STIFFNESS * (state.bodyY - anchorY) -
          CENTER_SPRING_DAMPING * state.velY;
        state.velY += centerAccelY * subDt;
        state.bodyY += state.velY * subDt;
      } else {
        state.velY -= WORLD_GRAVITY * subDt;
        state.bodyY += state.velY * subDt;
      }

      if (moveDir !== 0 && lieSide === 0) {
        // Berjalan perlahan & halus ke kanan atau kiri
        const atLeftEdge = state.bodyX <= -boundHalfWidth + 0.01 && moveDir < 0;
        const atRightEdge = state.bodyX >= boundHalfWidth - 0.01 && moveDir > 0;
        const targetVx = atLeftEdge || atRightEdge ? 0 : moveDir * 2.35;
        const vxFollow = 1 - Math.exp(-8.5 * subDt);
        state.velX += (targetVx - state.velX) * vxFollow;
      } else if (autoCenterEnabled || hasExplicitTarget) {
        const centerAccelX =
          -CENTER_SPRING_STIFFNESS * (state.bodyX - anchorX) -
          CENTER_SPRING_DAMPING * state.velX;
        state.velX += centerAccelX * subDt;
      } else {
        state.velX += -2.4 * state.velX * subDt;
      }

      state.bodyX += state.velX * subDt;

      // Kemiringan badan: jika lockUpright aktif, kembalikan ke target pose berdiri/terbaring
      const lockUpright = options.lockUpright ?? (!options.gravityEnabled ? false : true);
      if (lockUpright) {
        const walkLean = moveDir !== 0 && lieSide === 0 ? -moveDir * 0.08 : 0;
        const crouchLean = isCrouching ? 0.14 : 0;
        const keyLean = leanDir === -1 ? 0.45 : leanDir === 1 ? -0.45 : 0;
        const lieAngle = lieSide === -1 ? Math.PI / 2 : lieSide === 1 ? -Math.PI / 2 : 0;
        const targetBodyAngle =
          lieSide !== 0 ? lieAngle : walkLean + crouchLean + keyLean;

        const useDeepAngleSpring = lieSide !== 0 || Math.abs(state.bodyAngle) > 0.65;
        const restoreStiff = useDeepAngleSpring ? 28.0 : BODY_RESTORE_STIFFNESS;
        const restoreDamp = useDeepAngleSpring ? 9.5 : BODY_RESTORE_DAMPING;

        const angleRestore =
          -restoreStiff * (state.bodyAngle - targetBodyAngle) -
          restoreDamp * state.velAngle;
        state.velAngle += angleRestore * subDt;
        state.bodyAngle = clamp(state.bodyAngle + state.velAngle * subDt, -Math.PI, Math.PI);
      } else {
        // Bebas diputar tanpa terkunci harus selalu berdiri
        state.velAngle += -2.5 * state.velAngle * subDt;
        state.bodyAngle = normalizeAngle(state.bodyAngle + state.velAngle * subDt);
      }

      // Batas kiri-kanan area layar agar wayang tidak keluar layar
      if (state.bodyX < -boundHalfWidth) {
        state.bodyX = -boundHalfWidth;
        if (state.velX < 0) state.velX = 0;
      } else if (state.bodyX > boundHalfWidth) {
        state.bodyX = boundHalfWidth;
        if (state.velX > 0) state.velX = 0;
      }
    }

    // 2. Kolisi lantai panggung (ground collision)
    const limbAngles = getLimbAngleRecord(state);
    const lowestY = computeLowestPuppetY(state.bodyY, state.bodyAngle, limbAngles, config);
    if (lowestY <= effectiveFloorY) {
      const penetration = effectiveFloorY - lowestY;
      state.bodyY += penetration;
      state.isGrounded = true;

      if (options.dragTarget !== 'body') {
        const suppressBounce = Boolean(
          pc?.crouch || pc?.jumpElapsed != null || (pc?.lieSide ?? 0) !== 0
        );
        if (!suppressBounce && state.velY < -0.6) {
          const impactSpeed = -state.velY;
          events.landedImpact = Math.max(events.landedImpact, impactSpeed);
          state.velY = impactSpeed * FLOOR_RESTITUTION;
          const kick = Math.min(impactSpeed * 0.65, 6.5);
          if (options.dragTarget !== 'tanganKiri' && !limbPdTargets.tanganKiri) {
            state.limbs.tanganKiri.angularVel -= kick;
          }
          if (options.dragTarget !== 'tanganKanan' && !limbPdTargets.tanganKanan) {
            state.limbs.tanganKanan.angularVel += kick;
          }
          if (options.dragTarget !== 'kakiKiri' && !limbPdTargets.kakiKiri) {
            state.limbs.kakiKiri.angularVel -= kick * 0.35;
          }
          if (options.dragTarget !== 'kakiKanan' && !limbPdTargets.kakiKanan) {
            state.limbs.kakiKanan.angularVel += kick * 0.35;
          }
          state.velAngle += Math.sin(state.bodyX * 3.1 + impactSpeed) * kick * 0.14;
        } else {
          state.velY = 0;
        }
      }
    } else {
      state.isGrounded = false;
    }

    // 3. Simulasi bandul gravitasi + pose spring kontrol PC + inersia tiap engsel
    for (const id of LIMB_IDS) {
      const limbCfg = config.limbs[id];
      const limbState = state.limbs[id];

      const pivotPos = computePivotWorldPos(
        state.bodyX,
        state.bodyY,
        state.bodyAngle,
        limbCfg,
        config
      );
      const prevPos = state.prevPivotWorld[id];
      const curVx = (pivotPos.x - prevPos.x) / subDt;
      const curVy = (pivotPos.y - prevPos.y) / subDt;
      const prevVel = state.prevPivotVel[id];

      const rawAx = (curVx - prevVel.vx) / subDt;
      const rawAy = (curVy - prevVel.vy) / subDt;
      const ax = clamp(rawAx, -38, 38);
      const ay = clamp(rawAy, -38, 38);

      state.prevPivotWorld[id] = pivotPos;
      state.prevPivotVel[id] = { vx: curVx, vy: curVy };

      if (options.dragTarget === id) {
        events.maxLimbSpeed = Math.max(events.maxLimbSpeed, Math.abs(limbState.angularVel));
        continue;
      }

      const pd = limbPdTargets[id];
      if (pd) {
        const angularAccel =
          pd.stiffness * (pd.angle - limbState.angle) - pd.damping * limbState.angularVel;
        limbState.angularVel += angularAccel * subDt;
        limbState.angularVel = clamp(limbState.angularVel, -20, 20);
        limbState.angle += limbState.angularVel * subDt;
      } else {
        const baseComAngle = Math.atan2(-limbCfg.comOffsetPx.y, limbCfg.comOffsetPx.x);
        const phiWorld = state.bodyAngle + limbState.angle + baseComAngle;

        const effectiveGravY = WORLD_GRAVITY + ay;
        const gravAndVertAccel = -effectiveGravY * Math.cos(phiWorld);
        const horizAccelTorque = ax * Math.sin(phiWorld);

        const angularAccel =
          (gravAndVertAccel + horizAccelTorque) / limbCfg.inertiaLength -
          limbCfg.damping * limbState.angularVel;

        limbState.angularVel += angularAccel * subDt;
        limbState.angularVel = clamp(limbState.angularVel, -24, 24);
        limbState.angle += limbState.angularVel * subDt;
      }

      events.maxLimbSpeed = Math.max(events.maxLimbSpeed, Math.abs(limbState.angularVel));

      if (limbState.angle < limbCfg.minAngle) {
        limbState.angle = limbCfg.minAngle;
        if (limbState.angularVel < 0) limbState.angularVel = -limbState.angularVel * 0.25;
      } else if (limbState.angle > limbCfg.maxAngle) {
        limbState.angle = limbCfg.maxAngle;
        if (limbState.angularVel > 0) limbState.angularVel = -limbState.angularVel * 0.25;
      }
    }
  }

  return events;
}

export function computeDraggedLimbAngle(
  pointerWorldX: number,
  pointerWorldY: number,
  pivotWorldX: number,
  pivotWorldY: number,
  grabAngleOffset: number,
  bodyAngle: number,
  minAngle: number,
  maxAngle: number
): number {
  const pointerAngle = Math.atan2(pointerWorldY - pivotWorldY, pointerWorldX - pivotWorldX);
  let targetLocal = pointerAngle - grabAngleOffset - bodyAngle;
  while (targetLocal > Math.PI) targetLocal -= Math.PI * 2;
  while (targetLocal < -Math.PI) targetLocal += Math.PI * 2;
  return clamp(targetLocal, minAngle, maxAngle);
}
