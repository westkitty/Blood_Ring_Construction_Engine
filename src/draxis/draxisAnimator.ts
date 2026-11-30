import * as THREE from 'three';
import type { DraxisAnimationProfile, DraxisSemanticAnimation } from './draxisRegistry';

export interface DraxisPlaybackState {
  semantic: DraxisSemanticAnimation;
  playing: boolean;
  loop: boolean;
  speed: number;
  time: number;
  duration: number;
  clipNames: string[];
  activeClipName: string | null;
}

/**
 * Unified animation controller supporting all 8 semantic Drakken states,
 * embedded glTF AnimationMixer clips, timeline scrubbing, and topology-specific
 * secondary articulation without altering parent scale.
 */
export class DraxisAnimator {
  private mixer: THREE.AnimationMixer | null = null;
  private actions = new Map<string, THREE.AnimationAction>();
  private currentAction: THREE.AnimationAction | null = null;
  private targetRoot: THREE.Object3D | null = null;
  private basePos = new THREE.Vector3();
  private baseRot = new THREE.Euler();

  public state: DraxisPlaybackState = {
    semantic: 'idle',
    playing: true,
    loop: true,
    speed: 1.0,
    time: 0,
    duration: 3.0,
    clipNames: [],
    activeClipName: null,
  };

  constructor(private profile: DraxisAnimationProfile) {}

  public setProfile(profile: DraxisAnimationProfile): void {
    this.profile = profile;
  }

  public bind(root: THREE.Object3D, clips: readonly THREE.AnimationClip[]): void {
    this.dispose();
    this.targetRoot = root;
    this.basePos.copy(root.position);
    this.baseRot.copy(root.rotation);
    this.actions.clear();
    this.state.clipNames = clips.map((c) => c.name || 'clip');
    this.state.time = 0;

    if (clips.length > 0) {
      this.mixer = new THREE.AnimationMixer(root);
      for (const clip of clips) {
        const action = this.mixer.clipAction(clip);
        this.actions.set(clip.name, action);
      }
      this.selectSemantic(this.state.semantic);
    } else {
      this.state.activeClipName = null;
      this.state.duration = 3.0;
    }
  }

  public selectSemantic(semantic: DraxisSemanticAnimation): void {
    this.state.semantic = semantic;
    if (!this.mixer || this.actions.size === 0) return;

    const fallbackMap: Record<DraxisSemanticAnimation, string[]> = {
      idle: ['idle'],
      transit: ['transit', 'idle'],
      turn: ['transit', 'idle'],
      approach: ['transit', 'prepare', 'idle'],
      prepare: ['prepare', 'idle'],
      action: ['action', 'prepare', 'idle'],
      recovery: ['prepare', 'idle'],
      disengage: ['transit', 'idle'],
    };

    let chosen: THREE.AnimationAction | undefined;
    let chosenName: string | null = null;
    for (const candidate of fallbackMap[semantic]) {
      const a = this.actions.get(candidate);
      if (a) {
        chosen = a;
        chosenName = candidate;
        break;
      }
    }
    if (!chosen) {
      const first = this.actions.entries().next().value;
      if (first) {
        chosenName = first[0];
        chosen = first[1];
      }
    }

    if (chosen && chosen !== this.currentAction) {
      chosen.reset();
      chosen.setLoop(this.state.loop ? THREE.LoopRepeat : THREE.LoopOnce, Infinity);
      chosen.clampWhenFinished = !this.state.loop;
      chosen.play();
      if (this.currentAction) {
        this.currentAction.crossFadeTo(chosen, 0.25, true);
      }
      this.currentAction = chosen;
      this.state.activeClipName = chosenName;
      this.state.duration = Math.max(0.5, chosen.getClip().duration || 3.0);
    }
  }

  public setPlaying(playing: boolean): void {
    this.state.playing = playing;
  }

  public setLoop(loop: boolean): void {
    this.state.loop = loop;
    if (this.currentAction) {
      this.currentAction.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, Infinity);
      this.currentAction.clampWhenFinished = !loop;
    }
  }

  public setSpeed(speed: number): void {
    this.state.speed = Math.max(0.05, Math.min(4.0, speed));
  }

  public restart(): void {
    this.state.time = 0;
    if (this.currentAction) {
      this.currentAction.reset().play();
    }
    if (this.mixer) {
      this.mixer.setTime(0);
    }
  }

  public scrub(normalized01: number): void {
    const t = Math.max(0, Math.min(1, normalized01)) * this.state.duration;
    this.state.time = t;
    if (this.mixer) {
      this.mixer.setTime(t);
    }
    this.applyProcedural(t);
  }

  public update(dt: number): void {
    if (!this.targetRoot) return;
    if (this.state.playing) {
      const step = dt * this.state.speed;
      this.state.time += step;
      if (this.state.loop && this.state.duration > 0) {
        this.state.time %= this.state.duration;
      } else if (this.state.time > this.state.duration) {
        this.state.time = this.state.duration;
        this.state.playing = false;
      }
      if (this.mixer) {
        this.mixer.update(step);
      }
    }
    this.applyProcedural(this.state.time);
  }

  private applyProcedural(t: number): void {
    const root = this.targetRoot;
    if (!root) return;

    const sem = this.state.semantic;
    const amp =
      sem === 'action'
        ? 1.0
        : sem === 'prepare' || sem === 'recovery'
        ? 0.72
        : sem === 'transit' || sem === 'approach' || sem === 'disengage'
        ? 0.58
        : sem === 'turn'
        ? 0.65
        : 0.25;

    const turnBias = sem === 'turn' ? Math.sin(t * 1.4) * 0.65 : 0;

    switch (this.profile) {
      case 'mineral_quadruped': {
        root.position.y = this.basePos.y + Math.sin(t * 2.6) * 0.06 * amp;
        root.rotation.x = this.baseRot.x + Math.sin(t * 2.0) * 0.05 * amp;
        root.rotation.y = this.baseRot.y + turnBias;
        root.rotation.z = this.baseRot.z + Math.cos(t * 1.7) * 0.04 * amp;
        break;
      }
      case 'vortex_column': {
        const spinRate = sem === 'action' ? 1.85 : sem === 'prepare' ? 1.2 : 0.45;
        root.rotation.y = this.baseRot.y + t * spinRate + turnBias;
        root.position.y = this.basePos.y + Math.sin(t * 2.2) * 0.12 * amp;
        break;
      }
      case 'winged_chorister': {
        root.position.y = this.basePos.y + Math.sin(t * 4.2) * 0.14 * amp;
        root.rotation.z = this.baseRot.z + Math.sin(t * 6.0) * 0.08 * amp;
        root.rotation.y = this.baseRot.y + turnBias;
        break;
      }
      case 'serpentine_wyrm': {
        root.position.x = this.basePos.x + Math.sin(t * 2.3) * 0.12 * amp;
        root.position.y = this.basePos.y + Math.cos(t * 1.9) * 0.1 * amp;
        root.rotation.z = this.baseRot.z + Math.sin(t * 2.3) * 0.14 * amp;
        root.rotation.y = this.baseRot.y + Math.cos(t * 1.4) * 0.1 * amp + turnBias;
        break;
      }
      case 'orbital_titan': {
        root.rotation.y = this.baseRot.y + t * 0.18 + turnBias;
        root.rotation.z = this.baseRot.z + Math.sin(t * 0.6) * 0.08 * amp;
        root.position.y = this.basePos.y + Math.sin(t * 0.8) * 0.1 * amp;
        break;
      }
      case 'ring_serpent': {
        root.rotation.z = this.baseRot.z + t * (sem === 'action' ? 1.1 : 0.4);
        root.rotation.y = this.baseRot.y + turnBias;
        root.position.y = this.basePos.y + Math.sin(t * 2.4) * 0.1 * amp;
        break;
      }
      case 'gantry_leviathan':
      case 'furnace_crucible':
      case 'extrusion_engine': {
        root.position.y = this.basePos.y + Math.sin(t * 1.8) * 0.05 * amp;
        root.rotation.x = this.baseRot.x + Math.sin(t * 2.5) * 0.04 * amp;
        root.rotation.y = this.baseRot.y + turnBias;
        break;
      }
    }
  }

  public dispose(): void {
    if (this.mixer) {
      this.mixer.stopAllAction();
      this.mixer = null;
    }
    this.actions.clear();
    this.currentAction = null;
    this.targetRoot = null;
  }
}
