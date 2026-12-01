// Volumes share three instanced meshes. Even the largest pile needs only three draws.
import * as T from '../flight/vendor/three-r187.min.js';
import { companions } from './levels.js?v=5';

export function makeBookStacks(level, room, colors, tabletop) {
  const groups = new Map();
  const books = [];
  const first = level.table[0],
    last = level.table.at(-1);
  const width = last.x - first.x + 0.92,
    center = (first.x + last.x) / 2;
  const columns = Math.ceil(level.queued.length / 2);
  const stepX = Math.min(0.55, (width - 0.04) / columns);
  const stepHeight = 0.041;
  const scale = new T.Vector3(),
    rot = new T.Euler(),
    quat = new T.Quaternion();
  const pos = new T.Vector3(),
    mat = new T.Matrix4(),
    offset = new T.Vector3();
  for (const [slot, code] of level.queued.entries()) {
    const row = slot % 2,
      col = Math.floor(slot / 2);
    const x = center + (col - (columns - 1) / 2) * stepX + (row - 0.5) * stepX * 0.35;
    const z = first.y + (row ? 0.206 : -0.202);
    const items = [];
    for (let i = 0; i < companions[code]; i++) {
      const seed = (i + 3) * (code + 9);
      const lean =
        (0.075 * Math.sin(code * 1.82 + 0.7) * i) / companions[code] + 0.035 * Math.sin(i * 0.19 + code);
      const item = {
        id: books.length,
        x: x + lean + 0.026 * Math.sin(seed * 0.88),
        y: tabletop + stepHeight * (i + 0.5),
        z: z + 0.018 * Math.cos(seed * 0.71),
        yaw: 0.22 * Math.sin(seed * 2.1) + 0.1 * Math.cos(i * 0.35),
        w: stepX * (0.74 + 0.09 * Math.cos(seed)),
        h: stepHeight * 0.96,
        d: 0.32 + 0.026 * Math.sin(seed + 3),
      };
      books.push(item);
      items.push(item);
    }
    groups.set(code, {
      items,
      top: new T.Vector3(items.at(-1).x, tabletop + items.length * stepHeight + 0.05, z),
    });
  }
  const unit = new T.BoxGeometry();
  const parts = ['#ffffff', '#f6e9c8', '#f4ce81'].map((color) => {
    const material = new T.MeshStandardMaterial({ color, roughness: 0.79 });
    const mesh = new T.InstancedMesh(unit, material, books.length);
    mesh.frustumCulled = false;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    room.add(mesh);
    return mesh;
  });
  const tint = new T.Color();
  const bindings = ['#22545a', '#bc6654', '#334d73', '#d29444', '#75455e', '#577046', '#7b6b96'];
  for (const [code, group] of groups) {
    for (const item of group.items) {
      const base = item.id % 4 ? bindings[(item.id + code) % bindings.length] : colors[code];
      parts[0].setColorAt(item.id, tint.set(base));
    }
  }
  function place(item, x, y, z, yaw, roll, size) {
    rot.set(0, yaw, roll, 'YXZ');
    quat.setFromEuler(rot);
    function piece(index, ox, oy, oz, w, h, d) {
      offset.set(ox, oy, oz).multiplyScalar(size).applyQuaternion(quat);
      pos.set(x, y, z).add(offset);
      scale.set(w * size, h * size, d * size);
      mat.compose(pos, quat, scale);
      parts[index].setMatrixAt(item.id, mat);
    }
    piece(0, 0, 0, 0, item.w, item.h, item.d);
    // A broad ivory fore-edge between the covers and a gold band on the binding.
    piece(1, 0.012, 0, 0.006, item.w * 0.945, item.h * 0.6, item.d * 0.99);
    piece(2, -item.w * 0.32, 0, item.d / 2 + 0.001, 0.022, item.h * 0.92, 0.004);
  }
  function touch() {
    for (const mesh of parts) mesh.instanceMatrix.needsUpdate = true;
  }
  function travel(code, goal, progress) {
    const group = groups.get(code);
    for (const [i, item] of group.items.entries()) {
      // The top books leave first, following the guide volume in short waves.
      const delay = ((group.items.length - 1 - i) / group.items.length) * 0.4;
      const t = T.MathUtils.smootherstep(progress, delay, delay + 0.6);
      const shelfX = goal.x - 0.35 + (i % 15) * 0.05;
      const shelfY = 0.65 + item.w * 0.32;
      const shelfZ = goal.y - 0.49 + Math.floor(i / 15) * 0.12;
      const arc = Math.sin(Math.PI * t);
      place(
        item,
        T.MathUtils.lerp(item.x, shelfX, t) + arc * 0.11 * Math.sin(i * 2),
        T.MathUtils.lerp(item.y, shelfY, t) + arc * (0.78 + (i % 4) * 0.1),
        T.MathUtils.lerp(item.z, shelfZ, t) + arc * 0.14 * Math.cos(i),
        T.MathUtils.lerp(item.yaw, Math.PI, t) + arc * 0.8,
        (t * Math.PI) / 2,
        1 - 0.36 * t,
      );
    }
    touch();
  }
  function reset() {
    for (const b of books) place(b, b.x, b.y, b.z, b.yaw, 0, 1);
    touch();
  }
  function sway(code, amount) {
    const group = groups.get(code);
    for (const [i, item] of group.items.entries()) {
      const h = (i + 1) / group.items.length;
      place(item, item.x + amount * h * h * 0.23, item.y, item.z, item.yaw, -amount * h * 0.19, 1);
    }
    touch();
  }
  reset();
  return {
    sway,
    top: (code) => groups.get(code).top,
    travel,
    reset,
    dispose() {
      for (const mesh of parts) {
        mesh.dispose();
        mesh.material.dispose();
      }
      unit.dispose();
    },
  };
}
