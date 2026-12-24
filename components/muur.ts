import * as T from "three";

/**
 * In het model van Tripo liep het linkerstuk van de muur 4 graden scheef langs de lijn van het rechterstuk en zakte het naar buiten door.
 * Hier draait dat stuk op de lijn van het andere en komt het waterpas. De grond ernaast beweegt met een zachte overgang mee.
 * Maten zijn die van de scène: schijf met straal 1, x naar rechts, z naar voren. Opgemeten van bovenaf.
 */
const zacht = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const VAN = { x: -0.13, z: 0.195 }, NAAR = { x: -0.1629, z: 0.1465 }, LANGS = { x: -0.8672, z: 0.4979 }, CO = 0.99708, SI = -0.07641;
export function rechtMuur(p: T.Vector3) {
  const dx = p.x - VAN.x, dz = p.z - VAN.z, langs = dx * LANGS.x + dz * LANGS.z, opzij = Math.abs(dx * LANGS.z - dz * LANGS.x);
  const w = (1 - zacht(0.1, 0.29, opzij)) * (1 - zacht(0.02, 0.2, -langs));
  if (!w) return p;
  p.x += w * (NAAR.x + dx * CO - dz * SI - p.x);
  p.z += w * (NAAR.z + dx * SI + dz * CO - p.z);
  p.y += (1 - zacht(0.1, 0.17, opzij)) * 0.075 * Math.max(0, langs - 0.38);
  return p;
}
/** Zet alle punten van een model recht; `naar` brengt ze van het model naar de scène. */
export function rechtModel(g: T.BufferGeometry, naar: T.Matrix4) {
  const a = g.attributes.position, uit = new Float32Array(a.count * 3), terug = naar.clone().invert(), p = new T.Vector3();
  for (let i = 0; i < a.count; i++) rechtMuur(p.fromBufferAttribute(a, i).applyMatrix4(naar)).applyMatrix4(terug).toArray(uit, i * 3);
  g.setAttribute("position", new T.BufferAttribute(uit, 3)); g.computeBoundingBox(); g.computeBoundingSphere();
}
