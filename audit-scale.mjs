import fs from 'node:fs';
import { Box3, Vector3, Matrix4, Quaternion } from 'three';

const models = [
  ['sedan', 4.6, false],
  ['delivery', 4.6, false],
  ['car-kit--ambulance', 4.6, false],
  ['car-kit--firetruck', 5.2, false],
  ['racing-kit--roadStraight', 16, false],
  ['building-a', 20, false],
  ['modular-buildings--building-sample-house-b', 20, false],
  ['character-male-a', 1.72, true],
  ['cube-pets--animal-dog', 0.72, true],
  ['cube-pets--animal-cow', 1.35, true],
  ['cube-pets--animal-deer', 1.45, true],
  ['furniture-kit--bedDouble', 2.4, false],
  ['nature-kit--tree_oak', 8, true],
  ['mini-arcade--floor', 4, false],
  ['mini-arcade--wall', 4, false],
];

const rows = [];
for (const [name, target, byHeight] of models) {
  const b = fs.readFileSync('public/new-assets/models/' + name + '.glb');
  const g = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)));
  const total = new Box3();
  function walk(i, parent) {
    const n = g.nodes[i];
    const m = n.matrix
      ? new Matrix4().fromArray(n.matrix)
      : new Matrix4().compose(
          new Vector3(...(n.translation || [0, 0, 0])),
          new Quaternion(...(n.rotation || [0, 0, 0, 1])),
          new Vector3(...(n.scale || [1, 1, 1])),
        );
    const world = parent.clone().multiply(m);
    if (n.mesh !== undefined) {
      for (const p of g.meshes[n.mesh].primitives) {
        const a = g.accessors[p.attributes.POSITION];
        if (a.min && a.max) total.union(new Box3(new Vector3(...a.min), new Vector3(...a.max)).applyMatrix4(world));
      }
    }
    for (const c of n.children || []) walk(c, world);
  }
  for (const n of g.scenes[g.scene || 0].nodes) walk(n, new Matrix4());
  const size = total.getSize(new Vector3());
  const scale = target / (byHeight ? size.y : Math.max(size.x, size.z));
  rows.push({
    name,
    width: +(size.x * scale).toFixed(2),
    height: +(size.y * scale).toFixed(2),
    depth: +(size.z * scale).toFixed(2),
  });
}
console.table(rows);
