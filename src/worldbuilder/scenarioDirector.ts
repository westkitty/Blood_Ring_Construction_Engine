import type { ScenarioEvent, StarSystemDefinition } from './types';

/**
 * Deterministic scenario event sequencer that triggers explicit, source-grounded
 * operations at configured simulation timestamps without mutating canon presets.
 */
export class ScenarioDirector {
  private firedIds = new Set<string>();

  public reset(): void {
    this.firedIds.clear();
  }

  public step(
    simTime: number,
    system: StarSystemDefinition,
    handlers: {
      onActivateOperation?: (targetId: string, payload: Record<string, unknown>) => void;
      onSwapVariant?: (targetId: string, assetId: string) => void;
      onTriggerEffect?: (targetId: string, enabled: boolean, intensity: number) => void;
      onMutatePlanet?: (targetId: string, scarDelta: number) => void;
      onPlayCameraSequence?: (sequenceId: string) => void;
    },
  ): ScenarioEvent[] {
    const triggered: ScenarioEvent[] = [];
    for (const ev of system.events) {
      if (this.firedIds.has(ev.id)) continue;
      if (simTime >= ev.triggerTimeSec) {
        this.firedIds.add(ev.id);
        triggered.push(ev);
        switch (ev.type) {
          case 'activate_operation':
            handlers.onActivateOperation?.(ev.targetId, ev.payload);
            break;
          case 'swap_variant':
            if (typeof ev.payload.assetId === 'string') {
              handlers.onSwapVariant?.(ev.targetId, ev.payload.assetId);
            }
            break;
          case 'trigger_effect':
            handlers.onTriggerEffect?.(
              ev.targetId,
              Boolean(ev.payload.enabled ?? true),
              Number(ev.payload.intensity ?? 1.0),
            );
            break;
          case 'mutate_planet':
            handlers.onMutatePlanet?.(ev.targetId, Number(ev.payload.scarDelta ?? 0.25));
            break;
          case 'play_camera_sequence':
            handlers.onPlayCameraSequence?.(ev.targetId);
            break;
        }
      }
    }
    return triggered;
  }
}
