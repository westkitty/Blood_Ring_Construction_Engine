import { describe, expect, it } from 'vitest';
import { CameraMode, computeCameraTargetPose, computePacketWorldPosition } from '../src/scene/cameraState';
import { MaterialPacket } from '../src/sim/types';

describe('CameraState', () => {
  const samplePacket: MaterialPacket = {
    id: 1,
    mass: 18,
    stage: 'orbital_insertion',
    progress: 0.55,
    targetSegment: 12,
    lane: 1,
    launchPlanetAngle: 0.4,
    heat: 0.7,
  };

  it('computes finite positions and targets for all 6 camera modes', () => {
    const modes: CameraMode[] = [
      'overview',
      'equatorial',
      'follow_packet',
      'inspect_arc',
      'sectional',
      'final_seam',
    ];

    for (const mode of modes) {
      const pose = computeCameraTargetPose({
        mode,
        planetRotationAngle: 0.5,
        ringRotationAngle: 0.25,
        selectedSegmentIndex: 18,
        followedPacket: samplePacket,
      });

      expect(Number.isFinite(pose.position.x)).toBe(true);
      expect(Number.isFinite(pose.position.y)).toBe(true);
      expect(Number.isFinite(pose.position.z)).toBe(true);
      expect(Number.isFinite(pose.lookAt.x)).toBe(true);
      expect(Number.isFinite(pose.lookAt.y)).toBe(true);
      expect(Number.isFinite(pose.lookAt.z)).toBe(true);
    }
  });

  it('places equatorial camera strictly on the equatorial plane (y === 0)', () => {
    const pose = computeCameraTargetPose({
      mode: 'equatorial',
      planetRotationAngle: 1.2,
      ringRotationAngle: 0.8,
      selectedSegmentIndex: 0,
      followedPacket: null,
    });
    expect(pose.position.y).toBe(0);
    expect(pose.lookAt.y).toBe(0);
  });

  it('tracks packet world position smoothly along its trajectory', () => {
    const p0 = computePacketWorldPosition({ ...samplePacket, progress: 0 }, 0, 0);
    const p1 = computePacketWorldPosition({ ...samplePacket, progress: 1 }, 0, 0);
    const r0 = Math.hypot(p0.x, p0.z);
    const r1 = Math.hypot(p1.x, p1.z);
    expect(r1).toBeGreaterThan(r0);
  });
});
