/**
 * Pure deterministic simulation of Starsilk Civilian, Administration Military,
 * and Orbital Platform vessels operating in the Fallenstar system.
 * Strictly independent of Three.js and DOM APIs.
 */

import type { SystemBodyId, SystemBodyState, Vec3 } from './forceComposition';

export type SpacecraftCategory =
  | 'civilian'
  | 'administration_military'
  | 'orbital_platform';

export type SpacecraftAssetId =
  | 'civ_evac_liner'
  | 'civ_bulk_freighter'
  | 'adm_aegis_frigate'
  | 'adm_bastion_cruiser'
  | 'orb_defense_bastion'
  | 'orb_transit_relay';

export type SpacecraftStatus =
  | 'operational'
  | 'evacuating'
  | 'intercepting'
  | 'damaged'
  | 'abandoned'
  | 'debris';

export interface SpacecraftUnitState {
  id: string;
  assetId: SpacecraftAssetId;
  name: string;
  category: SpacecraftCategory;
  catalogStatus: 'provisional';
  status: SpacecraftStatus;
  hostBodyId: SystemBodyId;
  orbitRadius: number;
  orbitSpeed: number;
  orbitAngle: number;
  yOffset: number;
  position: Vec3;
  heading: Vec3;
  integrity: number; // 1.0 -> 0.0
}

export function createInitialSpacecraftState(
  bodies: Record<SystemBodyId, SystemBodyState>,
): SpacecraftUnitState[] {
  const specs: Omit<SpacecraftUnitState, 'position' | 'heading'>[] = [
    // 2 Civilian spacecraft (Provisional designations)
    {
      id: 'ship_civ_liner_01',
      assetId: 'civ_evac_liner',
      name: 'Starliner Meridian (Provisional)',
      category: 'civilian',
      catalogStatus: 'provisional',
      status: 'operational',
      hostBodyId: 'fallenstar_prime',
      orbitRadius: 15.2,
      orbitSpeed: 0.22,
      orbitAngle: 0.9,
      yOffset: 2.8,
      integrity: 1.0,
    },
    {
      id: 'ship_civ_freighter_01',
      assetId: 'civ_bulk_freighter',
      name: 'Bulk Freighter Cinder-IV (Provisional)',
      category: 'civilian',
      catalogStatus: 'provisional',
      status: 'operational',
      hostBodyId: 'inner_rocky_world',
      orbitRadius: 11.4,
      orbitSpeed: 0.16,
      orbitAngle: 2.6,
      yOffset: -1.6,
      integrity: 1.0,
    },
    // 2 Administration Military spacecraft (Provisional designations)
    {
      id: 'ship_adm_frigate_01',
      assetId: 'adm_aegis_frigate',
      name: 'Admin Picket Frigate (Provisional)',
      category: 'administration_military',
      catalogStatus: 'provisional',
      status: 'operational',
      hostBodyId: 'fallenstar_prime',
      orbitRadius: 21.5,
      orbitSpeed: -0.28,
      orbitAngle: 3.4,
      yOffset: -3.2,
      integrity: 1.0,
    },
    {
      id: 'ship_adm_cruiser_01',
      assetId: 'adm_bastion_cruiser',
      name: 'Admin Bastion Cruiser (Provisional)',
      category: 'administration_military',
      catalogStatus: 'provisional',
      status: 'operational',
      hostBodyId: 'fallenstar_prime',
      orbitRadius: 24.5,
      orbitSpeed: 0.19,
      orbitAngle: 5.1,
      yOffset: 4.5,
      integrity: 1.0,
    },
    // 2 Orbital Platforms (Provisional designations)
    {
      id: 'plat_orb_defense_01',
      assetId: 'orb_defense_bastion',
      name: 'Prime Orbital Defense Bastion (Provisional)',
      category: 'orbital_platform',
      catalogStatus: 'provisional',
      status: 'operational',
      hostBodyId: 'fallenstar_prime',
      orbitRadius: 22.8,
      orbitSpeed: 0.08,
      orbitAngle: 1.8,
      yOffset: 5.2,
      integrity: 1.0,
    },
    {
      id: 'plat_orb_relay_01',
      assetId: 'orb_transit_relay',
      name: 'High-Orbit Transit & Comms Relay (Provisional)',
      category: 'orbital_platform',
      catalogStatus: 'provisional',
      status: 'operational',
      hostBodyId: 'fallenstar_prime',
      orbitRadius: 29.0,
      orbitSpeed: -0.06,
      orbitAngle: 4.2,
      yOffset: -4.0,
      integrity: 1.0,
    },
  ];

  return specs.map((s) => {
    const host = bodies[s.hostBodyId];
    const px = host.position.x + Math.cos(s.orbitAngle) * s.orbitRadius;
    const py = host.position.y + s.yOffset;
    const pz = host.position.z + Math.sin(s.orbitAngle) * s.orbitRadius;
    const dirSign = s.orbitSpeed >= 0 ? 1 : -1;
    return {
      ...s,
      position: { x: px, y: py, z: pz },
      heading: {
        x: -Math.sin(s.orbitAngle) * dirSign,
        y: 0,
        z: Math.cos(s.orbitAngle) * dirSign,
      },
    };
  });
}

export function stepSpacecraftState(
  fleet: SpacecraftUnitState[],
  bodies: Record<SystemBodyId, SystemBodyState>,
  activeGroup: 1 | 2 | 3 | 4,
  dt: number,
  timeElapsed: number,
): void {
  if (dt <= 0) return;

  const prime = bodies.fallenstar_prime;

  for (const unit of fleet) {
    const host = bodies[unit.hostBodyId];
    const defIntegrity = host.orbitalDefenseIntegrity;

    if (unit.category === 'civilian') {
      if (prime.biosphereHarvestedRatio > 0.35 || activeGroup >= 3) {
        unit.status = prime.biosphereHarvestedRatio > 0.88 ? 'abandoned' : 'evacuating';
        if (unit.status === 'evacuating') {
          unit.orbitRadius = Math.min(85, unit.orbitRadius + 1.4 * dt);
        }
      } else {
        unit.status = 'operational';
      }
      unit.integrity = Math.max(0.25, 1.0 - prime.biosphereHarvestedRatio * 0.65);
    } else if (unit.category === 'administration_military') {
      unit.integrity = Math.max(0.05, defIntegrity);
      if (defIntegrity <= 0.14) {
        unit.status = 'debris';
      } else if (defIntegrity <= 0.45) {
        unit.status = 'damaged';
      } else if (activeGroup >= 2 || timeElapsed > 16) {
        unit.status = 'intercepting';
      } else {
        unit.status = 'operational';
      }
    } else {
      // Orbital platforms
      unit.integrity = Math.max(0.08, defIntegrity);
      if (defIntegrity <= 0.16) {
        unit.status = 'abandoned';
      } else if (defIntegrity <= 0.5) {
        unit.status = 'damaged';
      } else {
        unit.status = 'operational';
      }
    }

    const speedFactor =
      unit.status === 'debris' ? 0.18 : unit.status === 'abandoned' ? 0.25 : 1.0;
    unit.orbitAngle = (unit.orbitAngle + unit.orbitSpeed * speedFactor * dt) % (Math.PI * 2);

    unit.position = {
      x: host.position.x + Math.cos(unit.orbitAngle) * unit.orbitRadius,
      y: host.position.y + unit.yOffset + Math.sin(timeElapsed * 0.6 + unit.orbitAngle) * 0.35,
      z: host.position.z + Math.sin(unit.orbitAngle) * unit.orbitRadius,
    };

    const dirSign = unit.orbitSpeed >= 0 ? 1 : -1;
    unit.heading = {
      x: -Math.sin(unit.orbitAngle) * dirSign,
      y: 0,
      z: Math.cos(unit.orbitAngle) * dirSign,
    };
  }
}
