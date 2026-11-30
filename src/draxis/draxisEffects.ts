import * as THREE from 'three';
import type { DraxisEffectProfile, DraxisModelEntry, DraxisScalePolicy, DraxisSemanticAnimation } from './draxisRegistry';

interface DetachedParticle {
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
}

/**
 * Multi-phase, strain-specific VFX system enforcing explicit coordinate-space
 * separation:
 *   1) creature-local (attached to named sockets, follows creature)
 *   2) world-space (detached drifting plumes/debris, never double-scaled)
 *   3) orbital-space (extrusion arcs / orbital ring material)
 * Environment-local persistent scars & terrain changes are handled by DraxisEnvironmentSystem.
 */
export class DraxisEffectController {
  public readonly creatureLocalGroup = new THREE.Group();
  public readonly worldSpaceGroup = new THREE.Group();
  public readonly orbitalSpaceGroup = new THREE.Group();

  private particles: DetachedParticle[] = [];
  private particlePoints: THREE.Points | null = null;
  private particlePositions: Float32Array | null = null;
  private socketBeam: THREE.Mesh | null = null;
  private pulseRing: THREE.Mesh | null = null;
  private haloGroup = new THREE.Group();

  private entry: DraxisModelEntry | null = null;
  private enabled = true;
  private intensity = 1.0;
  private reach = 1.0;
  private scalePolicy: DraxisScalePolicy = 'inherit';

  constructor() {
    this.creatureLocalGroup.name = 'DRAXIS_VFX_CREATURE_LOCAL';
    this.worldSpaceGroup.name = 'DRAXIS_VFX_WORLD_SPACE';
    this.orbitalSpaceGroup.name = 'DRAXIS_VFX_ORBITAL_SPACE';
    this.creatureLocalGroup.add(this.haloGroup);
  }

  public configure(entry: DraxisModelEntry): void {
    this.clearEffects();
    this.entry = entry;
    const profile: DraxisEffectProfile = entry.effectProfile;
    const primary = new THREE.Color(profile.primaryColor);
    const secondary = new THREE.Color(profile.secondaryColor);

    // 1. Creature-local operational conduit / emission ring
    const ringGeo = new THREE.RingGeometry(0.45, 0.72, 28);
    const ringMat = new THREE.MeshBasicMaterial({
      color: primary,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.pulseRing = new THREE.Mesh(ringGeo, ringMat);
    this.pulseRing.rotation.x = -Math.PI / 2;
    this.haloGroup.add(this.pulseRing);

    // 2. Socket emission beam (oriented along primary discharge/extrusion/contact socket)
    const beamGeo = new THREE.CylinderGeometry(0.08, 0.28, 3.6, 10, 1, true);
    beamGeo.translate(0, 1.8, 0);
    const beamMat = new THREE.MeshBasicMaterial({
      color: primary,
      transparent: true,
      opacity: 0.45,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.socketBeam = new THREE.Mesh(beamGeo, beamMat);
    this.creatureLocalGroup.add(this.socketBeam);

    // 3. World-space pooled particle system (detached debris, spores, vapor, seismic dust)
    const count = Math.min(220, Math.max(40, profile.particleBudget));
    this.particlePositions = new Float32Array(count * 3);
    this.particles = Array.from({ length: count }, () => ({
      pos: new THREE.Vector3(0, -9999, 0),
      vel: new THREE.Vector3(),
      life: 0,
      maxLife: 1,
    }));

    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(this.particlePositions, 3));
    const pMat = new THREE.PointsMaterial({
      color: profile.kind === 'seismic_fracture' || profile.kind === 'biomass_crucible' ? secondary : primary,
      size: 0.24,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.particlePoints = new THREE.Points(pGeo, pMat);
    this.particlePoints.frustumCulled = false;
    this.worldSpaceGroup.add(this.particlePoints);
  }

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    this.creatureLocalGroup.visible = enabled;
    this.worldSpaceGroup.visible = enabled;
    this.orbitalSpaceGroup.visible = enabled;
  }

  public setParams(intensity: number, reach: number, policy?: DraxisScalePolicy): void {
    this.intensity = Math.max(0, Math.min(3, intensity));
    this.reach = Math.max(0.2, Math.min(5, reach));
    if (policy) this.scalePolicy = policy;
  }

  public update(
    dt: number,
    time: number,
    semantic: DraxisSemanticAnimation,
    creatureRoot: THREE.Object3D,
    creatureScale: number,
  ): void {
    if (!this.enabled || !this.entry) return;

    const isActive = semantic === 'action';
    const isPrep = semantic === 'prepare' || semantic === 'recovery';
    const isTransit = semantic === 'transit' || semantic === 'approach' || semantic === 'disengage';
    const power = isActive ? 1.0 : isPrep ? 0.55 : isTransit ? 0.35 : 0.12;
    const effectivePower = power * this.intensity;

    // Locate primary socket in world space
    const socketEntry =
      this.entry.sockets.extrusion ||
      this.entry.sockets.discharge ||
      this.entry.sockets.contact ||
      this.entry.sockets.harmonic ||
      Object.values(this.entry.sockets)[0];

    const worldPos = new THREE.Vector3();
    creatureRoot.getWorldPosition(worldPos);
    const socketLocal = socketEntry ? new THREE.Vector3(...socketEntry.position) : new THREE.Vector3(0, 0, 0);
    const socketWorld = socketLocal.clone().multiplyScalar(creatureScale).add(worldPos);

    // Position creature-local group at creature root WITHOUT double-scaling
    this.creatureLocalGroup.position.copy(worldPos);
    const policyScale =
      this.scalePolicy === 'fixed-world' ? 1.0 : this.scalePolicy === 'env-relative' ? Math.max(0.5, this.reach) : creatureScale;
    this.creatureLocalGroup.scale.setScalar(policyScale);

    if (this.pulseRing) {
      const pulse = 1 + Math.sin(time * (isActive ? 5.5 : 2.0)) * 0.22;
      this.pulseRing.scale.setScalar(pulse * this.reach);
      (this.pulseRing.material as THREE.MeshBasicMaterial).opacity = Math.min(0.85, 0.15 + effectivePower * 0.65);
    }

    if (this.socketBeam) {
      this.socketBeam.visible = isActive || isPrep;
      this.socketBeam.position.copy(socketLocal);
      const dir = socketEntry ? new THREE.Vector3(...socketEntry.direction).normalize() : new THREE.Vector3(0, 1, 0);
      this.socketBeam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
      this.socketBeam.scale.set(0.6 + effectivePower * 0.5, this.reach * (isActive ? 1.0 : 0.55), 0.6 + effectivePower * 0.5);
      (this.socketBeam.material as THREE.MeshBasicMaterial).opacity = Math.min(0.75, effectivePower * 0.55);
    }

    // Update world-space detached particles
    if (this.particlePositions && this.particlePoints) {
      const mat = this.particlePoints.material as THREE.PointsMaterial;
      mat.size = (this.scalePolicy === 'fixed-world' ? 0.22 : 0.22 * Math.min(6, Math.max(0.25, creatureScale))) * (0.7 + effectivePower * 0.5);
      mat.opacity = Math.min(0.95, 0.2 + effectivePower * 0.75);

      const spawnRate = isActive ? 0.38 : isPrep ? 0.16 : isTransit ? 0.08 : 0.02;
      for (let i = 0; i < this.particles.length; i++) {
        const p = this.particles[i];
        p.life -= dt;
        if (p.life <= 0) {
          if (Math.random() < spawnRate * Math.min(2, this.intensity)) {
            p.pos.copy(socketWorld);
            const spread = 0.9 * Math.max(0.4, creatureScale * 0.35);
            const dirVec = socketEntry ? new THREE.Vector3(...socketEntry.direction) : new THREE.Vector3(0, 1, 0);
            p.vel
              .copy(dirVec)
              .multiplyScalar((1.6 + Math.random() * 2.2) * this.reach)
              .add(
                new THREE.Vector3(
                  (Math.random() - 0.5) * spread,
                  (Math.random() - 0.5) * spread,
                  (Math.random() - 0.5) * spread,
                ),
              );
            p.maxLife = 1.0 + Math.random() * 1.4;
            p.life = p.maxLife;
          } else {
            p.pos.set(0, -9999, 0);
          }
        } else {
          p.pos.addScaledVector(p.vel, dt);
          if (this.entry.effectProfile.kind === 'barometric_vortex' || this.entry.effectProfile.kind === 'orbital_extrusion') {
            // Swirl in world-space around creature axis
            const dx = p.pos.x - worldPos.x;
            const dz = p.pos.z - worldPos.z;
            p.pos.x = worldPos.x + dx * Math.cos(dt * 1.4) - dz * Math.sin(dt * 1.4);
            p.pos.z = worldPos.z + dx * Math.sin(dt * 1.4) + dz * Math.cos(dt * 1.4);
          }
        }
        this.particlePositions[i * 3] = p.pos.x;
        this.particlePositions[i * 3 + 1] = p.pos.y;
        this.particlePositions[i * 3 + 2] = p.pos.z;
      }
      const attr = this.particlePoints.geometry.getAttribute('position') as THREE.BufferAttribute;
      attr.needsUpdate = true;
    }
  }

  public clearEffects(): void {
    if (this.pulseRing) {
      this.pulseRing.geometry.dispose();
      (this.pulseRing.material as THREE.Material).dispose();
      this.haloGroup.remove(this.pulseRing);
      this.pulseRing = null;
    }
    if (this.socketBeam) {
      this.socketBeam.geometry.dispose();
      (this.socketBeam.material as THREE.Material).dispose();
      this.creatureLocalGroup.remove(this.socketBeam);
      this.socketBeam = null;
    }
    if (this.particlePoints) {
      this.particlePoints.geometry.dispose();
      (this.particlePoints.material as THREE.Material).dispose();
      this.worldSpaceGroup.remove(this.particlePoints);
      this.particlePoints = null;
      this.particlePositions = null;
    }
    this.particles = [];
  }
}
