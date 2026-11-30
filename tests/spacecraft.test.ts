import { describe, expect, it } from 'vitest';
import { OrbitalConstructionEngine } from '../src/sim/engine';

describe('Starsilk Spacecraft & Orbital Infrastructure Simulation', () => {
  it('contains 2 civilian, 2 Administration military, and 2 orbital platform assets', () => {
    const engine = new OrbitalConstructionEngine('standard', 303);
    const fleet = engine.campaign.fleet;
    expect(fleet).toHaveLength(6);

    expect(fleet.filter((f) => f.category === 'civilian')).toHaveLength(2);
    expect(fleet.filter((f) => f.category === 'administration_military')).toHaveLength(2);
    expect(fleet.filter((f) => f.category === 'orbital_platform')).toHaveLength(2);
    expect(fleet.every((f) => f.catalogStatus === 'provisional')).toBe(true);
  });

  it('transitions fleet states deterministically in response to orbitalDefenseIntegrity and biosphereHarvestedRatio', () => {
    const engine = new OrbitalConstructionEngine('standard', 303);
    expect(engine.campaign.fleet.every((f) => f.status === 'operational')).toBe(true);

    // Advance past Group 2/3 & orbital defense degradation
    for (let i = 0; i < 240; i++) {
      engine.step(0.5);
    }

    const civs = engine.campaign.fleet.filter((f) => f.category === 'civilian');
    const admins = engine.campaign.fleet.filter((f) => f.category === 'administration_military');
    const plats = engine.campaign.fleet.filter((f) => f.category === 'orbital_platform');

    expect(civs.some((c) => c.status === 'evacuating' || c.status === 'abandoned')).toBe(true);
    expect(admins.some((a) => a.status !== 'operational')).toBe(true);
    expect(plats.some((p) => p.status !== 'operational')).toBe(true);
  });

  it('preserves spacecraft fleet state across snapshot and restore', () => {
    const engine = new OrbitalConstructionEngine('standard', 303);
    engine.step(40.0);
    const snap = engine.createSnapshot();
    const savedPos = { ...snap.campaign.fleet[0].position };

    engine.step(30.0);
    engine.applySnapshot(snap);

    expect(engine.campaign.fleet[0].position).toEqual(savedPos);
  });
});
