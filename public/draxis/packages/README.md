# DRAXIS Portable Asset Packages

Each Drakken strain in `public/models/drakken/` is a self-contained binary glTF 2.0 (`.glb`) asset with:
- Source-grounded silhouette, topology, and PBR materials
- Named attachment sockets (`SOCKET_intake`, `SOCKET_discharge`, `SOCKET_contact`, `SOCKET_extrusion`, `SOCKET_harmonic`, `SOCKET_droneBay`, `SOCKET_propulsion`) where supported
- Machine-readable metadata in `../registry.json`
- Model-derived 4-view orthographic turnaround SVG in `../previews/<slug>.svg`

## Portability Boundary
- **Inside `.glb`**: Mesh geometry, PBR materials, node hierarchy, socket transforms, and embedded `AnimationClip`s (for generated models).
- **Companion Runtime (`src/draxis/`)**: Procedural secondary articulation (`draxisAnimator.ts`), 4-space VFX (`draxisEffects.ts`), environmental responses (`draxisEnvironments.ts`), and scale policy (`draxisScale.ts`).

See `loadDrakkenExample.mjs` in this directory for a standalone Three.js integration snippet.
