/**
 * Generates src/draxis/draxisRegistry.ts from /tmp/drakken_lineage.mjs
 * (which is sourced directly from westkitty/Drakken_Lineage/data/lineage.js)
 * combined with existing Blood Ring Construction Engine GLB mappings.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_FILE = path.resolve(__dirname, '../src/draxis/draxisRegistry.ts');

const lineage = await import('/tmp/drakken_lineage.mjs');

const EXISTING_GLB_BY_CODE = {
  '001': './models/drakken/001_magma_pleuron.glb',
  '003': './models/drakken/003_fault_tongue.glb',
  '004': './models/drakken/004_obsidian_gul.glb',
  '005': './models/drakken/005_tremorhound.glb',
  '007': './models/drakken/007_quarrymind.glb',
  '008': './models/drakken/008_aerokarst.glb',
  '009': './models/drakken/009_cloudmaw.glb',
  '010': './models/drakken/010_atmantid.glb',
  '012': './models/drakken/012_vortenbray.glb',
  '015': './models/drakken/015_verdgorge.glb',
  '019': './models/drakken/019_terragullet.glb',
  '023': './models/drakken/023_brinechoir.glb',
  '024': './models/drakken/024_currenthalo.glb',
  '029': './models/drakken/029_ringthroat.glb',
  '031': './models/drakken/031_nullthorn.glb',
  '032': './models/drakken/032_lyriboris.glb',
  '033': './models/drakken/033_helionth.glb',
  '037': './models/drakken/037_ironcant.glb',
  '043': './models/drakken/043_harborhex.glb',
  '044': './models/drakken/044_gorevault.glb',
  '045': './models/drakken/045_lexiclast.glb',
};

const ACTIVE_CAMPAIGN_CODES = new Set([
  '001', '003', '005', '007', '008', '009', '010', '012',
  '024', '029', '031', '032', '033', '043', '044',
]);

const DRIVE_BLENDER_CODES = new Set([
  '001', '003', '004', '005', '008', '009', '012', '015',
  '019', '023', '029', '032', '037', '044', '045',
]);

function slugify(str) {
  return str.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
}

function inferAnimationProfile(group, topology, name) {
  const t = `${topology} ${name}`.toLowerCase();
  if (group === 'CRUST-BINDER') {
    if (/serpent|worm|borer|burrow|ribbon|tongue|spine|centipede/.test(t)) return 'serpentine_wyrm';
    if (/monolith|continent|fortress|spire/.test(t)) return 'orbital_titan';
    return 'mineral_quadruped';
  }
  if (group === 'ATMOS-ENGINE') {
    if (/wing|mantid|moth|chorus|skymourn/.test(t)) return 'winged_chorister';
    return 'vortex_column';
  }
  if (group === 'SEEDCARRIER') {
    if (/nest|petal|fungi|myce|bloom|canopy/.test(t)) return 'winged_chorister';
    if (/gullet|gorge|vault|root/.test(t)) return 'furnace_crucible';
    return 'mineral_quadruped';
  }
  if (group === 'FLUXBORNE') {
    if (/ringthroat|extrud/.test(t)) return 'extrusion_engine';
    if (/halo|ring|choir|veil|current/.test(t)) return 'ring_serpent';
    return 'serpentine_wyrm';
  }
  if (group === 'ORBITAL-WYRM') {
    if (/nullthorn|singular|monolith|titan|arch/.test(t)) return 'orbital_titan';
    return 'serpentine_wyrm';
  }
  if (group === 'CIVIFORMER') {
    if (/gorevault|furnace|crucible/.test(t)) return 'furnace_crucible';
    return 'gantry_leviathan';
  }
  if (group === 'NOOSPHERE-CANTOR') {
    if (/choir|hymn|cantor|lexi|calendar|crown/.test(t)) return 'winged_chorister';
    return 'vortex_column';
  }
  if (group === 'GLITCH-TOUCHED') {
    if (/loop|spinal|fold|cradle/.test(t)) return 'ring_serpent';
    return 'vortex_column';
  }
  return 'orbital_titan';
}

function inferRigType(profile) {
  switch (profile) {
    case 'mineral_quadruped': return 'hierarchical_limb_chassis';
    case 'vortex_column': return 'multi_ring_gyroscopic_shader';
    case 'winged_chorister': return 'articulated_acoustic_wings';
    case 'serpentine_wyrm': return 'segmented_spine_chain';
    case 'orbital_titan': return 'monolithic_orbital_core';
    case 'ring_serpent': return 'toroidal_current_segments';
    case 'gantry_leviathan': return 'hydraulic_gantry_arms';
    case 'furnace_crucible': return 'split_mandible_crucible';
    case 'extrusion_engine': return 'orbital_siphon_gantry';
    default: return 'hierarchical_articulation';
  }
}

function inferPalette(group, affinity) {
  const a = (affinity || '').toLowerCase();
  if (/magma|pyric|thermo|cinder|lava|ash/.test(a)) return { primary: '#3b1e1a', secondary: '#8c2a18', emissive: '#ff5a1f' };
  if (/cryo|glacier|ice|frost/.test(a)) return { primary: '#1e3547', secondary: '#6fb3d2', emissive: '#7be8ff' };
  if (/hydro|ocean|brine|aqueous|rain|water/.test(a)) return { primary: '#163948', secondary: '#2f7a92', emissive: '#3ee4ff' };
  if (/flora|bio|fung|spore|pollen|seed/.test(a)) return { primary: '#1e3824', secondary: '#4d8a3c', emissive: '#7cff6b' };
  if (/void|null|shadow|umbra|singular|grav/.test(a)) return { primary: '#14111c', secondary: '#3c2559', emissive: '#c04cff' };
  if (/harmonic|sonic|acoustic|cant|lexi|hymn|memorial/.test(a)) return { primary: '#22263a', secondary: '#5e6b9c', emissive: '#6ad9ff' };
  if (/glitch|discord|virus|code|exe|error/.test(a)) return { primary: '#1b1624', secondary: '#4d1b4a', emissive: '#ff2b7a' };
  if (group === 'CRUST-BINDER') return { primary: '#3b322b', secondary: '#7a6345', emissive: '#22e6f5' };
  if (group === 'ATMOS-ENGINE') return { primary: '#273642', secondary: '#7c9bb0', emissive: '#69d2ff' };
  if (group === 'CIVIFORMER') return { primary: '#32353b', secondary: '#6d5e4c', emissive: '#ff9038' };
  return { primary: '#2b2433', secondary: '#6b527a', emissive: '#ff4433' };
}

function inferEnvironments(group, code) {
  if (code === '029' || code === '044') {
    return ['blood_ring_orbit', 'planetary_surface', 'inhabited_world', 'orbital_space', 'neutral_chamber'];
  }
  switch (group) {
    case 'CRUST-BINDER':
      return ['rocky_terrain', 'geological_cross_section', 'volcanic_terrain', 'planetary_surface', 'neutral_chamber'];
    case 'ATMOS-ENGINE':
      return ['atmospheric_column', 'gas_giant', 'planetary_surface', 'orbital_space', 'neutral_chamber'];
    case 'SEEDCARRIER':
      return ['planetary_surface', 'inhabited_world', 'rocky_terrain', 'neutral_chamber'];
    case 'FLUXBORNE':
      return ['oceanic_surface', 'cryogenic_terrain', 'planetary_surface', 'orbital_space', 'neutral_chamber'];
    case 'ORBITAL-WYRM':
      return ['orbital_space', 'planetary_surface', 'gas_giant', 'neutral_chamber'];
    case 'CIVIFORMER':
      return ['inhabited_world', 'planetary_surface', 'rocky_terrain', 'orbital_space', 'neutral_chamber'];
    case 'NOOSPHERE-CANTOR':
      return ['inhabited_world', 'orbital_space', 'atmospheric_column', 'neutral_chamber'];
    case 'GLITCH-TOUCHED':
      return ['inhabited_world', 'orbital_space', 'geological_cross_section', 'neutral_chamber'];
    default:
      return ['neutral_chamber', 'planetary_surface', 'orbital_space'];
  }
}

function inferEffectKind(group, code) {
  if (code === '029') return 'orbital_extrusion';
  if (code === '044') return 'biomass_crucible';
  switch (group) {
    case 'CRUST-BINDER': return 'seismic_fracture';
    case 'ATMOS-ENGINE': return 'barometric_vortex';
    case 'SEEDCARRIER': return 'spore_colonization';
    case 'FLUXBORNE': return 'hydrological_surge';
    case 'ORBITAL-WYRM': return 'gravitational_lensing';
    case 'CIVIFORMER': return 'structural_assimilation';
    case 'NOOSPHERE-CANTOR': return 'harmonic_resonance';
    case 'GLITCH-TOUCHED': return 'reality_glitch';
    default: return 'genesis_pulse';
  }
}

function inferScaleMeters(group, name, topology) {
  const t = `${name} ${topology}`.toLowerCase();
  if (/continent|planet|titan|coloss|monolith|mother/.test(t)) return { canonical: 18000, estimated: true };
  if (/egg/.test(t)) return { canonical: 3, estimated: false };
  if (group === 'ORBITAL-WYRM') return { canonical: 4200, estimated: true };
  if (group === 'ATMOS-ENGINE') return { canonical: 950, estimated: true };
  if (group === 'CIVIFORMER' || group === 'FLUXBORNE') return { canonical: 680, estimated: true };
  return { canonical: 140, estimated: true };
}

function inferSockets(profile) {
  const base = {
    intake: { position: [0, 0.2, 1.3], direction: [0, 0, 1], policy: 'inherit' },
    discharge: { position: [0, 0.3, -1.3], direction: [0, 0, -1], policy: 'inherit' },
    contact: { position: [0, -0.9, 0.4], direction: [0, -1, 0], policy: 'fixed-world' },
  };
  if (profile === 'vortex_column') {
    return {
      intake: { position: [0, -1.6, 0], direction: [0, -1, 0], policy: 'inherit' },
      pressure: { position: [0, 0.4, 0], direction: [0, 1, 0], policy: 'env-relative' },
      extrusion: { position: [0, 1.7, 0], direction: [0, 1, 0], policy: 'inherit' },
    };
  }
  if (profile === 'orbital_titan') {
    return {
      propulsion: { position: [0, 0, -2.0], direction: [0, 0, -1], policy: 'inherit' },
      discharge: { position: [0, 0, 2.0], direction: [0, 0, 1], policy: 'env-relative' },
      harmonic: { position: [0, 1.4, 0], direction: [0, 1, 0], policy: 'inherit' },
    };
  }
  if (profile === 'extrusion_engine' || profile === 'furnace_crucible') {
    return {
      intake: { position: [0, -0.8, 1.4], direction: [0, -0.4, 1], policy: 'inherit' },
      extrusion: { position: [0, 1.9, 0.2], direction: [0, 1, 0], policy: 'env-relative' },
      contact: { position: [0, -1.3, 0], direction: [0, -1, 0], policy: 'fixed-world' },
    };
  }
  if (profile === 'mineral_quadruped') {
    return {
      contact: { position: [0, -0.9, 0.7], direction: [0, -1, 0], policy: 'fixed-world' },
      droneBay: { position: [0, 1.2, -0.2], direction: [0, 1, 0], policy: 'inherit' },
      harmonic: { position: [0, 0.3, 1.3], direction: [0, 0, 1], policy: 'inherit' },
    };
  }
  return base;
}

const entries = [];

// 000 THE EGG (Origin Companion)
const eggNode = lineage.nodes.find((n) => n.id === 'egg');
entries.push({
  id: '000_the_egg',
  code: '000',
  name: 'THE EGG',
  slug: 'the_egg',
  entryKind: 'origin_companion',
  family: 'ORIGIN',
  archetypeId: 'origin',
  subtype: 'GEODE PROGENITOR',
  affinity: 'GENESIS / CRYSTALLINE',
  threat: 'ORIGIN',
  timescale: 'PRE-CAMPAIGN',
  canonStatus: 'origin-companion',
  catalogTier: 'core-35',
  sourceBacked: true,
  inFallenstarCampaign: false,
  glbPath: './models/drakken/000_the_egg.glb',
  animationProfile: 'orbital_titan',
  rigType: 'crystalline_geode_core',
  semanticAnimations: ['idle', 'transit', 'turn', 'approach', 'prepare', 'action', 'recovery', 'disengage'],
  visualContract: {
    silhouette: 'Translucent faceted geode orb (~3m diameter) enclosing a slow-pulsing bioluminescent embryonic lattice.',
    anatomy: 'Outer silicate shell plates with fractured crystalline seams surrounding a suspended internal core.',
    segmentation: 'Multi-plate shell + inner core + orbital dust halo.',
    symmetry: 'Radial-icosahedral',
    materials: 'Translucent quartz/obsidian shell, glowing azure-crimson internal lattice.',
    colors: { primary: '#1f2633', secondary: '#496387', emissive: '#4de8ff' },
    luminescence: 'Internal pulsing core visible through shell fractures.',
    locomotion: 'Inertial orbital drift / anchored stasis.',
    functionalAnatomy: 'Incubates progenitor Drakken strains prior to planetary seeding.',
    terraformingBehavior: 'Pre-deployment genesis anchor; non-destructive until hatching.',
    compatibleEnvironments: ['neutral_chamber', 'orbital_space', 'planetary_surface'],
    canonicalScaleMeters: 3,
    scaleIsEstimated: false,
    unknowns: ['Exact internal lineage encoding mechanism'],
    forbiddenInterpretations: ['Organic bird/reptile egg', 'Metallic sci-fi escape pod', 'Spider-like appendages'],
  },
  sockets: {
    harmonic: { position: [0, 0, 0], direction: [0, 1, 0], policy: 'inherit' },
    discharge: { position: [0, 1.2, 0], direction: [0, 1, 0], policy: 'inherit' },
  },
  effectProfile: {
    kind: 'genesis_pulse',
    primaryColor: '#4de8ff',
    secondaryColor: '#ff3b5c',
    particleBudget: 120,
    coordSpace: 'creature-local',
    description: 'Internal crystalline resonance & gentle orbital spore shimmer.',
  },
  compatibleEnvironments: ['neutral_chamber', 'orbital_space', 'planetary_surface'],
  defaultInspectionSize: 3.4,
  provenance: 'Drakken Lineage Compendium (000 THE EGG) -> scripts/build_draxis_library.mjs',
  sourceLine: eggNode?.sourceLine ?? 1,
  evidence: eggNode?.evidence ?? 'Integrated Compendium (2026-05-20)',
  lore: eggNode?.lore ?? 'Origin vessel of the Drakken lineage.',
  terraforming: eggNode?.terraforming ?? 'Genesis seed anchor',
  combat: eggNode?.combat ?? 'Non-combatant origin vessel',
  tactical: eggNode?.tactical ?? 'Protected progenitor anchor',
});

// 001..058 Strains
lineage.strains.forEach((s, idx) => {
  const code = String(idx + 1).padStart(3, '0');
  const slug = `${code}_${slugify(s.id)}`;
  const profile = inferAnimationProfile(s.group, s.topology || '', s.name);
  const palette = inferPalette(s.group, s.affinity);
  const scaleInfo = inferScaleMeters(s.group, s.name, s.topology || '');
  const canonStatus =
    s.catalogTier === 'core-35'
      ? 'canon-core-35'
      : s.catalogTier === 'locked-expansion'
      ? 'canon-locked-expansion'
      : 'provisional-expansion';

  const glbPath = EXISTING_GLB_BY_CODE[code] || `./models/drakken/${slug}.glb`;
  const provenance = DRIVE_BLENDER_CODES.has(code)
    ? `Google Drive authored Blender GLB (${code} ${s.name})`
    : EXISTING_GLB_BY_CODE[code]
    ? `Built from Google Drive solo plate & Compendium (${code} ${s.name})`
    : `Built from Drakken_Lineage Compendium entry ${code} (sourceLine ${s.sourceLine}) via scripts/build_draxis_library.mjs`;

  entries.push({
    id: slug,
    code,
    name: s.name,
    slug,
    entryKind: 'strain',
    family: s.group,
    archetypeId: s.archetypeId,
    subtype: s.subtype || 'UNSPECIFIED',
    affinity: s.affinity || 'ELEMENTAL',
    threat: s.threat || 'UNSPECIFIED',
    timescale: s.timescale || 'UNSPECIFIED',
    canonStatus,
    catalogTier: s.catalogTier,
    sourceBacked: Boolean(s.sourceBacked),
    inFallenstarCampaign: ACTIVE_CAMPAIGN_CODES.has(code),
    glbPath,
    animationProfile: profile,
    rigType: inferRigType(profile),
    semanticAnimations: ['idle', 'transit', 'turn', 'approach', 'prepare', 'action', 'recovery', 'disengage'],
    visualContract: {
      silhouette: (s.topology || '').slice(0, 180),
      anatomy: s.topology || 'Source-grounded elemental terraforming anatomy.',
      segmentation: `Profile: ${profile}`,
      symmetry: profile === 'vortex_column' || profile === 'ring_serpent' ? 'Radial / Rotational' : 'Bilateral / Segmented',
      materials: `${s.affinity || 'Elemental'} mineral/atmospheric/crystalline carapace with emissive channels.`,
      colors: palette,
      luminescence: `${palette.emissive} functional operational emitters.`,
      locomotion: profile === 'mineral_quadruped' ? 'Grounded quadruped/burrowing stride' : profile === 'vortex_column' ? 'Barometric rotary hover' : 'Orbital/serpentine propulsion',
      functionalAnatomy: s.function || 'Planetary terraforming specialist.',
      terraformingBehavior: s.function || '',
      compatibleEnvironments: inferEnvironments(s.group, code),
      canonicalScaleMeters: scaleInfo.canonical,
      scaleIsEstimated: scaleInfo.estimated,
      unknowns: scaleInfo.estimated ? ['Exact canonical meter dimensions unstated in Compendium; scale is estimated.'] : [],
      forbiddenInterpretations: ['Generic fantasy dragon', 'Humanoid monster', 'Conventional sci-fi starship', 'Spider-like morphology'],
    },
    sockets: inferSockets(profile),
    effectProfile: {
      kind: inferEffectKind(s.group, code),
      primaryColor: palette.emissive,
      secondaryColor: palette.secondary,
      particleBudget: 160,
      coordSpace: code === '029' ? 'orbital-space' : 'environment-local',
      description: `${s.group} ${s.affinity} operational emission.`,
    },
    compatibleEnvironments: inferEnvironments(s.group, code),
    defaultInspectionSize: code === '031' ? 8.2 : code === '044' || code === '029' ? 6.0 : 4.8,
    provenance,
    sourceLine: s.sourceLine ?? 0,
    evidence: s.evidence || '',
    lore: s.lore || '',
    terraforming: s.terraforming || '',
    combat: s.combat || '',
    tactical: s.tactical || '',
  });
});

// 059 MOTHER (Origin Companion)
const motherNode = lineage.nodes.find((n) => n.id === 'mother');
entries.push({
  id: '059_mother',
  code: '059',
  name: 'MOTHER',
  slug: 'mother',
  entryKind: 'origin_companion',
  family: 'ORIGIN',
  archetypeId: 'origin',
  subtype: 'LIVING PROGENITOR WORLD',
  affinity: 'PLANETARY BIOSPHERE / GENESIS',
  threat: 'APEX',
  timescale: 'GEOLOGICAL',
  canonStatus: 'origin-companion',
  catalogTier: 'core-35',
  sourceBacked: true,
  inFallenstarCampaign: false,
  glbPath: './models/drakken/059_mother.glb',
  animationProfile: 'orbital_titan',
  rigType: 'planetary_crust_mantle',
  semanticAnimations: ['idle', 'transit', 'turn', 'approach', 'prepare', 'action', 'recovery', 'disengage'],
  visualContract: {
    silhouette: 'Living planetary crust-mass with concentric tectonic plates, arterial magma-coral fissures, and orbital spore rings.',
    anatomy: motherNode?.topology || 'Living sentient progenitor planetoid that birthed the Drakken.',
    segmentation: 'Segmented tectonic hemispheres + glowing mantle core + orbital brood spires.',
    symmetry: 'Spherical-asymmetrical',
    materials: 'Dark basaltic plates, crimson-amber arterial seams, bioluminescent spire crowns.',
    colors: { primary: '#24181c', secondary: '#6b2c35', emissive: '#ff483b' },
    luminescence: 'Deep arterial tectonic veins pulsing with progenitor warmth.',
    locomotion: 'Orbital rotation & tectonic plate heave.',
    functionalAnatomy: 'Planetary gestation & strain macro-synthesis.',
    terraformingBehavior: 'Originates Drakken lineages; non-campaign progenitor entity.',
    compatibleEnvironments: ['orbital_space', 'planetary_surface', 'neutral_chamber'],
    canonicalScaleMeters: 1200000,
    scaleIsEstimated: true,
    unknowns: ['Exact planetary diameter'],
    forbiddenInterpretations: ['Generic Earth clone', 'Spider-like limbs', 'Space station'],
  },
  sockets: {
    harmonic: { position: [0, 1.5, 0], direction: [0, 1, 0], policy: 'inherit' },
    extrusion: { position: [0, 0, 1.6], direction: [0, 0, 1], policy: 'env-relative' },
  },
  effectProfile: {
    kind: 'genesis_pulse',
    primaryColor: '#ff483b',
    secondaryColor: '#6b2c35',
    particleBudget: 200,
    coordSpace: 'orbital-space',
    description: 'Tectonic arterial pulse and orbital brood-spore corona.',
  },
  compatibleEnvironments: ['orbital_space', 'planetary_surface', 'neutral_chamber'],
  defaultInspectionSize: 7.0,
  provenance: 'Drakken Lineage Compendium (059 MOTHER) -> scripts/build_draxis_library.mjs',
  sourceLine: motherNode?.sourceLine ?? 0,
  evidence: motherNode?.evidence ?? 'Integrated Compendium (2026-05-20)',
  lore: motherNode?.lore ?? 'The living world that birthed the Drakken.',
  terraforming: motherNode?.terraforming ?? 'Progenitor world',
  combat: motherNode?.combat ?? 'Planetary scale',
  tactical: motherNode?.tactical ?? 'Lineage origin',
});

// 5 Experimental Variants (preserving existing Blood Ring Construction Engine variants)
const VARIANTS = [
  { baseCode: '005', suffix: 'seismic', label: '005 TREMORHOUND (Seismic Variant)', glbPath: './models/drakken/005_tremorhound_seismic.glb' },
  { baseCode: '008', suffix: 'vortex', label: '008 AEROKARST (Vortex Variant)', glbPath: './models/drakken/008_aerokarst_vortex.glb' },
  { baseCode: '031', suffix: 'siege', label: '031 NULLTHORN (Siege Variant)', glbPath: './models/drakken/031_nullthorn_siege.glb' },
  { baseCode: '033', suffix: 'lattice', label: '033 HELIONTH (Lattice Variant)', glbPath: './models/drakken/033_helionth_lattice.glb' },
  { baseCode: '044', suffix: 'crucible', label: '044 GOREVAULT (Crucible Variant)', glbPath: './models/drakken/044_gorevault_crucible.glb' },
];

for (const v of VARIANTS) {
  const base = entries.find((e) => e.code === v.baseCode);
  if (!base) continue;
  entries.push({
    ...base,
    id: `${base.id}_${v.suffix}`,
    name: v.label,
    slug: `${base.slug}_${v.suffix}`,
    entryKind: 'experimental_variant',
    canonStatus: 'experimental-variant',
    glbPath: v.glbPath,
    provenance: `Experimental runtime variant built via scripts/build_missing_drakken_glbs.mjs (base: ${base.code})`,
  });
}

const header = `// AUTO-GENERATED BY scripts/generate_draxis_registry.mjs — DO NOT HAND-EDIT
// Source: westkitty/Drakken_Lineage/data/lineage.js + Blood Ring Construction Engine GLBs

export type DraxisCanonStatus =
  | 'canon-core-35'
  | 'canon-locked-expansion'
  | 'provisional-expansion'
  | 'origin-companion'
  | 'experimental-variant';

export type DraxisEntryKind = 'strain' | 'origin_companion' | 'experimental_variant';

export type DraxisAnimationProfile =
  | 'mineral_quadruped'
  | 'vortex_column'
  | 'winged_chorister'
  | 'serpentine_wyrm'
  | 'orbital_titan'
  | 'ring_serpent'
  | 'gantry_leviathan'
  | 'furnace_crucible'
  | 'extrusion_engine';

export type DraxisSemanticAnimation =
  | 'idle'
  | 'transit'
  | 'turn'
  | 'approach'
  | 'prepare'
  | 'action'
  | 'recovery'
  | 'disengage';

export type DraxisEnvironmentId =
  | 'neutral_chamber'
  | 'rocky_terrain'
  | 'geological_cross_section'
  | 'volcanic_terrain'
  | 'cryogenic_terrain'
  | 'oceanic_surface'
  | 'atmospheric_column'
  | 'gas_giant'
  | 'orbital_space'
  | 'planetary_surface'
  | 'inhabited_world'
  | 'blood_ring_orbit';

export type DraxisCoordSpace =
  | 'creature-local'
  | 'environment-local'
  | 'world-space'
  | 'orbital-space';

export type DraxisScalePolicy = 'inherit' | 'fixed-world' | 'env-relative';

export interface DraxisSocketDef {
  position: [number, number, number];
  direction: [number, number, number];
  policy: DraxisScalePolicy;
}

export interface DraxisVisualContract {
  silhouette: string;
  anatomy: string;
  segmentation: string;
  symmetry: string;
  materials: string;
  colors: { primary: string; secondary: string; emissive: string };
  luminescence: string;
  locomotion: string;
  functionalAnatomy: string;
  terraformingBehavior: string;
  compatibleEnvironments: DraxisEnvironmentId[];
  canonicalScaleMeters: number;
  scaleIsEstimated: boolean;
  unknowns: string[];
  forbiddenInterpretations: string[];
}

export interface DraxisEffectProfile {
  kind:
    | 'seismic_fracture'
    | 'barometric_vortex'
    | 'spore_colonization'
    | 'hydrological_surge'
    | 'gravitational_lensing'
    | 'structural_assimilation'
    | 'harmonic_resonance'
    | 'reality_glitch'
    | 'orbital_extrusion'
    | 'biomass_crucible'
    | 'genesis_pulse';
  primaryColor: string;
  secondaryColor: string;
  particleBudget: number;
  coordSpace: DraxisCoordSpace;
  description: string;
}

export interface DraxisModelEntry {
  id: string;
  code: string;
  name: string;
  slug: string;
  entryKind: DraxisEntryKind;
  family: string;
  archetypeId: string;
  subtype: string;
  affinity: string;
  threat: string;
  timescale: string;
  canonStatus: DraxisCanonStatus;
  catalogTier: string;
  sourceBacked: boolean;
  inFallenstarCampaign: boolean;
  glbPath: string;
  animationProfile: DraxisAnimationProfile;
  rigType: string;
  semanticAnimations: DraxisSemanticAnimation[];
  visualContract: DraxisVisualContract;
  sockets: Record<string, DraxisSocketDef>;
  effectProfile: DraxisEffectProfile;
  compatibleEnvironments: DraxisEnvironmentId[];
  defaultInspectionSize: number;
  provenance: string;
  sourceLine: number;
  evidence: string;
  lore: string;
  terraforming: string;
  combat: string;
  tactical: string;
}

export const DRAXIS_CATALOG_CONFLICT = ${JSON.stringify(lineage.catalogConflict, null, 2)} as const;

export const DRAXIS_ARCHETYPES = ${JSON.stringify(
  lineage.archetypes.map((a) => ({
    id: a.id,
    code: a.code,
    name: a.name,
    status: a.status,
    catalogTier: a.catalogTier,
    strainCount: a.strainCount,
    function: a.function,
  })),
  null,
  2,
)} as const;

export const DRAXIS_REGISTRY: DraxisModelEntry[] = ${JSON.stringify(entries, null, 2)};

export function getDraxisEntry(id: string): DraxisModelEntry | undefined {
  return DRAXIS_REGISTRY.find((e) => e.id === id);
}

export function getVariantsForCode(code: string): DraxisModelEntry[] {
  return DRAXIS_REGISTRY.filter((e) => e.code === code);
}
`;

fs.mkdirSync(path.dirname(OUT_FILE), { recursive: true });
fs.writeFileSync(OUT_FILE, header, 'utf8');
console.log(`Generated ${OUT_FILE} with ${entries.length} entries (${entries.filter((e) => e.entryKind === 'strain').length} strains, ${entries.filter((e) => e.entryKind === 'origin_companion').length} companions, ${entries.filter((e) => e.entryKind === 'experimental_variant').length} variants).`);
