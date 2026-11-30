/**
 * Builds the 39 remaining source-grounded Drakken .glb models (37 remaining
 * Compendium strains + 000_the_egg + 059_mother) with hierarchical sub-nodes,
 * named SOCKET_* attachment nodes, and embedded glTF AnimationClips.
 *
 * Preserves all 26 existing .glb files in public/models/drakken/.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';

if (typeof globalThis.FileReader === 'undefined') {
  globalThis.FileReader = class {
    async readAsArrayBuffer(blob) {
      this.result = await blob.arrayBuffer();
      if (this.onloadend) this.onloadend({ target: this });
      if (this.onload) this.onload({ target: this });
    }
  };
}

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.resolve(__dirname, '../public/models/drakken');
const REGISTRY_TS = path.resolve(__dirname, '../src/draxis/draxisRegistry.ts');
fs.mkdirSync(OUT_DIR, { recursive: true });

// Extract DRAXIS_REGISTRY JSON array directly from generated draxisRegistry.ts
const tsText = fs.readFileSync(REGISTRY_TS, 'utf8');
const match = tsText.match(/export const DRAXIS_REGISTRY: DraxisModelEntry\[\] = (\[[\s\S]*?\n\]);/);
if (!match) throw new Error('Could not parse DRAXIS_REGISTRY from src/draxis/draxisRegistry.ts');
const REGISTRY = JSON.parse(match[1]);

function hashCode(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967295;
}

function seeded(seedBase, offset) {
  return hashCode(`${seedBase}:${offset}`);
}

function makeMat(hex, opts = {}) {
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color(hex),
    roughness: opts.roughness ?? 0.52,
    metalness: opts.metalness ?? 0.28,
    emissive: new THREE.Color(opts.emissive ?? '#000000'),
    emissiveIntensity: opts.emissiveIntensity ?? 0,
    transparent: (opts.opacity ?? 1) < 1,
    opacity: opts.opacity ?? 1,
    flatShading: opts.flatShading ?? false,
  });
}

function addMesh(parent, geo, mat, pos = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1], name = '') {
  const m = new THREE.Mesh(geo, mat);
  if (name) m.name = name;
  m.position.set(...pos);
  m.rotation.set(...rot);
  m.scale.set(...scale);
  parent.add(m);
  return m;
}

function addSockets(root, sockets) {
  for (const [slot, def] of Object.entries(sockets || {})) {
    const node = new THREE.Object3D();
    node.name = `SOCKET_${slot}`;
    node.position.set(...def.position);
    root.add(node);
  }
}

function buildClips(rigTargets, profile) {
  const times = [0, 0.75, 1.5, 2.25, 3.0];
  const makeQuatTrack = (nodeName, axis, amps) => {
    const values = [];
    const q = new THREE.Quaternion();
    const vAxis = new THREE.Vector3(...axis).normalize();
    for (const a of amps) {
      q.setFromAxisAngle(vAxis, a);
      values.push(q.x, q.y, q.z, q.w);
    }
    return new THREE.QuaternionKeyframeTrack(`${nodeName}.quaternion`, times, values);
  };
  const makePosTrack = (nodeName, base, offsets) => {
    const values = [];
    for (const o of offsets) {
      values.push(base[0] + o[0], base[1] + o[1], base[2] + o[2]);
    }
    return new THREE.VectorKeyframeTrack(`${nodeName}.position`, times, values);
  };

  const primary = rigTargets[0] || 'CORE_BODY';
  const secondary = rigTargets[1] || primary;

  const idle = new THREE.AnimationClip('idle', 3.0, [
    makePosTrack(primary, [0, 0, 0], [[0, 0, 0], [0, 0.06, 0], [0, 0, 0], [0, -0.05, 0], [0, 0, 0]]),
    makeQuatTrack(secondary, [0, 1, 0], [0, 0.08, 0, -0.08, 0]),
  ]);

  const transit = new THREE.AnimationClip('transit', 3.0, [
    makePosTrack(primary, [0, 0, 0], [[0, 0, 0], [0, 0.12, 0.08], [0, 0, 0], [0, -0.1, -0.06], [0, 0, 0]]),
    makeQuatTrack(secondary, profile === 'vortex_column' ? [0, 1, 0] : [0, 0, 1], [0, 0.28, 0, -0.28, 0]),
  ]);

  const prepare = new THREE.AnimationClip('prepare', 3.0, [
    makePosTrack(primary, [0, 0, 0], [[0, 0, 0], [0, -0.12, 0], [0, 0.16, 0], [0, 0.08, 0], [0, 0, 0]]),
    makeQuatTrack(secondary, [1, 0, 0], [0, -0.22, 0.25, -0.12, 0]),
  ]);

  const action = new THREE.AnimationClip('action', 3.0, [
    makePosTrack(primary, [0, 0, 0], [[0, 0, 0], [0, 0.22, 0.14], [0, -0.14, 0], [0, 0.2, -0.12], [0, 0, 0]]),
    makeQuatTrack(secondary, profile === 'vortex_column' ? [0, 1, 0] : [1, 0, 1], [0, 0.5, -0.5, 0.35, 0]),
  ]);

  return [idle, transit, prepare, action];
}

function buildGeometryForEntry(entry) {
  const root = new THREE.Group();
  root.name = `DRAXIS_${entry.slug}`;
  const { primary, secondary, emissive } = entry.visualContract.colors;
  const matPrimary = makeMat(primary, { roughness: 0.68, metalness: 0.26, flatShading: true });
  const matSecondary = makeMat(secondary, { roughness: 0.45, metalness: 0.38 });
  const matEmissive = makeMat(emissive, { emissive, emissiveIntensity: 2.1, roughness: 0.2 });
  const matCrystal = makeMat(emissive, { emissive, emissiveIntensity: 0.9, opacity: 0.72, roughness: 0.15, metalness: 0.1 });

  const s1 = seeded(entry.slug, 1);
  const s2 = seeded(entry.slug, 2);
  const s3 = seeded(entry.slug, 3);
  const rigTargets = [];

  if (entry.code === '000') {
    // 000 THE EGG — Faceted translucent geode orb with glowing embryonic lattice
    const core = new THREE.Group();
    core.name = 'CORE_BODY';
    addMesh(core, new THREE.IcosahedronGeometry(0.62, 1), matEmissive, [0, 0, 0], [0, 0, 0], [1, 1, 1], 'EMBRYO_LATTICE');
    addMesh(core, new THREE.OctahedronGeometry(0.85, 0), matCrystal, [0, 0, 0], [0.3, 0.5, 0.2], [1, 1.18, 1], 'INNER_SHELL');
    const shell = new THREE.Group();
    shell.name = 'SHELL_PLATES';
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      addMesh(
        shell,
        new THREE.ConeGeometry(0.45, 0.85, 5),
        matPrimary,
        [Math.cos(a) * 0.95, (i % 2 === 0 ? 0.35 : -0.35), Math.sin(a) * 0.95],
        [Math.sin(a) * 0.6, a, Math.cos(a) * 0.6],
        [1, 1, 1],
        `GEODE_PLATE_${i}`,
      );
    }
    root.add(core, shell);
    rigTargets.push('CORE_BODY', 'SHELL_PLATES');
  } else if (entry.code === '059') {
    // 059 MOTHER — Living tectonic progenitor planetoid with arterial fissures & brood spires
    const body = new THREE.Group();
    body.name = 'CORE_BODY';
    addMesh(body, new THREE.IcosahedronGeometry(1.35, 2), matPrimary, [0, 0, 0], [0, 0, 0], [1, 0.92, 1], 'MANTLE_CORE');
    addMesh(body, new THREE.TorusGeometry(1.65, 0.12, 8, 28), matEmissive, [0, 0, 0], [Math.PI / 2.4, 0.2, 0], [1, 1, 1], 'ARTERIAL_RING');
    const crown = new THREE.Group();
    crown.name = 'BROOD_SPIRES';
    for (let i = 0; i < 10; i++) {
      const phi = Math.acos(1 - (2 * (i + 0.5)) / 10);
      const theta = Math.PI * (1 + Math.sqrt(5)) * i;
      const x = Math.sin(phi) * Math.cos(theta) * 1.38;
      const y = Math.cos(phi) * 1.3;
      const z = Math.sin(phi) * Math.sin(theta) * 1.38;
      addMesh(crown, new THREE.CylinderGeometry(0.08, 0.26, 0.9, 6), matSecondary, [x, y, z], [phi, theta, 0], [1, 1, 1], `SPIRE_${i}`);
      addMesh(crown, new THREE.OctahedronGeometry(0.14, 0), matEmissive, [x * 1.18, y * 1.18, z * 1.18], [0, 0, 0], [1, 1, 1], `NODE_${i}`);
    }
    root.add(body, crown);
    rigTargets.push('CORE_BODY', 'BROOD_SPIRES');
  } else {
    const profile = entry.animationProfile;
    const body = new THREE.Group();
    body.name = 'CORE_BODY';
    const crown = new THREE.Group();
    crown.name = 'ARTICULATED_CREST';

    if (profile === 'vortex_column') {
      const rings = 4 + Math.floor(s1 * 3);
      for (let i = 0; i < rings; i++) {
        const y = -1.2 + (i / (rings - 1)) * 2.4;
        const rad = 0.45 + (i / rings) * (0.65 + s2 * 0.45);
        addMesh(body, new THREE.TorusGeometry(rad, 0.11 + s3 * 0.06, 7, 18), i % 2 === 0 ? matPrimary : matSecondary, [0, y, 0], [Math.PI / 2 + (s2 - 0.5) * 0.2, i * 0.4, 0], [1, 1, 1], `VORTEX_RING_${i}`);
      }
      addMesh(crown, new THREE.CylinderGeometry(0.22, 0.55, 2.5, 8, 1, true), matCrystal, [0, 0, 0], [0, 0, 0], [1, 1, 1], 'PRESSURE_FUNNEL');
      addMesh(crown, new THREE.OctahedronGeometry(0.35 + s1 * 0.2, 0), matEmissive, [0, 0.2, 0], [0, 0, 0], [1, 1.4, 1], 'PRESSURE_CORE');
    } else if (profile === 'serpentine_wyrm' || profile === 'ring_serpent') {
      const segs = 6 + Math.floor(s1 * 4);
      for (let i = 0; i < segs; i++) {
        const t = i / (segs - 1);
        const z = 1.6 - t * 3.2;
        const y = Math.sin(t * Math.PI * (1.5 + s2)) * 0.42;
        const x = Math.cos(t * Math.PI * 2) * (profile === 'ring_serpent' ? 0.55 : 0.15);
        const r = 0.46 * (1 - t * 0.58) + 0.12;
        addMesh(body, new THREE.DodecahedronGeometry(r, 0), i % 2 === 0 ? matPrimary : matSecondary, [x, y, z], [t * 0.4, s3, 0], [1, 0.85, 1.25], `SEGMENT_${i}`);
        if (i % 2 === 0) {
          addMesh(crown, new THREE.BoxGeometry(r * 2.4, 0.08, 0.22), matEmissive, [x, y + r * 0.7, z], [0, t * 0.3, (i % 4 === 0 ? 0.2 : -0.2)], [1, 1, 1], `FIN_${i}`);
        }
      }
    } else if (profile === 'winged_chorister') {
      addMesh(body, new THREE.CylinderGeometry(0.25, 0.48, 2.0, 6), matPrimary, [0, 0, 0], [0.25, 0, 0], [1, 1, 1], 'RESONANT_THORAX');
      addMesh(body, new THREE.OctahedronGeometry(0.42, 0), matEmissive, [0, 0.95, 0.2], [0, 0, 0], [0.9, 1.3, 0.9], 'ACOUSTIC_CROWN');
      const wingSpan = 1.4 + s1 * 0.7;
      for (const side of [-1, 1]) {
        for (let w = 0; w < 3; w++) {
          addMesh(
            crown,
            new THREE.BoxGeometry(wingSpan * (1 - w * 0.2), 0.06, 0.45),
            w === 1 ? matCrystal : matSecondary,
            [side * (0.95 + w * 0.18), 0.45 - w * 0.38, -w * 0.15],
            [0.15, side * 0.22, side * (0.35 - w * 0.28)],
            [1, 1, 1],
            `WING_${side > 0 ? 'R' : 'L'}_${w}`,
          );
        }
      }
    } else if (profile === 'orbital_titan') {
      addMesh(body, new THREE.IcosahedronGeometry(1.15, 1), matPrimary, [0, 0, 0], [s1, s2, 0], [1.1, 1.4, 0.9], 'MONOLITH_HULL');
      addMesh(body, new THREE.TorusGeometry(1.45, 0.14, 6, 16), matSecondary, [0, 0, 0], [Math.PI / 2, s3 * 0.6, 0], [1, 1, 1], 'ORBITAL_HALO');
      for (let k = 0; k < 4; k++) {
        const a = (k / 4) * Math.PI * 2 + s1;
        addMesh(crown, new THREE.ConeGeometry(0.24, 1.5, 5), matEmissive, [Math.cos(a) * 1.1, 0.3, Math.sin(a) * 1.1], [Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5], [1, 1, 1], `PYLON_${k}`);
      }
    } else if (profile === 'gantry_leviathan' || profile === 'furnace_crucible') {
      addMesh(body, new THREE.BoxGeometry(1.35, 1.1, 2.2), matPrimary, [0, 0.15, 0], [0, 0, 0], [1, 1, 1], 'CRUCIBLE_CHASSIS');
      addMesh(body, new THREE.CylinderGeometry(0.55, 0.72, 1.35, 8), matEmissive, [0, 0.45, 0.1], [0, 0, 0], [1, 1, 1], 'FURNACE_CORE');
      for (const side of [-1, 1]) {
        addMesh(crown, new THREE.BoxGeometry(0.32, 1.45, 0.38), matSecondary, [side * 0.92, 0.2, 0.55], [0.35, 0, side * -0.15], [1, 1, 1], `GANTRY_ARM_${side > 0 ? 'R' : 'L'}`);
        addMesh(crown, new THREE.ConeGeometry(0.22, 0.95, 5), matEmissive, [side * 0.85, -0.45, 0.95], [Math.PI / 2, 0, 0], [1, 1, 1], `MANDIBLE_${side > 0 ? 'R' : 'L'}`);
      }
    } else {
      // mineral_quadruped (strictly 4 robust mineral pillars — never spider-like)
      addMesh(body, new THREE.DodecahedronGeometry(0.88, 0), matPrimary, [0, 0.25, 0], [0, 0, 0], [1.15, 0.78, 1.45], 'CHASSIS_CORE');
      addMesh(crown, new THREE.ConeGeometry(0.45, 0.95, 5), matEmissive, [0, 0.92, -0.15], [-0.2, 0, 0], [1, 1, 1], 'DORSAL_SPINE');
      addMesh(crown, new THREE.BoxGeometry(0.7, 0.45, 0.85), matSecondary, [0, 0.1, 1.05], [0.25, 0, 0], [1, 1, 1], 'RAM_PROW');
      const legs = [[-0.75, -0.55, 0.72], [0.75, -0.55, 0.72], [-0.75, -0.55, -0.72], [0.75, -0.55, -0.72]];
      legs.forEach((p, idx) => {
        addMesh(body, new THREE.CylinderGeometry(0.2, 0.3, 1.05, 6), matSecondary, p, [0, 0, (p[0] > 0 ? -0.18 : 0.18)], [1, 1, 1], `PILLAR_LIMB_${idx}`);
      });
    }

    root.add(body, crown);
    rigTargets.push('CORE_BODY', 'ARTICULATED_CREST');
  }

  addSockets(root, entry.sockets);
  const animations = buildClips(rigTargets, entry.animationProfile);
  return { root, animations };
}

function exportGlb(root, animations, outPath) {
  const exporter = new GLTFExporter();
  return new Promise((resolve, reject) => {
    exporter.parse(
      root,
      (result) => {
        if (!(result instanceof ArrayBuffer)) {
          reject(new Error(`Expected ArrayBuffer for ${outPath}`));
          return;
        }
        fs.writeFileSync(outPath, Buffer.from(result));
        resolve(result.byteLength);
      },
      (err) => reject(err),
      { binary: true, animations },
    );
  });
}

let built = 0;
let preserved = 0;
for (const entry of REGISTRY) {
  const rel = entry.glbPath.replace(/^\.\//, '');
  const fullPath = path.resolve(__dirname, '../public', rel);
  if (fs.existsSync(fullPath)) {
    preserved++;
    continue;
  }
  const { root, animations } = buildGeometryForEntry(entry);
  const bytes = await exportGlb(root, animations, fullPath);
  built++;
  console.log(`[BUILT ${built}] ${rel} (${bytes} bytes, ${animations.length} clips)`);
}
console.log(`Done. Preserved existing: ${preserved}, Newly built: ${built}, Total registry: ${REGISTRY.length}`);
