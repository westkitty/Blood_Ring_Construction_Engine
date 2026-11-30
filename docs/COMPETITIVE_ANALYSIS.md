# Starsilk Worldbuilder — Bidirectional Competitive Analysis

Conducted prior to implementing the Phase III 10-Loop uplift of `Blood_Ring_Construction_Engine`.

| Comparator | What They Do Better / We Lack | What Our Project Uniquely Combines | Classification |
|---|---|---|---|
| **SpaceEngine** (`spaceengine.org`) | Seed-driven procedural planetary templates, multi-spectral stars, seamless orbital-to-surface camera transitions, catalog add-on scripts. | Canon-faithful Starsilk terraforming ecology, animated Drakken entities, and causal Blood Ring C.R.O.W.N. construction. | **ADAPT** (templates, star spectral classes, seed-driven surfaces) |
| **OpenSpace** (`OpenSpace/OpenSpace`) | Modular scene-graph assets, explicit coordinate reference frames, independent camera **Anchor & Aim**, camera bookmarks, and flight paths. | Lightweight browser-native Three.js runtime with zero install and integrated creative editing. | **ADAPT** (reference frames, Anchor & Aim, bookmarks) |
| **Universe Sandbox** (`universesandbox.com`) | Direct editable astronomical properties, object placement, simulation speed/pause, save/restore of custom star systems. | Narrative-grounded Drakken operations, orbital infrastructure, and multi-space causal VFX. | **ADAPT** (editable system templates, placement, save/export) |
| **Celestia** (`CelestiaProject/Celestia`) | Declarative hierarchical star/planet/moon/station catalogs (`.ssc`) with parent-child orbital frames. | Interactive hidden-UI editor + live 3D gizmos + 65-model Drakken library. | **ADAPT** (hierarchical parent-child orbital JSON schema) |
| **ProceduralPlanets** (`ZyFou/ProceduralPlanets`) | GPU noise terrain shaders, Fresnel atmospheric scattering, multi-layer cloud decks, analytic ocean speculars. | Deterministic simulation state + persistent scars attached to rotating planets. | **ADAPT** (compact GLSL star & planetary atmosphere/surface shaders) |
| **Three.js Editor** (`mrdoob/three.js`) | `TransformControls` gizmos, scene hierarchy selection, numeric transforms, reversible `Undo/Redo` command stack, JSON serialization. | Hidden-by-default "universe is the interface" UX that vanishes completely outside Edit Mode. | **ADOPT** (`TransformControls`, `UndoRedoStack`, `Object3D` disposal) |

## Justified Architecture Decisions
1. **Zero new npm dependencies**: Everything runs on `three@^0.174.0` (`TransformControls`, `OrbitControls`, `GLTFLoader`) + TypeScript + Vite, preserving offline operation and fast GitHub Pages builds.
2. **Strict Canon vs. Working Copy Separation**: `fallenstar_prime_canon` remains an immutable protected mode; newly created or edited systems live in `WorldbuilderScene` and `localStorage`/JSON exports.
3. **Universe-First Hidden UI**: All editing controls, gizmos, grids, and palettes are hidden at launch (`E` = Edit Mode, `K` = Command Palette, `H` = Fallenstar HUD, `Escape` = Dismiss all UI).
