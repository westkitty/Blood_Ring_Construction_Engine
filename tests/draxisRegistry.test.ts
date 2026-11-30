import { describe, expect, it } from 'vitest';
import {
  DRAXIS_ARCHETYPES,
  DRAXIS_CATALOG_CONFLICT,
  DRAXIS_REGISTRY,
  getDraxisEntry,
  getVariantsForCode,
} from '../src/draxis/draxisRegistry';

describe('DRAXIS Authoritative 65-Model Asset Registry', () => {
  it('contains all 60 Compendium entries (58 strains + Egg + Mother) plus 5 experimental variants', () => {
    expect(DRAXIS_REGISTRY.length).toBe(65);
    const strains = DRAXIS_REGISTRY.filter((e) => e.entryKind === 'strain');
    const companions = DRAXIS_REGISTRY.filter((e) => e.entryKind === 'origin_companion');
    const variants = DRAXIS_REGISTRY.filter((e) => e.entryKind === 'experimental_variant');

    expect(strains.length).toBe(58);
    expect(companions.length).toBe(2);
    expect(variants.length).toBe(5);
    expect(DRAXIS_ARCHETYPES.length).toBe(8);
    expect(DRAXIS_CATALOG_CONFLICT.id).toBe('CATALOG-COUNT-001');
  });

  it('has unique IDs, valid Visual Contracts, sockets, and non-spider constraints on every entry', () => {
    const ids = new Set<string>();
    for (const entry of DRAXIS_REGISTRY) {
      expect(ids.has(entry.id)).toBe(false);
      ids.add(entry.id);
      expect(entry.glbPath.startsWith('./models/drakken/')).toBe(true);
      expect(entry.glbPath.endsWith('.glb')).toBe(true);
      expect(entry.visualContract.forbiddenInterpretations.some((f) => /spider/i.test(f))).toBe(true);
      expect(Object.keys(entry.sockets).length).toBeGreaterThan(0);
      expect(entry.compatibleEnvironments.length).toBeGreaterThan(0);
      expect(entry.semanticAnimations).toContain('action');
    }
    expect(getDraxisEntry('029_ringthroat')?.code).toBe('029');
    expect(getVariantsForCode('031').length).toBe(2);
  });
});
