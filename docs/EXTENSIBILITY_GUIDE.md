# Starsilk Worldbuilder — Extensibility & Authoring Guide

## Keyboard & Hidden-UI Controls
- **Startup**: 100% unobstructed astronomical view (all UI hidden by default).
- **`H`**: Toggle the canonical Fallenstar Prime HUD.
- **`E`**: Toggle **Worldbuilder Edit Mode** (reveals hierarchy, system switcher, object placement, gizmos, camera director; closing Edit Mode removes all gizmos and grids).
- **`K` / `Cmd+K` / `Ctrl+K`**: Open the **Command Palette** (quick switch between systems, DRAXIS, Edit Mode, and clean PNG capture).
- **`Escape`**: Dismiss all open overlays, palettes, and gizmos to restore a completely unobstructed view.
- **`Ctrl/Cmd + Z` & `Ctrl/Cmd + Shift + Z`**: Undo / Redo editing commands in Edit Mode.

## Smallest Extension Paths (Loop 09 Proof)
1. **Adding a Star System Template**: Add an entry to `STAR_SYSTEM_TEMPLATES` and `createStarSystemFromTemplate()` in `src/worldbuilder/starSystemTemplates.ts` — no renderer or scene-loop edits needed.
2. **Adding a Planet Type**: Add a `PlanetTemplateType` union member in `src/worldbuilder/types.ts` and handle its albedo/band branch in `PLANET_FRAG` inside `src/worldbuilder/astronomicalMaterials.ts`.
3. **Adding a Star Spectral Class**: Add a `StarSpectralClass` color/radius entry in `editorOverlay.ts` / `starSystemTemplates.ts`.
4. **Adding a Drakken Strain**: Run `node scripts/generate_draxis_registry.mjs`, `node scripts/build_draxis_library.mjs`, and `node scripts/validate_draxis_assets.mjs`. Both DRAXIS (`draxis.html`) and Worldbuilder (`editorOverlay.ts`) automatically pick it up from `DRAXIS_REGISTRY`.
5. **Adding a Spacecraft or Orbital Platform**: Add a branch in `buildModularCraft()` inside `src/worldbuilder/entityFactory.ts` (prefixes `civ_`, `adm_`, `orb_`).
6. **Adding a Scenario Event or Camera Sequence**: Author directly in JSON (`starsilk-scene-package/1`) or via the Worldbuilder Edit Mode Camera Director — no code edits required.
