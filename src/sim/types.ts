import type { DrakkenCampaignState } from './forceComposition';

/**
 * Pure simulation types and canonical/demonstration constants.
 * Strictly independent of Three.js and DOM APIs.
 */

export const SEGMENT_COUNT = 72; // 5 degrees per angular construction segment
export const CROSS_SECTION_POINTS = 16;

export const PLANET_RADIUS = 10.0;
export const RING_RADIUS = 17.5;
export const RINGTHROAT_PLANET_ANGLE = 0.0; // Surface longitude 0 in planet-local frame

export const PLANET_ANGULAR_VELOCITY = 0.095; // rad/sim-sec
export const RING_ANGULAR_VELOCITY = 0.095 - (Math.PI * 2) / 96; // Relative sweep of 2π per 96 sim-sec

export type ScenarioId = 'standard' | 'interrupted';

export type PipelineStage =
  | 'preparedFeedstock'
  | 'queuedMaterial'
  | 'atmosphericTransit'
  | 'looseOrbitalMaterial'
  | 'shapedArcMaterial'
  | 'connectedBand'
  | 'stabilizedBloodRing';

export interface SegmentProfile {
  widthFactor: number; // 0.82..1.25
  thicknessFactor: number; // 0.78..1.28
  asymmetry: number; // -0.25..0.25
  ridgeNoise: number[]; // 16 radial offsets for non-torus irregular cross-section
  ashBandOffset: number;
  fractureSeed: number;
}

export interface SegmentState {
  index: number;
  angleStart: number;
  angleEnd: number;
  angleMid: number;
  targetMass: number;

  // Mass buckets (strictly conserved; sum = total mass currently in this segment)
  looseMass: number;
  shapedMass: number;
  connectedMass: number;
  stabilizedMass: number;

  // Abstract demonstration quantities (0..1)
  materialInventory: number;
  coverage: number;
  continuity: number;
  integrity: number;
  coolingState: number;
  surfaceCooling: number;
  coreCooling: number;

  seamLeftClosed: boolean;
  seamRightClosed: boolean;
  hasStabilizationRibs: boolean;

  profile: SegmentProfile;
}

export interface MaterialPacket {
  id: number;
  mass: number;
  stage: 'atmospheric' | 'orbital_insertion';
  progress: number; // 0..1
  targetSegment: number;
  lane: 0 | 1 | 2;
  launchPlanetAngle: number;
  heat: number; // 0..1
}

export interface CompletionThresholds {
  minMaterialInventory: number;
  minCoverage: number;
  minContinuity: number;
  minIntegrity: number;
  minCooling: number;
}

export const DEFAULT_COMPLETION_THRESHOLDS: CompletionThresholds = {
  minMaterialInventory: 0.85,
  minCoverage: 0.95,
  minContinuity: 0.90,
  minIntegrity: 0.85,
  minCooling: 0.80,
};

export interface CompletionStatus {
  isComplete: boolean;
  timeElapsed: number;
  meanMaterialInventory: number;
  meanCoverage: number;
  meanContinuity: number;
  meanIntegrity: number;
  meanCooling: number;
  closedSeamsCount: number;
  totalSeams: number;
  incompleteArcCount: number;
  failureReasons: string[];
}

export interface MaterialAccounting {
  preparedFeedstock: number;
  queuedMaterial: number;
  atmosphericTransit: number;
  looseOrbitalMaterial: number;
  shapedArcMaterial: number;
  connectedBand: number;
  stabilizedBloodRing: number;
  initialTotalMass: number;
  accountedTotalMass: number;
  conservationError: number;
}

export interface ArcRange {
  id: number;
  startIndex: number;
  endIndex: number;
  segmentIndices: number[];
  meanCoverage: number;
  meanIntegrity: number;
  meanCooling: number;
  isClosedLoop: boolean;
}

export interface EngineSnapshot {
  scenario: ScenarioId;
  seed: number;
  timeElapsed: number;
  feedstockCut: boolean;
  planetRotationAngle: number;
  ringRotationAngle: number;
  preparedFeedstock: number;
  queuedMaterial: number;
  initialTotalMass: number;
  nextPacketId: number;
  packets: MaterialPacket[];
  segments: SegmentState[];
  campaign: DrakkenCampaignState;
}
