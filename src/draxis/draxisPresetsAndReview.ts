import type { DraxisEnvironmentId, DraxisSemanticAnimation } from './draxisRegistry';
import type { DraxisScaleMode } from './draxisScale';

export interface DraxisPresetInstance {
  modelId: string;
  position: [number, number, number];
  rotationY: number;
  scale: number;
  animation: DraxisSemanticAnimation;
  effectsEnabled: boolean;
}

export interface DraxisScenePreset {
  schema: 'draxis-scene-preset/1';
  name: string;
  createdAt: string;
  experimental: boolean;
  environmentId: DraxisEnvironmentId;
  environmentScale: number;
  scaleMode: DraxisScaleMode;
  lighting: string;
  seed: number;
  instances: DraxisPresetInstance[];
}

export type DraxisReviewStatus =
  | 'unreviewed'
  | 'preferred'
  | 'needs_refinement'
  | 'anatomy_incorrect'
  | 'animation_incorrect'
  | 'effects_incorrect'
  | 'scale_adjustment'
  | 'material_refinement'
  | 'canon_uncertainty'
  | 'rejected'
  | 'approved_for_project';

export interface DraxisReviewRecord {
  modelId: string;
  status: DraxisReviewStatus;
  note: string;
  updatedAt: string;
}

const REVIEW_STORAGE_KEY = 'draxis.reviews.v1';
const PRESET_STORAGE_KEY = 'draxis.presets.v1';

/**
 * Validates an imported JSON scene preset without executing any embedded code.
 */
export function validateScenePreset(raw: unknown): { valid: boolean; preset?: DraxisScenePreset; error?: string } {
  if (!raw || typeof raw !== 'object') {
    return { valid: false, error: 'Preset must be a JSON object.' };
  }
  const obj = raw as Record<string, unknown>;
  if (obj.schema !== 'draxis-scene-preset/1') {
    return { valid: false, error: 'Unsupported or missing preset schema.' };
  }
  if (!Array.isArray(obj.instances)) {
    return { valid: false, error: 'Preset instances must be an array.' };
  }
  for (const inst of obj.instances) {
    if (!inst || typeof inst !== 'object') return { valid: false, error: 'Invalid instance entry.' };
    const i = inst as Record<string, unknown>;
    if (typeof i.modelId !== 'string' || typeof i.scale !== 'number' || !Number.isFinite(i.scale) || i.scale <= 0) {
      return { valid: false, error: 'Instance missing valid modelId or positive finite scale.' };
    }
    if (!Array.isArray(i.position) || i.position.length !== 3 || !i.position.every((n) => typeof n === 'number' && Number.isFinite(n))) {
      return { valid: false, error: 'Instance position must be [x, y, z] finite numbers.' };
    }
  }
  return { valid: true, preset: obj as unknown as DraxisScenePreset };
}

export function loadReviewMap(): Record<string, DraxisReviewRecord> {
  try {
    const raw = globalThis.localStorage?.getItem(REVIEW_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveReviewRecord(record: DraxisReviewRecord): Record<string, DraxisReviewRecord> {
  const map = loadReviewMap();
  map[record.modelId] = record;
  try {
    globalThis.localStorage?.setItem(REVIEW_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage limits
  }
  return map;
}

export function loadSavedPresets(): DraxisScenePreset[] {
  try {
    const raw = globalThis.localStorage?.getItem(PRESET_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveScenePresetLocal(preset: DraxisScenePreset): DraxisScenePreset[] {
  const list = loadSavedPresets().filter((p) => p.name !== preset.name);
  list.unshift(preset);
  try {
    globalThis.localStorage?.setItem(PRESET_STORAGE_KEY, JSON.stringify(list.slice(0, 20)));
  } catch {
    // Ignore storage limits
  }
  return list;
}
