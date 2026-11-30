/**
 * Standalone Three.js integration example for loading any DRAXIS Drakken asset
 * outside Blood Ring Construction Engine.
 */
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export async function loadDrakkenById(registryUrl, modelId, scene, customScale = 1) {
  const res = await fetch(registryUrl);
  const registry = await res.json();
  const entry = registry.entries.find((e) => e.id === modelId || e.code === modelId);
  if (!entry) throw new Error(`Unknown Drakken ID: ${modelId}`);

  const loader = new GLTFLoader();
  const gltf = await loader.loadAsync(entry.glbPath);
  const root = gltf.scene;
  root.scale.setScalar(customScale);
  scene.add(root);

  let mixer = null;
  if (gltf.animations.length > 0) {
    mixer = new THREE.AnimationMixer(root);
    mixer.clipAction(gltf.animations[0]).play();
  }

  const getSocketWorldPosition = (slot, out = new THREE.Vector3()) => {
    const node = root.getObjectByName(`SOCKET_${slot}`);
    if (node) return node.getWorldPosition(out);
    const def = entry.sockets?.[slot];
    if (def) return out.set(...def.position).applyMatrix4(root.matrixWorld);
    return root.getWorldPosition(out);
  };

  const dispose = () => {
    scene.remove(root);
    root.traverse((obj) => {
      if (obj.isMesh) {
        obj.geometry?.dispose();
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((m) => m?.dispose());
      }
    });
  };

  return { entry, root, mixer, getSocketWorldPosition, dispose };
}
