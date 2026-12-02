// Painted scenery and folded paper pieces share the same ink and gilded edges.
import * as T from '../flight/vendor/three-r187.min.js';
import { bookCounts } from './levels.js?v=6';

export const encyclopediaCover = '#235f66';

function illustration(w, h, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext('2d'));
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  const material = new T.MeshBasicMaterial({
    map,
    transparent: true,
    alphaTest: 0.03,
    side: T.DoubleSide,
    toneMapped: false,
  });
  return material;
}

function polygon(ctx, points, fill, outline) {
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (outline) {
    ctx.strokeStyle = outline;
    ctx.lineWidth = 3;
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
}
function star(ctx, x, y, radius, color) {
  const points = Array.from({ length: 8 }, (_, i) => {
    const angle = (Math.PI * i) / 4;
    const r = i % 2 ? radius * 0.25 : radius;
    return [x + Math.cos(angle) * r, y + Math.sin(angle) * r];
  });
  polygon(ctx, points, color);
}
function ellipse(ctx, x, y, rx, ry, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function windowPainting(ctx, night) {
  const w = 1536,
    h = 512;
  const wall = ctx.createLinearGradient(0, 0, 0, h);
  wall.addColorStop(0, night ? '#0c172d' : '#122a37');
  wall.addColorStop(1, night ? '#3b3a56' : '#59463e');
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, w, h);
  const sky = ctx.createLinearGradient(0, 32, 0, 455);
  sky.addColorStop(0, night ? '#151c48' : '#283759');
  sky.addColorStop(0.5, night ? '#243a70' : '#977096');
  sky.addColorStop(1, night ? '#4e628c' : '#f4b27e');
  for (let k = 0; k < 5; k++) {
    const x = ((k + 0.5) * w) / 5,
      r = 113;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x - r, 470);
    ctx.lineTo(x - r, 176);
    ctx.bezierCurveTo(x - r, 112, x - 48, 59, x, 31);
    ctx.bezierCurveTo(x + 48, 59, x + r, 112, x + r, 176);
    ctx.lineTo(x + r, 470);
    ctx.closePath();
    ctx.fillStyle = sky;
    ctx.fill();
    ctx.strokeStyle = '#d7ab68';
    ctx.lineWidth = 12;
    ctx.stroke();
    ctx.clip();
    if (k === 1) {
      ellipse(ctx, x + 34, 143, 24, 24, night ? '#fff4bb' : '#ffdfa4');
      ellipse(ctx, x + 45, 135, 21, 21, night ? '#293b73' : '#69547c');
    }
    for (let i = 0; i < (night ? 42 : 17); i++) {
      star(ctx, x - r + ((i * 77 + 17 * k) % 226), 72 + ((i * 71 + k * 57) % 202), i % 4 ? 2.1 : 6, '#ffedbd');
    }
    for (let j = 0; j < 2; j++) {
      const line = [[x - r - 5, 480]];
      for (let i = -1; i <= 13; i++)
        line.push([
          x - r + i * 20,
          307 + j * 52 + Math.sin((i + k * 11) * 0.5 + j) * 32 + Math.cos(i * 1.8) * 10,
        ]);
      polygon(
        ctx,
        [...line, [x + r + 10, 480]],
        night ? ['#3d4e72', '#2a3854'][j] : ['#826d89', '#595d77'][j],
      );
    }
    ctx.strokeStyle = '#b99164';
    ctx.lineWidth = 3;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(x + side * 53, 461);
      ctx.lineTo(x + side * 53, 156);
      ctx.quadraticCurveTo(x + side * 51, 106, x, 80);
      ctx.stroke();
    }
    ctx.strokeRect(x - r, 284, 2 * r, 3);
    star(ctx, x, 82, 15, '#ffe8a3');
    ctx.restore();
    ctx.fillStyle = '#a47b4f';
    ctx.fillRect(x - r - 14, 474, 2 * r + 28, 7);
  }
}
function cutouts(ctx, type) {
  const cream = '#fff1bf',
    teal = '#245d62',
    ochre = '#d47a43';
  if (type === 'fox') {
    polygon(
      ctx,
      [
        [40, 115],
        [10, 94],
        [18, 69],
        [48, 81],
        [60, 63],
        [94, 77],
        [105, 116],
      ],
      ochre,
      cream,
    );
    polygon(
      ctx,
      [
        [53, 59],
        [45, 15],
        [70, 33],
        [91, 31],
        [111, 13],
        [106, 57],
        [82, 80],
      ],
      '#dd7844',
      cream,
    );
    polygon(
      ctx,
      [
        [54, 47],
        [81, 61],
        [106, 44],
        [82, 75],
      ],
      cream,
    );
    ellipse(ctx, 67, 45, 3, 3, teal);
    ellipse(ctx, 94, 44, 3, 3, teal);
    ellipse(ctx, 81, 61, 4, 3, teal);
  } else if (type === 'train') {
    polygon(
      ctx,
      [
        [7, 89],
        [7, 65],
        [15, 65],
        [15, 44],
        [74, 44],
        [74, 24],
        [111, 24],
        [111, 89],
      ],
      teal,
      cream,
    );
    ctx.fillStyle = ochre;
    ctx.fillRect(12, 74, 99, 9);
    ctx.fillRect(24, 26, 12, 19);
    ctx.fillStyle = cream;
    ctx.fillRect(81, 33, 19, 18);
    for (const x of [25, 52, 93]) {
      ellipse(ctx, x, 92, 12, 12, cream);
      ellipse(ctx, x, 92, 7, 7, teal);
    }
    ellipse(ctx, 30, 14, 7, 5, cream);
    ellipse(ctx, 45, 8, 5, 4, cream);
  } else {
    star(ctx, 21, 30, 13, cream);
    star(ctx, 110, 74, 13, cream);
    star(ctx, 87, 11, 8, cream);
    ellipse(ctx, 65, 57, 31, 31, '#e4a349');
    ctx.save();
    ctx.translate(64, 58);
    ctx.rotate(-0.43);
    ctx.beginPath();
    ctx.ellipse(0, 0, 51, 10, 0, 0, Math.PI * 2);
    ctx.strokeStyle = cream;
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.restore();
  }
}

export function makeRewardLetter() {
  const material = illustration(600, 384, ctx => {
    const paper = ctx.createLinearGradient(0, 0, 0, 384);
    paper.addColorStop(0, '#fff8dd');
    paper.addColorStop(1, '#e5c58d');
    ctx.fillStyle = paper;
    ctx.beginPath();
    ctx.roundRect(3, 3, 594, 378, 16);
    ctx.fill();
    const line = '#b79a61';
    polygon(ctx, [[12, 371], [300, 154], [588, 371]], '#f8e5b9', line);
    polygon(ctx, [[12, 14], [588, 14], [328, 219], [272, 219]], '#fff5d4', line);
    ctx.strokeStyle = line;
    ctx.lineWidth = 5;
    ctx.strokeRect(17, 17, 566, 350);
    ellipse(ctx, 300, 210, 49, 45, '#8c3936');
    ellipse(ctx, 300, 208, 41, 38, '#a94e48');
    star(ctx, 300, 208, 25, '#ffe6a9');
    star(ctx, 76, 318, 13, '#b08945');
    star(ctx, 526, 71, 13, '#b08945');
  });
  const mesh = new T.Mesh(new T.PlaneGeometry(1, .64), material);
  mesh.visible = false;
  return { mesh, image: material.map.image.toDataURL('image/png') };
}

export function makeStoryProps() {
  const plane = new T.PlaneGeometry(1, 1);
  const dusk = illustration(1536, 512, (c) => windowPainting(c, false));
  const nightSky = illustration(1536, 512, (c) => windowPainting(c, true));
  const scenery = new T.Group();
  const skies = [dusk, nightSky].map((material, index) => {
    const mesh = new T.Mesh(plane, material);
    mesh.scale.set(13.2, 4.4, 1);
    mesh.position.z = index * 0.008;
    mesh.renderOrder = index;
    scenery.add(mesh);
    return mesh;
  });
  const book = new T.Group();
  const block = new T.BoxGeometry();
  const cloth = new T.MeshStandardMaterial({ color: encyclopediaCover });
  const leaf = new T.MeshStandardMaterial({ color: '#ffedb8' });
  const gilding = new T.MeshBasicMaterial({ color: '#d59d4c' });
  const halves = [-1, 1].map((side) => {
    const pivot = new T.Group();
    book.add(pivot);
    for (const [mat, width, height, depth, y] of [
      [cloth, 0.42, 0.028, 0.57, 0],
      [leaf, 0.398, 0.03, 0.53, 0.031],
    ]) {
      const slab = new T.Mesh(block, mat);
      slab.scale.set(width, height, depth);
      slab.position.set((side * width) / 2, y, 0);
      pivot.add(slab);
    }
    for (let i = 0; i < 4; i++) {
      const rule = new T.Mesh(block, gilding);
      rule.scale.set(i === 3 ? 0.16 : 0.27, 0.004, 0.008);
      rule.position.set(side * 0.2, 0.049, 0.085 + i * 0.042);
      pivot.add(rule);
    }
    return pivot;
  });
  const cards = ['fox', 'planet', 'train'].map((name, i) => {
    const pivot = new T.Group();
    pivot.position.set((i - 1) * 0.27, 0.054, i === 1 ? -0.15 : 0.01);
    const card = new T.Mesh(
      plane,
      illustration(128, 128, (c) => cutouts(c, name)),
    );
    const size = i === 1 ? 0.46 : 0.34;
    card.scale.set(size, size, 1);
    card.position.y = size / 2;
    pivot.add(card);
    book.add(pivot);
    return pivot;
  });
  return {
    scenery,
    book,
    nightfall(t) {
      skies[1].visible = t > 0;
      nightSky.opacity = t;
    },
    unfold(t) {
      book.visible = t > 0;
      halves.forEach((half, i) => {
        half.rotation.z = (i ? 1 : -1) * (1 - t) * 1.44;
      });
      cards.forEach((card, i) => {
        const rise = T.MathUtils.smoothstep(t, 0.22 + i * 0.07, 0.9);
        card.scale.setScalar(rise);
        card.rotation.x = (1 - rise) * -1.47;
      });
    },
  };
}

const portraits = new Map();
export function fallbackScenery(canvas, shot, opened = false) {
  canvas.hidden = false;
  const token = {};
  canvas.frame = token;
  canvas.width = 900;
  canvas.height = 460;
  const ctx = canvas.getContext('2d');
  function character(src, x, y, height) {
    if (!portraits.has(src)) {
      const img = new Image();
      portraits.set(src, img);
      img.src = src;
    }
    const img = portraits.get(src);
    if (img.naturalWidth) ctx.drawImage(img, x, y, (height * img.naturalWidth) / img.naturalHeight, height);
    else if (!img.complete)
      img.addEventListener(
        'load',
        () => {
          if (canvas.frame === token && !canvas.hidden) paint();
        },
        { once: true },
      );
  }
  function paint() {
    const night = shot === 3;
    ctx.save();
    ctx.scale(900 / 1536, 275 / 512);
    windowPainting(ctx, night);
    ctx.restore();
    ctx.fillStyle = '#5a3936';
    ctx.fillRect(0, 270, 900, 190);
    ctx.fillStyle = '#8e684c';
    ctx.fillRect(45, 327, 740, 18);
    for (const x of [68, 737]) ctx.fillRect(x, 341, 19, 119);
    if (!night) {
      const bindings = ['#946284', '#477d7b', '#a96744', '#5d6982', '#8d813f'];
      for (let col = 0; col < 10; col++) {
        for (let i = 0; i < bookCounts[col]; i++) {
          const x = 77 + col * 63 + Math.sin(i * 0.4 + col) * 4,
            y = 324 - i * 5.5;
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(Math.sin(i * 5 + col) * 0.06);
          ctx.fillStyle = col === 0 && i === bookCounts[0] - 1 ? encyclopediaCover : bindings[(i + col) % 5];
          ctx.fillRect(-18, -5, 58, 6);
          ctx.fillStyle = '#f7e2b8';
          ctx.fillRect(-15, -3, 47, 2);
          ctx.restore();
        }
      }
    }
    if (shot === 4) {
      character('../assets/bookrin-thanks.webp', 448, 238, 153);
      character('../assets/libel.webp', 699, 238, 157);
      character('./assets/owl.webp', 531, 224, 217);
      return;
    }
    character(
      '../assets/' + (night ? 'bookrin-thanks' : 'bookrin-worried') + '.webp',
      night ? 155 : 320,
      244,
      174,
    );
    if (shot > 1) {
      character('../assets/libel.webp', 500, 238, 166);
      character('./assets/owl.webp', 22, 320, 109);
    }
    if (opened) {
      ctx.fillStyle = encyclopediaCover;
      ctx.fillRect(270, 300, 225, 18);
      ctx.fillStyle = '#fff1bf';
      ctx.fillRect(277, 296, 211, 15);
      ['fox', 'planet', 'train'].forEach((name, i) => {
        ctx.save();
        ctx.translate(280 + i * 69, 234);
        ctx.scale(0.55, 0.55);
        cutouts(ctx, name);
        ctx.restore();
      });
    }
  }
  paint();
}
