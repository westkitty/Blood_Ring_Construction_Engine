import * as THREE from 'three';

interface ActiveParticle {
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  life: number;
}

/**
 * Multi-space causal VFX controller for Worldbuilder entities.
 * Keeps creature-local plumes attached to the entity, while world-space
 * particles evolve independently without double-scaling.
 */
export class WorldbuilderCausalEffect {
  public readonly worldGroup = new THREE.Group();
  private points: THREE.Points;
  private positions: Float32Array;
  private particles: ActiveParticle[];
  private ringMesh: THREE.Mesh;

  constructor(colorHex = '#38bdf8', count = 72) {
    this.positions = new Float32Array(count * 3);
    this.particles = Array.from({ length: count }, () => ({
      pos: new THREE.Vector3(0, -9999, 0),
      vel: new THREE.Vector3(),
      life: 0,
    }));

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.positions, 3));
    const mat = new THREE.PointsMaterial({
      color: new THREE.Color(colorHex),
      size: 0.35,
      transparent: true,
      opacity: 0.8,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.points = new THREE.Points(geo, mat);
    this.points.frustumCulled = false;

    this.ringMesh = new THREE.Mesh(
      new THREE.RingGeometry(1.1, 1.45, 24),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(colorHex),
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.38,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
    this.ringMesh.rotation.x = -Math.PI / 2;

    this.worldGroup.add(this.points, this.ringMesh);
  }

  public update(
    dt: number,
    time: number,
    originWorld: THREE.Vector3,
    enabled: boolean,
    intensity: number,
    reach: number,
    colorHex?: string,
  ): void {
    this.worldGroup.visible = enabled;
    if (!enabled) return;

    if (colorHex) {
      (this.points.material as THREE.PointsMaterial).color.set(colorHex);
      (this.ringMesh.material as THREE.MeshBasicMaterial).color.set(colorHex);
    }

    this.ringMesh.position.copy(originWorld);
    this.ringMesh.scale.setScalar((1 + Math.sin(time * 3.0) * 0.18) * reach);
    (this.ringMesh.material as THREE.MeshBasicMaterial).opacity = Math.min(0.7, 0.25 * intensity);

    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        if (Math.random() < 0.22 * intensity) {
          p.pos.copy(originWorld);
          p.vel.set(
            (Math.random() - 0.5) * 2.2 * reach,
            (Math.random() - 0.3) * 2.2 * reach,
            (Math.random() - 0.5) * 2.2 * reach,
          );
          p.life = 0.8 + Math.random() * 1.1;
        } else {
          p.pos.set(0, -9999, 0);
        }
      } else {
        p.pos.addScaledVector(p.vel, dt);
      }
      this.positions[i * 3] = p.pos.x;
      this.positions[i * 3 + 1] = p.pos.y;
      this.positions[i * 3 + 2] = p.pos.z;
    }
    (this.points.geometry.getAttribute('position') as THREE.BufferAttribute).needsUpdate = true;
  }

  public dispose(): void {
    this.points.geometry.dispose();
    (this.points.material as THREE.Material).dispose();
    this.ringMesh.geometry.dispose();
    (this.ringMesh.material as THREE.Material).dispose();
  }
}
