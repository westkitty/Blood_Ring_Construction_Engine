import * as THREE from 'three';
import { SpacecraftAssetId, SpacecraftUnitState } from '../sim/spacecraft';

export interface SpacecraftVisualHandle {
  unitId: string;
  assetId: SpacecraftAssetId;
  group: THREE.Group;
  hitMesh: THREE.Object3D;
  update(unit: SpacecraftUnitState, simTime: number): void;
  dispose(): void;
}

function makeShipMat(
  color: number,
  opts?: {
    emissive?: number;
    emissiveIntensity?: number;
    roughness?: number;
    metalness?: number;
  },
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    emissive: opts?.emissive ?? 0x000000,
    emissiveIntensity: opts?.emissiveIntensity ?? 0,
    roughness: opts?.roughness ?? 0.48,
    metalness: opts?.metalness ?? 0.65,
    envMapIntensity: 0.14,
  });
}

function tagShip(obj: THREE.Object3D, unitId: string, assetId: SpacecraftAssetId): THREE.Object3D {
  obj.userData = { kind: 'spacecraft', unitId, assetId };
  return obj;
}

function buildCivilianEvacLiner(unitId: string): SpacecraftVisualHandle {
  const group = new THREE.Group();
  const hull = makeShipMat(0xc8cfd8, { roughness: 0.42, metalness: 0.52 });
  const trim = makeShipMat(0x52657a, { roughness: 0.55, metalness: 0.72 });
  const cabinGlow = makeShipMat(0xffd28a, { emissive: 0xffb84d, emissiveIntensity: 1.3, roughness: 0.3 });
  const thruster = makeShipMat(0x66ccff, { emissive: 0x38aaff, emissiveIntensity: 1.6 });

  const spine = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 2.4, 10), hull);
  spine.rotation.x = Math.PI / 2;
  group.add(spine);

  // Two inhabited centrifuge/habitat rings
  const habRingA = new THREE.Mesh(new THREE.TorusGeometry(0.65, 0.1, 8, 24), hull);
  habRingA.position.z = 0.45;
  const habRingB = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.09, 8, 24), cabinGlow);
  habRingB.position.z = -0.35;
  group.add(habRingA, habRingB);

  // Heat radiators
  for (const side of [-1, 1]) {
    const rad = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.04, 0.55), trim);
    rad.position.set(side * 0.68, 0, -0.85);
    group.add(rad);
  }

  const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.26, 0.3, 10), thruster);
  nozzle.rotation.x = Math.PI / 2;
  nozzle.position.z = -1.35;
  group.add(nozzle);

  return {
    unitId,
    assetId: 'civ_evac_liner',
    group,
    hitMesh: tagShip(spine, unitId, 'civ_evac_liner'),
    update(unit, simTime) {
      habRingA.rotation.z = simTime * (unit.status === 'abandoned' ? 0.08 : 0.65);
      thruster.emissiveIntensity = unit.status === 'evacuating' ? 2.2 : unit.status === 'abandoned' ? 0.1 : 1.1;
    },
    dispose() {
      group.traverse((o) => {
        if (o instanceof THREE.Mesh) o.geometry.dispose();
      });
      hull.dispose();
      trim.dispose();
      cabinGlow.dispose();
      thruster.dispose();
    },
  };
}

function buildCivilianBulkFreighter(unitId: string): SpacecraftVisualHandle {
  const group = new THREE.Group();
  const frame = makeShipMat(0x7c8288, { roughness: 0.65, metalness: 0.72 });
  const podMat = makeShipMat(0xa8643c, { roughness: 0.58, metalness: 0.35 });
  const beacon = makeShipMat(0xffaa44, { emissive: 0xff8811, emissiveIntensity: 1.2 });

  const truss = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.28, 2.8), frame);
  group.add(truss);

  for (let i = 0; i < 3; i++) {
    for (const side of [-1, 1]) {
      const pod = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.42, 0.62), podMat);
      pod.position.set(side * 0.42, 0, 0.75 - i * 0.72);
      group.add(pod);
    }
  }
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.38, 0.48), frame);
  bridge.position.set(0, 0.28, 1.3);
  const nav = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), beacon);
  nav.position.set(0, 0.52, 1.3);
  group.add(bridge, nav);

  return {
    unitId,
    assetId: 'civ_bulk_freighter',
    group,
    hitMesh: tagShip(truss, unitId, 'civ_bulk_freighter'),
    update(unit, simTime) {
      beacon.emissiveIntensity = unit.status === 'abandoned' ? 0.15 : 0.8 + Math.sin(simTime * 4) * 0.5;
    },
    dispose() {
      group.traverse((o) => {
        if (o instanceof THREE.Mesh) o.geometry.dispose();
      });
      frame.dispose();
      podMat.dispose();
      beacon.dispose();
    },
  };
}

function buildAdminFrigate(unitId: string): SpacecraftVisualHandle {
  const group = new THREE.Group();
  const armor = makeShipMat(0x3a4658, { roughness: 0.38, metalness: 0.82 });
  const accent = makeShipMat(0x6cb8ff, { emissive: 0x3b96ff, emissiveIntensity: 1.5 });

  const hull = new THREE.Mesh(new THREE.ConeGeometry(0.55, 2.5, 4), armor);
  hull.rotation.x = Math.PI / 2;
  hull.scale.set(1.25, 0.55, 1.0);
  group.add(hull);

  for (const side of [-1, 1]) {
    const lance = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, 1.65), armor);
    lance.position.set(side * 0.58, 0, 0.35);
    const coil = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, 1.2), accent);
    coil.position.set(side * 0.58, 0.08, 0.45);
    group.add(lance, coil);
  }

  return {
    unitId,
    assetId: 'adm_aegis_frigate',
    group,
    hitMesh: tagShip(hull, unitId, 'adm_aegis_frigate'),
    update(unit, simTime) {
      if (unit.status === 'debris') {
        group.rotation.z += 0.02;
        group.rotation.x += 0.01;
        accent.emissiveIntensity = 0.08;
      } else {
        accent.emissiveIntensity = unit.status === 'intercepting' ? 1.8 + Math.sin(simTime * 9) * 0.5 : 1.0;
      }
    },
    dispose() {
      group.traverse((o) => {
        if (o instanceof THREE.Mesh) o.geometry.dispose();
      });
      armor.dispose();
      accent.dispose();
    },
  };
}

function buildAdminCruiser(unitId: string): SpacecraftVisualHandle {
  const group = new THREE.Group();
  const armor = makeShipMat(0x2d3748, { roughness: 0.36, metalness: 0.86 });
  const trim = makeShipMat(0x94a3b8, { roughness: 0.42, metalness: 0.78 });
  const core = makeShipMat(0x4cb4ff, { emissive: 0x268cff, emissiveIntensity: 1.6 });

  const mainBody = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.62, 3.4), armor);
  group.add(mainBody);
  const prow = new THREE.Mesh(new THREE.ConeGeometry(0.68, 1.4, 4), trim);
  prow.rotation.x = Math.PI / 2;
  prow.position.z = 2.35;
  group.add(prow);

  for (const side of [-1, 1]) {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.14, 1.45), armor);
    wing.position.set(side * 0.95, 0, -0.35);
    const engine = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.9, 8), core);
    engine.rotation.x = Math.PI / 2;
    engine.position.set(side * 0.85, 0, -1.55);
    group.add(wing, engine);
  }

  return {
    unitId,
    assetId: 'adm_bastion_cruiser',
    group,
    hitMesh: tagShip(mainBody, unitId, 'adm_bastion_cruiser'),
    update(unit, simTime) {
      if (unit.status === 'debris') {
        group.rotation.z += 0.015;
        core.emissiveIntensity = 0.05;
      } else {
        core.emissiveIntensity = unit.status === 'intercepting' ? 2.1 + Math.sin(simTime * 7) * 0.4 : 1.2;
      }
    },
    dispose() {
      group.traverse((o) => {
        if (o instanceof THREE.Mesh) o.geometry.dispose();
      });
      armor.dispose();
      trim.dispose();
      core.dispose();
    },
  };
}

function buildOrbitalDefenseBastion(unitId: string): SpacecraftVisualHandle {
  const group = new THREE.Group();
  const steel = makeShipMat(0x475569, { roughness: 0.44, metalness: 0.82 });
  const shieldGlow = makeShipMat(0x52c8ff, { emissive: 0x268cff, emissiveIntensity: 1.4 });

  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.85, 0), steel);
  group.add(core);

  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.14, 6, 18), steel);
  ring.rotation.x = Math.PI / 2;
  group.add(ring);

  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.4, 0.24), shieldGlow);
    pylon.position.set(Math.cos(a) * 1.55, 0, Math.sin(a) * 1.55);
    group.add(pylon);
  }

  return {
    unitId,
    assetId: 'orb_defense_bastion',
    group,
    hitMesh: tagShip(core, unitId, 'orb_defense_bastion'),
    update(unit, simTime) {
      ring.rotation.z = simTime * (unit.status === 'abandoned' ? 0.05 : 0.42);
      shieldGlow.emissiveIntensity = unit.status === 'abandoned' ? 0.12 : unit.status === 'damaged' ? 0.55 : 1.4;
    },
    dispose() {
      group.traverse((o) => {
        if (o instanceof THREE.Mesh) o.geometry.dispose();
      });
      steel.dispose();
      shieldGlow.dispose();
    },
  };
}

function buildOrbitalTransitRelay(unitId: string): SpacecraftVisualHandle {
  const group = new THREE.Group();
  const alloy = makeShipMat(0x94a3b8, { roughness: 0.35, metalness: 0.85 });
  const beacon = makeShipMat(0xffd27a, { emissive: 0xffa638, emissiveIntensity: 1.4 });

  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 3.2, 8), alloy);
  group.add(mast);

  const ringA = new THREE.Mesh(new THREE.TorusGeometry(1.2, 0.08, 6, 24), alloy);
  ringA.rotation.x = Math.PI / 2;
  const ringB = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.06, 6, 20), beacon);
  ringB.rotation.y = Math.PI / 2;
  group.add(ringA, ringB);

  return {
    unitId,
    assetId: 'orb_transit_relay',
    group,
    hitMesh: tagShip(mast, unitId, 'orb_transit_relay'),
    update(unit, simTime) {
      ringA.rotation.z = simTime * (unit.status === 'abandoned' ? 0.04 : 0.5);
      ringB.rotation.x = -simTime * (unit.status === 'abandoned' ? 0.03 : 0.7);
      beacon.emissiveIntensity = unit.status === 'abandoned' ? 0.1 : 1.1 + Math.sin(simTime * 3) * 0.3;
    },
    dispose() {
      group.traverse((o) => {
        if (o instanceof THREE.Mesh) o.geometry.dispose();
      });
      alloy.dispose();
      beacon.dispose();
    },
  };
}

export function createSpacecraftMesh(
  unitId: string,
  assetId: SpacecraftAssetId,
): SpacecraftVisualHandle {
  switch (assetId) {
    case 'civ_evac_liner':
      return buildCivilianEvacLiner(unitId);
    case 'civ_bulk_freighter':
      return buildCivilianBulkFreighter(unitId);
    case 'adm_aegis_frigate':
      return buildAdminFrigate(unitId);
    case 'adm_bastion_cruiser':
      return buildAdminCruiser(unitId);
    case 'orb_defense_bastion':
      return buildOrbitalDefenseBastion(unitId);
    case 'orb_transit_relay':
      return buildOrbitalTransitRelay(unitId);
  }
}
