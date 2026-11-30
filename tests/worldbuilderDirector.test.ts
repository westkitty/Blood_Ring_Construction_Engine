import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { CameraDirector } from '../src/worldbuilder/cameraDirector';
import { ScenarioDirector } from '../src/worldbuilder/scenarioDirector';
import { createStarSystemFromTemplate } from '../src/worldbuilder/starSystemTemplates';

describe('Worldbuilder CameraDirector & ScenarioDirector (Loops 07-08)', () => {
  it('interpolates cinematic camera keyframes and supports aborting cleanly', () => {
    const dir = new CameraDirector();
    const cam = new THREE.PerspectiveCamera(45, 1.5, 0.1, 1000);
    const target = new THREE.Vector3();

    dir.playSequence({
      id: 'seq1',
      name: 'Flyby',
      loop: false,
      keyframes: [
        { id: 'k1', durationSec: 2, holdSec: 0, position: [0, 0, 100], target: [0, 0, 0], fov: 45 },
        { id: 'k2', durationSec: 2, holdSec: 0, position: [50, 10, 0], target: [10, 0, 0], fov: 35 },
      ],
    });
    expect(dir.state.sequencePlaying).toBe(true);
    dir.update(3.0, cam, target, () => false);
    expect(cam.position.x).toBeGreaterThan(10);

    dir.abortSequence();
    expect(dir.state.sequencePlaying).toBe(false);
    expect(dir.state.mode).toBe('free_flight');
  });

  it('fires deterministic scenario events once per timestamp and resets cleanly', () => {
    const sys = createStarSystemFromTemplate('drakken_observation', 'Obs', 101);
    sys.events.push({
      id: 'ev_scar',
      triggerTimeSec: 5.0,
      type: 'mutate_planet',
      targetId: sys.bodies[0].id,
      payload: { scarDelta: 0.4 },
    });

    const director = new ScenarioDirector();
    let scars = 0;
    expect(director.step(2.0, sys, { onMutatePlanet: () => { scars++; } }).length).toBe(0);
    expect(director.step(5.5, sys, { onMutatePlanet: () => { scars++; } }).length).toBe(1);
    expect(director.step(7.0, sys, { onMutatePlanet: () => { scars++; } }).length).toBe(0);
    expect(scars).toBe(1);

    director.reset();
    expect(director.step(5.5, sys, { onMutatePlanet: () => { scars++; } }).length).toBe(1);
    expect(scars).toBe(2);
  });
});
