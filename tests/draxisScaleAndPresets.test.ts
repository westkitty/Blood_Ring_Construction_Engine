import { describe, expect, it } from 'vitest';
import {
  computeEffectiveCreatureScale,
  scaleToSlider,
  sliderToScale,
  validateScaleValue,
} from '../src/draxis/draxisScale';
import { validateScenePreset } from '../src/draxis/draxisPresetsAndReview';

describe('DRAXIS Scale Architecture & Scene Presets', () => {
  it('rejects zero, negative, NaN, and Infinity scale inputs and clamps extremes safely', () => {
    expect(validateScaleValue(0).valid).toBe(false);
    expect(validateScaleValue(-5).valid).toBe(false);
    expect(validateScaleValue(Number.NaN).valid).toBe(false);
    expect(validateScaleValue(Number.POSITIVE_INFINITY).valid).toBe(false);
    expect(validateScaleValue(10).valid).toBe(true);
    expect(validateScaleValue(1e9).clamped).toBe(10000);
  });

  it('maps logarithmic scale slider symmetrically across 0.01x..1000x and computes non-mutating mode scales', () => {
    expect(sliderToScale(0)).toBeCloseTo(0.01, 3);
    expect(sliderToScale(100)).toBeCloseTo(1000, 1);
    expect(scaleToSlider(1)).toBeCloseTo(40, 1);

    const norm = computeEffectiveCreatureScale(4, 4, 18000, {
      mode: 'normalized',
      instanceMultiplier: 2,
      environmentScale: 1,
      planetRadiusUnits: 12,
      locked: false,
    });
    expect(norm).toBeCloseTo(2, 5);
  });

  it('validates machine-readable JSON scene presets strictly', () => {
    const valid = validateScenePreset({
      schema: 'draxis-scene-preset/1',
      name: 'Gorevault -> Ringthroat',
      createdAt: '2026-11-30T00:00:00Z',
      experimental: true,
      environmentId: 'blood_ring_orbit',
      environmentScale: 1,
      scaleMode: 'normalized',
      lighting: 'studio',
      seed: 1337,
      instances: [
        { modelId: '044_gorevault', position: [-3, 0, 0], rotationY: 0, scale: 1, animation: 'action', effectsEnabled: true },
      ],
    });
    expect(valid.valid).toBe(true);

    const invalid = validateScenePreset({
      schema: 'draxis-scene-preset/1',
      instances: [{ modelId: '044_gorevault', position: [0, 0, 0], scale: -1 }],
    });
    expect(invalid.valid).toBe(false);
  });
});
