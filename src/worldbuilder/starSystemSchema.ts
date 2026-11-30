import type { PortableScenePackage, StarSystemDefinition } from './types';

export interface SchemaValidationResult {
  valid: boolean;
  errors: string[];
}

function isFiniteTuple(arr: unknown, len: number): boolean {
  return Array.isArray(arr) && arr.length === len && arr.every((v) => typeof v === 'number' && Number.isFinite(v));
}

/**
 * Validates a StarSystemDefinition against starsilk-star-system/1 invariants:
 * - Supported schema version
 * - Unique IDs across stars, bodies, and entities
 * - Valid parent references (no missing parents, no circular parent chains)
 * - Finite numbers & positive orbital radii / scales
 */
export function validateStarSystem(raw: unknown): SchemaValidationResult {
  const errors: string[] = [];
  if (!raw || typeof raw !== 'object') {
    return { valid: false, errors: ['StarSystem must be an object.'] };
  }
  const sys = raw as Partial<StarSystemDefinition>;
  if (sys.schema !== 'starsilk-star-system/1') {
    errors.push(`Unsupported schema version: ${String(sys.schema)}`);
  }
  if (!sys.id || typeof sys.id !== 'string') errors.push('Missing system id.');
  if (!sys.name || typeof sys.name !== 'string') errors.push('Missing system name.');
  if (!Array.isArray(sys.stars)) errors.push('stars must be an array.');
  if (!Array.isArray(sys.bodies)) errors.push('bodies must be an array.');
  if (!Array.isArray(sys.entities)) errors.push('entities must be an array.');

  if (errors.length > 0) return { valid: false, errors };

  const allIds = new Set<string>();
  const parentMap = new Map<string, string>();

  for (const s of sys.stars!) {
    if (!s.id) errors.push('Star missing id.');
    else if (allIds.has(s.id)) errors.push(`Duplicate id: ${s.id}`);
    else allIds.add(s.id);
    if (!Number.isFinite(s.radius) || s.radius <= 0) errors.push(`Invalid star radius for ${s.id}`);
    if (!isFiniteTuple(s.position, 3)) errors.push(`Invalid star position for ${s.id}`);
  }

  for (const b of sys.bodies!) {
    if (!b.id) errors.push('Body missing id.');
    else if (allIds.has(b.id)) errors.push(`Duplicate id: ${b.id}`);
    else allIds.add(b.id);
    if (!Number.isFinite(b.radius) || b.radius <= 0) errors.push(`Invalid body radius for ${b.id}`);
    if (!b.orbit || typeof b.orbit !== 'object') {
      errors.push(`Body ${b.id} missing orbit.`);
    } else {
      if (!Number.isFinite(b.orbit.semiMajorAxis) || b.orbit.semiMajorAxis <= 0) {
        errors.push(`Invalid orbital semiMajorAxis for ${b.id}`);
      }
      if (!Number.isFinite(b.orbit.eccentricity) || b.orbit.eccentricity < 0 || b.orbit.eccentricity >= 1) {
        errors.push(`Invalid orbital eccentricity for ${b.id}`);
      }
      parentMap.set(b.id, b.orbit.parentId);
    }
  }

  for (const e of sys.entities!) {
    if (!e.id) errors.push('Entity missing id.');
    else if (allIds.has(e.id)) errors.push(`Duplicate id: ${e.id}`);
    else allIds.add(e.id);
    if (!Number.isFinite(e.scale) || e.scale <= 0) errors.push(`Invalid scale for entity ${e.id}`);
    if (!isFiniteTuple(e.position, 3)) errors.push(`Invalid position for entity ${e.id}`);
    if (!isFiniteTuple(e.rotationDeg, 3)) errors.push(`Invalid rotationDeg for entity ${e.id}`);
    if (e.parentId) parentMap.set(e.id, e.parentId);
  }

  // Validate parent existence and detect circular parent dependencies
  for (const [id, parentId] of parentMap.entries()) {
    if (!allIds.has(parentId)) {
      errors.push(`Invalid parentId "${parentId}" referenced by "${id}".`);
      continue;
    }
    const visited = new Set<string>([id]);
    let cur: string | undefined = parentId;
    while (cur) {
      if (visited.has(cur)) {
        errors.push(`Circular parent dependency detected involving "${id}".`);
        break;
      }
      visited.add(cur);
      cur = parentMap.get(cur);
    }
  }

  return { valid: errors.length === 0, errors };
}

export function validateScenePackage(raw: unknown): { valid: boolean; pkg?: PortableScenePackage; errors: string[] } {
  if (!raw || typeof raw !== 'object') {
    return { valid: false, errors: ['Package must be a JSON object.'] };
  }
  const obj = raw as Partial<PortableScenePackage>;
  if (obj.schema !== 'starsilk-scene-package/1') {
    return { valid: false, errors: [`Unsupported package schema: ${String(obj.schema)}`] };
  }
  const sysRes = validateStarSystem(obj.system);
  if (!sysRes.valid) {
    return { valid: false, errors: sysRes.errors };
  }
  return { valid: true, pkg: obj as PortableScenePackage, errors: [] };
}
