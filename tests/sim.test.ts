import { describe, expect, it } from 'vitest';
import { OrbitalConstructionEngine } from '../src/sim/engine';
import { SEGMENT_COUNT } from '../src/sim/types';

describe('OrbitalConstructionEngine', () => {
  it('1. maintains strict 7-stage mass conservation throughout the full lifecycle', () => {
    const engine = new OrbitalConstructionEngine('standard', 303);
    const initial = engine.getMaterialAccounting();
    expect(initial.conservationError).toBeLessThan(1e-6);
    expect(initial.preparedFeedstock).toBeCloseTo(initial.initialTotalMass, 6);

    for (let step = 0; step < 300; step++) {
      engine.step(0.5);
      const acc = engine.getMaterialAccounting();
      expect(acc.conservationError).toBeLessThan(1e-6);
    }

    const finalAcc = engine.getMaterialAccounting();
    expect(finalAcc.stabilizedBloodRing).toBeGreaterThan(finalAcc.initialTotalMass * 0.8);
  });

  it('2. grows segments proportionally to transferred material and starts empty', () => {
    const engine = new OrbitalConstructionEngine('standard', 303);
    for (const seg of engine.segments) {
      expect(seg.materialInventory).toBe(0);
      expect(seg.coverage).toBe(0);
    }

    engine.step(6.0);
    const populated = engine.segments.filter(
      (s) => s.looseMass + s.shapedMass + s.connectedMass + s.stabilizedMass > 0,
    );
    expect(populated.length).toBeGreaterThan(0);
    expect(populated.some((s) => s.coverage > 0)).toBe(true);
  });

  it('3. handles zero-feedstock and interrupted scenario without silently completing', () => {
    const engine = new OrbitalConstructionEngine('interrupted', 303);
    for (let i = 0; i < 400; i++) {
      engine.step(0.5);
    }

    const acc = engine.getMaterialAccounting();
    expect(acc.conservationError).toBeLessThan(1e-6);
    expect(acc.preparedFeedstock).toBe(0);
    expect(acc.queuedMaterial).toBe(0);
    expect(acc.atmosphericTransit).toBe(0);

    const status = engine.getCompletionStatus();
    expect(status.isComplete).toBe(false);
    expect(status.closedSeamsCount).toBeLessThan(SEGMENT_COUNT);
    expect(status.incompleteArcCount).toBeGreaterThanOrEqual(1);
    expect(status.failureReasons.length).toBeGreaterThan(0);

    // Cutting feedstock manually in standard mode also halts upstream mass creation
    const std = new OrbitalConstructionEngine('standard', 303);
    std.step(5.0);
    std.setFeedstockCut(true);
    const before = std.getMaterialAccounting();
    for (let i = 0; i < 60; i++) std.step(0.5);
    const after = std.getMaterialAccounting();
    expect(after.conservationError).toBeLessThan(1e-6);
    expect(after.preparedFeedstock).toBeCloseTo(before.preparedFeedstock, 6);
    expect(std.getCompletionStatus().isComplete).toBe(false);
  });

  it('4. sweeps sequentially from segment 71 downward as planet outpaces ring and welds adjacent seams', () => {
    const engine = new OrbitalConstructionEngine('standard', 303);
    engine.step(14.0);
    const arcs = engine.getIncompleteArcs();
    expect(arcs.length).toBeGreaterThanOrEqual(1);
    expect(engine.segments[71].materialInventory).toBeGreaterThan(0.5);
    expect(engine.segments[70].materialInventory).toBeGreaterThan(0.5);

    const closedSome = engine.segments.some((s) => s.seamRightClosed);
    expect(closedSome).toBe(true);

    const emptySegs = engine.segments.filter((s) => s.materialInventory === 0);
    expect(emptySegs.length).toBeGreaterThan(10);
    for (const seg of emptySegs) {
      expect(seg.seamLeftClosed).toBe(false);
      expect(seg.seamRightClosed).toBe(false);
      expect(seg.continuity).toBe(0);
    }
  });

  it('5. rejects completion when time elapsed is high or coverage is 100% but integrity/continuity/material fail', () => {
    const engine = new OrbitalConstructionEngine('standard', 303);
    // Artificially set 100% coverage and high timeElapsed, but leave seams open and low integrity
    engine.timeElapsed = 9999;
    for (const seg of engine.segments) {
      seg.coverage = 1.0;
      seg.materialInventory = 0.5; // below 0.85
      seg.integrity = 0.4; // below 0.85
      seg.coolingState = 0.9;
      seg.seamLeftClosed = false;
      seg.seamRightClosed = false;
      seg.continuity = 0.25;
    }

    const status = engine.getCompletionStatus();
    expect(status.meanCoverage).toBeCloseTo(1.0, 6);
    expect(status.isComplete).toBe(false);
    expect(status.failureReasons.length).toBeGreaterThanOrEqual(3);
  });

  it('6. reaches full stabilized completion in standard scenario with all 72 seams welded', () => {
    const engine = new OrbitalConstructionEngine('standard', 303);
    for (let i = 0; i < 360; i++) {
      engine.step(0.5);
    }

    const status = engine.getCompletionStatus();
    expect(status.isComplete).toBe(true);
    expect(status.closedSeamsCount).toBe(SEGMENT_COUNT);
    expect(status.incompleteArcCount).toBe(0);
    expect(status.failureReasons).toHaveLength(0);
  });

  it('7. supports timeline keyframes and deterministic final-seam replay', () => {
    const engine = new OrbitalConstructionEngine('standard', 303);
    for (let i = 0; i < 20; i++) engine.step(0.5);
    expect(engine.getKeyframeCount()).toBeGreaterThan(2);

    const ok = engine.restoreKeyframe(0);
    expect(ok).toBe(true);
    expect(engine.timeElapsed).toBe(0);

    engine.prepareFinalSeamReplay();
    const preStatus = engine.getCompletionStatus();
    expect(preStatus.isComplete).toBe(false);
    expect(preStatus.closedSeamsCount).toBeGreaterThanOrEqual(67);
    expect(preStatus.closedSeamsCount).toBeLessThan(SEGMENT_COUNT);

    // Running forward from the replay point completes the final seam
    for (let i = 0; i < 120; i++) engine.step(0.5);
    expect(engine.getCompletionStatus().isComplete).toBe(true);
  });

  it('8. maintains independent planet and ring rotation angles', () => {
    const engine = new OrbitalConstructionEngine('standard', 303);
    engine.step(10.0);
    expect(engine.planetRotationAngle).toBeGreaterThan(0);
    expect(engine.ringRotationAngle).toBeGreaterThan(0);
    expect(engine.planetRotationAngle).not.toBeCloseTo(engine.ringRotationAngle, 3);
  });
});
