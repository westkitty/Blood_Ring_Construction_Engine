import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { TransformControls } from 'three/examples/jsm/controls/TransformControls.js';
import type {
  CelestialBodyConfig,
  SceneEntityConfig,
  StarConfig,
  StarSystemDefinition,
} from './types';
import { createPlanetVisual, createStarVisual, type PlanetVisualRig, type StarVisualRig } from './astronomicalMaterials';
import { loadWorldbuilderEntity, type LoadedEntityVisual } from './entityFactory';
import { WorldbuilderCausalEffect } from './causalEffects';
import { CameraDirector } from './cameraDirector';
import { ScenarioDirector } from './scenarioDirector';

interface BodyRuntime {
  cfg: CelestialBodyConfig;
  rig: PlanetVisualRig;
  orbitLine: THREE.Line;
}

interface EntityRuntime {
  cfg: SceneEntityConfig;
  visual: LoadedEntityVisual;
  effect: WorldbuilderCausalEffect;
}

/**
 * Reusable Three.js runtime for any user-created or template StarSystemDefinition.
 * Supports parent-child astronomical hierarchies, lat/lon surface attachment,
 * TransformControls gizmos (strictly hidden outside Edit Mode), and full GPU disposal.
 */
export class WorldbuilderScene {
  public readonly renderer: THREE.WebGLRenderer;
  public readonly scene = new THREE.Scene();
  public readonly camera: THREE.PerspectiveCamera;
  public readonly controls: OrbitControls;
  public readonly transformControls: TransformControls;
  public readonly cameraDirector = new CameraDirector();
  public readonly scenarioDirector = new ScenarioDirector();

  private system: StarSystemDefinition | null = null;
  private stars = new Map<string, { cfg: StarConfig; rig: StarVisualRig }>();
  private bodies = new Map<string, BodyRuntime>();
  private entities = new Map<string, EntityRuntime>();
  private externalUrls = new Map<string, string>();

  private authoringGroup = new THREE.Group();
  private gridHelper = new THREE.GridHelper(180, 36, 0x334155, 0x1e293b);
  private starfield: THREE.Points;

  private simTime = 0;
  private isPlaying = true;
  private simSpeed = 1.0;
  private editMode = false;
  private selectedId: string | null = null;
  private onTransformCommitted?: (id: string, pos: [number, number, number], rotDeg: [number, number, number], scale: number) => void;

  constructor(private readonly hostEl: HTMLElement) {
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      logarithmicDepthBuffer: true,
      preserveDrawingBuffer: true,
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;
    this.renderer.setSize(hostEl.clientWidth || window.innerWidth, hostEl.clientHeight || window.innerHeight);

    this.camera = new THREE.PerspectiveCamera(
      45,
      (hostEl.clientWidth || window.innerWidth) / Math.max(1, hostEl.clientHeight || window.innerHeight),
      0.05,
      80000,
    );
    this.camera.position.set(0, 75, 130);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.07;

    this.transformControls = new TransformControls(this.camera, this.renderer.domElement);
    this.transformControls.addEventListener('dragging-changed', (ev) => {
      this.controls.enabled = !ev.value;
      if (!ev.value && this.selectedId) {
        const obj = this.transformControls.object;
        if (obj) {
          this.onTransformCommitted?.(
            this.selectedId,
            [Number(obj.position.x.toFixed(2)), Number(obj.position.y.toFixed(2)), Number(obj.position.z.toFixed(2))],
            [
              Number(THREE.MathUtils.radToDeg(obj.rotation.x).toFixed(1)),
              Number(THREE.MathUtils.radToDeg(obj.rotation.y).toFixed(1)),
              Number(THREE.MathUtils.radToDeg(obj.rotation.z).toFixed(1)),
            ],
            Number(obj.scale.x.toFixed(3)),
          );
        }
      }
    });

    this.scene.background = new THREE.Color(0x04060b);
    this.scene.add(new THREE.AmbientLight(0x334155, 0.55));
    this.starfield = this.buildStarfield();
    this.scene.add(this.starfield);

    this.authoringGroup.add(this.gridHelper);
    this.authoringGroup.visible = false;
    this.scene.add(this.authoringGroup);
    this.scene.add(this.transformControls.getHelper());
    this.transformControls.getHelper().visible = false;
  }

  private buildStarfield(): THREE.Points {
    const count = 1800;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const r = 1200 + Math.random() * 1800;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      pos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      pos[i * 3 + 1] = r * Math.cos(phi);
      pos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    return new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xcbd5e1, size: 1.4, sizeAttenuation: false }));
  }

  public mount(): void {
    if (!this.renderer.domElement.parentElement) {
      this.hostEl.appendChild(this.renderer.domElement);
    }
    this.resize();
  }

  public unmount(): void {
    this.renderer.domElement.remove();
  }

  public resize(): void {
    const w = this.hostEl.clientWidth || window.innerWidth;
    const h = Math.max(1, this.hostEl.clientHeight || window.innerHeight);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  public setOnTransformCommitted(
    cb: (id: string, pos: [number, number, number], rotDeg: [number, number, number], scale: number) => void,
  ): void {
    this.onTransformCommitted = cb;
  }

  public setEditMode(enabled: boolean): void {
    this.editMode = enabled;
    this.authoringGroup.visible = enabled;
    this.bodies.forEach((b) => {
      b.orbitLine.visible = enabled;
    });
    if (!enabled) {
      this.transformControls.detach();
      this.transformControls.getHelper().visible = false;
    } else if (this.selectedId) {
      this.selectObject(this.selectedId);
    }
  }

  public setGizmoMode(mode: 'translate' | 'rotate' | 'scale'): void {
    this.transformControls.setMode(mode);
  }

  public setPlayback(playing: boolean, speed?: number): void {
    this.isPlaying = playing;
    if (typeof speed === 'number') this.simSpeed = speed;
  }

  public registerExternalGlb(assetKey: string, blobUrl: string): void {
    this.externalUrls.set(assetKey, blobUrl);
  }

  public async loadSystem(sys: StarSystemDefinition): Promise<void> {
    this.clearSystem();
    this.system = sys;
    this.simTime = 0;
    this.scenarioDirector.reset();

    for (const s of sys.stars) {
      const rig = createStarVisual(s);
      this.scene.add(rig.group);
      this.stars.set(s.id, { cfg: s, rig });
    }

    for (const b of sys.bodies) {
      const rig = createPlanetVisual(b);
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= 64; i++) {
        const a = (i / 64) * Math.PI * 2;
        pts.push(new THREE.Vector3(Math.cos(a) * b.orbit.semiMajorAxis, 0, Math.sin(a) * b.orbit.semiMajorAxis));
      }
      const orbitLine = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(pts),
        new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.3 }),
      );
      orbitLine.visible = this.editMode;
      this.scene.add(rig.group, orbitLine);
      this.bodies.set(b.id, { cfg: b, rig, orbitLine });
    }

    for (const e of sys.entities) {
      await this.spawnEntity(e);
    }

    this.updateOrbitsAndAttachments(0);
    if (sys.bookmarks[0]) {
      this.cameraDirector.applyBookmark(sys.bookmarks[0], this.camera, this.controls.target);
    }
  }

  public async spawnEntity(e: SceneEntityConfig): Promise<void> {
    const extUrl = e.externalGlbName ? this.externalUrls.get(e.externalGlbName) : undefined;
    const visual = await loadWorldbuilderEntity(e, extUrl);
    visual.group.scale.setScalar(e.scale);
    visual.group.visible = e.visible;
    const effect = new WorldbuilderCausalEffect(e.effectColor || '#38bdf8');
    this.scene.add(visual.group, effect.worldGroup);
    this.entities.set(e.id, { cfg: e, visual, effect });
  }

  public syncSystemConfigs(sys: StarSystemDefinition): void {
    this.system = sys;
    for (const b of sys.bodies) {
      const runtime = this.bodies.get(b.id);
      if (runtime) {
        runtime.cfg = b;
        runtime.rig.applyConfig(b);
      }
    }
    for (const e of sys.entities) {
      const runtime = this.entities.get(e.id);
      if (runtime) {
        runtime.cfg = e;
        runtime.visual.group.visible = e.visible;
        runtime.visual.group.scale.setScalar(e.scale);
        if (e.coordFrame === 'world' || e.coordFrame === 'parent-local') {
          runtime.visual.group.position.set(...e.position);
          runtime.visual.group.rotation.set(
            THREE.MathUtils.degToRad(e.rotationDeg[0]),
            THREE.MathUtils.degToRad(e.rotationDeg[1]),
            THREE.MathUtils.degToRad(e.rotationDeg[2]),
          );
        }
      }
    }
  }

  public selectObject(id: string | null): void {
    this.selectedId = id;
    if (!this.editMode || !id) {
      this.transformControls.detach();
      this.transformControls.getHelper().visible = false;
      return;
    }
    const obj =
      this.stars.get(id)?.rig.group ||
      this.bodies.get(id)?.rig.group ||
      this.entities.get(id)?.visual.group;
    if (obj) {
      this.transformControls.attach(obj);
      this.transformControls.getHelper().visible = true;
    }
  }

  public resolveWorldPosition = (id: string, out: THREE.Vector3): boolean => {
    const obj =
      this.stars.get(id)?.rig.group ||
      this.bodies.get(id)?.rig.group ||
      this.entities.get(id)?.visual.group;
    if (!obj) return false;
    obj.getWorldPosition(out);
    return true;
  };

  public update(dt: number): void {
    const stepDt = this.isPlaying ? dt * this.simSpeed : 0;
    this.simTime += stepDt;

    if (this.system) {
      this.scenarioDirector.step(this.simTime, this.system, {
        onTriggerEffect: (targetId, enabled, intensity) => {
          const ent = this.entities.get(targetId);
          if (ent) {
            ent.cfg.effectEnabled = enabled;
            ent.cfg.effectIntensity = intensity;
          }
        },
        onMutatePlanet: (targetId, delta) => {
          const b = this.bodies.get(targetId);
          if (b) {
            b.cfg.scarLevel = Math.min(1, b.cfg.scarLevel + delta);
            b.rig.applyConfig(b.cfg);
          }
        },
        onPlayCameraSequence: (seqId) => {
          const seq = this.system?.sequences.find((s) => s.id === seqId);
          if (seq) this.cameraDirector.playSequence(seq);
        },
      });
    }

    this.updateOrbitsAndAttachments(stepDt);

    const primaryStarPos = new THREE.Vector3();
    const firstStar = this.stars.values().next().value;
    if (firstStar) primaryStarPos.copy(firstStar.rig.group.position);

    this.stars.forEach((s) => s.rig.update(this.simTime));
    this.bodies.forEach((b) => b.rig.update(stepDt, this.simTime, primaryStarPos));

    const tmpOrigin = new THREE.Vector3();
    this.entities.forEach((ent) => {
      ent.visual.animator?.update(stepDt);
      ent.visual.group.getWorldPosition(tmpOrigin);
      ent.effect.update(
        dt,
        this.simTime,
        tmpOrigin,
        ent.cfg.effectEnabled && ent.cfg.visible,
        ent.cfg.effectIntensity,
        ent.cfg.effectReach,
        ent.cfg.effectColor,
      );
    });

    this.cameraDirector.update(dt, this.camera, this.controls.target, this.resolveWorldPosition);
    this.controls.update();
    this.renderer.render(this.scene, this.camera);

    (window as unknown as Record<string, unknown>).__WORLDBUILDER_DEBUG__ = {
      systemId: this.system?.id ?? null,
      editMode: this.editMode,
      simTime: Number(this.simTime.toFixed(2)),
      stars: this.stars.size,
      bodies: this.bodies.size,
      entities: this.entities.size,
      drawCalls: this.renderer.info.render.calls,
      triangles: this.renderer.info.render.triangles,
      geometries: this.renderer.info.memory.geometries,
    };
  }

  private updateOrbitsAndAttachments(_stepDt: number): void {
    const parentPos = new THREE.Vector3();
    // Update planets then moons
    for (const kind of ['planet', 'moon'] as const) {
      this.bodies.forEach((b) => {
        if (b.cfg.kind !== kind) return;
        if (!this.resolveWorldPosition(b.cfg.orbit.parentId, parentPos)) parentPos.set(0, 0, 0);
        const angle = b.cfg.orbit.phaseRad + this.simTime * b.cfg.orbit.orbitalSpeed;
        const r = b.cfg.orbit.semiMajorAxis;
        const inc = THREE.MathUtils.degToRad(b.cfg.orbit.inclinationDeg);
        b.rig.group.position.set(
          parentPos.x + Math.cos(angle) * r,
          parentPos.y + Math.sin(angle) * r * Math.sin(inc),
          parentPos.z + Math.sin(angle) * r * Math.cos(inc),
        );
        b.orbitLine.position.copy(parentPos);
      });
    }

    this.entities.forEach((ent) => {
      const c = ent.cfg;
      if (c.coordFrame === 'orbital' && c.parentId && this.resolveWorldPosition(c.parentId, parentPos)) {
        const r = c.orbitalRadius ?? 10;
        const angle = (c.orbitalPhase ?? 0) + this.simTime * (c.orbitalSpeed ?? 0.25);
        ent.visual.group.position.set(
          parentPos.x + Math.cos(angle) * r,
          parentPos.y + (c.position[1] || 0),
          parentPos.z + Math.sin(angle) * r,
        );
        ent.visual.group.lookAt(parentPos);
      } else if (c.coordFrame === 'surface-latlon' && c.parentId) {
        const body = this.bodies.get(c.parentId);
        if (body) {
          const lat = THREE.MathUtils.degToRad(c.position[0]);
          const lon = THREE.MathUtils.degToRad(c.position[1]) + body.rig.surfaceMesh.rotation.y;
          const alt = body.cfg.radius + (c.position[2] || 0.6);
          body.rig.group.getWorldPosition(parentPos);
          ent.visual.group.position.set(
            parentPos.x + alt * Math.cos(lat) * Math.cos(lon),
            parentPos.y + alt * Math.sin(lat),
            parentPos.z + alt * Math.cos(lat) * Math.sin(lon),
          );
          ent.visual.group.lookAt(parentPos);
        }
      } else if (c.coordFrame === 'parent-local' && c.parentId && this.resolveWorldPosition(c.parentId, parentPos)) {
        ent.visual.group.position.set(
          parentPos.x + c.position[0],
          parentPos.y + c.position[1],
          parentPos.z + c.position[2],
        );
      }
    });
  }

  public capturePng(): void {
    this.renderer.render(this.scene, this.camera);
    this.renderer.domElement.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${this.system?.id || 'starsilk-scene'}.png`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }, 'image/png');
  }

  public clearSystem(): void {
    this.transformControls.detach();
    this.stars.forEach((s) => {
      this.scene.remove(s.rig.group);
      s.rig.dispose();
    });
    this.stars.clear();

    this.bodies.forEach((b) => {
      this.scene.remove(b.rig.group, b.orbitLine);
      b.rig.dispose();
      b.orbitLine.geometry.dispose();
      (b.orbitLine.material as THREE.Material).dispose();
    });
    this.bodies.clear();

    this.entities.forEach((e) => {
      this.scene.remove(e.visual.group, e.effect.worldGroup);
      e.visual.dispose();
      e.effect.dispose();
    });
    this.entities.clear();
  }

  public dispose(): void {
    this.clearSystem();
    this.gridHelper.geometry.dispose();
    (this.gridHelper.material as THREE.Material).dispose();
    this.starfield.geometry.dispose();
    (this.starfield.material as THREE.Material).dispose();
    this.transformControls.dispose();
    this.controls.dispose();
    this.renderer.dispose();
  }
}
