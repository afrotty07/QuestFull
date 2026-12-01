import * as T from '../flight/vendor/three-r187.min.js';
import { buildLibrary, v } from '../flight/library.js?v=sixty1';
import { makeFlight, duration } from '../flight/flight.js?v=sixty1';

import { buildStacks, hallView } from './stacks.js?v=sixty1';
import { loadGuides } from './guides.js?v=stars1';

const { classes, readingShelves, classifiedRoutes, classOfShelf, shelfLabel, homeShelf, booksPerShelf } = globalThis.LibraryQuestLesson;
const homeOffset = (homeShelf - 1) * booksPerShelf;
const ease = T.MathUtils.smoothstep;
const homecomingSeconds = 8.2;
const covers = ['#355e53', '#714756', '#354f76', '#785231', '#61436d', '#3a6353', '#804d42', '#35616c'];

function ink(width, height, paint) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  paint(canvas.getContext('2d'), width, height);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  return map;
}
function panel(parent, w, h, map, x, y, z) {
  const mesh = new T.Mesh(
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({ map, toneMapped: false, transparent: true }),
  );
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}
function box(parent, color, x, y, z, w, h, d) {
  const mesh = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshStandardMaterial({ color, roughness: 0.72 }));
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}
const counterZ = 6.7;
const bookWidth = 0.34;
const bookHeight = 1.09;
const bookDepth = 0.77;
const bookSpineZ = bookDepth / 2 + 0.02;
function counterPosition(shelf, rank, tall) {
  const section = readingShelves.indexOf(shelf);
  const x = (tall ? 0 : section % 2 ? 2.03 : -2.03) + (rank - 1) * 1.13;
  const base = tall ? 0.65 + (3 - section) * 1.68 : section < 2 ? 2.34 : 0.68;
  return v(x, base + bookHeight / 2, counterZ);
}
function readingCounter(scene, books, tall) {
  const root = new T.Group();
  scene.add(root);
  const wood = '#744c3b',
    brass = '#bd9557';
  for (const shelf of readingShelves) {
    const pos = counterPosition(shelf, 1, tall);
    const base = pos.y - bookHeight / 2;
    box(root, '#363738', pos.x, base + 0.71, counterZ - 0.76, 3.96, 1.49, 0.11);
    box(root, wood, pos.x, base - 0.09, counterZ, 4.05, 0.18, 1.62);
    box(root, brass, pos.x, base - 0.065, counterZ + 0.815, 4.01, 0.024, 0.022);
    const label = ink(680, 65, (c, w, h) => {
      c.fillStyle = '#19383d';
      c.fillRect(0, 0, w, h);
      c.strokeStyle = '#e7c47d';
      c.lineWidth = 4;
      c.strokeRect(2, 2, w - 4, h - 4);
      c.fillStyle = '#fff0c2';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.font = 'bold 43px sans-serif';
      c.fillText(shelfLabel(shelf) + '  ' + classes[classOfShelf(shelf)].name, w / 2, h / 2 + 2, w - 35);
    });
    panel(root, 2.65, 0.28, label, pos.x, base + 1.35, counterZ + 0.85);
  }
  const rise = tall ? 3.36 : 0,
    span = tall ? 4.24 : 8.4;
  for (const x of tall ? [-2.05, 2.05] : [-4.06, 0, 4.06]) {
    box(root, wood, x, 1.95 + rise / 2, counterZ, 0.14, 3.78 + rise, 1.67);
    box(root, brass, x, 1.98 + rise / 2, counterZ + 0.844, 0.025, 3.55 + rise, 0.022);
  }
  box(root, wood, 0, 3.93 + rise, counterZ, span, 0.17, 1.72);
  box(root, brass, 0, 4.02 + rise, counterZ, span - 0.15, 0.035, 1.68);
  box(root, wood, 0, 0.36, counterZ, span - 0.02, 0.3, 1.69);
  const sort = (book) => (book.shelf === book.home ? 0 : 1);
  for (const shelf of readingShelves) {
    const residents = books.filter((b) => b.shelf === shelf).sort((a, b) => sort(a) - sort(b));
    residents.forEach((book, index) => {
      const group = new T.Group();
      group.position.copy(counterPosition(shelf, index, tall));
      root.add(group);
      const cover = covers[(book.id - 1) % covers.length];
      box(group, '#eedbb0', 0, 0, -0.02, bookWidth - 0.062, bookHeight - 0.07, bookDepth - 0.09);
      for (const side of [-1, 1]) {
        box(group, cover, side * (bookWidth / 2 - 0.014), 0, 0, 0.028, bookHeight, bookDepth);
      }
      box(group, cover, 0, 0, bookDepth / 2, bookWidth, bookHeight, 0.03);
      panel(group, bookWidth, bookHeight, readingSpine(book, cover), 0, 0, bookSpineZ);
      book.mesh = group;
      book.rest = group.position.clone();
    });
  }
  return root;
}
function readingSpine(book, cover) {
  return ink(154, 490, (c, w, h) => {
    c.fillStyle = cover;
    c.fillRect(0, 0, w, h);
    c.strokeStyle = '#eacb89';
    c.lineWidth = 7;
    c.strokeRect(8, 8, w - 16, h - 16);
    const letters = [...book.title];
    const step = Math.min(64, 358 / letters.length);
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = '#fff5dc';
    c.font = 'bold ' + step + 'px sans-serif';
    letters.forEach((letter, index) => {
      const smallKana = 'ぁぃぅぇぉっゃゅょァィゥェォッャュョ'.includes(letter);
      c.fillText(letter, w / 2 + (smallKana ? step * 0.15 : 0), 24 + (index + 0.5) * step);
    });
    c.fillStyle = '#fff8e3';
    c.fillRect(12, h - 79, 78, 62);
    c.fillStyle = '#193332';
    c.font = 'bold 45px sans-serif';
    c.fillText(shelfLabel(book.home), 51, h - 47, 73);
  });
}
function uprightPaint(title, home, visitor) {
  return ink(132, 540, (c, w, h) => {
    c.fillStyle = visitor ? '#194d51' : '#304347';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = visitor ? '#ffe296' : '#ae9876';
    c.lineWidth = 5;
    c.strokeRect(3, 3, w - 6, h - 6);
    const chars = [...title];
    const size = Math.min(81, 350 / chars.length);
    c.fillStyle = '#fff1d1';
    c.font = 'bold ' + size + 'px serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    chars.forEach((ch, i) => c.fillText(ch, w / 2, 42 + (i + 0.5) * size));
    c.fillStyle = visitor ? '#ffdd85' : '#faefd7';
    c.fillRect(15, h - 107, w - 30, 84);
    c.fillStyle = '#1e3430';
    c.font = 'bold 72px sans-serif';
    c.fillText(shelfLabel(home), w / 2, h - 61, 94);
  });
}
function markerMap() {
  return ink(128, 128, (c, w, h) => {
    c.translate(w / 2, h / 2);
    const glow = c.createRadialGradient(0, 0, 4, 0, 0, 60);
    glow.addColorStop(0, 'rgba(255,255,220,.85)');
    glow.addColorStop(1, 'rgba(255,230,145,0)');
    c.fillStyle = glow;
    c.fillRect(-64, -64, 128, 128);
    c.fillStyle = 'white';
    c.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5 - Math.PI / 2,
        r = i % 2 ? 17 : 44;
      const x = Math.cos(a) * r,
        y = Math.sin(a) * r;
      if (i) c.lineTo(x, y);
      else c.moveTo(x, y);
    }
    c.closePath();
    c.fill();
  });
}

export async function openRoom(canvas, buttons, smallBooks, catalogue, pick) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'low-power',
    stencil: false,
  });
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.13;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(36, 1, 0.08, 450);
  const guidesReady = loadGuides(scene);
  const library = buildLibrary(scene, buildStacks, {
      bookRoutes: classifiedRoutes,
      movingTitles: classifiedRoutes.map(([place]) => catalogue[homeOffset + place - 1].title),
      destinationLabel: shelfLabel(homeShelf),
    }),
    flight = makeFlight(scene, camera, library, hallView);
  const tall = canvas.clientWidth < 610 && canvas.clientHeight > canvas.clientWidth;
  const counter = readingCounter(scene, smallBooks, tall);
  const tags = new Map(),
    markers = new Map(),
    star = markerMap(),
    halos = new T.Group();
  scene.add(halos);
  const look = v(),
    screen = v(),
    eye = v(),
    desired = v(),
    aim = v(),
    lower = v(),
    upper = v();
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let aspect = 1,
    shelfDistance = 3.15,
    width = 1,
    height = 1,
    view = 'manual',
    shelf = 1,
    elapsed = 0,
    previous = 0,
    raf = 0;
  let dirty = true,
    flightRatio = 1.4,
    guideTime = 0;
  let flightTime = 0,
    landing = null,
    manualMove = null,
    nudge = null,
    cut = true,
    scope = 0;
  const vertices = [];
  const fronts = library.stacks.fronts;
  for (let n = 1; n <= fronts.size; n++) {
    const {x,y,z,w,h} = fronts.get(n);
    const a = x-w/2, b = x+w/2, low = y-h/2, high = y+h/2;
    vertices.push(a,low,z,b,low,z, b,low,z,b,high,z, b,high,z,a,high,z, a,high,z,a,low,z);
  }
  const edges = new T.BufferGeometry();
  edges.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  const outlines = new T.LineSegments(edges,new T.LineBasicMaterial({color:0x95ffd4,toneMapped:false}));
  scene.add(outlines);
  const shelfStars = document.getElementById('shelf-stars');
  const shelfResults = document.getElementById('shelf-results');
  const shelfResultTitles = document.getElementById('shelf-result-titles');
  const booksOnShelfAtStart = booksPerShelf - library.moving.length;
  const starLabels = new Map();
  let starsNeedLayout = true;
  function updateStars(byShelf) {
    starsNeedLayout = true;
    shelfStars.classList.toggle('many-titles', byShelf.size > 12);
    for (const [number, label] of starLabels) {
      if (!byShelf.has(number)) {
        label.remove();
        starLabels.delete(number);
      }
    }
    const shelves = [...byShelf].sort(([a], [b]) => a - b);
    for (const [number, books] of shelves) {
      if (starLabels.has(number)) continue;
      const label = document.createElement('li');
      label.dataset.shelf = number;
      const category = shelfLabel(books[0].home);
      const tag = document.createElement('button');
      tag.type = 'button';
      tag.className = 'shelf-tag';
      tag.setAttribute('aria-haspopup', 'dialog');
      tag.setAttribute('aria-label', category + '・' + books.map((book) => book.title).join('、') + 'の題名を見る');
      const badge = document.createElement('strong');
      badge.textContent = category;
      const titles = document.createElement('span');
      titles.textContent = books.map((book) => book.title).join('\n');
      tag.addEventListener('click', () => {
        shelfResultTitles.replaceChildren(...books.map(({ title }) => {
          const item = document.createElement('li');
          item.textContent = title;
          return item;
        }));
        shelfResults.showModal();
      });
      tag.append(badge, titles);
      label.append(tag);
      shelfStars.append(label);
      starLabels.set(number, label);
    }
  }
  function placeStar({ label, x, y }, dx, rise) {
    const tag = label.firstElementChild;
    tag.style.visibility = '';
    label.style.left = x + 'px';
    label.style.top = y + 'px';
    label.style.setProperty('--dx', dx + 'px');
    label.style.setProperty('--rise', rise + 'px');
    const stemRise = rise < -tag.offsetHeight ? rise + tag.offsetHeight : rise;
    label.style.setProperty('--stem', Math.hypot(dx, stemRise) + 'px');
    label.style.setProperty('--angle', Math.atan2(dx, stemRise) + 'rad');
  }
  function placeStarsInColumns(projected, top, bottom) {
    // On narrow screens, reserve a row for each label while keeping its pointer on the shelf.
    projected.sort((a, b) => a.x - b.x);
    const middle = Math.ceil(projected.length / 2);
    const columns = [projected.slice(0, middle), projected.slice(middle)];
    for (const [index, column] of columns.entries()) {
      column.sort((a, b) => a.y - b.y);
      const totalHeight = column.reduce((sum, { label }) => sum + label.firstElementChild.offsetHeight, 0);
      const gap = Math.max(3, (bottom - top - totalHeight) / (column.length + 1));
      const center = width * (index === 0 ? 0.25 : 0.75);
      let cursor = top + gap;
      for (const star of column) {
        cursor += star.label.firstElementChild.offsetHeight;
        placeStar(star, center - star.x, star.y - cursor);
        cursor += gap;
      }
    }
  }
  function positionStars() {
    const blocked = [];
    const stageBox = shelfStars.getBoundingClientRect();
    for (const overlay of canvas.parentElement.querySelectorAll('.hud, #caption:not([hidden])')) {
      const bounds = overlay.getBoundingClientRect();
      blocked.push({
        left: bounds.left - stageBox.left,
        right: bounds.right - stageBox.left,
        top: bounds.top - stageBox.top,
        bottom: bounds.bottom - stageBox.top,
      });
    }
    const projected = [];
    for (const [number, label] of starLabels) {
      const { x, y, z, h } = fronts.get(number);
      screen.set(x, y + h / 2 + 0.15, z).project(camera);
      label.hidden = Math.abs(screen.z) > 1 || Math.abs(screen.x) > 1 || Math.abs(screen.y) > 1;
      if (!label.hidden)
        projected.push({ label, x: ((screen.x + 1) * width) / 2, y: ((1 - screen.y) * height) / 2 });
    }
    if (width < 480 && starLabels.size > 12) {
      placeStarsInColumns(projected, blocked[0].bottom + 6, (blocked[1]?.top ?? height) - 6);
      return;
    }
    // Keep each pointer on its cabinet. Move the tag when neighbouring tags would touch.
    projected.sort((a, b) => a.y - b.y || a.x - b.x);
    for (const star of projected) {
      const { label, x, y } = star;
      const tag = label.firstElementChild,
        w = tag.offsetWidth,
        h = tag.offsetHeight;
      const gutter = 3;
      let dx = 0, rise = 6;
      let shortest = Infinity;
      // Candidate edges come from the stage bounds and tags already placed.
      const leftEdges = [x - w / 2, gutter, width - w - gutter];
      const bottoms = [y - 6, y + h + 6, h + gutter, height - gutter];
      for (const rect of blocked) {
        leftEdges.push(rect.left - w - gutter, rect.right + gutter);
        bottoms.push(rect.top - gutter, rect.bottom + h + gutter);
      }
      for (const bottom of bottoms) {
        const top = bottom - h;
        if (top < gutter || bottom > height - gutter) continue;
        for (const left of leftEdges) {
          const right = left + w;
          if (left < gutter || right > width - gutter) continue;
          const offset = left + w / 2 - x;
          const lift = y - bottom;
          const distance = Math.hypot(offset, top > y ? y - top : lift);
          if (distance >= shortest) continue;
          if (
            blocked.some(
              (r) =>
                right + gutter > r.left &&
                r.right + gutter > left &&
                bottom + gutter > r.top &&
                r.bottom + gutter > top,
            )
          )
            continue;
          dx = offset;
          rise = lift;
          shortest = distance;
        }
      }
      if (!Number.isFinite(shortest)) {
        tag.style.visibility = 'hidden';
        label.style.setProperty('--stem', '0px');
        continue;
      }
      blocked.push({ left: x + dx - w / 2, right: x + dx + w / 2, top: y - rise - h, bottom: y - rise });
      placeStar(star, dx, rise);
    }
  }
  function showScope() {
    outlines.visible = view === 'source' || view === 'wide';
    edges.setDrawRange(0,scope*8);
  }
  for (const book of library.moving) {
    book.id = homeOffset + book.place;
    const pair = [];
    for (const position of [book.origin, book.goal]) {
      const m = new T.Sprite(
        new T.SpriteMaterial({
          map: star,
          color: 0xffd26c,
          transparent: true,
          depthWrite: false,
          toneMapped: false,
        }),
      );
      m.position.copy(position);
      m.position.z += 0.42;
      m.position.y += position === book.origin ? 0.65 : 0;
      m.scale.setScalar(position === book.origin ? 0.4 : 0.36);
      m.visible = false;
      halos.add(m);
      pair.push(m);
    }
    markers.set(book.id, pair);
  }
  for (const n of [1, 2]) {
    const group = new T.Group();
    scene.add(group);
    group.visible = false;
    tags.set(n, group);
    const residents = catalogue.filter((b) => b.shelf === n && b.home === n);
    let idx = 0;
    for (const spine of library.shelfBooks.get(n)) {
      const guest = library.moving.find((b) => b.from === n && b.origin === spine.center);
      const title = guest ? guest.title : residents[(idx++ * 10) % residents.length].title.split(' ')[0];
      const art = uprightPaint(title, guest ? 3 : n, Boolean(guest));
      panel(
        group,
        0.19,
        spine.height * 0.9,
        art,
        spine.center.x,
        spine.center.y,
        spine.center.z + (guest ? 0.39 : 0.3),
      );
    }
  }
  for (const book of smallBooks) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'pick';
    b.dataset.id = book.id;
    b.setAttribute('aria-label', shelfLabel(book.shelf) + 'のたな。' + book.title + '、ラベル' + shelfLabel(book.home));
    b.addEventListener('click', () => pick(book));
    buttons.append(b);
    book.button = b;
  }
  function requestFrame() {
    if (!raf && !document.hidden && view !== 'unavailable') raf = requestAnimationFrame(render);
  }
  function invalidate() {
    dirty = true;
    requestFrame();
  }
  function fitBuffer() {
    const flying = view === 'flight' || (view === 'tour' && guideTime < 5.2 && !reduced.matches);
    // Use the extra Retina pixels for reading spines and smaller frames for the moving camera.
    const pixelBudget = flying ? 1300000 : 2600000;
    const scale = Math.min(
      devicePixelRatio || 1,
      flying ? flightRatio : 2,
      Math.sqrt(pixelBudget / (width * height)),
    );
    if (
      renderer.getPixelRatio() !== scale ||
      canvas.width !== Math.floor(width * scale) ||
      canvas.height !== Math.floor(height * scale)
    ) {
      renderer.setDrawingBufferSize(width, height, scale);
    }
  }
  function frameCamera() {
    // Keep the eye inside the aisle. Widen the lens if the whole row needs more room.
    const distanceToFitRow = Math.max(3.15, 6.3 / aspect);
    shelfDistance = Math.min(4.15, distanceToFitRow);
    camera.zoom = view === 'inspect' || view === 'source' ? shelfDistance / distanceToFitRow : 1;
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
  }
  function measureStage() {
    const nextWidth = Math.max(1, canvas.clientWidth);
    const nextHeight = Math.max(1, canvas.clientHeight);
    if (nextWidth === width && nextHeight === height) return false;
    width = nextWidth;
    height = nextHeight;
    aspect = width / height;
    frameCamera();
    starsNeedLayout = true;
    return true;
  }
  function resize() {
    if (measureStage()) invalidate();
  }
  function setView(next, n = 1) {
    if (next !== view) shelfStars.classList.remove('stars-ready');
    view = next;
    frameCamera();
    guideTime = 0;
    shelf = n;
    invalidate();
    counter.visible = next === 'manual' || next === 'welcome';
    buttons.hidden = next !== 'manual';
    for (const [num, group] of tags) group.visible = (next === 'inspect' || next === 'source') && n === num;
    halos.visible = next === 'source' || next === 'inspect';
    shelfStars.hidden = next !== 'wide';
    showScope();
  }
  function targets() {
    if (view === 'manual' || view === 'welcome') {
      aim.set(0, tall ? 3.77 : 2.04, counterZ);
      desired.set(
        0.19,
        aim.y + 0.58,
        counterZ + (tall ? Math.max(12.5, 8.2 / aspect) : Math.max(7.9, 15.6 / aspect)),
      );
    } else if (view === 'inspect' || view === 'source') {
      const p = library.moving.find((b) => b.from === shelf).origin;
      aim.set(library.stacks.fronts.get(shelf).x, 1.39, 0.1);
      desired.set(aim.x + (shelf === 1 ? 0.23 : -0.23), 2.04, p.z + shelfDistance);
    } else if (view === 'tour') {
      hallView(desired,aim,aspect);
      const t = reduced.matches ? 1 : ease(guideTime/5.2,0,1);
      desired.lerpVectors(screen.set(.6,5.3,13.8),desired,t);
      aim.lerpVectors(screen.set(0,2.8,0),aim,t);
    } else if (view === 'target' || view === 'reading-shelf') {
      aim.set(0, 2.65, 0.3);
      desired.set(0.3, 3.6, Math.max(11.4, 16.3 / aspect));
    } else {
      hallView(desired,aim,aspect);
    }
  }
  function positionButtons() {
    if (buttons.hidden) return;
    for (const book of smallBooks) {
      const pos = book.mesh.position;
      lower
        .copy(pos)
        .add(screen.set(-bookWidth / 2, -bookHeight / 2, bookSpineZ))
        .project(camera);
      upper
        .copy(pos)
        .add(screen.set(bookWidth / 2, bookHeight / 2, bookSpineZ))
        .project(camera);
      const el = book.button;
      el.style.left = ((lower.x + upper.x + 2) * width) / 4 + 'px';
      el.style.top = ((2 - lower.y - upper.y) * height) / 4 + 'px';
      el.style.width = ((upper.x - lower.x) * width) / 2 + 'px';
      el.style.height = ((upper.y - lower.y) * height) / 2 + 'px';
    }
  }
  function findings(result) {
    scope = result.limit;
    const markedIds = new Set(result.marked),
      found = new Set(result.found);
    for (const [id, [from, to]] of markers) {
      from.visible = found.has(id);
      to.visible = markedIds.has(id);
      from.material.color.set(markedIds.has(id) ? 0xffd068 : 0x91faff);
    }
    const byShelf = new Map();
    for (const id of markedIds) {
      const book = catalogue[id - 1];
      if (!byShelf.has(book.shelf)) byShelf.set(book.shelf, []);
      byShelf.get(book.shelf).push(book);
    }
    updateStars(byShelf);
    showScope();
    invalidate();
    return byShelf.size;
  }
  function peek(n) {
    setView('inspect', n);
    for (const book of library.moving) {
      const [from, to] = markers.get(book.id);
      from.visible = book.from === n;
      to.visible = false;
    }
  }
  function startLesson() {
    setView('target');
    for (const pair of markers.values()) for (const m of pair) m.visible = false;
  }
  function returnOne(book) {
    if (nudge) nudge.book.mesh.position.copy(nudge.book.rest);
    nudge = null;
    const rank = smallBooks.filter((b) => b !== book && b.shelf === book.home).length;
    const end = counterPosition(book.home, rank, tall),
      start = book.rest.clone();
    return new Promise((resolve) => {
      manualMove = { book, start, end, progress: 0, resolve };
      invalidate();
    });
  }
  function drawManual(dt) {
    if (nudge) {
      nudge.time += dt;
      const u = Math.min(1, nudge.time / 0.65);
      nudge.book.mesh.position.copy(nudge.book.rest);
      nudge.book.mesh.position.z += 0.26 * Math.sin(u * Math.PI);
      if (u === 1) nudge = null;
    }
    if (!manualMove) return;
    const m = manualMove;
    m.progress = Math.min(1, m.progress + dt / (reduced.matches ? 0.12 : 1.4));
    const t = ease(m.progress, 0, 1),
      arc = Math.sin(Math.PI * t);
    m.book.mesh.position.lerpVectors(m.start, m.end, t);
    m.book.mesh.position.y += 0.39 * arc;
    m.book.mesh.position.z += 1.85 * arc;
    m.book.mesh.rotation.z = 0.13 * arc;
    if (t === 1) {
      m.book.rest.copy(m.end);
      manualMove = null;
      m.resolve();
    }
  }
  function fly(onCount) {
    setView('flight');
    resize();
    flightTime = 0;
    previous = 0;
    return new Promise((resolve) => {
      landing = { resolve, onCount, last: booksOnShelfAtStart };
    });
  }
  function render(now) {
    raf = 0;
    if (document.hidden || view === 'unavailable') return;
    const live = view === 'flight';
    // Leave the frame queue empty at rest and pace animations to about 30 fps.
    if (!dirty && previous && now - previous < 30) {
      requestFrame();
      return;
    }
    dirty = false;
    const dt = previous ? Math.min((now - previous) / 1000, 0.15) : 0;
    previous = now;
    elapsed += dt;
    guideTime += dt;
    if (live && dt > 0.115) flightRatio = Math.max(0.87, flightRatio - 0.08);
    let movingCamera = false;
    if (view === 'flight' || view === 'complete') {
      if (live) flightTime += dt;
      const done = view === 'complete' || flightTime >= (reduced.matches ? 1.05 : homecomingSeconds);
      const t = done ? duration : reduced.matches
        ? (flightTime < 0.48 ? 0 : duration)
        : duration * flightTime / homecomingSeconds;
      flight.view(aspect, t);
      const count = booksOnShelfAtStart + flight.draw(t, reduced.matches ? 0 : elapsed, false, reduced.matches);
      if (landing && count !== landing.last) {
        landing.last = count;
        landing.onCount(count);
      }
      if (done && landing) {
        view = 'complete';
        const { resolve } = landing;
        landing = null;
        resolve();
      }
    } else {
      // On a narrow screen the results change the stage height before ResizeObserver runs.
      if (view === 'wide') measureStage();
      targets();
      const blend = cut || reduced.matches || view === 'tour' ? 1 : 1 - Math.exp(-dt * 7);
      eye.lerp(desired, blend);
      look.lerp(aim, blend);
      movingCamera = eye.distanceToSquared(desired) > 0.00001 || look.distanceToSquared(aim) > 0.00001;
      if (!movingCamera) {
        eye.copy(desired);
        look.copy(aim);
      }
      cut = false;
      camera.position.copy(eye);
      camera.lookAt(look);
      camera.updateMatrixWorld();
      flight.draw(0, reduced.matches ? 0 : elapsed, false, true);
      library.gaps.visible = false;
      drawManual(dt);
      positionButtons();
      if (view === 'wide') {
        // Place the labels only after the camera settles, so collision avoidance cannot jump between layouts.
        if (movingCamera) {
          if (shelfStars.classList.contains('stars-ready')) shelfStars.classList.remove('stars-ready');
        } else if (starsNeedLayout || !shelfStars.classList.contains('stars-ready')) {
          positionStars();
          starsNeedLayout = false;
          shelfStars.classList.add('stars-ready');
        }
      }
    }
    drawGuides(view, guideTime, camera, reduced.matches);
    fitBuffer();
    renderer.render(scene, camera);
    const guideFlying = !reduced.matches && ((view === 'welcome' && guideTime < 3.7) || (view === 'tour' && guideTime < 5.2) || (view === 'target' && guideTime < 2));
    if (view === 'flight' || movingCamera || manualMove || nudge || guideFlying) requestFrame();
    else previous = 0;
  }
  const drawGuides = await guidesReady;
  document.addEventListener('visibilitychange', () => {
    previous = 0;
    if (document.hidden) {
      cancelAnimationFrame(raf);
      raf = 0;
    } else {
      invalidate();
    }
  });
  reduced.addEventListener('change', invalidate);
  new ResizeObserver(resize).observe(canvas.parentElement);
  resize();
  setView('welcome');
  return {
    library,
    peek,
    startLesson,
    findings,
    setView,
    returnOne,
    fly,
    correct(book) {
      if (nudge) nudge.book.mesh.position.copy(nudge.book.rest);
      nudge = { book, time: 0 };
      invalidate();
    },
    stop() {
      shelfResults.close();
      view = 'unavailable';
      cancelAnimationFrame(raf);
    },
  };
}
