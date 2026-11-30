# THE CLOSING OF FALLENSTAR PRIME — PROJECT BIBLE

## Core Canonical Laws
- **Universe**: Starsilk / Blood Eclipse War (Year 3).
- **Primary Subject**: **Fallenstar Prime** — the only planet in the system receiving a **Blood Ring** (`C.R.O.W.N.` — *Crystallized Remains of World Natives*).
- **Host Star**: **The Unfallen Star** at `(0, 0, 0)`. Survives throughout the campaign.
- **No Forbidden Substitutions**: No portals/Hookshot travel, no Starsilk weaponization, no spider-like Drakken, no recognizable Earth continents on Fallenstar Prime, and no Blood Rings on any other planet.
- **086 GALE-LORD**: Explicitly excluded as an unapproved archival alternative; `008 AEROKARST` handles Donor Gas Giant dismantling.
- **043 HARBORHEX**: Documented `provisional` selection for this project (not newly published canon).

## Active 15-Strain Campaign Roster
- **Group 1 — Reconnaissance** (`t = 4s..36s`, deep-space physical approach): `005 TREMORHOUND`, `007 QUARRYMIND`, `032 LYRIBORIS`, `033 HELIONTH`.
- **Group 2 — Principal Invasion** (`t = 38s..70s`): `012 VORTENBRAY`, `003 FAULT-TONGUE`, `009 CLOUDMAW`.
- **Group 3 — Orbital Titan** (`t = 70s..90s` approach, mobile across planets): `031 NULLTHORN` (never stationary, never builds the Blood Ring).
- **Group 4 — Medium Specialists** (`t = 92s..132s`, concurrent): `008 AEROKARST` (Donor Gas Giant dismantling & transfer), `001 MAGMA PLEURON`, `010 ATMANTID` (depends on Aerokarst gas stream), `024 CURRENTHALO`, `043 HARBORHEX` (provisional), `044 GOREVAULT` (~99.5% biosphere harvest / ~0.5% surviving), `029 RINGTHROAT` (surface-anchored Blood Ring extrusion engine).

## Architecture Separation
- **Pure Simulation (`src/sim/`)**: Strictly independent of Three.js and DOM APIs (`engine.ts`, `types.ts`, `forceComposition.ts`, `spacecraft.ts`, `prng.ts`).
- **Asset Registry & Interchangeability (`src/scene/drakkenRegistry.ts`, `drakkenAnimator.ts`, `drakkenMeshes.ts`)**: Separates the 26-model `.glb` library (15 campaign defaults + 5 experimental variants + 6 library-only canonical strains) from the 15-strain campaign roster so models can be swapped at runtime without altering simulation state.
