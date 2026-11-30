import { describe, expect, it } from 'vitest';
import {
  DRAKKEN_ASSET_REGISTRY,
  getAssetById,
  getAssetsForStrain,
  getDefaultAssetForStrain,
  getLibraryOnlyAssets,
} from '../src/scene/drakkenRegistry';
import { OrbitalConstructionEngine } from '../src/sim/engine';

describe('Drakken Asset Registry & Interchangeability', () => {
  it('registers at least 20 distinct Drakken model candidates (26 total) with unique IDs and GLB paths', () => {
    expect(DRAKKEN_ASSET_REGISTRY.length).toBeGreaterThanOrEqual(20);
    expect(DRAKKEN_ASSET_REGISTRY).toHaveLength(26);

    const ids = new Set(DRAKKEN_ASSET_REGISTRY.map((a) => a.assetId));
    const paths = new Set(DRAKKEN_ASSET_REGISTRY.map((a) => a.glbPath));
    expect(ids.size).toBe(26);
    expect(paths.size).toBe(26);

    for (const entry of DRAKKEN_ASSET_REGISTRY) {
      expect(entry.glbPath.endsWith('.glb')).toBe(true);
      expect(entry.targetSize).toBeGreaterThan(0);
      expect(Object.keys(entry.attachments).length).toBeGreaterThan(0);
      expect(getAssetById(entry.assetId)?.assetId).toBe(entry.assetId);
    }
  });

  it('keeps the active Fallenstar campaign roster strictly at 15 strains while separating 6 library-only strains and 5 variants', () => {
    const engine = new OrbitalConstructionEngine('standard', 303);
    expect(engine.campaign.units).toHaveLength(15);

    for (const unit of engine.campaign.units) {
      const def = getDefaultAssetForStrain(unit.id);
      expect(def.inActiveCampaign).toBe(true);
      expect(def.strainId).toBe(unit.id);
      expect(getAssetsForStrain(unit.id).length).toBeGreaterThanOrEqual(1);
    }

    const variants = DRAKKEN_ASSET_REGISTRY.filter((a) => a.catalogStatus === 'experimental_variant');
    expect(variants).toHaveLength(5);

    const libOnly = getLibraryOnlyAssets();
    expect(libOnly).toHaveLength(6);
    expect(libOnly.every((a) => a.strainId === null && !a.inActiveCampaign)).toBe(true);
  });
});
