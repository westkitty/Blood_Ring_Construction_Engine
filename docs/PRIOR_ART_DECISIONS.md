# DRAXIS Prior-Art Research & Architecture Decision Record

This document records the targeted evaluation of comparable 3D model viewers, particle systems, and glTF asset pipelines conducted prior to locking the **DRAXIS** architecture inside `Blood_Ring_Construction_Engine`.

| Reference | Category | Classification | Rationale & Implementation Decision |
|---|---|---|---|
| **Khronos glTF Sample Viewer** (`KhronosGroup/glTF-Sample-Viewer`) | Reference glTF/PBR Viewer | **ADAPT** | Adopted its camera framing from bounding-sphere/box extents, environment lighting presets, wireframe/normals/clay diagnostic material overrides, and `AnimationMixer` playback controls. Implemented natively on Three.js `0.174.0` without pulling in its custom WebGL2 shader framework. |
| **Don McCurdy's glTF Viewer** (`donmccurdy/three-gltf-viewer`) | Three.js Model Inspector | **ADAPT** | Adopted its clean Three.js `GLTFLoader` + `OrbitControls` + `AnimationMixer` clip selection, drag/load disposal lifecycle, skeleton helper, and grid/axes diagnostic toggles. |
| **Three.js Examples** (`threejs.org/examples/`) | Core 3D Primitives & Depth Precision | **ADOPT** | Adopted `OrbitControls`, `GLTFLoader`, `GLTFExporter`, `BufferGeometryUtils`, `SkeletonHelper`, `Box3Helper`, `PerspectiveCamera` / `OrthographicCamera` switching, and `logarithmicDepthBuffer: true` for planetary-to-creature multiscale precision. |
| **`three.quarks`** (`docs.quarks.art`) | Particle & VFX System | **ADAPT (Pattern) / AVOID (Dependency)** | Adopted its explicit coordinate-space separation (creature-local emitter space vs. world-space detached particle simulation vs. environment-local persistent aftermath) and pooled particle buffers. Avoided adding `three.quarks` as a runtime dependency to keep the offline/Pages bundle self-contained, zero-dependency beyond Three.js, and deterministic. |
| **Godot `GPUParticles3D`** | Particle Lifecycle & Local/World Space | **ADAPT (Pattern)** | Adopted its `local_coords` vs. world-space emission policy, phase-driven emission gating (`idle`, `prepare`, `action`, `recovery`), and scale-inheritance rules so resizing a Drakken never double-scales detached debris. |
| **`glTF-Transform`** (`gltf-transform.dev/cli`) | Asset Inspection & Optimization | **ADAPT (Validation Pattern) / NO CHANGE (Runtime)** | Existing `.glb` assets in `public/models/drakken/` total ~23 MB and generated models average 40–150 KB, keeping total site size well under 100 MB (10% of GitHub Pages' 1 GB limit). Implemented `scripts/validate_draxis_assets.mjs` for automated glTF 2.0 header, mesh/node, finite-bounds, and SHA-256 verification without altering existing authored Blender `.glb` files. |

## Summary of Architectural Commitments
1. **Zero new runtime npm dependencies**: Pure `three@^0.174.0` + TypeScript + Vite ensures full offline operation, deterministic disposal, and fast GitHub Pages builds.
2. **Explicit 4-Space VFX Architecture**: `creature-local` (socket-attached), `environment-local` (terrain/planet-attached persistent scars & storms), `world-space` (detached drifting plumes/debris), and `orbital-space` (Blood Ring / orbital extrusions).
3. **Logarithmic Depth Buffer + Scale Separation**: Separates canonical scale, normalized inspection scale, and user scene-instance scale (`0.01x`–`1000x`) without mutating canonical dimensions or double-scaling child effects.
