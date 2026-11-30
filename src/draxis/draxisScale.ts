export type DraxisScaleMode =
  | 'normalized'
  | 'relative'
  | 'planetary'
  | 'sandbox'
  | 'cinematic';

export const DRAXIS_SCALE_PRESETS = [0.01, 0.1, 0.5, 1, 2, 10, 100, 1000] as const;

export const MIN_SAFE_SCALE = 0.001;
export const MAX_SAFE_SCALE = 10000;

export interface DraxisScaleState {
  mode: DraxisScaleMode;
  instanceMultiplier: number;
  environmentScale: number;
  planetRadiusUnits: number;
  locked: boolean;
}

/**
 * Validates user-supplied scale multipliers, rejecting 0, negative, NaN,
 * Infinity, or technically unsafe extremes.
 */
export function validateScaleValue(value: number): { valid: boolean; clamped: number; reason?: string } {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return { valid: false, clamped: 1, reason: 'Scale must be a finite number.' };
  }
  if (value <= 0) {
    return { valid: false, clamped: 1, reason: 'Scale must be greater than zero.' };
  }
  if (value < MIN_SAFE_SCALE) {
    return { valid: false, clamped: MIN_SAFE_SCALE, reason: `Minimum supported scale is ${MIN_SAFE_SCALE}x.` };
  }
  if (value > MAX_SAFE_SCALE) {
    return { valid: false, clamped: MAX_SAFE_SCALE, reason: `Maximum supported scale is ${MAX_SAFE_SCALE}x.` };
  }
  return { valid: true, clamped: value };
}

/**
 * Computes the scene-unit scale factor for a Drakken without ever mutating
 * its canonical scale metadata.
 */
export function computeEffectiveCreatureScale(
  rawModelMaxExtent: number,
  defaultInspectionSize: number,
  canonicalMeters: number,
  scaleState: DraxisScaleState,
): number {
  const safeExtent = Math.max(0.01, rawModelMaxExtent);
  const normalizedBase = defaultInspectionSize / safeExtent;

  let modeFactor = 1.0;
  switch (scaleState.mode) {
    case 'normalized':
      modeFactor = 1.0;
      break;
    case 'relative':
      // Logarithmic compression of real-world meters (3m Egg -> 18km Titan) so both remain inspectable together
      modeFactor = Math.max(0.35, Math.min(4.2, Math.log10(Math.max(2, canonicalMeters)) * 0.72));
      break;
    case 'planetary':
      // Creature scaled relative to planetary target radius
      modeFactor = Math.max(0.08, Math.min(2.5, (canonicalMeters / 12000) * (scaleState.planetRadiusUnits / 12)));
      break;
    case 'cinematic':
      modeFactor = 1.25;
      break;
    case 'sandbox':
      modeFactor = 1.0;
      break;
  }

  return normalizedBase * modeFactor * scaleState.instanceMultiplier;
}

/**
 * Logarithmic slider mapping [0..100] <-> [0.01x..1000x].
 */
export function sliderToScale(slider01To100: number): number {
  const t = Math.max(0, Math.min(100, slider01To100)) / 100;
  // log10(0.01) = -2, log10(1000) = 3 => span = 5
  return Number(Math.pow(10, -2 + t * 5).toPrecision(3));
}

export function scaleToSlider(scale: number): number {
  const clamped = Math.max(0.01, Math.min(1000, scale));
  return ((Math.log10(clamped) + 2) / 5) * 100;
}

export function getPerModelScaleStorageKey(modelId: string): string {
  return `draxis.scale.${modelId}`;
}

export function loadSavedModelScale(modelId: string): number | null {
  try {
    const raw = globalThis.localStorage?.getItem(getPerModelScaleStorageKey(modelId));
    if (!raw) return null;
    const parsed = Number(raw);
    const check = validateScaleValue(parsed);
    return check.valid ? check.clamped : null;
  } catch {
    return null;
  }
}

export function saveModelScale(modelId: string, scale: number): void {
  try {
    const check = validateScaleValue(scale);
    if (check.valid) {
      globalThis.localStorage?.setItem(getPerModelScaleStorageKey(modelId), String(check.clamped));
    }
  } catch {
    // Ignore storage quota / headless errors
  }
}
