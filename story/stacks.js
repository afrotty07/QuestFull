import * as T from '../flight/vendor/three-r187.min.js';
import { v } from '../flight/library.js?v=sixty1';
const { shelfLabel, booksPerShelf } = globalThis.LibraryQuestLesson;

// Shelf 3 is the ornate reading-room shelf, built around its 100 landing places.
const columns = [-6, 6, -10.4, 10.4, -14.8, 14.8, -19.2, 19.2, -23.6, 23.6];
const covers = [0x387977, 0x885365, 0x4e6489, 0xb38348, 0x766082, 0x497466, 0x9b594b, 0x465c73];
const rowSpacing = 5.1;
const unit = new T.BoxGeometry();
function numberPlates(scene, plates) {
  const canvas = document.createElement('canvas');
  canvas.width = 1280;
  canvas.height = 640;
  const c = canvas.getContext('2d'),
    points = [],
    uvs = [],
    indices = [];
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.font = 'bold 45px sans-serif';
  for (const { number, x, y, z } of plates) {
    const col = (number - 1) % 10,
      row = Math.floor((number - 1) / 10);
    const u = col * 128,
      w = row * 64;
    c.fillStyle = '#15323b';
    c.fillRect(u, w, 128, 64);
    c.strokeStyle = '#e6c275';
    c.lineWidth = 4;
    c.strokeRect(u + 4, w + 4, 120, 56);
    c.fillStyle = '#fff1bf';
    c.fillText(shelfLabel(number), u + 64, w + 34);
    const i = points.length / 3;
    points.push(x - 0.5, y - 0.24, z, x + 0.5, y - 0.24, z, x + 0.5, y + 0.24, z, x - 0.5, y + 0.24, z);
    const a = (u + 1) / 1280,
      b = (u + 127) / 1280,
      top = 1 - (w + 1) / 640,
      bottom = 1 - (w + 63) / 640;
    uvs.push(a, bottom, b, bottom, b, top, a, top);
    indices.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(points, 3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  scene.add(new T.Mesh(geo, new T.MeshBasicMaterial({ map, toneMapped: false })));
}

export function buildStacks(scene, routes) {
  const sourceSlots = new Map(),
    shelfBooks = new Map(),
    fronts = new Map(),
    plates = [];
  const material = new T.MeshStandardMaterial({ roughness: 0.82 });
  const transform = new T.Object3D(),
    tint = new T.Color();
  // Each aisle has its own batch so close-ups can cull the rest of the hall.
  let batch = [];
  function box(color, x, y, z, w, h, d) {
    batch.push([color, x, y, z, w, h, d]);
  }
  function mount() {
    const mesh = new T.InstancedMesh(unit, material, batch.length);
    batch.forEach(([color, x, y, z, w, h, d], i) => {
      transform.position.set(x, y, z);
      transform.scale.set(w, h, d);
      transform.updateMatrix();
      mesh.setMatrixAt(i, transform.matrix);
      mesh.setColorAt(i, tint.setHex(color));
    });
    mesh.computeBoundingSphere();
    scene.add(mesh);
    batch = [];
  }
  box(0x31454b, 0, -0.17, 23, 56, 0.2, 61);
  box(0x28545b, 0, -0.06, 29, 6.8, 0.075, 46);
  for (const x of [-3.26, 3.26]) box(0xc49e60, x, -0.014, 29, 0.07, 0.012, 46);
  // Brass compass roses run down the central reading aisle.
  const carpet = document.createElement('canvas');
  carpet.width = carpet.height = 256;
  const ink = carpet.getContext('2d');
  ink.translate(128, 128);
  for (const radius of [78, 90, 108]) {
    ink.beginPath();
    ink.arc(0, 0, radius, 0, Math.PI * 2);
    ink.lineWidth = radius === 90 ? 3 : 1.5;
    ink.strokeStyle = '#d5b782';
    ink.stroke();
  }
  for (let i = 0; i < 8; i++) {
    ink.save();
    ink.rotate((i * Math.PI) / 4);
    const r = i % 2 ? 54 : 96;
    ink.beginPath();
    ink.moveTo(0, -r);
    ink.lineTo(12, 0);
    ink.lineTo(0, 11);
    ink.fillStyle = '#dec78e';
    ink.fill();
    ink.beginPath();
    ink.moveTo(0, -r);
    ink.lineTo(-12, 0);
    ink.lineTo(0, 11);
    ink.fillStyle = '#8b9c80';
    ink.fill();
    ink.restore();
  }
  const sealTex = new T.CanvasTexture(carpet);
  sealTex.colorSpace = T.SRGBColorSpace;
  const sealGeo = new T.PlaneGeometry(4.3, 4.3);
  const sealMat = new T.MeshBasicMaterial({
    map: sealTex,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
  });
  for (let i = 0; i < 5; i++) {
    const seal = new T.Mesh(sealGeo, sealMat);
    seal.rotation.x = -Math.PI / 2;
    seal.position.set(0, 0.001, 9 + i * 9.6);
    scene.add(seal);
  }
  for (const x of [-27, 27]) {
    box(0x263e4d, x, 2.6, 23, 0.34, 5.2, 57);
    for (let j = 0; j < 11; j++) {
      const z = j * rowSpacing - 2;
      box(0x665446, x, 3.55, z, 0.65, 7.1, 0.7);
      box(0xdfbd75, x, 7.1, z, 0.89, 0.18, 0.94);
      box(0xffdc99, x, 7.52, z, 0.45, 0.7, 0.45);
    }
  }
  mount();
  const numbers = Array.from({ length: 100 }, (_, i) => i + 1).filter((n) => n !== 3);
  for (let first = 0; first < numbers.length; first += 10) {
    const aisle = Math.floor(first / 10),
      z = aisle * rowSpacing - 0.05;
    for (let col = 0; col < 10 && first + col < numbers.length; col++) {
      const number = numbers[first + col],
        x = columns[col],
        early = number <= 2;
      const visitors = routes.filter(([, from]) => from === number).length;
      const places = [],
        display = [];
      const shelfLevel = (row) => 0.22 + row * 0.74 + (row >= 2 ? 0.25 : 0);
      box(0x392e30, x, 2.01, z - 0.38, 3.41, 4.02, 0.12);
      box(0x8d6541, x, 4.25, z, 3.75, 0.16, 1.13);
      box(0xcaa66a, x, 4.34, z, 3.65, 0.045, 1.05);
      for (const side of [-1, 1]) {
        box(0x73513b, x + side * 1.74, 2.11, z, 0.14, 4.22, 0.92);
        box(0xac8855, x + side * 1.74, 2.11, z + 0.47, 0.028, 4.22, 0.021);
      }
      for (let row = 0; row <= 5; row++) {
        const y = shelfLevel(row);
        box(0x76523b, x, y - 0.065, z, 3.56, 0.13, 1.0);
        box(0xc8a267, x, y - 0.035, z + 0.505, 3.55, 0.019, 0.017);
      }
      plates.push({ number, x, y: 4.21, z: z + 0.59 });
      fronts.set(number, { x, y: 2.17, z: z + 0.61, w: 3.71, h: 4.25 });
      // The nine ordinary display books on shelf 1 plus its three visitors form the titled row.
      const displayCount = early ? 12 : 20 + visitors;
      const others = booksPerShelf + visitors - displayCount;
      const special = early
        ? (number === 1 ? [2, 6, 9] : [3, 8])
        : Array.from({ length: visitors }, (_, i) => Math.floor((i + 0.5) * displayCount / visitors));
      let ordinaryRow = 0;
      for (let row = 0; row < 5; row++) {
        const featured = row === 1;
        const count = featured ? displayCount : Math.floor(others / 4) + (ordinaryRow++ < others % 4 ? 1 : 0);
        const dx = 3.24 / count,
          base = shelfLevel(row);
        for (let j = 0; j < count; j++) {
          const bx = x + (j - (count - 1) / 2) * dx;
          if (featured && special.includes(j)) {
            const origin = v(bx, base + 0.405, z + 0.075);
            places.push(origin);
            display.push({ center: origin, height: 0.79, visitor: true });
            continue;
          }
          const height = 0.46 + ((j * 13 + number * 11 + row * 17) % 19) * 0.0098;
          const w = dx * (0.77 + ((j + number) % 4) * 0.045);
          const center = v(bx, base + height / 2, z + 0.03);
          box(covers[(j * 13 + number + row * 3) % covers.length], bx, center.y, center.z, w, height, 0.56);
          box(0xc6a672, bx, base + height * 0.8, z + 0.316, w * 0.9, 0.021, 0.012);
          if (featured) display.push({ center, height, visitor: false });
        }
      }
      sourceSlots.set(number, places);
      shelfBooks.set(number, display);
    }
    mount();
  }
  fronts.set(3, { x: 0, y: 2.66, z: 0.98, w: 7.94, h: 4.53 });
  numberPlates(scene, plates);
  return { sourceSlots, shelfBooks, fronts };
}

export function hallView(eye, aim, aspect) {
  aim.set(0, 1.4, 25);
  const distance = Math.max(1, 1.6 / aspect);
  eye.set(6.2 * distance, 1.4 + 50 * distance, 25 + 58 * distance);
}
