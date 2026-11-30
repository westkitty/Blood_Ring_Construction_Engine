export type WorldbuilderCoordFrame = 'world' | 'parent-local' | 'orbital' | 'surface-latlon';

export type StarSpectralClass = 'Unfallen' | 'O' | 'B' | 'A' | 'F' | 'G' | 'K' | 'M';

export type PlanetTemplateType =
  | 'terrestrial'
  | 'gas_giant'
  | 'rocky'
  | 'cryo_ice'
  | 'volcanic'
  | 'oceanic'
  | 'inhabited';

export type EntityKind = 'star' | 'planet' | 'moon' | 'drakken' | 'spacecraft' | 'platform' | 'effect';

export interface StarConfig {
  id: string;
  name: string;
  spectralClass: StarSpectralClass;
  radius: number;
  coronaIntensity: number;
  granulationSpeed: number;
  colorHex: string;
  position: [number, number, number];
  locked?: boolean;
}

export interface OrbitalParams {
  parentId: string;
  semiMajorAxis: number;
  eccentricity: number;
  inclinationDeg: number;
  orbitalSpeed: number;
  phaseRad: number;
}

export interface CelestialBodyConfig {
  id: string;
  name: string;
  kind: 'planet' | 'moon';
  planetType: PlanetTemplateType;
  seed: number;
  radius: number;
  axialTiltDeg: number;
  rotationSpeed: number;
  atmosphereDensity: number;
  atmosphereColor: string;
  cloudCoverage: number;
  oceanCoverage: number;
  iceCoverage: number;
  primaryColor: string;
  secondaryColor: string;
  inhabitedLights: boolean;
  scarLevel: number;
  orbit: OrbitalParams;
  locked?: boolean;
}

export interface SceneEntityConfig {
  id: string;
  name: string;
  kind: 'drakken' | 'spacecraft' | 'platform';
  assetId: string; // DRAXIS modelId, spacecraft archetype, or 'external_glb'
  externalGlbName?: string;
  coordFrame: WorldbuilderCoordFrame;
  parentId?: string;
  position: [number, number, number]; // world/local xyz OR [latDeg, lonDeg, altitude] for surface-latlon
  rotationDeg: [number, number, number];
  scale: number;
  orbitalRadius?: number;
  orbitalSpeed?: number;
  orbitalPhase?: number;
  animationState?: string;
  effectEnabled: boolean;
  effectIntensity: number;
  effectReach: number;
  effectColor?: string;
  visible: boolean;
  locked: boolean;
}

export interface CameraBookmark {
  id: string;
  name: string;
  position: [number, number, number];
  target: [number, number, number];
  anchorId?: string;
  aimId?: string;
  fov: number;
  simTime: number;
}

export interface CinematicKeyframe {
  id: string;
  durationSec: number;
  holdSec: number;
  position: [number, number, number];
  target: [number, number, number];
  anchorId?: string;
  aimId?: string;
  fov: number;
}

export interface CinematicSequence {
  id: string;
  name: string;
  loop: boolean;
  keyframes: CinematicKeyframe[];
}

export interface ScenarioEvent {
  id: string;
  triggerTimeSec: number;
  type:
    | 'activate_operation'
    | 'swap_variant'
    | 'trigger_effect'
    | 'mutate_planet'
    | 'play_camera_sequence';
  targetId: string;
  payload: Record<string, unknown>;
}

export interface StarSystemDefinition {
  schema: 'starsilk-star-system/1';
  id: string;
  name: string;
  isCanon: boolean;
  templateId: string;
  seed: number;
  createdAt: string;
  updatedAt: string;
  stars: StarConfig[];
  bodies: CelestialBodyConfig[];
  entities: SceneEntityConfig[];
  bookmarks: CameraBookmark[];
  sequences: CinematicSequence[];
  events: ScenarioEvent[];
}

export interface PortableScenePackage {
  schema: 'starsilk-scene-package/1';
  exportedAt: string;
  system: StarSystemDefinition;
}
