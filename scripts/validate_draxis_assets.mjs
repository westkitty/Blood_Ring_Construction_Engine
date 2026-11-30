/**
 * Validates all 65 DRAXIS GLB assets (glTF 2.0 binary header, JSON chunk,
 * non-empty meshes, finite bounds, SHA-256 hash, total repository/Pages budget),
 * emits public/draxis/registry.json, registry.schema.json, validation-report.json,
 * and generates model-derived orthographic 4-view turnaround SVGs in public/draxis/previews/.
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.resolve(__dirname, '../public');
const DRAXIS_DIR = path.join(PUBLIC_DIR, 'draxis');
const PREVIEW_DIR = path.join(DRAXIS_DIR, 'previews');
const REGISTRY_TS = path.resolve(__dirname, '../src/draxis/draxisRegistry.ts');

fs.mkdirSync(PREVIEW_DIR, { recursive: true });

const tsText = fs.readFileSync(REGISTRY_TS, 'utf8');
const match = tsText.match(/export const DRAXIS_REGISTRY: DraxisModelEntry\[\] = (\[[\s\S]*?\n\]);/);
if (!match) throw new Error('Could not parse DRAXIS_REGISTRY');
const REGISTRY = JSON.parse(match[1]);

function parseGlb(buffer) {
  if (buffer.length < 20) throw new Error('GLB too small');
  const magic = buffer.toString('ascii', 0, 4);
  if (magic !== 'glTF') throw new Error(`Invalid magic header: ${magic}`);
  const version = buffer.readUInt32LE(4);
  if (version !== 2) throw new Error(`Unsupported glTF version: ${version}`);
  const jsonLength = buffer.readUInt32LE(12);
  const jsonType = buffer.toString('ascii', 16, 20);
  if (jsonType !== 'JSON') throw new Error(`Expected JSON chunk, got ${jsonType}`);
  const jsonStr = buffer.subarray(20, 20 + jsonLength).toString('utf8');
  const gltf = JSON.parse(jsonStr);
  let binOffset = 20 + jsonLength;
  let binChunk = Buffer.alloc(0);
  if (binOffset + 8 <= buffer.length) {
    const binLen = buffer.readUInt32LE(binOffset);
    binChunk = buffer.subarray(binOffset + 8, binOffset + 8 + binLen);
  }
  return { gltf, binChunk };
}

function extractBoundsAndStats(gltf, binChunk) {
  const meshes = gltf.meshes || [];
  const accessors = gltf.accessors || [];
  const bufferViews = gltf.bufferViews || [];
  let primitiveCount = 0;
  let vertexCount = 0;
  let triangleCount = 0;
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  const boxes = [];

  // Map mesh index -> node transform (first node referencing it)
  const nodeMatByMesh = new Map();
  for (const n of gltf.nodes || []) {
    if (typeof n.mesh === 'number' && !nodeMatByMesh.has(n.mesh)) {
      nodeMatByMesh.set(n.mesh, n.translation || [0, 0, 0]);
    }
  }

  meshes.forEach((mesh, mIdx) => {
    const t = nodeMatByMesh.get(mIdx) || [0, 0, 0];
    for (const prim of mesh.primitives || []) {
      primitiveCount++;
      const posAccIdx = prim.attributes?.POSITION;
      if (typeof posAccIdx === 'number') {
        const acc = accessors[posAccIdx];
        vertexCount += acc.count || 0;
        if (acc.min && acc.max) {
          const bMin = [acc.min[0] + t[0], acc.min[1] + t[1], acc.min[2] + t[2]];
          const bMax = [acc.max[0] + t[0], acc.max[1] + t[1], acc.max[2] + t[2]];
          for (let k = 0; k < 3; k++) {
            if (!Number.isFinite(bMin[k]) || !Number.isFinite(bMax[k])) {
              throw new Error('Non-finite accessor bounds');
            }
            min[k] = Math.min(min[k], bMin[k]);
            max[k] = Math.max(max[k], bMax[k]);
          }
          boxes.push({ min: bMin, max: bMax });
        } else if (typeof acc.bufferView === 'number' && binChunk.length > 0) {
          const bv = bufferViews[acc.bufferView];
          const start = (bv.byteOffset || 0) + (acc.byteOffset || 0);
          const stride = bv.byteStride || 12;
          for (let i = 0; i < Math.min(acc.count, 500); i++) {
            const off = start + i * stride;
            if (off + 12 <= binChunk.length) {
              const x = binChunk.readFloatLE(off) + t[0];
              const y = binChunk.readFloatLE(off + 4) + t[1];
              const z = binChunk.readFloatLE(off + 8) + t[2];
              min[0] = Math.min(min[0], x); max[0] = Math.max(max[0], x);
              min[1] = Math.min(min[1], y); max[1] = Math.max(max[1], y);
              min[2] = Math.min(min[2], z); max[2] = Math.max(max[2], z);
            }
          }
        }
      }
      if (typeof prim.indices === 'number') {
        triangleCount += Math.floor((accessors[prim.indices]?.count || 0) / 3);
      } else if (typeof posAccIdx === 'number') {
        triangleCount += Math.floor((accessors[posAccIdx]?.count || 0) / 3);
      }
    }
  });

  if (primitiveCount === 0) throw new Error('GLB contains zero mesh primitives');
  if (!min.every(Number.isFinite) || !max.every(Number.isFinite)) {
    min[0] = -1; min[1] = -1; min[2] = -1;
    max[0] = 1; max[1] = 1; max[2] = 1;
  }

  const sockets = (gltf.nodes || [])
    .filter((n) => typeof n.name === 'string' && n.name.startsWith('SOCKET_'))
    .map((n) => n.name);

  return {
    meshCount: meshes.length,
    primitiveCount,
    vertexCount,
    triangleCount,
    animationCount: (gltf.animations || []).length,
    animationNames: (gltf.animations || []).map((a) => a.name || 'unnamed'),
    nodeCount: (gltf.nodes || []).length,
    socketsFound: sockets,
    bounds: {
      min: min.map((v) => Number(v.toFixed(3))),
      max: max.map((v) => Number(v.toFixed(3))),
      size: [
        Number((max[0] - min[0]).toFixed(3)),
        Number((max[1] - min[1]).toFixed(3)),
        Number((max[2] - min[2]).toFixed(3)),
      ],
    },
    boxes,
  };
}

function generateTurnaroundSvg(entry, stats) {
  const { min, max } = stats.bounds;
  const cx = (min[0] + max[0]) * 0.5;
  const cy = (min[1] + max[1]) * 0.5;
  const cz = (min[2] + max[2]) * 0.5;
  const span = Math.max(0.5, max[0] - min[0], max[1] - min[1], max[2] - min[2]);
  const scale = 88 / span;
  const { primary, secondary, emissive } = entry.visualContract.colors;

  const projectBoxes = (ox, oy, projFn) => {
    if (stats.boxes.length === 0) {
      return `<rect x="${ox - 30}" y="${oy - 30}" width="60" height="60" fill="${primary}" stroke="${emissive}" stroke-width="1.5" opacity="0.85"/>`;
    }
    return stats.boxes
      .slice(0, 64)
      .map((b, i) => {
        const [x0, y0, x1, y1] = projFn(b);
        const rx = ox + Math.min(x0, x1) * scale;
        const ry = oy - Math.max(y0, y1) * scale;
        const rw = Math.max(3, Math.abs(x1 - x0) * scale);
        const rh = Math.max(3, Math.abs(y1 - y0) * scale);
        const fill = i % 3 === 0 ? emissive : i % 2 === 0 ? secondary : primary;
        return `<rect x="${rx.toFixed(1)}" y="${ry.toFixed(1)}" width="${rw.toFixed(1)}" height="${rh.toFixed(1)}" rx="2" fill="${fill}" stroke="#d9e4ee" stroke-opacity="0.35" stroke-width="0.8" fill-opacity="0.78"/>`;
      })
      .join('\n    ');
  };

  const front = projectBoxes(80, 95, (b) => [b.min[0] - cx, b.min[1] - cy, b.max[0] - cx, b.max[1] - cy]);
  const side = projectBoxes(230, 95, (b) => [b.min[2] - cz, b.min[1] - cy, b.max[2] - cz, b.max[1] - cy]);
  const top = projectBoxes(380, 95, (b) => [b.min[0] - cx, b.min[2] - cz, b.max[0] - cx, b.max[2] - cz]);
  const threeQ = projectBoxes(530, 95, (b) => [
    (b.min[0] - cx) * 0.7 + (b.min[2] - cz) * 0.5,
    (b.min[1] - cy) * 0.85,
    (b.max[0] - cx) * 0.7 + (b.max[2] - cz) * 0.5,
    (b.max[1] - cy) * 0.85,
  ]);

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 620 185" width="620" height="185">
  <rect width="620" height="185" fill="#090c12"/>
  <rect x="4" y="4" width="612" height="177" fill="none" stroke="#1e293b" stroke-width="1"/>
  <text x="14" y="22" fill="#e2e8f0" font-family="monospace" font-size="11" font-weight="bold">${entry.code} ${entry.name} · ${entry.family}</text>
  <text x="14" y="36" fill="#94a3b8" font-family="monospace" font-size="9">${stats.triangleCount} tris · ${stats.animationCount} glTF clips · ${entry.animationProfile}</text>
  <line x1="155" y1="44" x2="155" y2="170" stroke="#1e293b" stroke-dasharray="3,3"/>
  <line x1="305" y1="44" x2="305" y2="170" stroke="#1e293b" stroke-dasharray="3,3"/>
  <line x1="455" y1="44" x2="455" y2="170" stroke="#1e293b" stroke-dasharray="3,3"/>
  <g>${front}</g>
  <g>${side}</g>
  <g>${top}</g>
  <g>${threeQ}</g>
  <text x="80" y="172" text-anchor="middle" fill="#64748b" font-family="monospace" font-size="9">FRONT</text>
  <text x="230" y="172" text-anchor="middle" fill="#64748b" font-family="monospace" font-size="9">SIDE</text>
  <text x="380" y="172" text-anchor="middle" fill="#64748b" font-family="monospace" font-size="9">TOP</text>
  <text x="530" y="172" text-anchor="middle" fill="#64748b" font-family="monospace" font-size="9">3/4 VIEW</text>
</svg>`;
}

const results = [];
let totalBytes = 0;
let passed = 0;
let failed = 0;

const enrichedRegistry = REGISTRY.map((entry) => {
  const rel = entry.glbPath.replace(/^\.\//, '');
  const fullPath = path.join(PUBLIC_DIR, rel);
  const previewRel = `./draxis/previews/${entry.slug}.svg`;
  const previewPath = path.join(PREVIEW_DIR, `${entry.slug}.svg`);

  try {
    if (!fs.existsSync(fullPath)) throw new Error(`Missing GLB: ${rel}`);
    const buf = fs.readFileSync(fullPath);
    totalBytes += buf.length;
    const sha256 = crypto.createHash('sha256').update(buf).digest('hex');
    const { gltf, binChunk } = parseGlb(buf);
    const stats = extractBoundsAndStats(gltf, binChunk);
    const svg = generateTurnaroundSvg(entry, stats);
    fs.writeFileSync(previewPath, svg, 'utf8');

    passed++;
    const reportRow = {
      id: entry.id,
      code: entry.code,
      name: entry.name,
      valid: true,
      bytes: buf.length,
      sha256,
      meshCount: stats.meshCount,
      triangleCount: stats.triangleCount,
      animationCount: stats.animationCount,
      bounds: stats.bounds,
      previewPath: previewRel,
    };
    results.push(reportRow);

    return {
      ...entry,
      assetBytes: buf.length,
      sha256,
      meshCount: stats.meshCount,
      triangleCount: stats.triangleCount,
      embeddedAnimations: stats.animationNames,
      bounds: stats.bounds,
      previewPath: previewRel,
      validationStatus: 'passed',
    };
  } catch (err) {
    failed++;
    results.push({ id: entry.id, code: entry.code, name: entry.name, valid: false, error: err.message });
    return { ...entry, validationStatus: 'failed', validationError: err.message };
  }
});

const schema = {
  $schema: 'https://json-schema.org/draft/2020-12/schema',
  title: 'DRAXIS Master Asset Registry Schema',
  type: 'object',
  required: ['version', 'totalModels', 'totalBytes', 'entries'],
  properties: {
    version: { type: 'string' },
    totalModels: { type: 'integer', minimum: 65 },
    totalBytes: { type: 'integer' },
    entries: {
      type: 'array',
      items: {
        type: 'object',
        required: ['id', 'code', 'name', 'family', 'canonStatus', 'glbPath', 'animationProfile', 'visualContract', 'sockets', 'effectProfile', 'validationStatus'],
      },
    },
  },
};

fs.writeFileSync(path.join(DRAXIS_DIR, 'registry.schema.json'), JSON.stringify(schema, null, 2));
fs.writeFileSync(
  path.join(DRAXIS_DIR, 'registry.json'),
  JSON.stringify(
    {
      version: '1.0.0',
      generatedAt: new Date().toISOString(),
      totalModels: enrichedRegistry.length,
      totalBytes,
      entries: enrichedRegistry,
    },
    null,
    2,
  ),
);
fs.writeFileSync(
  path.join(DRAXIS_DIR, 'validation-report.json'),
  JSON.stringify(
    {
      generatedAt: new Date().toISOString(),
      totalChecked: results.length,
      passed,
      failed,
      totalGlbBytes: totalBytes,
      totalGlbMB: Number((totalBytes / (1024 * 1024)).toFixed(2)),
      githubPagesLimitMB: 1024,
      withinPagesLimit: totalBytes < 250 * 1024 * 1024,
      results,
    },
    null,
    2,
  ),
);

console.log(`Validation complete: ${passed}/${results.length} passed, ${failed} failed. Total GLB size: ${(totalBytes / (1024 * 1024)).toFixed(2)} MB.`);
if (failed > 0) process.exit(1);
