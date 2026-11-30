import { describe, expect, it } from 'vitest';
import { OrbitalConstructionEngine } from '../src/sim/engine';
import { DrakkenStrainId, SystemBodyId } from '../src/sim/forceComposition';

const EXPECTED_STRAIN_IDS: DrakkenStrainId[] = [
  '005_tremorhound',
  '007_quarrymind',
  '032_lyriboris',
  '033_helionth',
  '012_vortenbray',
  '003_fault_tongue',
  '009_cloudmaw',
  '031_nullthorn',
  '008_aerokarst',
  '001_magma_pleuron',
  '010_atmantid',
  '024_currenthalo',
  '043_harborhex',
  '044_gorevault',
  '029_ringthroat',
];

describe('Drakken Force Composition Simulation', () => {
  it('contains the exact 15 specified strains and marks 043 HARBORHEX provisional', () => {
    const engine = new OrbitalConstructionEngine('standard', 303);
    const ids = engine.campaign.units.map((u) => u.id);
    expect(ids).toHaveLength(15);
    expect(new Set(ids)).toEqual(new Set(EXPECTED_STRAIN_IDS));

    const harbor = engine.campaign.units.find((u) => u.id === '043_harborhex')!;
    expect(harbor.catalogStatus).toBe('provisional');

    const others = engine.campaign.units.filter((u) => u.id !== '043_harborhex');
    expect(others.every((u) => u.catalogStatus === 'canon')).toBe(true);
    expect(engine.campaign.archivalNotes.unapprovedAlternative).toContain('086 GALE-LORD');
  });

  it('physically approaches Group 1 scouts from deep space without instant entry', () => {
    const engine = new OrbitalConstructionEngine('standard', 303);
    const group1 = engine.campaign.units.filter((u) => u.arrivalGroup === 1);

    for (const u of group1) {
      const dist = Math.hypot(u.position.x, u.position.y, u.position.z);
      expect(dist).toBeGreaterThanOrEqual(180);
      expect(u.approachProgress).toBe(0);
    }

    engine.step(2.0);
    for (const u of group1) {
      expect(u.activityState).toBe('approaching_deep_space');
      expect(u.approachProgress).toBeGreaterThan(0);
      expect(u.approachProgress).toBeLessThan(1);
    }

    engine.step(9.0);
    for (const u of group1) {
      expect(u.approachProgress).toBe(1);
      expect(u.activityState).toBe('active');
    }
  });

  it('keeps 031 NULLTHORN mobile across planetary engagements and only gives Prime a Blood Ring', () => {
    const engine = new OrbitalConstructionEngine('standard', 303);
    engine.step(24.0);

    const nullthornStart = engine.campaign.units.find((u) => u.id === '031_nullthorn')!;
    const posA = { ...nullthornStart.position };
    const seenTargets = new Set<SystemBodyId>([nullthornStart.targetBodyId]);
    let maxMovedDist = 0;

    for (let i = 0; i < 6; i++) {
      engine.step(7.0);
      const nt = engine.campaign.units.find((u) => u.id === '031_nullthorn')!;
      seenTargets.add(nt.targetBodyId);
      const d = Math.hypot(nt.position.x - posA.x, nt.position.y - posA.y, nt.position.z - posA.z);
      if (d > maxMovedDist) maxMovedDist = d;
    }

    const nullthornEnd = engine.campaign.units.find((u) => u.id === '031_nullthorn')!;
    expect(maxMovedDist).toBeGreaterThan(20);
    expect(seenTargets.size).toBeGreaterThanOrEqual(2);
    expect(nullthornEnd.wreckageArmorCount).toBeGreaterThan(0);

    const ringBodies = Object.values(engine.campaign.bodies).filter((b) => b.hasBloodRing);
    expect(ringBodies).toHaveLength(1);
    expect(ringBodies[0].id).toBe('fallenstar_prime');
  });

  it('runs concurrent multi-body Group 4 dependencies: Aerokarst -> Atmantid & Gorevault ~99.5% harvest', () => {
    const engine = new OrbitalConstructionEngine('standard', 303);
    for (let i = 0; i < 180; i++) {
      engine.step(0.5);
    }

    const camp = engine.campaign;
    expect(camp.bodies.donor_gas_giant.atmosphericMassRatio).toBeLessThan(0.85);
    expect(camp.bodies.surviving_gas_giant.atmosphericMassRatio).toBeGreaterThanOrEqual(0.92);
    expect(camp.gasTransfer.cumulativeTransferred).toBeGreaterThan(0.1);
    expect(camp.bodies.fallenstar_prime.atmosphereConverted).toBeGreaterThan(0.2);
    expect(camp.bodies.fallenstar_prime.biosphereHarvestedRatio).toBeGreaterThan(0.5);
    expect(camp.bodies.fallenstar_prime.biosphereHarvestedRatio).toBeLessThanOrEqual(0.995);

    const activeBodies = new Set(
      camp.units
        .filter((u) => u.activityState === 'active' || u.activityState === 'transferring' || u.activityState === 'transiting')
        .map((u) => u.targetBodyId),
    );
    expect(activeBodies.size).toBeGreaterThanOrEqual(2);
  });

  it('preserves full campaign state across deterministic snapshot and restore', () => {
    const engine = new OrbitalConstructionEngine('standard', 303);
    engine.step(30.0);
    const snap = engine.createSnapshot();
    const expectedGas = snap.campaign.gasTransfer.cumulativeTransferred;
    const expectedPos = { ...snap.campaign.units[7].position };

    engine.step(20.0);
    engine.applySnapshot(snap);

    expect(engine.campaign.gasTransfer.cumulativeTransferred).toBe(expectedGas);
    expect(engine.campaign.units[7].position).toEqual(expectedPos);
  });
});
