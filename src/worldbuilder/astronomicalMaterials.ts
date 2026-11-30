import * as THREE from 'three';
import type { CelestialBodyConfig, StarConfig } from './types';

export interface StarVisualRig {
  group: THREE.Group;
  photosphereMat: THREE.ShaderMaterial;
  coronaMat: THREE.ShaderMaterial;
  light: THREE.PointLight;
  update(time: number): void;
  dispose(): void;
}

export interface PlanetVisualRig {
  group: THREE.Group;
  surfaceMesh: THREE.Mesh;
  surfaceMat: THREE.ShaderMaterial;
  cloudMesh: THREE.Mesh | null;
  atmoMesh: THREE.Mesh | null;
  scarMesh: THREE.Mesh;
  update(dt: number, time: number, starPos: THREE.Vector3): void;
  applyConfig(cfg: CelestialBodyConfig): void;
  dispose(): void;
}

const STAR_VERT = `
  varying vec3 vNormal;
  varying vec3 vWorldPos;
  varying vec3 vObjPos;
  void main() {
    vObjPos = position;
    vNormal = normalize(normalMatrix * normal);
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const STAR_FRAG = `
  uniform float uTime;
  uniform vec3 uColor;
  uniform float uSpeed;
  varying vec3 vNormal;
  varying vec3 vWorldPos;
  varying vec3 vObjPos;

  float hash(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }
  float noise(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(hash(i+vec3(0,0,0)), hash(i+vec3(1,0,0)), f.x),
                   mix(hash(i+vec3(0,1,0)), hash(i+vec3(1,1,0)), f.x), f.y),
               mix(mix(hash(i+vec3(0,0,1)), hash(i+vec3(1,0,1)), f.x),
                   mix(hash(i+vec3(0,1,1)), hash(i+vec3(1,1,1)), f.x), f.y), f.z);
  }

  void main() {
    vec3 nPos = normalize(vObjPos) * 4.5;
    float t = uTime * uSpeed * 0.35;
    float g1 = noise(nPos + vec3(t, -t * 0.6, t * 0.3));
    float g2 = noise(nPos * 2.4 - vec3(t * 0.8, t * 0.4, 0.0));
    float gran = g1 * 0.65 + g2 * 0.35;
    float spot = smoothstep(0.24, 0.14, g2);

    vec3 viewDir = normalize(cameraPosition - vWorldPos);
    float limb = pow(max(0.05, dot(normalize(vNormal), viewDir)), 0.45);
    vec3 hot = uColor * (1.25 + gran * 0.65);
    vec3 col = mix(hot * 0.45, hot, limb) * (1.0 - spot * 0.55);
    gl_FragColor = vec4(col, 1.0);
  }
`;

export function createStarVisual(cfg: StarConfig): StarVisualRig {
  const group = new THREE.Group();
  group.name = `STAR_${cfg.id}`;
  group.position.set(...cfg.position);

  const color = new THREE.Color(cfg.colorHex);
  const photosphereMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: color },
      uSpeed: { value: cfg.granulationSpeed },
    },
    vertexShader: STAR_VERT,
    fragmentShader: STAR_FRAG,
  });

  const sphere = new THREE.Mesh(new THREE.SphereGeometry(cfg.radius, 48, 32), photosphereMat);
  group.add(sphere);

  const coronaMat = new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: color },
      uIntensity: { value: cfg.coronaIntensity },
    },
    vertexShader: `
      varying vec3 vNormal;
      varying vec3 vWorldPos;
      void main() {
        vNormal = normalize(normalMatrix * normal);
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uIntensity;
      varying vec3 vNormal;
      varying vec3 vWorldPos;
      void main() {
        vec3 viewDir = normalize(cameraPosition - vWorldPos);
        float rim = pow(max(0.0, 1.0 - abs(dot(normalize(vNormal), viewDir))), 2.6);
        gl_FragColor = vec4(uColor * 1.4, rim * 0.65 * uIntensity);
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    side: THREE.BackSide,
    depthWrite: false,
  });

  const corona = new THREE.Mesh(new THREE.SphereGeometry(cfg.radius * 1.28, 36, 24), coronaMat);
  group.add(corona);

  const light = new THREE.PointLight(color, 3.2, 0, 0.25);
  group.add(light);

  return {
    group,
    photosphereMat,
    coronaMat,
    light,
    update(time: number) {
      photosphereMat.uniforms.uTime.value = time;
    },
    dispose() {
      sphere.geometry.dispose();
      corona.geometry.dispose();
      photosphereMat.dispose();
      coronaMat.dispose();
    },
  };
}

const PLANET_VERT = `
  varying vec3 vObjPos;
  varying vec3 vWorldNormal;
  varying vec3 vWorldPos;
  void main() {
    vObjPos = position;
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const PLANET_FRAG = `
  uniform float uSeed;
  uniform int uType; // 0=terrestrial,1=gas,2=rocky,3=cryo,4=volcanic,5=oceanic,6=inhabited
  uniform vec3 uPrimary;
  uniform vec3 uSecondary;
  uniform float uOcean;
  uniform float uIce;
  uniform float uScar;
  uniform float uTime;
  uniform vec3 uStarPos;
  uniform float uInhabited;

  varying vec3 vObjPos;
  varying vec3 vWorldNormal;
  varying vec3 vWorldPos;

  float hash(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }
  float noise(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(hash(i+vec3(0,0,0)), hash(i+vec3(1,0,0)), f.x),
                   mix(hash(i+vec3(0,1,0)), hash(i+vec3(1,1,0)), f.x), f.y),
               mix(mix(hash(i+vec3(0,0,1)), hash(i+vec3(1,0,1)), f.x),
                   mix(hash(i+vec3(0,1,1)), hash(i+vec3(1,1,1)), f.x), f.y), f.z);
  }
  float fbm(vec3 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * noise(p);
      p *= 2.05;
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec3 n = normalize(vObjPos);
    vec3 seedOff = vec3(mod(uSeed, 97.0) * 0.31, mod(uSeed, 53.0) * 0.19, 0.0);
    float lat = abs(n.y);
    float nVal = fbm(n * 3.4 + seedOff);
    float fine = fbm(n * 9.5 + seedOff * 2.0);

    vec3 albedo = mix(uPrimary, uSecondary, smoothstep(0.35, 0.72, nVal));

    if (uType == 1) {
      // Gas giant atmospheric bands + vortex storm
      float band = sin(n.y * 18.0 + nVal * 4.5 + uTime * 0.05) * 0.5 + 0.5;
      albedo = mix(uPrimary, uSecondary, band * 0.8 + fine * 0.2);
    } else if (uType == 0 || uType == 5 || uType == 6) {
      // Ocean vs landmass
      float seaMask = step(nVal, uOcean * 0.85);
      vec3 oceanCol = mix(vec3(0.04, 0.16, 0.34), vec3(0.08, 0.34, 0.52), fine);
      albedo = mix(albedo, oceanCol, seaMask);
    } else if (uType == 4) {
      // Volcanic magma fissures
      float fissure = smoothstep(0.58, 0.74, fine);
      albedo = mix(uPrimary, vec3(1.0, 0.32, 0.05), fissure);
    }

    // Polar ice caps
    float iceMask = smoothstep(1.0 - uIce * 0.85, 1.0 - uIce * 0.45, lat + (fine - 0.5) * 0.18);
    albedo = mix(albedo, vec3(0.86, 0.94, 1.0), clamp(iceMask, 0.0, 1.0));

    // Tectonic / Terraforming Scar overlay
    if (uScar > 0.01) {
      float crack = smoothstep(0.56 - uScar * 0.2, 0.72, fine) * uScar;
      albedo = mix(albedo, vec3(0.95, 0.18, 0.12), crack * 0.85);
    }

    vec3 lightDir = normalize(uStarPos - vWorldPos);
    float ndl = dot(normalize(vWorldNormal), lightDir);
    float diff = max(0.06, ndl);
    vec3 lit = albedo * diff;

    // Night-side city lights for inhabited worlds
    if (uInhabited > 0.5 && ndl < 0.08 && nVal > uOcean * 0.85) {
      float city = smoothstep(0.68, 0.78, fine) * smoothstep(0.08, -0.25, ndl);
      lit += vec3(1.0, 0.78, 0.38) * city * 0.85 * (1.0 - uScar * 0.8);
    }

    gl_FragColor = vec4(lit, 1.0);
  }
`;

function mapPlanetTypeInt(t: CelestialBodyConfig['planetType']): number {
  switch (t) {
    case 'terrestrial': return 0;
    case 'gas_giant': return 1;
    case 'rocky': return 2;
    case 'cryo_ice': return 3;
    case 'volcanic': return 4;
    case 'oceanic': return 5;
    case 'inhabited': return 6;
  }
}

export function createPlanetVisual(cfg: CelestialBodyConfig): PlanetVisualRig {
  const group = new THREE.Group();
  group.name = `BODY_${cfg.id}`;
  group.rotation.z = THREE.MathUtils.degToRad(cfg.axialTiltDeg);

  const surfaceMat = new THREE.ShaderMaterial({
    uniforms: {
      uSeed: { value: cfg.seed },
      uType: { value: mapPlanetTypeInt(cfg.planetType) },
      uPrimary: { value: new THREE.Color(cfg.primaryColor) },
      uSecondary: { value: new THREE.Color(cfg.secondaryColor) },
      uOcean: { value: cfg.oceanCoverage },
      uIce: { value: cfg.iceCoverage },
      uScar: { value: cfg.scarLevel },
      uTime: { value: 0 },
      uStarPos: { value: new THREE.Vector3() },
      uInhabited: { value: cfg.inhabitedLights ? 1 : 0 },
    },
    vertexShader: PLANET_VERT,
    fragmentShader: PLANET_FRAG,
  });

  const surfaceMesh = new THREE.Mesh(new THREE.SphereGeometry(cfg.radius, 48, 32), surfaceMat);
  group.add(surfaceMesh);

  let cloudMesh: THREE.Mesh | null = null;
  if (cfg.cloudCoverage > 0.02 && cfg.planetType !== 'gas_giant') {
    const cMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: Math.min(0.55, cfg.cloudCoverage * 0.45),
      roughness: 0.9,
      depthWrite: false,
      wireframe: false,
    });
    cloudMesh = new THREE.Mesh(new THREE.SphereGeometry(cfg.radius * 1.022, 32, 24), cMat);
    group.add(cloudMesh);
  }

  let atmoMesh: THREE.Mesh | null = null;
  if (cfg.atmosphereDensity > 0.02) {
    const aMat = new THREE.ShaderMaterial({
      uniforms: {
        uColor: { value: new THREE.Color(cfg.atmosphereColor) },
        uDensity: { value: cfg.atmosphereDensity },
      },
      vertexShader: `
        varying vec3 vNormal;
        varying vec3 vWorldPos;
        void main() {
          vNormal = normalize(normalMatrix * normal);
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        uniform float uDensity;
        varying vec3 vNormal;
        varying vec3 vWorldPos;
        void main() {
          vec3 viewDir = normalize(cameraPosition - vWorldPos);
          float fres = pow(max(0.0, 1.0 - abs(dot(normalize(vNormal), viewDir))), 2.5);
          gl_FragColor = vec4(uColor, fres * 0.72 * uDensity);
        }
      `,
      transparent: true,
      blending: THREE.AdditiveBlending,
      side: THREE.BackSide,
      depthWrite: false,
    });
    atmoMesh = new THREE.Mesh(new THREE.SphereGeometry(cfg.radius * 1.08, 32, 24), aMat);
    group.add(atmoMesh);
  }

  // Planet-local persistent scar ring (rotates with planet surface)
  const scarMesh = new THREE.Mesh(
    new THREE.RingGeometry(cfg.radius * 1.15, cfg.radius * 1.55, 48),
    new THREE.MeshBasicMaterial({
      color: 0x991b1b,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: cfg.scarLevel > 0.5 ? (cfg.scarLevel - 0.5) * 0.7 : 0,
    }),
  );
  scarMesh.rotation.x = Math.PI / 2;
  surfaceMesh.add(scarMesh);

  let currentCfg = { ...cfg };

  return {
    group,
    surfaceMesh,
    surfaceMat,
    cloudMesh,
    atmoMesh,
    scarMesh,
    applyConfig(next: CelestialBodyConfig) {
      currentCfg = { ...next };
      group.rotation.z = THREE.MathUtils.degToRad(next.axialTiltDeg);
      surfaceMat.uniforms.uSeed.value = next.seed;
      surfaceMat.uniforms.uType.value = mapPlanetTypeInt(next.planetType);
      surfaceMat.uniforms.uPrimary.value.set(next.primaryColor);
      surfaceMat.uniforms.uSecondary.value.set(next.secondaryColor);
      surfaceMat.uniforms.uOcean.value = next.oceanCoverage;
      surfaceMat.uniforms.uIce.value = next.iceCoverage;
      surfaceMat.uniforms.uScar.value = next.scarLevel;
      surfaceMat.uniforms.uInhabited.value = next.inhabitedLights ? 1 : 0;
      (scarMesh.material as THREE.MeshBasicMaterial).opacity =
        next.scarLevel > 0.5 ? (next.scarLevel - 0.5) * 0.7 : 0;
    },
    update(dt: number, time: number, starPos: THREE.Vector3) {
      surfaceMat.uniforms.uTime.value = time;
      surfaceMat.uniforms.uStarPos.value.copy(starPos);
      surfaceMesh.rotation.y += dt * currentCfg.rotationSpeed;
      if (cloudMesh) cloudMesh.rotation.y += dt * (currentCfg.rotationSpeed * 1.35);
    },
    dispose() {
      surfaceMesh.geometry.dispose();
      surfaceMat.dispose();
      if (cloudMesh) {
        cloudMesh.geometry.dispose();
        (cloudMesh.material as THREE.Material).dispose();
      }
      if (atmoMesh) {
        atmoMesh.geometry.dispose();
        (atmoMesh.material as THREE.Material).dispose();
      }
      scarMesh.geometry.dispose();
      (scarMesh.material as THREE.Material).dispose();
    },
  };
}
