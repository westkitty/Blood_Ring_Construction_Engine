import {
  MaterialPacket,
  PLANET_RADIUS,
  RINGTHROAT_PLANET_ANGLE,
  RING_RADIUS,
  SEGMENT_COUNT,
} from '../sim/types';

export type CameraMode =
  | 'system'
  | 'overview'
  | 'equatorial'
  | 'follow_packet'
  | 'inspect_arc'
  | 'sectional'
  | 'final_seam'
  | 'track_drakken';

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface CameraTargetPose {
  position: Vec3;
  lookAt: Vec3;
}

export interface CameraStateInput {
  mode: CameraMode;
  planetRotationAngle: number;
  ringRotationAngle: number;
  selectedSegmentIndex: number;
  followedPacket: MaterialPacket | null;
  primePosition?: Vec3;
  trackedPosition?: Vec3 | null;
  trackedRadius?: number;
}

/**
 * Deterministic 3D world-space trajectory for a MaterialPacket rising inside
 * surface-anchored Ringthroat's elongated neck (t: 0..0.65) and vomiting out
 * of its orbital maw into the Blood Ring trail (t: 0.65..1.0).
 *
 * Three.js group.rotation.y = +theta maps local angle `a` to world azimuth `a - theta`.
 */
export function computePacketWorldPosition(
  packet: MaterialPacket,
  planetRotationAngle: number,
  ringRotationAngle: number,
): Vec3 {
  const t = Math.max(0, Math.min(1, packet.progress));
  const mawWorldAngle = RINGTHROAT_PLANET_ANGLE - planetRotationAngle;
  const segLocalAngle = ((packet.targetSegment + 0.5) / SEGMENT_COUNT) * Math.PI * 2;
  const targetWorldAngle = segLocalAngle - ringRotationAngle;

  let delta = targetWorldAngle - mawWorldAngle;
  while (delta > Math.PI) delta -= Math.PI * 2;
  while (delta < -Math.PI) delta += Math.PI * 2;

  if (t <= 0.65) {
    // Stage 1: Ascending inside Ringthroat's curved giraffe-like neck (R=10.2 to R=16.9)
    const u = t / 0.65;
    const radius = PLANET_RADIUS + 0.2 + u * (RING_RADIUS - 0.6 - (PLANET_RADIUS + 0.2));
    // Match subtle S-curve arch of the neck + pulsing peristalsis
    const archAngle = Math.sin(u * Math.PI) * 0.045;
    const phase = u * Math.PI * 4 + packet.lane * ((Math.PI * 2) / 3);
    const amp = 0.16 * Math.sin(u * Math.PI);
    const y = Math.sin(phase) * amp;
    const angle = mawWorldAngle + archAngle + Math.cos(phase) * 0.01;
    return {
      x: Math.cos(angle) * radius,
      y,
      z: Math.sin(angle) * radius,
    };
  }

  // Stage 2: Vomiting out of the orbital maw (R=16.9) into the ring trail (R=17.5)
  const v = (t - 0.65) / 0.35;
  const smoothV = v * v * (3 - 2 * v);
  const radius = RING_RADIUS - 0.6 + smoothV * 0.6;
  const angle = mawWorldAngle + delta * smoothV;
  const spatterPhase = v * Math.PI * 2 + packet.lane * 2.1;
  const spatterAmp = (1 - v) * 0.24;

  return {
    x: Math.cos(angle) * (radius + Math.cos(spatterPhase) * spatterAmp * 0.35),
    y: Math.sin(spatterPhase) * spatterAmp,
    z: Math.sin(angle) * (radius + Math.cos(spatterPhase) * spatterAmp * 0.35),
  };
}

export function computeCameraTargetPose(input: CameraStateInput): CameraTargetPose {
  const {
    mode,
    planetRotationAngle,
    ringRotationAngle,
    selectedSegmentIndex,
    followedPacket,
    primePosition,
    trackedPosition,
    trackedRadius,
  } = input;

  const px = primePosition?.x ?? 0;
  const py = primePosition?.y ?? 0;
  const pz = primePosition?.z ?? 0;

  const offsetPose = (pose: CameraTargetPose): CameraTargetPose => ({
    position: { x: pose.position.x + px, y: pose.position.y + py, z: pose.position.z + pz },
    lookAt: { x: pose.lookAt.x + px, y: pose.lookAt.y + py, z: pose.lookAt.z + pz },
  });

  switch (mode) {
    case 'system': {
      return {
        position: { x: 0, y: 245, z: 460 },
        lookAt: { x: 0, y: 0, z: 0 },
      };
    }

    case 'track_drakken': {
      if (trackedPosition) {
        const dist = Math.max(9.0, (trackedRadius ?? 3.5) * 3.4);
        return {
          position: {
            x: trackedPosition.x + dist * 0.72,
            y: trackedPosition.y + dist * 0.42,
            z: trackedPosition.z + dist * 0.72,
          },
          lookAt: trackedPosition,
        };
      }
      return offsetPose({
        position: { x: 8, y: 15, z: 46 },
        lookAt: { x: 0, y: 0, z: 0 },
      });
    }

    case 'overview': {
      return offsetPose({
        position: { x: 8, y: 15, z: 46 },
        lookAt: { x: 0, y: 0, z: 0 },
      });
    }

    case 'equatorial': {
      const camAngle = 0.42;
      const dist = RING_RADIUS + 20.5;
      return offsetPose({
        position: {
          x: Math.cos(camAngle) * dist,
          y: 0,
          z: Math.sin(camAngle) * dist,
        },
        lookAt: { x: 0, y: 0, z: 0 },
      });
    }

    case 'follow_packet': {
      if (followedPacket) {
        const pktPos = computePacketWorldPosition(
          followedPacket,
          planetRotationAngle,
          ringRotationAngle,
        );
        const r = Math.hypot(pktPos.x, pktPos.z) || 1;
        const nx = pktPos.x / r;
        const nz = pktPos.z / r;
        const tx = -nz;
        const tz = nx;
        return offsetPose({
          position: {
            x: pktPos.x + nx * 4.4 - tx * 3.8,
            y: pktPos.y + 2.4,
            z: pktPos.z + nz * 4.4 - tz * 3.8,
          },
          lookAt: pktPos,
        });
      }
      // Fallback: frame Ringthroat's moving orbital maw
      const mawWorldAngle = RINGTHROAT_PLANET_ANGLE - planetRotationAngle;
      const mawX = Math.cos(mawWorldAngle) * (RING_RADIUS - 1.2);
      const mawZ = Math.sin(mawWorldAngle) * (RING_RADIUS - 1.2);
      return offsetPose({
        position: {
          x: Math.cos(mawWorldAngle + 0.42) * (RING_RADIUS + 9.0),
          y: 4.5,
          z: Math.sin(mawWorldAngle + 0.42) * (RING_RADIUS + 9.0),
        },
        lookAt: { x: mawX, y: 0.2, z: mawZ },
      });
    }

    case 'inspect_arc': {
      const segLocalAngle = ((selectedSegmentIndex + 0.5) / SEGMENT_COUNT) * Math.PI * 2;
      const worldAngle = segLocalAngle - ringRotationAngle;
      const target = {
        x: Math.cos(worldAngle) * RING_RADIUS,
        y: 0,
        z: Math.sin(worldAngle) * RING_RADIUS,
      };
      return offsetPose({
        position: {
          x: Math.cos(worldAngle + 0.28) * (RING_RADIUS + 6.8),
          y: 3.6,
          z: Math.sin(worldAngle + 0.28) * (RING_RADIUS + 6.8),
        },
        lookAt: target,
      });
    }

    case 'sectional': {
      const cutLocalAngle = ((selectedSegmentIndex + 0.5) / SEGMENT_COUNT) * Math.PI * 2;
      const cutAngle = cutLocalAngle - ringRotationAngle;
      const cutPos = {
        x: Math.cos(cutAngle) * RING_RADIUS,
        y: 0,
        z: Math.sin(cutAngle) * RING_RADIUS,
      };
      const tangentX = -Math.sin(cutAngle);
      const tangentZ = Math.cos(cutAngle);
      const radialX = Math.cos(cutAngle);
      const radialZ = Math.sin(cutAngle);

      return offsetPose({
        position: {
          x: cutPos.x + tangentX * 4.2 + radialX * 2.4,
          y: 1.1,
          z: cutPos.z + tangentZ * 4.2 + radialZ * 2.4,
        },
        lookAt: cutPos,
      });
    }

    case 'final_seam': {
      // Final closing seam is between segment 0 and segment 1 (localAngle = 2π / SEGMENT_COUNT)
      const seamLocalAngle = (1 / SEGMENT_COUNT) * Math.PI * 2;
      const seamAngle = seamLocalAngle - ringRotationAngle;
      const seamPos = {
        x: Math.cos(seamAngle) * RING_RADIUS,
        y: 0,
        z: Math.sin(seamAngle) * RING_RADIUS,
      };
      return offsetPose({
        position: {
          x: Math.cos(seamAngle + 0.28) * (RING_RADIUS + 6.6),
          y: 3.2,
          z: Math.sin(seamAngle + 0.28) * (RING_RADIUS + 6.6),
        },
        lookAt: seamPos,
      });
    }
  }
}
