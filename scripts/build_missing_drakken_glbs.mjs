/**
 * Build the 6 missing source-grounded Drakken .glb models using Three.js + GLTFExporter:
 *   - 007_quarrymind.glb
 *   - 010_atmantid.glb
 *   - 024_currenthalo.glb
 *   - 031_nullthorn.glb
 *   - 033_helionth.glb
 *   - 043_harborhex.glb
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';

// Minimal FileReader polyfill for Three.js GLTFExporter binary mode in Node.js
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
fs.mkdirSync(OUT_DIR, { recursive: true });

function makeMat(color, opts = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: opts.roughness ?? 0.55,
    metalness: opts.metalness ?? 0.25,
    emissive: opts.emissive ?? 0x000000,
    emissiveIntensity: opts.emissiveIntensity ?? 0,
    transparent: (opts.opacity ?? 1) < 1,
    opacity: opts.opacity ?? 1,
  });
}

function addMesh(parent, geo, mat, pos = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1]) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(...pos);
  m.rotation.set(...rot);
  m.scale.set(...scale);
  parent.add(m);
  return m;
}

function exportGlb(group, filename) {
  const exporter = new GLTFExporter();
  return new Promise((resolve, reject) => {
    exporter.parse(
      group,
      (result) => {
        if (!(result instanceof ArrayBuffer)) {
          reject(new Error(`Expected ArrayBuffer for ${filename}`));
          return;
        }
        const outPath = path.join(OUT_DIR, filename);
        fs.writeFileSync(outPath, Buffer.from(result));
        console.log(`Exported ${outPath} (${result.byteLength} bytes)`);
        resolve();
      },
      (err) => reject(err),
      { binary: true },
    );
  });
}

// 1. 007_QUARRYMIND
function buildQuarrymind() {
  const g = new THREE.Group();
  const ochre = makeMat(0x947033, { roughness: 0.72, metalness: 0.15 });
  const basalt = makeMat(0x2e2b29, { roughness: 0.82, metalness: 0.22 });
  const cyan = makeMat(0x1eeaf5, { emissive: 0x1eeaf5, emissiveIntensity: 2.0, roughness: 0.2 });

  addMesh(g, new THREE.IcosahedronGeometry(1.0, 2), basalt, [0, 0.1, -0.2], [0, 0, 0], [1.05, 0.85, 1.35]);
  addMesh(g, new THREE.IcosahedronGeometry(0.9, 2), ochre, [0, 0.25, 1.05], [0, 0, 0], [0.92, 0.78, 0.85]);
  addMesh(g, new THREE.TorusGeometry(0.45, 0.08, 8, 20), cyan, [0, 0.38, 1.72], [0.3, 0, 0]);

  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const h = 0.7 + (i % 3) * 0.25;
    addMesh(
      g,
      new THREE.CylinderGeometry(0.22, 0.24, h, 6),
      i % 2 === 0 ? ochre : basalt,
      [Math.cos(a) * 0.72, 0.85, -0.35 + Math.sin(a) * 0.85],
    );
  }
  for (let i = 0; i < 10; i++) {
    const a = i * 1.15;
    const r = 0.15 + (i % 3) * 0.16;
    addMesh(
      g,
      new THREE.BoxGeometry(0.24, 0.24, 0.24),
      cyan,
      [Math.cos(a) * r, 0.85 + (i % 2) * 0.18, -0.35 + Math.sin(a) * r],
      [i * 0.3, i * 0.5, 0],
    );
  }
  for (const [sx, sz] of [
    [-0.95, 0.75],
    [0.95, 0.75],
    [-0.85, -0.95],
    [0.85, -0.95],
  ]) {
    addMesh(g, new THREE.CylinderGeometry(0.26, 0.28, 1.2, 8), basalt, [sx, -0.55, sz]);
    for (const c of [-0.12, 0, 0.12]) {
      addMesh(
        g,
        new THREE.ConeGeometry(0.07, 0.38, 5),
        cyan,
        [sx + c, -1.15, sz + (sz > 0 ? 0.28 : -0.28)],
        [sz > 0 ? 1.2 : -1.2, 0, 0],
      );
    }
  }
  const droneCoords = [
    [-1.7, 1.5, 0.6],
    [1.7, 1.6, 0.5],
    [-1.5, 1.4, -1.2],
    [1.6, 1.5, -1.1],
  ];
  droneCoords.forEach(([dx, dy, dz], i) => {
    addMesh(g, new THREE.BoxGeometry(0.42, 0.34, 0.56), ochre, [dx, dy, dz], [0.2, 0.4 * i, 0.2]);
    addMesh(g, new THREE.ConeGeometry(0.12, 0.42, 6), cyan, [dx, dy - 0.32, dz], [Math.PI, 0, 0]);
  });
  return g;
}

// 2. 010_ATMANTID
function buildAtmantid() {
  const g = new THREE.Group();
  const emerald = makeMat(0x24754d, { roughness: 0.42, metalness: 0.35 });
  const wingMat = makeMat(0xb8f0ff, {
    emissive: 0x59d8ff,
    emissiveIntensity: 0.45,
    opacity: 0.55,
    roughness: 0.18,
  });
  const cyan = makeMat(0x26e0ff, { emissive: 0x26e0ff, emissiveIntensity: 2.0, roughness: 0.2 });

  addMesh(g, new THREE.ConeGeometry(0.32, 0.95, 8), emerald, [0, 0.32, 0.95], [1.25, 0, 0]);
  addMesh(g, new THREE.SphereGeometry(0.5, 14, 10), emerald, [0, 0.15, 0.35], [0, 0, 0], [0.9, 0.9, 1.15]);

  for (let i = 0; i < 6; i++) {
    const s = 0.46 - i * 0.055;
    const z = -0.15 - i * 0.24;
    const y = -i * 0.05;
    addMesh(g, new THREE.SphereGeometry(s, 12, 8), emerald, [0, y, z], [0, 0, 0], [1.0, 0.85, 0.45]);
    if (i < 4) {
      addMesh(g, new THREE.BoxGeometry(s * 1.6, 0.06, 0.07), cyan, [0, y - s * 0.72, z]);
    }
  }
  for (const side of [-1, 1]) {
    for (let k = 0; k < 3; k++) {
      addMesh(
        g,
        new THREE.CylinderGeometry(0.1, 0.1, 0.14, 10),
        cyan,
        [side * 0.38, 0.25, 0.52 - k * 0.2],
        [0, 0, side * 1.1],
      );
    }
    addMesh(g, new THREE.CylinderGeometry(0.03, 0.03, 0.95, 6), emerald, [side * 0.28, 0.65, 1.35], [0.6, 0, side * -0.4]);
    for (let l = 0; l < 3; l++) {
      addMesh(
        g,
        new THREE.CylinderGeometry(0.055, 0.055, 0.95, 6),
        emerald,
        [side * 0.65, -0.15, 0.25 - l * 0.28],
        [0, 0, side * -0.9],
      );
    }
    addMesh(
      g,
      new THREE.SphereGeometry(1.0, 14, 8),
      wingMat,
      [side * 1.35, 0.45, 0.55],
      [0.2, side * -0.35, side * 0.45],
      [1.15, 0.03, 0.38],
    );
    addMesh(
      g,
      new THREE.SphereGeometry(1.0, 14, 8),
      wingMat,
      [side * 1.05, 0.22, 0.15],
      [0.15, side * -0.25, side * -0.25],
      [0.85, 0.03, 0.28],
    );
    for (let w = 0; w < 5; w++) {
      addMesh(
        g,
        new THREE.BoxGeometry(0.05, 0.35 + (w % 2) * 0.4, 0.05),
        cyan,
        [side * (1.0 + w * 0.28), 0.35, 0.35],
      );
    }
  }
  return g;
}

// 3. 024_CURRENTHALO
function buildCurrenthalo() {
  const g = new THREE.Group();
  const teal = makeMat(0x1fadC7, {
    emissive: 0x0d617a,
    emissiveIntensity: 0.6,
    opacity: 0.88,
    roughness: 0.25,
  });
  const droplet = makeMat(0x47d9ff, {
    emissive: 0x40ccff,
    emissiveIntensity: 1.5,
    roughness: 0.15,
  });

  addMesh(g, new THREE.TorusGeometry(0.7, 0.16, 10, 24), teal, [0, 0, 1.45], [0, 0, 0], [1, 1, 1.4]);
  for (let i = 0; i < 4; i++) {
    const z = 0.85 - i * 0.72;
    const rx = i % 2 === 0 ? 1.15 : 0.75;
    const ry = i % 2 === 0 ? 0.55 : 1.15;
    const s = 1.0 - i * 0.08;
    addMesh(g, new THREE.TorusGeometry(0.72, 0.16, 10, 24), teal, [0, 0, z], [rx, ry, 0.3 * i], [s, s, 1]);
    for (const side of [-1, 1]) {
      addMesh(g, new THREE.ConeGeometry(0.06, 0.85, 5), droplet, [side * (0.85 - i * 0.08), 0, z], [0, 0, side * -1.1]);
    }
  }
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    addMesh(
      g,
      new THREE.SphereGeometry(0.11, 10, 8),
      droplet,
      [Math.cos(a) * 1.65, Math.sin(a) * 0.55, Math.sin(a) * 1.9],
    );
  }
  return g;
}

// 4. 031_NULLTHORN
function buildNullthorn() {
  const g = new THREE.Group();
  const bone = makeMat(0xb8aba0, { roughness: 0.58, metalness: 0.25 });
  const obsidian = makeMat(0x0a050f, { roughness: 0.9, metalness: 0.05 });
  const violet = makeMat(0x9e38ff, { emissive: 0x942eff, emissiveIntensity: 2.6, roughness: 0.2 });

  const spinePts = [];
  for (let i = 0; i < 11; i++) {
    const t = i / 10;
    const ang = -0.9 + t * 2.7;
    spinePts.push([0, Math.sin(ang) * 2.2 - 0.3, Math.cos(ang) * 2.2, 1.0 - t * 0.55]);
  }
  const [, sy, sz] = spinePts[0];
  addMesh(g, new THREE.ConeGeometry(0.55, 2.2, 6), bone, [0, sy - 0.55, sz + 0.55], [2.1, 0, 0]);
  addMesh(g, new THREE.ConeGeometry(0.38, 1.9, 5), bone, [0, sy - 0.65, sz + 0.25], [2.35, 0, 0]);

  spinePts.forEach(([px, py, pz, sc], i) => {
    addMesh(g, new THREE.IcosahedronGeometry(0.38 * sc, 1), bone, [px, py, pz]);
    if (i === 1 || i === 3 || i === 5 || i === 7 || i === 8) {
      const hr = 0.46 * sc;
      addMesh(g, new THREE.SphereGeometry(hr, 12, 10), obsidian, [0, py, pz - 0.15]);
      addMesh(g, new THREE.TorusGeometry(hr * 1.35, 0.05, 8, 22), violet, [0, py, pz - 0.15], [0.4 * i, 1.1, 0]);
    }
    for (const side of [-1, 1]) {
      addMesh(
        g,
        new THREE.ConeGeometry(0.11 * sc, 1.5 * sc, 4),
        bone,
        [side * 0.25 * sc, py + 0.15, pz + 0.45 * sc],
        [0.4, 0, side * -0.35],
      );
      if (i < 8) {
        addMesh(
          g,
          new THREE.ConeGeometry(0.1 * sc, 1.7 * sc, 4),
          bone,
          [side * 0.55 * sc, py, pz - 0.35 * sc],
          [2.4, 0, side * 0.5],
        );
      }
    }
  });

  const [, ty, tz] = spinePts[spinePts.length - 1];
  for (const side of [-1, 0, 1]) {
    addMesh(g, new THREE.ConeGeometry(0.08, 1.1, 4), bone, [side * 0.25, ty - 0.35, tz - 0.45], [-2.2, side * 0.25, 0]);
  }
  addMesh(g, new THREE.SphereGeometry(0.38, 12, 10), obsidian, [0, ty - 0.55, tz - 0.65]);
  addMesh(g, new THREE.TorusGeometry(0.58, 0.05, 8, 22), violet, [0, ty - 0.55, tz - 0.65], [0.8, 0.4, 0]);
  addMesh(g, new THREE.ConeGeometry(0.14, 2.2, 5), violet, [0, ty - 1.25, tz - 1.1], [-2.2, 0, 0]);
  return g;
}

// 5. 033_HELIONTH
function buildHelionth() {
  const g = new THREE.Group();
  const silver = makeMat(0xd1dbf5, { roughness: 0.22, metalness: 0.82 });
  const gold = makeMat(0xdcad47, { roughness: 0.28, metalness: 0.88 });
  const prism = makeMat(0x8cc7ff, { emissive: 0x73b8ff, emissiveIntensity: 1.6, roughness: 0.15 });

  addMesh(g, new THREE.IcosahedronGeometry(0.65, 2), silver, [0, 0, 0.2], [0, 0, 0], [0.8, 0.7, 1.45]);
  addMesh(g, new THREE.ConeGeometry(0.38, 1.15, 6), silver, [0, 0.25, 1.05], [1.3, 0, 0]);
  addMesh(g, new THREE.TorusGeometry(1.35, 0.26, 10, 26), silver, [0, -0.35, -0.35], [1.45, 0, 0]);

  for (const side of [-1, 1]) {
    addMesh(g, new THREE.ConeGeometry(0.22, 1.9, 5), prism, [side * 0.72, 0.15, 1.85], [Math.PI / 2, 0, side * 0.25]);
    addMesh(g, new THREE.CylinderGeometry(0.22, 0.22, 0.2, 8), gold, [side * 0.58, 0.15, 1.35], [Math.PI / 2, 0, side * 0.25]);
    addMesh(g, new THREE.CylinderGeometry(0.14, 0.14, 1.3, 8), silver, [side * 0.62, 0.35, 0.15], [0.6, 0, side * 0.4]);
    addMesh(g, new THREE.ConeGeometry(0.12, 1.1, 5), prism, [side * 1.45, -0.25, -0.1]);
  }
  for (let k = 0; k < 6; k++) {
    addMesh(g, new THREE.BoxGeometry(1.25, 0.05, 0.05), prism, [0, 0.15, 1.42 + k * 0.18]);
  }
  for (let k = 0; k < 7; k++) {
    addMesh(g, new THREE.BoxGeometry(1.0, 0.05, 0.05), prism, [0, 0.42, 0.65 - k * 0.22]);
  }
  return g;
}

// 6. 043_HARBORHEX
function buildHarborhex() {
  const g = new THREE.Group();
  const hull = makeMat(0x3d4a40, { roughness: 0.52, metalness: 0.55 });
  const steel = makeMat(0x6b737a, { roughness: 0.38, metalness: 0.78 });
  const cyan = makeMat(0x26eaf5, { emissive: 0x26eaf5, emissiveIntensity: 2.0, roughness: 0.2 });

  addMesh(g, new THREE.SphereGeometry(1.0, 16, 12), hull, [0, 0, 0], [0, 0, 0], [1.05, 0.78, 1.85]);
  addMesh(g, new THREE.ConeGeometry(0.65, 2.2, 6), hull, [0, 0.15, 2.05], [1.42, 0, 0]);
  addMesh(g, new THREE.ConeGeometry(0.56, 2.0, 6), hull, [0, -0.18, 1.95], [1.62, 0, 0]);

  for (let k = 0; k < 6; k++) {
    addMesh(g, new THREE.BoxGeometry(0.06, 0.28, 0.32), cyan, [-0.25 + k * 0.1, -0.02, 2.05]);
  }
  addMesh(g, new THREE.CylinderGeometry(0.35, 0.35, 1.6, 8), hull, [0, 0.05, -1.95], [1.45, 0, 0]);
  for (const side of [-1, 1]) {
    addMesh(g, new THREE.BoxGeometry(1.2, 0.16, 0.42), hull, [side * 0.55, 0.15, -2.55], [0.2, side * 0.5, side * 0.35]);
    addMesh(g, new THREE.CylinderGeometry(0.24, 0.24, 1.6, 8), hull, [side * 1.1, -0.45, 0.85], [0.8, 0, side * 0.45]);
    addMesh(g, new THREE.BoxGeometry(0.88, 0.24, 0.56), steel, [side * 1.15, -1.05, 1.45], [0.2, side * 0.25, 0]);
    addMesh(g, new THREE.BoxGeometry(1.3, 0.14, 0.56), steel, [side * 1.25, -0.55, -0.35], [0, 0, side * 0.65]);
  }

  const cranes = [
    [0, 0.35, 2.2, 0.35],
    [0.35, -0.45, 1.8, -0.55],
    [-0.35, -0.15, 1.6, 2.2],
  ];
  cranes.forEach(([cx, cz, ch, ang]) => {
    addMesh(g, new THREE.CylinderGeometry(0.12, 0.12, ch, 6), steel, [cx, 0.72 + ch * 0.45, cz]);
    addMesh(
      g,
      new THREE.BoxGeometry(1.75, 0.18, 0.18),
      steel,
      [cx + Math.cos(ang) * 0.65, 0.85 + ch * 0.85, cz + Math.sin(ang) * 0.65],
      [0, ang, 0.35],
    );
  });
  return g;
}

// 7. Experimental Variant: 031_NULLTHORN_SIEGE (heavy wreckage armor, triple orbital rib rings, twin tail lances)
function buildNullthornSiege() {
  const g = buildNullthorn();
  const armor = makeMat(0x4b5563, { roughness: 0.42, metalness: 0.85 });
  const violet = makeMat(0xb05cff, { emissive: 0x942eff, emissiveIntensity: 2.2, roughness: 0.2 });

  for (let i = 0; i < 3; i++) {
    addMesh(g, new THREE.TorusGeometry(2.05 - i * 0.28, 0.11, 8, 28), armor, [0, 0.35 - i * 0.45, 0.4 - i * 0.55], [0.5 + i * 0.4, 0.6 * i, 0]);
  }
  for (const side of [-1, 1]) {
    addMesh(g, new THREE.BoxGeometry(0.42, 1.35, 0.95), armor, [side * 0.95, 0.7, 0.9], [0.2, side * 0.3, side * 0.25]);
    addMesh(g, new THREE.ConeGeometry(0.12, 2.5, 5), violet, [side * 0.45, -1.35, -1.65], [-2.2, side * 0.2, 0]);
  }
  return g;
}

// 8. Experimental Variant: 008_AEROKARST_VORTEX (tiered atmospheric vortex funnel + nested crescent baffles)
function buildAerokarstVortex() {
  const g = new THREE.Group();
  const obsidian = makeMat(0x1b1e28, { roughness: 0.38, metalness: 0.65 });
  const gold = makeMat(0xd6a648, { roughness: 0.28, metalness: 0.88, emissive: 0x5c3e08, emissiveIntensity: 0.45 });
  const storm = makeMat(0x63c8f0, { emissive: 0x2688b8, emissiveIntensity: 0.85, opacity: 0.65, roughness: 0.25 });

  for (let i = 0; i < 6; i++) {
    const r = 1.65 - i * 0.24;
    const y = 1.6 - i * 0.65;
    addMesh(g, new THREE.TorusGeometry(r, 0.14 - i * 0.015, 8, 24, Math.PI * 1.45), i % 2 === 0 ? gold : obsidian, [0, y, 0], [Math.PI / 2, 0, i * 0.8]);
    addMesh(g, new THREE.CylinderGeometry(r * 0.72, r * 0.55, 0.28, 12, 1, true), storm, [0, y - 0.2, 0]);
  }
  addMesh(g, new THREE.SphereGeometry(0.62, 16, 12), obsidian, [0, 1.4, 0]);
  addMesh(g, new THREE.ConeGeometry(0.32, 1.85, 8), gold, [0, -2.25, 0], [Math.PI, 0, 0]);
  return g;
}

// 9. Experimental Variant: 044_GOREVAULT_CRUCIBLE (exposed open-ribbed thermal furnace + twin extraction gantries)
function buildGorevaultCrucible() {
  const g = new THREE.Group();
  const basalt = makeMat(0x282320, { roughness: 0.88, metalness: 0.18 });
  const iron = makeMat(0x525a64, { roughness: 0.45, metalness: 0.78 });
  const furnace = makeMat(0xff6b24, { emissive: 0xe63b08, emissiveIntensity: 2.0, roughness: 0.25 });

  addMesh(g, new THREE.CylinderGeometry(1.15, 1.45, 2.2, 8), basalt, [0, 0.2, 0], [Math.PI / 2, 0, 0]);
  addMesh(g, new THREE.SphereGeometry(0.95, 14, 12), furnace, [0, 0.25, 0], [0, 0, 0], [0.95, 0.85, 1.25]);
  for (let i = 0; i < 6; i++) {
    addMesh(g, new THREE.TorusGeometry(1.38, 0.12, 8, 16), iron, [0, 0.2, -1.0 + i * 0.4]);
  }
  for (const side of [-1, 1]) {
    addMesh(g, new THREE.BoxGeometry(0.32, 1.65, 0.35), iron, [side * 1.35, 0.85, 0.45], [0.4, 0, side * -0.35]);
    addMesh(g, new THREE.SphereGeometry(0.46, 10, 10), furnace, [side * 0.85, -0.75, 0.2], [0, 0, 0], [0.9, 1.4, 0.9]);
  }
  return g;
}

// 10. Experimental Variant: 005_TREMORHOUND_SEISMIC (plate-backed subsurface crawler + dorsal resonance pylons)
function buildTremorhoundSeismic() {
  const g = new THREE.Group();
  const obsidian = makeMat(0x181c24, { roughness: 0.72, metalness: 0.38 });
  const cyan = makeMat(0x38d8ff, { emissive: 0x18b4ff, emissiveIntensity: 1.8, roughness: 0.2 });

  addMesh(g, new THREE.BoxGeometry(1.25, 0.65, 2.2), obsidian, [0, 0, 0]);
  addMesh(g, new THREE.ConeGeometry(0.55, 1.15, 5), obsidian, [0, 0.12, 1.45], [Math.PI / 2, 0, 0]);
  for (let i = 0; i < 3; i++) {
    addMesh(g, new THREE.CylinderGeometry(0.11, 0.18, 0.95, 6), cyan, [0, 0.72, 0.55 - i * 0.65], [-0.25, 0, 0]);
  }
  for (const [lx, lz] of [[-0.72, 0.8], [0.72, 0.8], [-0.72, -0.8], [0.72, -0.8]]) {
    addMesh(g, new THREE.CylinderGeometry(0.14, 0.11, 0.85, 6), obsidian, [lx, -0.5, lz]);
    addMesh(g, new THREE.ConeGeometry(0.13, 0.35, 4), cyan, [lx, -0.88, lz + 0.15], [Math.PI / 2, 0, 0]);
  }
  addMesh(g, new THREE.RingGeometry(1.35, 1.55, 28), cyan, [0, -0.85, 0], [Math.PI / 2, 0, 0]);
  return g;
}

// 11. Experimental Variant: 033_HELIONTH_LATTICE (expanded multi-prism wing-lattice radiant scaffold)
function buildHelionthLattice() {
  const g = buildHelionth();
  const prism = makeMat(0x9ee0ff, { emissive: 0x5cc4ff, emissiveIntensity: 1.8, roughness: 0.15 });
  const gold = makeMat(0xdcad47, { roughness: 0.28, metalness: 0.88 });

  for (const side of [-1, 1]) {
    addMesh(g, new THREE.BoxGeometry(1.85, 0.06, 0.65), prism, [side * 1.65, 0.25, 0.35], [0.25, side * -0.25, side * 0.2]);
    addMesh(g, new THREE.OctahedronGeometry(0.32, 0), gold, [side * 2.45, 0.45, 0.35]);
  }
  addMesh(g, new THREE.TorusGeometry(2.15, 0.05, 6, 8), prism, [0, 0.2, 0.4], [0.4, 0, 0]);
  return g;
}

await exportGlb(buildQuarrymind(), '007_quarrymind.glb');
await exportGlb(buildAtmantid(), '010_atmantid.glb');
await exportGlb(buildCurrenthalo(), '024_currenthalo.glb');
await exportGlb(buildNullthorn(), '031_nullthorn.glb');
await exportGlb(buildHelionth(), '033_helionth.glb');
await exportGlb(buildHarborhex(), '043_harborhex.glb');
await exportGlb(buildNullthornSiege(), '031_nullthorn_siege.glb');
await exportGlb(buildAerokarstVortex(), '008_aerokarst_vortex.glb');
await exportGlb(buildGorevaultCrucible(), '044_gorevault_crucible.glb');
await exportGlb(buildTremorhoundSeismic(), '005_tremorhound_seismic.glb');
await exportGlb(buildHelionthLattice(), '033_helionth_lattice.glb');
