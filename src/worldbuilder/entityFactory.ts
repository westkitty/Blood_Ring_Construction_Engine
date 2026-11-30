import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { getDraxisEntry, type DraxisSemanticAnimation } from '../draxis/draxisRegistry';
import { DraxisAnimator } from '../draxis/draxisAnimator';
import type { SceneEntityConfig } from './types';

export interface LoadedEntityVisual {
  group: THREE.Group;
  animator: DraxisAnimator | null;
  dispose(): void;
}

const gltfLoader = new GLTFLoader();

function buildModularCraft(assetId: string): THREE.Group {
  const g = new THREE.Group();
  const hullMat = new THREE.MeshStandardMaterial({
    color: assetId.startsWith('adm_') ? 0x1e293b : assetId.startsWith('orb_') ? 0x334155 : 0x475569,
    metalness: 0.65,
    roughness: 0.35,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: assetId.startsWith('adm_') ? 0x991b1b : 0x94a3b8,
    metalness: 0.5,
    roughness: 0.4,
  });
  const glowMat = new THREE.MeshStandardMaterial({
    color: assetId.startsWith('adm_') ? 0xf43f5e : 0x38bdf8,
    emissive: assetId.startsWith('adm_') ? 0xf43f5e : 0x38bdf8,
    emissiveIntensity: 2.0,
  });

  if (assetId.startsWith('orb_')) {
    // Orbital Defense Bastion / Transit Relay with docking ring + spine + beacons
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.4, 0.16, 8, 28), hullMat);
    ring.rotation.x = Math.PI / 2;
    const spine = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.36, 3.0, 8), trimMat);
    const beacon = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), glowMat);
    beacon.position.y = 1.65;
    g.add(ring, spine, beacon);
  } else if (assetId.startsWith('adm_')) {
    // Administration Military Frigate / Bastion Cruiser
    const hull = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.55, 3.2), hullMat);
    const prow = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.2, 4), trimMat);
    prow.rotation.x = Math.PI / 2;
    prow.position.z = 2.1;
    const wings = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.1, 0.9), trimMat);
    wings.position.z = -0.3;
    const engine = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.32, 0.5, 8), glowMat);
    engine.rotation.x = Math.PI / 2;
    engine.position.z = -1.75;
    g.add(hull, prow, wings, engine);
  } else {
    // Civilian Evac Liner / Bulk Freighter
    const hull = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.55, 2.8, 10), hullMat);
    hull.rotation.x = Math.PI / 2;
    const pods = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.45, 1.3), trimMat);
    const drive = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), glowMat);
    drive.position.z = -1.55;
    g.add(hull, pods, drive);
  }
  return g;
}

export async function loadWorldbuilderEntity(
  cfg: SceneEntityConfig,
  externalGlbUrl?: string,
): Promise<LoadedEntityVisual> {
  const group = new THREE.Group();
  group.name = `ENTITY_${cfg.id}`;

  let animator: DraxisAnimator | null = null;

  if (cfg.kind === 'drakken' || externalGlbUrl) {
    const entry = getDraxisEntry(cfg.assetId);
    const url = externalGlbUrl || entry?.glbPath;
    if (url) {
      try {
        const gltf: GLTF = await gltfLoader.loadAsync(url);
        const box = new THREE.Box3().setFromObject(gltf.scene);
        const size = new THREE.Vector3();
        box.getSize(size);
        const maxDim = Math.max(0.1, size.x, size.y, size.z);
        const norm = 3.2 / maxDim;
        gltf.scene.scale.setScalar(norm);
        group.add(gltf.scene);

        animator = new DraxisAnimator(entry?.animationProfile || 'orbital_titan');
        animator.bind(gltf.scene, gltf.animations);
        if (cfg.animationState) {
          animator.selectSemantic(cfg.animationState as DraxisSemanticAnimation);
        }
      } catch {
        const fallback = new THREE.Mesh(
          new THREE.OctahedronGeometry(1.2, 1),
          new THREE.MeshStandardMaterial({ color: 0xe11d48, wireframe: true }),
        );
        group.add(fallback);
      }
    }
  } else {
    const craft = buildModularCraft(cfg.assetId);
    group.add(craft);
  }

  return {
    group,
    animator,
    dispose() {
      animator?.dispose();
      group.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          (obj as THREE.Mesh).geometry?.dispose();
          const m = (obj as THREE.Mesh).material;
          if (Array.isArray(m)) m.forEach((mat) => mat.dispose());
          else m?.dispose();
        }
      });
    },
  };
}
