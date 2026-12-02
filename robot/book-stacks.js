// Volumes share three instanced meshes. Even the largest pile needs only three draws.
import * as T from '../flight/vendor/three-r187.min.js';
import { bookCounts } from './levels.js?v=6';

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
    for (let i = 0; i < bookCounts[code]; i++) {
      const seed = (i + 3) * (code + 9);
      const lean =
        (0.075 * Math.sin(code * 1.82 + 0.7) * i) / bookCounts[code] + 0.035 * Math.sin(i * 0.19 + code);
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
      base: new T.Vector3(x, tabletop, z),
      top: new T.Vector3(items.at(-1).x, items.at(-1).y, items.at(-1).z),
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
    for (const [index, item] of group.items.entries()) {
      const base = index < group.items.length - 1 && item.id % 4 ? bindings[(item.id + code) % bindings.length] : colors[code];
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
  const offsetInLoad = new T.Vector3();
  const moving = new T.Vector3();
  const station = new T.Vector3();

  function packedPosition(center, yaw, index) {
    const x = (index % 2 - 0.5) * 0.078;
    const z = (Math.floor(index / 2) % 2 - 0.5) * 0.092;
    const y = 0.007 + Math.floor(index / 4) * 0.020;
    offsetInLoad.set(x, y, z);
    offsetInLoad.applyAxisAngle(T.Object3D.DEFAULT_UP, yaw);
    return moving.copy(center).add(offsetInLoad);
  }

  function inspect(code, visible, position = groups.get(code).top) {
    const book = groups.get(code).items.at(-1);
    place(book, position.x, position.y, position.z, book.yaw, 0, visible ? 1 : 0);
    touch();
  }

  function load(code, tray, yaw, progress) {
    const { items } = groups.get(code);
    for (const [index, item] of items.entries()) {
      const packed = packedPosition(tray, yaw, index);
      place(item, T.MathUtils.lerp(item.x, packed.x, progress),
        T.MathUtils.lerp(item.y, packed.y, progress) + Math.sin(Math.PI * progress) * 0.17,
        T.MathUtils.lerp(item.z, packed.z, progress),
        T.MathUtils.lerp(item.yaw, yaw, progress), 0, T.MathUtils.lerp(1, 0.30, progress));
    }
    touch();
  }

  function deposit(code, tray, yaw, goal, progress) {
    const { items } = groups.get(code);
    // Raise the entire load out of the tray, then lower it into the labeled bay.
    const slide = T.MathUtils.smoothstep(progress, 0, 0.86);
    const shelving = T.MathUtils.smoothstep(progress, 0.80, 1);
    const direction = goal.angle ?? 0;
    const sin = Math.sin(direction), cos = Math.cos(direction);
    station.set(goal.x - 0.36 * sin, 0.34, goal.y - 0.36 * cos);
    station.lerp(tray, 1 - slide);
    station.y += Math.sin(Math.PI * slide) * 0.18;
    for (const [index, item] of items.entries()) {
      const packed = packedPosition(station, yaw * (1 - slide), index);
      const column = -0.36 + (index % 15) * 0.051;
      const row = Math.floor(index / 15);
      const shelfY = 0.20 + (row % 2) * 0.21;
      const depth = -0.39 + Math.floor(row / 2) * 0.09;
      place(item, T.MathUtils.lerp(packed.x, goal.x + column * cos + depth * sin, shelving),
        T.MathUtils.lerp(packed.y, shelfY, shelving), T.MathUtils.lerp(packed.z, goal.y - column * sin + depth * cos, shelving),
        yaw * (1 - slide) + direction * shelving, shelving * Math.PI / 2, T.MathUtils.lerp(0.30, 0.43, shelving));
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
    base: (code) => groups.get(code).base,
    inspect,
    load,
    deposit,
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
