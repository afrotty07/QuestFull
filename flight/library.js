import * as T from './vendor/three-r187.min.js';

export const routes = [
  [3, 1],
  [19, 1],
  [54, 1],
  [8, 2],
  [77, 2],
  [14, 28],
  [26, 30],
  [35, 38],
  [48, 46],
  [63, 58],
  [82, 72],
  [91, 83],
  [96, 94],
];
export const v = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const colors = [0x3f897f, 0x974e54, 0x536d99, 0xbb8e54, 0x6c7886, 0x88618b, 0x467476, 0x9c694e];
const pi = Math.PI;
const wood = 0x60453d,
  trim = 0x99724e,
  brass = 0xd7a65c;
const object = new T.Object3D();
function matrix(x, y, z, w, h, d, rx = 0, ry = 0, rz = 0) {
  object.position.set(x, y, z);
  object.rotation.set(rx, ry, rz);
  object.scale.set(w, h, d);
  object.updateMatrix();
  return object.matrix.clone();
}
function texture(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  return map;
}
function star(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * pi) / 4,
      radius = i % 2 ? r * 0.18 : r;
    const px = x + Math.cos(a) * radius,
      py = y + Math.sin(a) * radius;
    if (i) ctx.lineTo(px, py);
    else ctx.moveTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}
function noise(i) {
  const n = Math.sin(i * 152.37 + 7.28) * 47358.53;
  return n - Math.floor(n);
}

function windowArt() {
  return texture(512, 740, (c, w, h) => {
    function arch() {
      c.beginPath();
      c.moveTo(22, h);
      c.lineTo(22, 263);
      c.bezierCurveTo(22, 144, 156, 63, 256, 14);
      c.bezierCurveTo(356, 63, 490, 144, 490, 263);
      c.lineTo(490, h);
      c.closePath();
    }
    c.save();
    arch();
    c.clip();
    const g = c.createRadialGradient(264, 226, 10, 256, 240, 500);
    g.addColorStop(0, '#72cad2');
    g.addColorStop(0.4, '#376e94');
    g.addColorStop(0.75, '#253f67');
    g.addColorStop(1, '#17374c');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 165; i++) {
      const x = noise(i + 6) * w,
        y = noise(i + 198) * h;
      star(c, x, y, i % 9 === 0 ? 5 : 1.8, '#d2f5f4');
    }
    const cx = 256,
      cy = 244;
    for (let i = 0; i < 20; i++) {
      const a = (i * pi) / 10,
        b = ((i + 1) * pi) / 10;
      c.beginPath();
      c.moveTo(cx, cy);
      c.arc(cx, cy, 170, a, b);
      c.closePath();
      c.fillStyle = i % 2 ? '#c2f6d719' : '#0a377248';
      c.fill();
      c.strokeStyle = '#e4dfad4d';
      c.lineWidth = 2;
      c.stroke();
    }
    for (const r of [58, 69, 111, 144, 152, 172]) {
      c.beginPath();
      c.arc(cx, cy, r, 0, 2 * pi);
      c.lineWidth = r === 172 ? 5 : 2;
      c.strokeStyle = '#e6c78b';
      c.stroke();
    }
    c.save();
    c.translate(cx, cy);
    c.rotate(-0.37);
    c.beginPath();
    c.arc(0, 0, 44, 0, 2 * pi);
    c.fillStyle = '#fbdf98';
    c.fill();
    c.beginPath();
    c.arc(13, -10, 38, 0, 2 * pi);
    c.fillStyle = '#5c9cae';
    c.fill();
    star(c, 21, -3, 10, '#fff0b1');
    c.restore();
    for (const x of [70, 126, 190, 322, 386, 442]) {
      c.beginPath();
      c.moveTo(x, h);
      c.lineTo(x, cy + Math.sqrt(Math.max(0, 172 ** 2 - (x - cx) ** 2)));
      c.strokeStyle = '#203c54';
      c.lineWidth = 7;
      c.stroke();
      c.strokeStyle = '#cebd87';
      c.lineWidth = 1.6;
      c.stroke();
    }
    c.restore();
    arch();
    c.strokeStyle = '#463c37';
    c.lineWidth = 17;
    c.stroke();
    arch();
    c.strokeStyle = '#d4ae72';
    c.lineWidth = 3;
    c.stroke();
  });
}
function floorArt() {
  return texture(1024, 1024, (c, w, h) => {
    c.fillStyle = '#23393e';
    c.fillRect(0, 0, w, h);
    for (let y = 0; y < 16; y++)
      for (let x = 0; x < 16; x++) {
        c.fillStyle = (x + y) % 2 ? '#2b4548' : '#273d43';
        c.fillRect(x * 64 + 1, y * 64 + 1, 62, 62);
      }
    c.translate(w / 2, h / 2);
    c.fillStyle = '#19373b';
    c.beginPath();
    c.arc(0, 0, 274, 0, pi * 2);
    c.fill();
    for (const r of [52, 105, 173, 211, 241, 250, 270]) {
      c.beginPath();
      c.arc(0, 0, r, 0, 2 * pi);
      c.strokeStyle = r === 250 ? '#b2935c' : '#897d5b';
      c.lineWidth = r === 250 ? 4 : 2;
      c.stroke();
    }
    for (let i = 0; i < 64; i++) {
      c.save();
      c.rotate((i * pi) / 32);
      c.fillStyle = '#c1a26c';
      c.fillRect(-1, 241, 2, i % 4 === 0 ? 14 : 5);
      c.restore();
    }
    for (let i = 0; i < 8; i++) {
      c.save();
      c.rotate((i * pi) / 4);
      const r = i % 2 ? 133 : 202;
      c.beginPath();
      c.moveTo(0, -r);
      c.lineTo(23, 0);
      c.lineTo(0, 24);
      c.lineTo(-23, 0);
      c.closePath();
      c.fillStyle = '#6b7862';
      c.fill();
      c.beginPath();
      c.moveTo(0, -r);
      c.lineTo(0, 24);
      c.lineTo(-23, 0);
      c.closePath();
      c.fillStyle = '#aa9166';
      c.fill();
      c.restore();
    }
  });
}
function plaque(text, hero) {
  return texture(240, 100, (c, w, h) => {
    c.fillStyle = hero ? '#183d43' : '#203238';
    c.fillRect(1, 1, w - 2, h - 2);
    c.strokeStyle = '#e4bc78';
    c.lineWidth = 4;
    c.strokeRect(4, 4, w - 8, h - 8);
    c.lineWidth = 1;
    c.strokeRect(10, 10, w - 20, h - 20);
    star(c, 24, 50, 7, '#f6dc9b');
    star(c, 216, 50, 7, '#f6dc9b');
    c.font = 'bold 67px sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = '#ffedbf';
    c.fillText(text, 120, 53);
  });
}
const editions = [
  { title: '星の航路', ink: '#194952', light: '#4a8b88', spine: 0x33736e },
  { title: '月のたより', ink: '#552f50', light: '#a25b79', spine: 0x975570 },
  { title: '海の地図', ink: '#253c65', light: '#597da2', spine: 0x496d98 },
  { title: '夜の旅人', ink: '#583526', light: '#af7650', spine: 0x996143 },
];
function coverArt(coverEditions, verticalTitles, columns, rows) {
  return texture(256 * columns, 384 * rows, (ctx) => {
    for (const [edition, { title, ink, light }] of coverEditions.entries()) {
      const w = 256,
        h = 384,
        c = ctx;
      c.save();
      c.translate((edition % columns) * w, Math.floor(edition / columns) * h);
      const g = c.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, light);
      g.addColorStop(0.55, ink);
      g.addColorStop(1, '#162b34');
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
      for (let k = 0; k < 3200; k++) {
        c.fillStyle = k % 2 ? '#ffe9b710' : '#080a1e18';
        c.fillRect(noise(k) * w, noise(k + 530) * h, 1 + noise(k + 42) * 2, 1);
      }
      c.strokeStyle = '#dcaf62';
      c.lineWidth = 3;
      c.strokeRect(10, 11, w - 20, h - 22);
      c.lineWidth = 1;
      c.strokeRect(18, 20, w - 36, h - 40);
      c.strokeRect(23, 25, w - 46, h - 50);
      for (const [x, y, angle] of [
        [22, 24, 0],
        [234, 24, pi * 0.5],
        [234, 360, pi],
        [22, 360, pi * 1.5],
      ]) {
        c.save();
        c.translate(x, y);
        c.rotate(angle);
        c.fillStyle = '#ce9f5d';
        c.beginPath();
        c.moveTo(0, 0);
        c.lineTo(34, 0);
        c.quadraticCurveTo(12, 8, 0, 34);
        c.closePath();
        c.fill();
        c.restore();
      }
      c.save();
      c.translate(128, 153);
      for (const radius of [48, 55, 67]) {
        c.beginPath();
        c.arc(0, 0, radius, 0, pi * 2);
        c.stroke();
      }
      for (let i = 0; i < 24; i++) {
        c.save();
        c.rotate((i * pi) / 12);
        c.fillStyle = '#f1cf80';
        c.fillRect(-1, 58, 2, i % 3 ? 4 : 12);
        c.restore();
      }
      if (edition === 0) star(c, 0, 0, 44, '#ffe0a1');
      if (edition === 1) {
        c.fillStyle = '#ffda91';
        c.beginPath();
        c.arc(0, 0, 35, 0, pi * 2);
        c.fill();
        c.fillStyle = ink;
        c.beginPath();
        c.arc(11, -8, 30, 0, pi * 2);
        c.fill();
        star(c, 21, -3, 9, '#ffdfa1');
      }
      if (edition === 2) {
        for (let i = 0; i < 4; i++) {
          c.beginPath();
          c.moveTo(-35, -19 + i * 12);
          c.bezierCurveTo(-13, -43 + i * 12, 8, 1 + i * 12, 35, -21 + i * 12);
          c.stroke();
        }
      }
      if (edition === 3) {
        const dots = [
          [-34, 17],
          [-12, -4],
          [5, 9],
          [20, -23],
          [34, -13],
        ];
        c.beginPath();
        dots.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
        c.stroke();
        dots.forEach(([x, y]) => star(c, x, y, 6, '#ffe6b0'));
      }
      c.restore();
      c.fillStyle = '#ffde9f';
      c.textAlign = 'center';
      c.font = 'bold 29px "Yu Mincho", serif';
      if (verticalTitles) {
        const letters = [...title];
        const step = Math.min(25, 160 / letters.length);
        c.fillStyle = '#182833';
        c.fillRect(107, 126, 42, 164);
        c.fillStyle = '#ffde9f';
        c.font = 'bold ' + step + 'px sans-serif';
        c.textBaseline = 'middle';
        letters.forEach((letter, index) => c.fillText(letter, 128, 128 + (index + 0.5) * step));
      } else {
        c.fillText(title, 128, 279, 226);
      }
      c.fillRect(75, 296, 106, 1);
      star(c, 128, 320, 7, '#efcc86');
      c.restore();
    }
  });
}
export function buildLibrary(scene, makeStacks, { bookRoutes = routes, movingTitles, destinationLabel = '3', shelfPlate = String } = {}) {
  const coverEditions = movingTitles
    ? movingTitles.map((title, i) => ({ ...editions[i % editions.length], title }))
    : editions;
  scene.background = new T.Color(0x122437);
  scene.fog = new T.FogExp2(0x19293e, makeStacks ? 0.008 : 0.027);
  scene.add(new T.HemisphereLight(0xffe9d2, 0x829ca4, 1.65));
  const key = new T.DirectionalLight(0xffdfab, 2.65);
  key.position.set(-7, 13, 10);
  scene.add(key);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -16, right: 16, top: 12, bottom: -10, near: 0.2, far: 46 });
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.normalBias = 0.025;
  key.shadow.bias = -0.00018;
  const rim = new T.DirectionalLight(0x88d8ff, 1.8);
  rim.position.set(8, 8, -4);
  scene.add(rim);
  const geometries = {
    box: new T.BoxGeometry(),
    globe: new T.SphereGeometry(0.5, 12, 9),
    pillar: new T.CylinderGeometry(0.5, 0.5, 1, 12),
    jewel: new T.OctahedronGeometry(0.55),
  };
  const materials = {
    solid: new T.MeshStandardMaterial({ roughness: 0.82 }),
    metal: new T.MeshStandardMaterial({ roughness: 0.45, metalness: 0.36 }),
    glow: new T.MeshBasicMaterial({ toneMapped: false }),
  };
  const batches = new Map();
  function part(shape, mat, col, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0) {
    const key = shape + '-' + mat;
    if (!batches.has(key)) batches.set(key, { shape, mat, items: [] });
    batches.get(key).items.push([matrix(x, y, z, w, h, d, rx, ry, rz), col]);
  }
  const box = (col, x, y, z, w, h, d) => part('box', 'solid', col, x, y, z, w, h, d);
  const gold = (x, y, z, w, h, d) => part('box', 'metal', brass, x, y, z, w, h, d);
  const flat = (map, w, h, x, y, z, transparent = false) => {
    const m = new T.Mesh(
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({
        map,
        transparent,
        alphaTest: transparent ? 0.04 : 0,
        depthWrite: !transparent,
        toneMapped: false,
      }),
    );
    m.position.set(x, y, z);
    scene.add(m);
    return m;
  };
  const floorMap = floorArt();
  const floor = new T.Mesh(
    new T.PlaneGeometry(34, 33),
    new T.MeshLambertMaterial({ map: floorMap, color: 0xb4c0bf }),
  );
  floor.rotation.x = -pi / 2;
  floor.position.set(0, -0.055, 2.3);
  floor.receiveShadow = true;
  scene.add(floor);
  box(0x213a44, 0, 6, -4.6, makeStacks ? 56 : 33, 15, 0.7);
  for (const side of makeStacks ? [] : [-1, 1]) {
    box(0x253b43, side * 15.2, 5.8, 2, 0.38, 12.1, 13);
    for (const z of [-2, 1, 4, 7]) {
      box(0x495355, side * 14.88, 4.6, z, 0.43, 9.2, 0.48);
      gold(side * 14.65, 4.6, z, 0.02, 9.2, 0.05);
      box(trim, side * 14.7, 0.69, z, 0.73, 1.35, 0.82);
    }
  }
  const glass = windowArt();
  for (const [x, w, h] of [
    [0, 6.5, 10.1],
    [-7.2, 4.4, 8.3],
    [7.2, 4.4, 8.3],
    [-13.2, 3.2, 8.1],
    [13.2, 3.2, 8.1],
    ...(makeStacks ? [[-19, 4.3, 9.1],[19, 4.3, 9.1],[-24.3, 3.3, 8.4],[24.3, 3.3, 8.4]] : []),
  ]) {
    flat(glass, w, h, x, 0.5 + h / 2, -4.12, true);
  }
  for (const x of [-15, -11, -4.4, 4.4, 11, 15]) {
    part('pillar', 'solid', 0x425055, x, 4.6, -3.85, 0.45, 9.2, 0.55);
    for (const y of [0.32, 4.6, 8.8]) part('pillar', 'metal', brass, x, y, -3.85, 0.67, 0.14, 0.7);
    for (const offset of [-0.23, 0.23]) gold(x + offset, 4.8, -3.65, 0.03, 8.8, 0.04);
  }
  // Each small shelf is a physical launch point. All coordinates are in the same room.
  const stacks = makeStacks?.(scene, bookRoutes);
  const sourceSlots = stacks?.sourceSlots ?? new Map();
  const shelfBooks = stacks?.shelfBooks ?? new Map();
  const centers = [
    [1, -6.0, 1.03, -0.05],
    [2, 6.0, 1.03, -0.05],
    [28, -6, 3.35, -0.05],
    [30, 6, 3.35, -0.05],
    [38, -9.65, 0.92, -1.35],
    [46, 9.65, 0.92, -1.35],
    [58, -9.65, 2.86, -1.35],
    [72, 9.65, 2.86, -1.35],
    [83, -9.65, 4.8, -1.35],
    [94, 9.65, 4.8, -1.35],
  ];
  function standing(x, base, z, w, h, d, col, seed) {
    box(col, x, base + h / 2, z, w, h, d);
    for (const fy of [0.12, 0.82, 0.88]) gold(x, base + h * fy, z + d / 2 + 0.005, w * 0.95, 0.015, 0.014);
    box(0xd2bb8c, x, base + h + 0.006, z - 0.025, w * 0.66, 0.012, d * 0.83);
    if (seed % 3 === 0) gold(x, base + h * 0.52, z + d / 2 + 0.008, w * 0.52, 0.045, 0.014);
  }
  for (const [x, z, height] of stacks ? [] : [
    [-6, -0.05, 4.9],
    [6, -0.05, 4.9],
    [-9.65, -1.35, 6.34],
    [9.65, -1.35, 6.34],
  ]) {
    for (const side of [-1, 1]) {
      const sx = x + side * 1.63;
      box(wood, sx, height / 2, z - 0.29, 0.19, height, 0.55);
      gold(sx, height / 2, z - 0.006, 0.04, height, 0.02);
      box(trim, sx, 0.26, z - 0.1, 0.38, 0.44, 0.79);
      box(trim, sx, height - 0.08, z - 0.1, 0.34, 0.14, 0.75);
    }
    box(wood, x, 0.18, z - 0.1, 3.62, 0.24, 1.15);
  }
  for (const [num, x, base, z] of stacks ? [] : centers) {
    const w = 3.24,
      h = 1.34;
    box(0x382e32, x, base + h * 0.45, z - 0.46, w, h, 0.12);
    for (const y of [base - 0.1, base + h]) {
      box(wood, x, y, z, w + 0.16, 0.2, 1.03);
      gold(x, y + 0.035, z + 0.523, w + 0.15, 0.029, 0.035);
    }
    for (const side of [-1, 1]) {
      box(trim, x + (side * w) / 2, base + h / 2, z, 0.14, h, 1);
      gold(x + (side * w) / 2, base + h / 2, z + 0.5, 0.025, h, 0.018);
    }
    flat(plaque(shelfPlate(num), false), 0.71, 0.295, x, base + h + 0.018, z + 0.56);
    const count = bookRoutes.filter((r) => r[1] === num).length;
    const special = count === 3 ? [2, 6, 9] : count === 2 ? [3, 8] : [5];
    const places = [];
    const spines = [];
    for (let i = 0; i < 12; i++) {
      const sx = x + (i - 5.5) * 0.242;
      if (special.includes(i)) {
        const origin = v(sx, base + 0.405, z + 0.075);
        places.push(origin);
        spines.push({center: origin, height: 0.79, visitor: true});
        continue;
      }
      const height = 0.62 + noise(i * 13 + num) * 0.43;
      spines.push({center: v(sx, base + height / 2, z + 0.03), height, visitor: false});
      standing(
        sx,
        base,
        z + 0.03,
        0.19 + noise(i + num) * 0.036,
        height,
        0.57,
        colors[(i + num) % 8],
        i,
      );
    }
    sourceSlots.set(num, places);
    shelfBooks.set(num, spines);
  }
  const missing = new Set(bookRoutes.map((r) => r[0]));
  const destination = new Map();
  const start = 0.6,
    dz = 0.2;
  box(0x2d3231, 0, 2.53, dz - 0.5, 7.53, 4.4, 0.18);
  for (let row = 0; row <= 4; row++) {
    const y = start + row * 0.99 - 0.09;
    box(wood, 0, y, dz, 7.74, 0.18, 1.16);
    gold(0, y + 0.027, dz + 0.59, 7.72, 0.032, 0.03);
  }
  for (let row = 0; row < 4; row++)
    for (let c = 0; c < 25; c++) {
      const place = row * 25 + c + 1,
        x = (c - 12) * 0.288,
        base = start + row * 0.99;
      if (missing.has(place)) {
        destination.set(place, v(x, base + 0.405, dz + 0.1));
        continue;
      }
      standing(
        x,
        base,
        dz + 0.075,
        0.218 + noise(place) * 0.045,
        0.65 + noise(place + 111) * 0.21,
        0.64,
        colors[(place * 7 + row) % 8],
        place,
      );
    }
  for (const x of [-3.81, 3.81]) {
    box(trim, x, 2.6, dz, 0.2, 4.4, 1.28);
    gold(x, 2.6, dz + 0.65, 0.052, 4.15, 0.025);
    part('pillar', 'metal', brass, x, 4.86, dz, 0.27, 0.24, 0.27);
    part('jewel', 'metal', 0xe6b666, x, 5.14, dz, 0.27, 0.5, 0.27);
  }
  box(wood, 0, 0.26, dz, 8.03, 0.39, 1.42);
  box(trim, 0, 4.66, dz, 8.01, 0.19, 1.31);
  gold(0, 4.78, dz + 0.57, 7.95, 0.05, 0.055);
  flat(plaque(destinationLabel, true), 1.25, 0.53, 0, 4.81, dz + 0.71);
  const floorGlow = texture(128, 128, (c, w, h) => {
    const g = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(255,249,197,1)');
    g.addColorStop(0.11, 'rgba(255,219,156,.86)');
    g.addColorStop(0.27, 'rgba(255,198,122,.39)');
    g.addColorStop(1, 'rgba(255,177,94,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
  });
  const lampMat = new T.SpriteMaterial({
    map: floorGlow,
    blending: T.AdditiveBlending,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
  });
  for (const [x, y, z] of [
    [-4.25, 6.12, 0.7],
    [4.25, 6.12, 0.7],
    [-8, 6.9, -1],
    [8, 6.9, -1],
    [-12.5, 5.45, 0.8],
    [12.5, 5.45, 0.8],
  ]) {
    part('pillar', 'metal', brass, x, y + 2, z, 0.026, 3.5, 0.026);
    part('jewel', 'glow', 0xffe2a0, x, y, z, 0.38, 0.66, 0.38);
    for (const s of [-1, 1]) part('jewel', 'metal', brass, x, y + s * 0.35, z, 0.59, 0.22, 0.59);
    for (const sx of [-0.18, 0.18]) gold(x + sx, y, z + 0.11, 0.025, 0.48, 0.025);
    const glow = new T.Sprite(lampMat);
    glow.position.set(x, y, z);
    glow.scale.setScalar(1.95);
    scene.add(glow);
  }
  for (const { shape, mat, items } of batches.values()) {
    const inst = new T.InstancedMesh(geometries[shape], materials[mat], items.length);
    inst.castShadow = mat !== 'glow';
    inst.receiveShadow = mat !== 'glow';
    items.forEach(([m, c], i) => {
      inst.setMatrixAt(i, m);
      inst.setColorAt(i, new T.Color(c));
    });
    scene.add(inst);
  }
  // The covers, page block, foil and spine stay together as each volume turns.
  const moving = bookRoutes.map(([place, from], i) => {
    const origin = sourceSlots.get(from).shift(),
      goal = destination.get(place);
    return { place, from, origin, goal, i, title: coverEditions[i % coverEditions.length].title, group: new T.Object3D() };
  });
  const columns = Math.min(8, coverEditions.length);
  const rows = Math.ceil(coverEditions.length / columns);
  const cover = coverArt(coverEditions, Boolean(movingTitles), columns, rows);
  const coverMaterial = new T.MeshBasicMaterial({ map: cover, toneMapped: false });
  const face = new T.PlaneGeometry(0.62, 0.77);
  face.setAttribute(
    'edition',
    new T.InstancedBufferAttribute(new Float32Array(moving.map((b) => b.i % coverEditions.length)), 1),
  );
  coverMaterial.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'attribute float edition;\n' +
      shader.vertexShader.replace(
        '#include <uv_vertex>',
        `#include <uv_vertex>
         vMapUv.x = (vMapUv.x + mod(edition, ${columns}.0)) / ${columns}.0;
         vMapUv.y = (vMapUv.y + ${rows - 1}.0 - floor(edition / ${columns}.0)) / ${rows}.0;`,
      );
  };
  const pieces = [];
  function piecesOf(shape, material, local, color) {
    const mesh = new T.InstancedMesh(shape, material, moving.length);
    mesh.frustumCulled = false;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    for (let i = 0; i < moving.length; i++)
      mesh.setColorAt(i, new T.Color(typeof color === 'function' ? color(i) : color));
    scene.add(mesh);
    pieces.push({ mesh, local });
  }
  const block = (col, x, y, z, w, h, d, mat = materials.solid) =>
    piecesOf(geometries.box, mat, matrix(x, y, z, w, h, d), col);
  block(0xeed7a5, 0, 0, -0.016, 0.178, 0.741, 0.564);
  for (const side of [-1, 1]) {
    block((i) => editions[i % 4].spine, side * 0.103, 0, 0, 0.03, 0.79, 0.63);
    piecesOf(face, coverMaterial, matrix(side * 0.12, 0, 0, 1, 1, 1, 0, (side * pi) / 2), 0xffffff);
  }
  block((i) => editions[i % 4].spine, 0, 0, 0.293, 0.232, 0.79, 0.066);
  for (const y of [-0.31, -0.255, 0.245, 0.305])
    block(0xe2b66a, 0, y, 0.33, 0.222, 0.021, 0.014, materials.metal);
  piecesOf(geometries.jewel, materials.glow, matrix(0, 0.014, 0.342, 0.118, 0.21, 0.055), 0xffdc7c);
  for (const y of [-0.17, 0.03, 0.24]) block(0xbda478, 0, y, -0.301, 0.161, 0.009, 0.009);
  const tmp = new T.Matrix4();
  function syncBooks() {
    for (const book of moving) {
      book.group.updateMatrix();
      for (const part of pieces)
        part.mesh.setMatrixAt(book.i, tmp.multiplyMatrices(book.group.matrix, part.local));
    }
    for (const part of pieces) part.mesh.instanceMatrix.needsUpdate = true;
  }
  // Lit outlines make the empty slots legible even before the books leave the wings.
  const frames = [];
  for (const book of moving) {
    const p = book.goal,
      x = p.x,
      y = p.y,
      z = p.z + 0.37;
    const a = 0.126,
      b = 0.405;
    frames.push(
      x - a,
      y - b,
      z,
      x + a,
      y - b,
      z,
      x + a,
      y - b,
      z,
      x + a,
      y + b,
      z,
      x + a,
      y + b,
      z,
      x - a,
      y + b,
      z,
      x - a,
      y + b,
      z,
      x - a,
      y - b,
      z,
    );
  }
  const fg = new T.BufferGeometry();
  fg.setAttribute('position', new T.Float32BufferAttribute(frames, 3));
  const gaps = new T.LineSegments(
    fg,
    new T.LineBasicMaterial({ color: 0xffe095, transparent: true, opacity: 0.85, toneMapped: false }),
  );
  scene.add(gaps);
  return { moving, syncBooks, gaps, shelfBooks, stacks, glow: floorGlow };
}
