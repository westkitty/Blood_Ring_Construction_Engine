import type { DrakkenStrainId } from '../sim/forceComposition';

export type DrakkenAnimationProfile =
  | 'mineral_quadruped'
  | 'vortex_column'
  | 'winged_chorister'
  | 'serpentine_wyrm'
  | 'orbital_titan'
  | 'ring_serpent'
  | 'gantry_leviathan'
  | 'furnace_crucible'
  | 'extrusion_engine';

export type DrakkenAttachmentSlot =
  | 'intake'
  | 'extrusion'
  | 'discharge'
  | 'harmonic'
  | 'contact'
  | 'droneBay'
  | 'propulsion';

export interface Vec3Tuple {
  x: number;
  y: number;
  z: number;
}

export interface DrakkenAssetEntry {
  assetId: string;
  label: string;
  strainCode: string;
  strainName: string;
  strainId: DrakkenStrainId | null; // null = library-only canonical strain not in active Fallenstar campaign
  catalogStatus: 'canon' | 'provisional' | 'experimental_variant';
  inActiveCampaign: boolean;
  isDefaultForStrain: boolean;
  glbPath: string;
  targetSize: number;
  animationProfile: DrakkenAnimationProfile;
  attachments: Partial<Record<DrakkenAttachmentSlot, Vec3Tuple>>;
  provenance: string;
}

export const DRAKKEN_ASSET_REGISTRY: DrakkenAssetEntry[] = [
  // === ACTIVE CAMPAIGN PRIMARY ASSETS (15) ===
  {
    assetId: 'drk_001_magma_pleuron_v1',
    label: '001 Magma Pleuron (Drive Blender GLB)',
    strainCode: '001',
    strainName: 'MAGMA PLEURON',
    strainId: '001_magma_pleuron',
    catalogStatus: 'canon',
    inActiveCampaign: true,
    isDefaultForStrain: true,
    glbPath: './models/drakken/001_magma_pleuron.glb',
    targetSize: 5.2,
    animationProfile: 'serpentine_wyrm',
    attachments: { contact: { x: 0, y: -0.6, z: 1.5 }, discharge: { x: 0, y: 0.2, z: 0 } },
    provenance: 'Google Drive authored Blender GLB (DRK_001_Magma_Pleuron.glb)',
  },
  {
    assetId: 'drk_003_fault_tongue_v1',
    label: '003 Fault-Tongue (Drive Blender GLB)',
    strainCode: '003',
    strainName: 'FAULT-TONGUE',
    strainId: '003_fault_tongue',
    catalogStatus: 'canon',
    inActiveCampaign: true,
    isDefaultForStrain: true,
    glbPath: './models/drakken/003_fault_tongue.glb',
    targetSize: 5.8,
    animationProfile: 'serpentine_wyrm',
    attachments: { contact: { x: 0, y: -0.3, z: 2.1 }, harmonic: { x: 0, y: 0.2, z: 1.8 } },
    provenance: 'Google Drive authored Blender GLB (DRK_003_Fault_Tongue.glb)',
  },
  {
    assetId: 'drk_005_tremorhound_v1',
    label: '005 Tremorhound (Drive Blender GLB)',
    strainCode: '005',
    strainName: 'TREMORHOUND',
    strainId: '005_tremorhound',
    catalogStatus: 'canon',
    inActiveCampaign: true,
    isDefaultForStrain: true,
    glbPath: './models/drakken/005_tremorhound.glb',
    targetSize: 3.6,
    animationProfile: 'mineral_quadruped',
    attachments: { contact: { x: 0, y: -0.8, z: 0.5 }, harmonic: { x: 0, y: 0.4, z: 1.2 } },
    provenance: 'Google Drive authored Blender GLB (DRK_005_Tremorhound.glb)',
  },
  {
    assetId: 'drk_007_quarrymind_v1',
    label: '007 Quarrymind (Solo Plate GLB)',
    strainCode: '007',
    strainName: 'QUARRYMIND',
    strainId: '007_quarrymind',
    catalogStatus: 'canon',
    inActiveCampaign: true,
    isDefaultForStrain: true,
    glbPath: './models/drakken/007_quarrymind.glb',
    targetSize: 5.4,
    animationProfile: 'mineral_quadruped',
    attachments: { droneBay: { x: 0, y: 1.4, z: -0.2 }, contact: { x: 0, y: -1.0, z: 0.8 } },
    provenance: 'Built from Google Drive DRK_007_SOLO_QUARRYMIND.png & Compendium Folio 007',
  },
  {
    assetId: 'drk_008_aerokarst_v1',
    label: '008 Aerokarst (Drive Blender GLB)',
    strainCode: '008',
    strainName: 'AEROKARST',
    strainId: '008_aerokarst',
    catalogStatus: 'canon',
    inActiveCampaign: true,
    isDefaultForStrain: true,
    glbPath: './models/drakken/008_aerokarst.glb',
    targetSize: 6.4,
    animationProfile: 'vortex_column',
    attachments: { intake: { x: 0, y: -2.2, z: 0 }, extrusion: { x: 0, y: 1.8, z: 0 } },
    provenance: 'Google Drive authored Blender GLB (DRK_008_Aerokarst.glb)',
  },
  {
    assetId: 'drk_009_cloudmaw_v1',
    label: '009 Cloudmaw (Drive Blender GLB)',
    strainCode: '009',
    strainName: 'CLOUDMAW',
    strainId: '009_cloudmaw',
    catalogStatus: 'canon',
    inActiveCampaign: true,
    isDefaultForStrain: true,
    glbPath: './models/drakken/009_cloudmaw.glb',
    targetSize: 6.2,
    animationProfile: 'serpentine_wyrm',
    attachments: { discharge: { x: 0, y: -0.6, z: 1.0 }, intake: { x: 0, y: 0.2, z: 1.8 } },
    provenance: 'Google Drive authored Blender GLB (DRK_009_Cloudmaw.glb)',
  },
  {
    assetId: 'drk_010_atmantid_v1',
    label: '010 Atmantid (Solo Plate GLB)',
    strainCode: '010',
    strainName: 'ATMANTID',
    strainId: '010_atmantid',
    catalogStatus: 'canon',
    inActiveCampaign: true,
    isDefaultForStrain: true,
    glbPath: './models/drakken/010_atmantid.glb',
    targetSize: 5.6,
    animationProfile: 'winged_chorister',
    attachments: { harmonic: { x: 0, y: 0, z: 0 }, discharge: { x: 0, y: -0.4, z: 0.6 } },
    provenance: 'Built from Google Drive DRK_010_SOLO_ATMANTID.png & Compendium Folio 010',
  },
  {
    assetId: 'drk_012_vortenbray_v1',
    label: '012 Vortenbray (Drive Blender GLB)',
    strainCode: '012',
    strainName: 'VORTENBRAY',
    strainId: '012_vortenbray',
    catalogStatus: 'canon',
    inActiveCampaign: true,
    isDefaultForStrain: true,
    glbPath: './models/drakken/012_vortenbray.glb',
    targetSize: 6.0,
    animationProfile: 'vortex_column',
    attachments: { discharge: { x: 0, y: 0, z: 0 }, propulsion: { x: 0, y: -1.5, z: 0 } },
    provenance: 'Google Drive authored Blender GLB (DRK_012_Vortenbray.glb)',
  },
  {
    assetId: 'drk_024_currenthalo_v1',
    label: '024 CurrentHalo (Solo Plate GLB)',
    strainCode: '024',
    strainName: 'CURRENTHALO',
    strainId: '024_currenthalo',
    catalogStatus: 'canon',
    inActiveCampaign: true,
    isDefaultForStrain: true,
    glbPath: './models/drakken/024_currenthalo.glb',
    targetSize: 6.2,
    animationProfile: 'ring_serpent',
    attachments: { intake: { x: 0, y: 0, z: 1.6 }, discharge: { x: 0, y: 0, z: -1.4 } },
    provenance: 'Built from Google Drive DRK_024_SOLO_CURRENTHALO.png & Compendium Folio 024',
  },
  {
    assetId: 'drk_029_ringthroat_v1',
    label: '029 Ringthroat (Drive Blender GLB)',
    strainCode: '029',
    strainName: 'RINGTHROAT',
    strainId: '029_ringthroat',
    catalogStatus: 'canon',
    inActiveCampaign: true,
    isDefaultForStrain: true,
    glbPath: './models/drakken/029_ringthroat.glb',
    targetSize: 4.6,
    animationProfile: 'extrusion_engine',
    attachments: { intake: { x: 0, y: -1.4, z: 0 }, extrusion: { x: 0, y: 2.0, z: 0 } },
    provenance: 'Google Drive authored Blender GLB (DRK_029_Ringthroat.glb)',
  },
  {
    assetId: 'drk_031_nullthorn_v1',
    label: '031 Nullthorn (Solo Plate GLB)',
    strainCode: '031',
    strainName: 'NULLTHORN',
    strainId: '031_nullthorn',
    catalogStatus: 'canon',
    inActiveCampaign: true,
    isDefaultForStrain: true,
    glbPath: './models/drakken/031_nullthorn.glb',
    targetSize: 22.0,
    animationProfile: 'orbital_titan',
    attachments: { discharge: { x: 0, y: -1.2, z: -2.0 }, propulsion: { x: 0, y: 0, z: 1.5 } },
    provenance: 'Built from Google Drive DRK_031_SOLO_NULLTHORN.png & Compendium Folio 031',
  },
  {
    assetId: 'drk_032_lyriboris_v1',
    label: '032 Lyriboris (Drive Blender GLB)',
    strainCode: '032',
    strainName: 'LYRIBORIS',
    strainId: '032_lyriboris',
    catalogStatus: 'canon',
    inActiveCampaign: true,
    isDefaultForStrain: true,
    glbPath: './models/drakken/032_lyriboris.glb',
    targetSize: 5.4,
    animationProfile: 'serpentine_wyrm',
    attachments: { harmonic: { x: 0, y: 0.3, z: 1.4 } },
    provenance: 'Google Drive authored Blender GLB (DRK-032.glb)',
  },
  {
    assetId: 'drk_033_helionth_v1',
    label: '033 Helionth (Solo Plate GLB)',
    strainCode: '033',
    strainName: 'HELIONTH',
    strainId: '033_helionth',
    catalogStatus: 'canon',
    inActiveCampaign: true,
    isDefaultForStrain: true,
    glbPath: './models/drakken/033_helionth.glb',
    targetSize: 7.2,
    animationProfile: 'serpentine_wyrm',
    attachments: { harmonic: { x: 0, y: 0.2, z: 1.8 }, discharge: { x: 0, y: 0, z: 2.2 } },
    provenance: 'Built from Google Drive DRK_033_SOLO_HELIONTH.png & Compendium Folio 033',
  },
  {
    assetId: 'drk_043_harborhex_v1',
    label: '043 Harborhex (Provisional Solo Plate GLB)',
    strainCode: '043',
    strainName: 'HARBORHEX',
    strainId: '043_harborhex',
    catalogStatus: 'provisional',
    inActiveCampaign: true,
    isDefaultForStrain: true,
    glbPath: './models/drakken/043_harborhex.glb',
    targetSize: 6.6,
    animationProfile: 'gantry_leviathan',
    attachments: { intake: { x: 0, y: 0, z: 2.0 }, extrusion: { x: 0, y: 1.6, z: 0 } },
    provenance: 'Built from Google Drive DRK_043_SOLO_HARBORHEX.png & Compendium Folio 043',
  },
  {
    assetId: 'drk_044_gorevault_v1',
    label: '044 Gorevault (Drive Blender GLB)',
    strainCode: '044',
    strainName: 'GOREVAULT',
    strainId: '044_gorevault',
    catalogStatus: 'canon',
    inActiveCampaign: true,
    isDefaultForStrain: true,
    glbPath: './models/drakken/044_gorevault.glb',
    targetSize: 6.8,
    animationProfile: 'furnace_crucible',
    attachments: { intake: { x: 0, y: -0.6, z: 1.4 }, extrusion: { x: 0, y: 1.4, z: 0 } },
    provenance: 'Google Drive authored Blender GLB (DRK_044.glb)',
  },

  // === EXPERIMENTAL VISUAL VARIANTS FOR CAMPAIGN STRAINS (5) ===
  {
    assetId: 'drk_031_nullthorn_siege',
    label: '031 Nullthorn · Siege Graft Variant',
    strainCode: '031',
    strainName: 'NULLTHORN',
    strainId: '031_nullthorn',
    catalogStatus: 'experimental_variant',
    inActiveCampaign: true,
    isDefaultForStrain: false,
    glbPath: './models/drakken/031_nullthorn_siege.glb',
    targetSize: 23.0,
    animationProfile: 'orbital_titan',
    attachments: { discharge: { x: 0, y: -1.4, z: -2.1 }, propulsion: { x: 0, y: 0, z: 1.6 } },
    provenance: 'Experimental variant: triple counter-rotating rib rings & bifurcated tail lance',
  },
  {
    assetId: 'drk_008_aerokarst_vortex',
    label: '008 Aerokarst · Vortex Funnel Variant',
    strainCode: '008',
    strainName: 'AEROKARST',
    strainId: '008_aerokarst',
    catalogStatus: 'experimental_variant',
    inActiveCampaign: true,
    isDefaultForStrain: false,
    glbPath: './models/drakken/008_aerokarst_vortex.glb',
    targetSize: 6.6,
    animationProfile: 'vortex_column',
    attachments: { intake: { x: 0, y: -2.4, z: 0 }, extrusion: { x: 0, y: 1.9, z: 0 } },
    provenance: 'Experimental variant: tiered atmospheric funnel with crescent baffles',
  },
  {
    assetId: 'drk_044_gorevault_crucible',
    label: '044 Gorevault · Open Crucible Variant',
    strainCode: '044',
    strainName: 'GOREVAULT',
    strainId: '044_gorevault',
    catalogStatus: 'experimental_variant',
    inActiveCampaign: true,
    isDefaultForStrain: false,
    glbPath: './models/drakken/044_gorevault_crucible.glb',
    targetSize: 6.8,
    animationProfile: 'furnace_crucible',
    attachments: { intake: { x: 0, y: -0.7, z: 1.3 }, extrusion: { x: 0, y: 1.5, z: 0 } },
    provenance: 'Experimental variant: open-ribbed thermal crucible with twin extraction gantries',
  },
  {
    assetId: 'drk_005_tremorhound_seismic',
    label: '005 Tremorhound · Seismic Pylon Variant',
    strainCode: '005',
    strainName: 'TREMORHOUND',
    strainId: '005_tremorhound',
    catalogStatus: 'experimental_variant',
    inActiveCampaign: true,
    isDefaultForStrain: false,
    glbPath: './models/drakken/005_tremorhound_seismic.glb',
    targetSize: 4.0,
    animationProfile: 'mineral_quadruped',
    attachments: { contact: { x: 0, y: -0.9, z: 0.4 }, harmonic: { x: 0, y: 0.8, z: 0 } },
    provenance: 'Experimental variant: subsurface crawler with dorsal seismic resonance pylons',
  },
  {
    assetId: 'drk_033_helionth_lattice',
    label: '033 Helionth · Wing-Lattice Variant',
    strainCode: '033',
    strainName: 'HELIONTH',
    strainId: '033_helionth',
    catalogStatus: 'experimental_variant',
    inActiveCampaign: true,
    isDefaultForStrain: false,
    glbPath: './models/drakken/033_helionth_lattice.glb',
    targetSize: 7.6,
    animationProfile: 'serpentine_wyrm',
    attachments: { harmonic: { x: 0, y: 0.3, z: 1.8 }, discharge: { x: 0, y: 0, z: 2.2 } },
    provenance: 'Experimental variant: expanded multi-prism wing-lattice radiant scaffold',
  },

  // === LIBRARY-ONLY CANONICAL STRAINS FROM DRIVE (6 — NOT IN ACTIVE FALLENSTAR CAMPAIGN) ===
  {
    assetId: 'drk_004_obsidian_gul_lib',
    label: '004 Obsidian Gul (Library Canon GLB)',
    strainCode: '004',
    strainName: 'OBSIDIAN GUL',
    strainId: null,
    catalogStatus: 'canon',
    inActiveCampaign: false,
    isDefaultForStrain: false,
    glbPath: './models/drakken/004_obsidian_gul.glb',
    targetSize: 5.5,
    animationProfile: 'mineral_quadruped',
    attachments: { contact: { x: 0, y: -0.8, z: 0 } },
    provenance: 'Google Drive authored Blender GLB (DRK_004_Obsidian_Gul.glb)',
  },
  {
    assetId: 'drk_015_verdgorge_lib',
    label: '015 Verdgorge (Library Canon GLB)',
    strainCode: '015',
    strainName: 'VERDGORGE',
    strainId: null,
    catalogStatus: 'canon',
    inActiveCampaign: false,
    isDefaultForStrain: false,
    glbPath: './models/drakken/015_verdgorge.glb',
    targetSize: 5.5,
    animationProfile: 'furnace_crucible',
    attachments: { intake: { x: 0, y: 0, z: 1.4 } },
    provenance: 'Google Drive authored Blender GLB (DRK_015.glb)',
  },
  {
    assetId: 'drk_019_terragullet_lib',
    label: '019 Terragullet (Library Canon GLB)',
    strainCode: '019',
    strainName: 'TERRAGULLET',
    strainId: null,
    catalogStatus: 'canon',
    inActiveCampaign: false,
    isDefaultForStrain: false,
    glbPath: './models/drakken/019_terragullet.glb',
    targetSize: 6.0,
    animationProfile: 'mineral_quadruped',
    attachments: { intake: { x: 0, y: 0, z: 1.6 } },
    provenance: 'Google Drive authored Blender GLB (DRK_019.glb)',
  },
  {
    assetId: 'drk_023_brinechoir_lib',
    label: '023 Brinechoir (Library Canon GLB)',
    strainCode: '023',
    strainName: 'BRINECHOIR',
    strainId: null,
    catalogStatus: 'canon',
    inActiveCampaign: false,
    isDefaultForStrain: false,
    glbPath: './models/drakken/023_brinechoir.glb',
    targetSize: 5.8,
    animationProfile: 'ring_serpent',
    attachments: { harmonic: { x: 0, y: 0.4, z: 1.2 } },
    provenance: 'Google Drive authored Blender GLB (DRK_023_Brinechoir.glb)',
  },
  {
    assetId: 'drk_037_ironcant_lib',
    label: '037 Ironcant (Library Canon GLB)',
    strainCode: '037',
    strainName: 'IRONCANT',
    strainId: null,
    catalogStatus: 'canon',
    inActiveCampaign: false,
    isDefaultForStrain: false,
    glbPath: './models/drakken/037_ironcant.glb',
    targetSize: 5.5,
    animationProfile: 'gantry_leviathan',
    attachments: { harmonic: { x: 0, y: 0.8, z: 0 } },
    provenance: 'Google Drive authored Blender GLB (DRK_037_Ironcant.glb)',
  },
  {
    assetId: 'drk_045_lexiclast_lib',
    label: '045 Lexiclast (Library Canon GLB)',
    strainCode: '045',
    strainName: 'LEXICLAST',
    strainId: null,
    catalogStatus: 'canon',
    inActiveCampaign: false,
    isDefaultForStrain: false,
    glbPath: './models/drakken/045_lexiclast.glb',
    targetSize: 5.5,
    animationProfile: 'vortex_column',
    attachments: { harmonic: { x: 0, y: 0.5, z: 1.0 } },
    provenance: 'Google Drive authored Blender GLB (DRK_045_Lexiclast.glb)',
  },
];

export function getAssetById(assetId: string): DrakkenAssetEntry | undefined {
  return DRAKKEN_ASSET_REGISTRY.find((e) => e.assetId === assetId);
}

export function getAssetsForStrain(strainId: DrakkenStrainId): DrakkenAssetEntry[] {
  return DRAKKEN_ASSET_REGISTRY.filter((e) => e.strainId === strainId);
}

export function getDefaultAssetForStrain(strainId: DrakkenStrainId): DrakkenAssetEntry {
  const found = DRAKKEN_ASSET_REGISTRY.find((e) => e.strainId === strainId && e.isDefaultForStrain);
  if (!found) {
    throw new Error(`No default Drakken asset registered for ${strainId}`);
  }
  return found;
}

export function getLibraryOnlyAssets(): DrakkenAssetEntry[] {
  return DRAKKEN_ASSET_REGISTRY.filter((e) => !e.inActiveCampaign);
}
