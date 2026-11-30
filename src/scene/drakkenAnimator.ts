import * as THREE from 'three';
import { DrakkenUnitState } from '../sim/forceComposition';
import { DrakkenAnimationProfile } from './drakkenRegistry';

/**
 * Unified animation controller for both authored GLTF AnimationClips
 * and topology-specific simulation-state-driven articulation.
 */
export class DrakkenAnimator {
  private mixer: THREE.AnimationMixer | null = null;
  private modelRoot: THREE.Object3D | null = null;
  private basePos = new THREE.Vector3();
  private baseRot = new THREE.Euler();

  constructor(private readonly profile: DrakkenAnimationProfile) {}

  public bindModel(root: THREE.Object3D, clips: readonly THREE.AnimationClip[]): void {
    this.disposeMixer();
    this.modelRoot = root;
    this.basePos.copy(root.position);
    this.baseRot.copy(root.rotation);

    if (clips.length > 0) {
      this.mixer = new THREE.AnimationMixer(root);
      for (const clip of clips) {
        this.mixer.clipAction(clip).play();
      }
    }
  }

  public update(unit: DrakkenUnitState, simTime: number, simDt: number): void {
    if (!this.modelRoot) return;

    const isMoving =
      unit.activityState === 'approaching_deep_space' || unit.activityState === 'transiting';
    const isWorking =
      unit.activityState === 'active' || unit.activityState === 'transferring';
    const speedScale = isWorking ? 1.25 : isMoving ? 1.0 : 0.35;

    if (this.mixer && simDt > 0) {
      this.mixer.update(simDt * speedScale);
    }

    // Apply topology-specific secondary articulation driven by simulation time & state
    const root = this.modelRoot;
    const amp = isWorking ? 1.0 : isMoving ? 0.65 : 0.2;

    switch (this.profile) {
      case 'mineral_quadruped': {
        // Grounded tectonic brace & rhythmic hydraulic sampling heave
        root.position.y = this.basePos.y + Math.sin(simTime * 2.4) * 0.08 * amp;
        root.rotation.x = this.baseRot.x + Math.sin(simTime * 1.8) * 0.05 * amp;
        root.rotation.z = this.baseRot.z + Math.cos(simTime * 1.5) * 0.04 * amp;
        break;
      }
      case 'vortex_column': {
        // Continuous rotational siphon column with axial pressure bob
        root.rotation.y = this.baseRot.y + simTime * (isWorking ? 1.45 : 0.45);
        root.position.y = this.basePos.y + Math.sin(simTime * 2.1) * 0.16 * amp;
        break;
      }
      case 'winged_chorister': {
        // High-frequency acoustic hover & resonant pitch oscillation
        root.position.y = this.basePos.y + Math.sin(simTime * 4.2) * 0.18 * amp;
        root.rotation.z = this.baseRot.z + Math.sin(simTime * 6.5) * 0.09 * amp;
        root.rotation.x = this.baseRot.x + Math.cos(simTime * 2.1) * 0.06 * amp;
        break;
      }
      case 'serpentine_wyrm': {
        // Undulating serpentine banking & yaw weave
        root.position.x = this.basePos.x + Math.sin(simTime * 2.2) * 0.14 * amp;
        root.position.y = this.basePos.y + Math.cos(simTime * 1.9) * 0.12 * amp;
        root.rotation.z = this.baseRot.z + Math.sin(simTime * 2.2) * 0.14 * amp;
        root.rotation.y = this.baseRot.y + Math.cos(simTime * 1.4) * 0.08 * amp;
        break;
      }
      case 'orbital_titan': {
        // Colossal slow gravitational roll & predatory pitch
        root.rotation.z = this.baseRot.z + Math.sin(simTime * 0.55) * 0.16;
        root.position.y = this.basePos.y + Math.sin(simTime * 0.7) * 0.25;
        break;
      }
      case 'ring_serpent': {
        // Hydrological corkscrew roll along current vectors
        root.rotation.z = this.baseRot.z + simTime * (isWorking ? 0.95 : 0.35);
        root.position.y = this.basePos.y + Math.sin(simTime * 2.4) * 0.14 * amp;
        break;
      }
      case 'gantry_leviathan': {
        // Heavy amphibious intake pitch & lateral stabilizer sway
        root.position.y = this.basePos.y + Math.sin(simTime * 1.1) * 0.08 * amp;
        root.rotation.x = this.baseRot.x + Math.sin(simTime * 0.9) * 0.04 * amp;
        break;
      }
      case 'furnace_crucible': {
        // Slow heavy crucible throb synced to biomass transfer
        const throb = 1 + Math.sin(simTime * 2.8) * 0.025 * amp;
        root.scale.setScalar(root.scale.x === 0 ? 1 : 1);
        root.position.y = this.basePos.y + (throb - 1) * 2.5;
        root.rotation.z = this.baseRot.z + Math.sin(simTime * 0.8) * 0.03 * amp;
        break;
      }
      case 'extrusion_engine': {
        break;
      }
    }
  }

  private disposeMixer(): void {
    if (this.mixer && this.modelRoot) {
      this.mixer.stopAllAction();
      this.mixer.uncacheRoot(this.modelRoot);
    }
    this.mixer = null;
    this.modelRoot = null;
  }

  public dispose(): void {
    this.disposeMixer();
  }
}
