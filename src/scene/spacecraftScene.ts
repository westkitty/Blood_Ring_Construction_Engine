import * as THREE from 'three';
import { DrakkenCampaignState } from '../sim/forceComposition';
import { createSpacecraftMesh, SpacecraftVisualHandle } from './spacecraftMeshes';

export class SpacecraftScene {
  public readonly group = new THREE.Group();
  private readonly handles = new Map<string, SpacecraftVisualHandle>();
  private readonly raycastTargets: THREE.Object3D[] = [];
  private readonly counterFireBeam: THREE.Line;
  private readonly beamPositions = new Float32Array(6);

  constructor() {
    const beamGeo = new THREE.BufferGeometry();
    beamGeo.setAttribute('position', new THREE.BufferAttribute(this.beamPositions, 3));
    const beamMat = new THREE.LineBasicMaterial({
      color: 0x60c0ff,
      transparent: true,
      opacity: 0.75,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.counterFireBeam = new THREE.Line(beamGeo, beamMat);
    this.counterFireBeam.visible = false;
    this.group.add(this.counterFireBeam);
  }

  public getRaycastTargets(): THREE.Object3D[] {
    return this.raycastTargets;
  }

  public update(campaign: DrakkenCampaignState, simTime: number): void {
    const lookTarget = new THREE.Vector3();
    let firingUnitPos: THREE.Vector3 | null = null;

    for (const unit of campaign.fleet) {
      let handle = this.handles.get(unit.id);
      if (!handle) {
        handle = createSpacecraftMesh(unit.id, unit.assetId);
        this.handles.set(unit.id, handle);
        this.group.add(handle.group);
        this.raycastTargets.push(handle.hitMesh);
      }

      handle.group.position.set(unit.position.x, unit.position.y, unit.position.z);
      if (unit.status !== 'debris') {
        lookTarget.set(
          unit.position.x + unit.heading.x,
          unit.position.y + unit.heading.y,
          unit.position.z + unit.heading.z,
        );
        handle.group.lookAt(lookTarget);
      }
      handle.update(unit, simTime);

      if (unit.status === 'intercepting' && !firingUnitPos) {
        firingUnitPos = handle.group.position;
      }
    }

    // Administration defensive counter-fire pulse against nearest active Drakken
    const activeDrakken = campaign.units.find(
      (u) => u.id !== '029_ringthroat' && (u.activityState === 'active' || u.activityState === 'transiting'),
    );
    if (firingUnitPos && activeDrakken && Math.sin(simTime * 5.2) > 0.65) {
      this.beamPositions[0] = firingUnitPos.x;
      this.beamPositions[1] = firingUnitPos.y;
      this.beamPositions[2] = firingUnitPos.z;
      this.beamPositions[3] = activeDrakken.position.x;
      this.beamPositions[4] = activeDrakken.position.y;
      this.beamPositions[5] = activeDrakken.position.z;
      (this.counterFireBeam.geometry.getAttribute('position') as THREE.BufferAttribute).needsUpdate = true;
      this.counterFireBeam.visible = true;
    } else {
      this.counterFireBeam.visible = false;
    }
  }

  public dispose(): void {
    this.handles.forEach((h) => h.dispose());
    this.handles.clear();
    this.counterFireBeam.geometry.dispose();
    (this.counterFireBeam.material as THREE.Material).dispose();
  }
}
