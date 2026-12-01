import * as T from '../flight/vendor/three-r187.min.js';
import { GLTFLoader } from '../flight/vendor/gltf-loader-r187.min.js';
import { category } from './levels.js?v=2';

const colors = {
  0: '#a76f37', 1: '#9171a8', 2: '#4877ad', 3: '#ab654c', 4: '#53926b',
  5: '#577e8e', 6: '#a16f43', 7: '#a5648d', 8: '#6f72ac', 9: '#938637',
};

export function createRoom(canvas, tiles, markers, onShelf) {
  const board = canvas.parentElement;
  const direction = document.createElement('span');
  direction.className = 'direction';
  direction.setAttribute('aria-hidden', 'true');
  const shelfButtons = new Map();
  const shelfBooks = new Map();
  const pendingPiles = [];
  const sparks = [];
  let level, state, renderer, scene, camera, room, robot, aura, movingBook, readingBook, key, animation = 0;
  const unit = new T.BoxGeometry();
  const gold = new T.MeshStandardMaterial({ color: '#ab8a57', roughness: 0.55 });
  const wood = new T.MeshStandardMaterial({ color: '#4a2e30', roughness: 0.86 });
  const lacquer = new T.MeshStandardMaterial({ color: '#714334', roughness: 0.81 });
  const inlay = new T.MeshStandardMaterial({ color: '#947361', roughness: 0.92 });
  const crystal = new T.MeshStandardMaterial({ color: '#e7bc76', emissive: '#dfa33c', emissiveIntensity: 0.8 });
  const rug = new T.MeshStandardMaterial({ color: '#245852', roughness: 0.99 });
  const rugEdge = new T.MeshStandardMaterial({ color: '#47736a', roughness: 0.96 });
  const brass = new T.MeshBasicMaterial({ color: '#ecc783' });
  const paper = new T.MeshStandardMaterial({ color: '#ebd6a7', roughness: 0.95 });
  const darkWood = new T.MeshStandardMaterial({ color: '#2e2631', roughness: 0.86 });
  const floor = ['#674a42', '#6f5044'].map(color => new T.MeshStandardMaterial({ color, roughness: 0.9 }));
  const ink = new T.MeshBasicMaterial({ color: '#ceb67e' });
  const mats = Object.fromEntries(Object.entries(colors).map(([code, color]) => [code, new T.MeshStandardMaterial({ color, roughness: 0.74 })]));
  const coverColors = Object.values(mats);
  const screen = new T.Vector3();
  const sparkShape = new T.OctahedronGeometry(1);
  const lampGlow = new T.CircleGeometry(0.14, 18);
  const glowMat = new T.MeshBasicMaterial({ color: '#ffe5a3', transparent: true, opacity: 0.27, depthWrite: false });
  const sparkGold = new T.MeshBasicMaterial({ color: '#ffe5a3', toneMapped: false });
  const sparkMint = new T.MeshBasicMaterial({ color: '#c1ffdc', toneMapped: false });
  const arrivalRing = new T.RingGeometry(0.92, 1, 38);

  function box(parent, material, x, height, y, w, h, depth) {
    const mesh = new T.Mesh(unit, material);
    mesh.scale.set(w, h, depth);
    mesh.position.set(x, height, y);
    parent.add(mesh);
    return mesh;
  }
  function makeUprightBook(parent, material, x, y, z, scale = 1) {
    const book = new T.Group();
    book.position.set(x, y, z);
    book.scale.setScalar(scale);
    box(book, paper, 0, 0, 0, 0.11, 0.30, 0.19);
    for (const side of [-1, 1]) {
      box(book, material, side * 0.061, 0, 0, 0.018, 0.32, 0.21);
    }
    box(book, material, 0, 0, 0.10, 0.131, 0.32, 0.025);
    box(book, brass, 0, 0.085, 0.116, 0.085, 0.022, 0.006);
    parent.add(book);
    return book;
  }

  function addPile(x, y, pileIndex, pileCount) {
    const group = new T.Group();
    group.position.set(x, 0, y);
    room.add(group);
    box(group, lacquer, 0, 0.076, 0, 0.81, 0.13, 0.83);
    box(group, gold, 0, 0.142, 0, 0.84, 0.025, 0.86);
    box(group, wood, 0, 0.077, 0.417, 0.72, 0.075, 0.026);
    box(group, brass, 0, 0.08, 0.435, 0.16, 0.032, 0.02);
    if (level.queued.length === level.books.length && pileIndex === 0) {
      const pages = new T.Group();
      pages.position.set(0, 0.19, 0);
      pages.rotation.y = 0.13;
      group.add(pages);
      const halves = [-1, 1].map(side => {
        const leaf = new T.Group();
        pages.add(leaf);
        box(leaf, mats[9], side * 0.157, 0, 0, 0.31, 0.035, 0.48);
        box(leaf, paper, side * 0.147, 0.022, 0, 0.28, 0.035, 0.43);
        for (let i = 0; i < 5; i++) {
          box(leaf, inlay, side * 0.15, 0.041, (i - 2) * 0.055, 0.17 - (i % 3) * 0.02, 0.003, 0.01);
        }
        return leaf;
      });
      pages.visible = false;
      readingBook = { pages, halves };
    }
    const pile = level.queued.filter((_, i) => i % pileCount === pileIndex);
    for (const [i, code] of [...pile].reverse().entries()) {
      const stack = new T.Group();
      stack.position.set(Math.sin(i * 9 + x) * 0.077, 0.2 + i * 0.113, Math.sin(i * 5 + y) * 0.082);
      stack.rotation.y = Math.sin(i * 7 + x + y) * 0.38;
      stack.scale.set(1.65, 1.46, 1.38);
      const cover = mats[code];
      box(stack, paper, 0, 0, 0, 0.345, 0.055, 0.42);
      for (const side of [-1, 1]) {
        box(stack, cover, 0, side * 0.034, 0, 0.375, 0.012, 0.45);
      }
      box(stack, cover, 0, 0, 0.214, 0.37, 0.074, 0.02);
      box(stack, brass, 0.105, 0, 0.228, 0.025, 0.052, 0.005);
      group.add(stack);
      pendingPiles.push({ stack, code, tile: y * level.map[0].length + x });
    }
  }

  function makeRobot() {
    robot = new T.Group();
    const shape = new T.Mesh(
      new T.OctahedronGeometry(0.23),
      new T.MeshStandardMaterial({ color: '#f7cd84', metalness: 0.15, roughness: 0.6 }),
    );
    shape.position.y = 0.32;
    robot.add(shape);
    aura = new T.Mesh(
      new T.RingGeometry(0.31, 0.36, 32),
      new T.MeshBasicMaterial({ color: '#dcc17f', side: T.DoubleSide }),
    );
    aura.rotation.x = -Math.PI / 2;
    aura.position.y = 0.044;
    movingBook = new T.Group();
    Object.values(mats).forEach(material => makeUprightBook(movingBook, material, 0, 0, 0, 1.28));
    movingBook.visible = false;
    scene.add(aura, robot, movingBook);
    for (let i = 0; i < 42; i++) {
      const spark = new T.Mesh(sparkShape, i % 4 ? sparkGold : sparkMint);
      spark.visible = false;
      scene.add(spark);
      sparks.push(spark);
    }
    new GLTFLoader().load('./assets/owl.glb', ({ scene: model }) => {
      const bounds = new T.Box3().setFromObject(model);
      const size = bounds.getSize(new T.Vector3());
      const center = bounds.getCenter(new T.Vector3());
      const scale = 0.89 / Math.max(size.x, size.y, size.z);
      model.scale.setScalar(scale);
      model.position.set(-center.x * scale, -bounds.min.y * scale, -center.z * scale);
      model.traverse(child => {
        if (!child.isMesh) return;
        // Keep the brown metal and brass details readable under the room's soft light.
        child.material.metalness = 0.38;
        child.material.roughness = 0.8;
      });
      robot.remove(shape);
      shape.geometry.dispose();
      shape.material.dispose();
      robot.add(model);
      canvas.dataset.robot = 'loaded';
      draw();
    }, undefined, () => { canvas.dataset.robot = 'placeholder'; });
  }
  try {
    renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
    renderer.outputColorSpace = T.SRGBColorSpace;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.24;
    scene = new T.Scene();
    scene.add(new T.HemisphereLight('#fff3df', '#9facbb', 2.15));
    key = new T.DirectionalLight('#ffdfab', 2.5);
    key.position.set(-4, 8, 4);
    scene.add(key);
    const rim = new T.DirectionalLight('#9adeff', 0.85);
    rim.position.set(5, 4, -5);
    scene.add(rim);
    camera = new T.OrthographicCamera(-5, 5, 4, -4, 0.1, 70);
    makeRobot();
    board.classList.add('three');
  } catch {
    renderer = null;
  }
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    renderer = null;
    board.classList.remove('three');
    draw();
  });

  function position(element, x, y, offset = 0) {
    if (renderer) {
      screen.set(x, offset, y).project(camera);
      element.style.left = ((screen.x + 1) * 50) + '%';
      element.style.top = ((1 - screen.y) * 50) + '%';
    } else {
      const target = tiles.children[Math.round(y) * level.map[0].length + Math.round(x)];
      if (!target) return;
      const rect = target.getBoundingClientRect(), base = board.getBoundingClientRect();
      element.style.left = (rect.left - base.left + rect.width / 2) + 'px';
      element.style.top = (rect.top - base.top + rect.height / 2) + 'px';
    }
  }

  function draw() {
    if (!level || !state) return;
    if (renderer) renderer.render(scene, camera);
    const [x, y, turn] = animation ? currentPose : [state.x, state.y, state.facing * Math.PI / 2];
    position(direction, x, y + (renderer ? 0.26 : 0), renderer ? 0.05 : 0);
    direction.style.setProperty('--turn', (turn - Math.PI / 2) + 'rad');
  }

  function layout() {
    if (!level) return;
    if (renderer) {
      const width = board.clientWidth || 1, height = board.clientHeight || 1;
      renderer.setDrawingBufferSize(width, height, Math.min(devicePixelRatio, 1.6));
      const midX = (level.map[0].length - 1) / 2, midY = (level.map.length - 1) / 2;
      const half = Math.max((level.map[0].length + 0.75) / 2 * height / width, (level.map.length * 0.9 + 0.95) / 2);
      camera.left = -half * width / height;
      camera.right = -camera.left;
      camera.top = half;
      camera.bottom = -half;
      camera.position.set(midX + 1.25, 15.2, midY + 10.4);
      camera.lookAt(midX, 0.19, midY);
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
    }
    for (const [id, label] of shelfButtons) {
      const { x, y } = level.positions.get(id);
      position(label, x, y - (renderer ? 0.36 : 0.17), renderer ? 0.92 : 0);
      const stepWidth = renderer ? board.clientWidth / (camera.right - camera.left) : board.clientWidth / level.map[0].length;
      label.style.setProperty('--label-width', Math.floor(stepWidth - 5) + 'px');
    }
    draw();
  }
  new ResizeObserver(layout).observe(board);

  function setLevel(next, initial) {
    level = next;
    state = initial;
    if (renderer) {
      if (room) scene.remove(room);
      for (const shelf of shelfBooks.values()) shelf.ring.material.dispose();
      room = new T.Group();
      scene.add(room);
    }
    shelfButtons.clear();
    shelfBooks.clear();
    pendingPiles.length = 0;
    readingBook = null;
    const grid = document.createDocumentFragment();
    const labels = document.createDocumentFragment();
    tiles.style.setProperty('--cols', level.map[0].length);
    let pileIndex = 0;
    const pileCount = level.map.join('').split('P').length - 1;
    for (const [y, row] of level.map.entries()) {
      for (const [x, cell] of [...row].entries()) {
        const slot = document.createElement('span');
        slot.className = cell === '#' ? 'wall' : cell === 'P' ? 'pile' : 'tile';
        if (cell === 'P') slot.textContent = '▤';
        if (cell === 'S') slot.classList.add('start-tile');
        const code = level.shelves[cell];
        if (code !== undefined) {
          slot.style.background = colors[code];
          const label = document.createElement('button');
          label.type = 'button';
          label.className = 'shelf-label';
          label.dataset.shelf = cell;
          label.style.setProperty('--shelf-color', colors[code]);
          const heading = document.createElement('b');
          heading.textContent = code + '類';
          const caption = document.createElement('span');
          caption.textContent = category[code];
          label.setAttribute('aria-label', code + '類 ' + category[code]);
          label.append(heading, caption);
          label.addEventListener('click', () => onShelf(cell));
          labels.append(label);
          shelfButtons.set(cell, label);
        }
        grid.append(slot);
        if (!renderer) continue;
        box(room, cell === '#' ? darkWood : floor[(x + y) % 2], x, -0.095, y, 0.976, 0.17, 0.976);
        if (cell === '#') {
          const front = y === level.map.length - 1;
          const back = y === 0;
          const height = front ? 0.19 : back ? 1.22 : 0.53;
          const depth = front ? 0.57 : 0.73;
          box(room, wood, x, height * 0.48, y - 0.065, 0.965, height * 0.95, depth);
          box(room, lacquer, x, height, y - 0.065, 0.98, 0.047, depth + 0.08);
          box(room, gold, x, height + 0.005, y - 0.065 + depth / 2, 0.89, 0.025, 0.027);
          for (const side of [-1, 1]) {
            box(room, lacquer, x + side * 0.472, height * 0.51, y - 0.062, 0.035, height, depth + 0.04);
          }
          if (!front) {
            const rows = back ? 2 : 1;
            for (let row = 0; row < rows; row++) {
              const base = (row + 0.23) / rows * height;
              box(room, lacquer, x, base, y + 0.30, 0.91, 0.058, 0.10);
              for (let i = 0; i < 6; i++) {
                const color = coverColors[(i * 3 + x + y + row * 4) % coverColors.length];
                const h = height * ((i + x) % 2 ? 0.27 : 0.35);
                box(room, color, x + (i - 2.5) * 0.134, base + h * 0.53, y + 0.321, 0.108, h, 0.024);
                box(room, gold, x + (i - 2.5) * 0.134, base + h * 0.79, y + 0.338, 0.077, 0.014, 0.018);
              }
            }
          }
          if (back && (x === 1 || x === row.length - 2)) {
            box(room, brass, x, height + 0.06, y - 0.04, 0.36, 0.095, 0.29);
            const lantern = new T.Mesh(sparkShape, crystal);
            lantern.position.set(x, height + 0.27, y - 0.045);
            lantern.scale.set(0.18, 0.21, 0.18);
            room.add(lantern);
            const glow = new T.Mesh(lampGlow, glowMat);
            glow.position.set(x, height + 0.26, y + 0.026);
            glow.scale.setScalar(1.63);
            glow.rotation.x = -0.9;
            room.add(glow);
          }
        } else if (cell === 'P') {
          addPile(x, y, pileIndex++, Math.min(pileCount, 3));
        } else if (code !== undefined) {
          box(room, mats[code], x, 0.012, y, 0.93, 0.045, 0.93);
          for (const side of [-1, 1]) {
            box(room, brass, x + side * 0.43, 0.039, y, 0.012, 0.008, 0.87);
            box(room, brass, x, 0.039, y + side * 0.43, 0.87, 0.008, 0.012);
            box(room, lacquer, x + side * 0.41, 0.33, y - 0.36, 0.066, 0.63, 0.31);
          }
          box(room, darkWood, x, 0.3, y - 0.47, 0.84, 0.59, 0.08);
          box(room, lacquer, x, 0.16, y - 0.37, 0.84, 0.065, 0.29);
          box(room, lacquer, x, 0.62, y - 0.37, 0.9, 0.06, 0.34);
          box(room, gold, x, 0.625, y - 0.19, 0.86, 0.022, 0.017);
          for (let i = 0; i < 3; i++) {
            const cover = coverColors[(code + i * 3) % coverColors.length];
            makeUprightBook(room, cover, x - 0.29 + 0.112 * i, 0.33, y - 0.36, 0.79 + (i % 2) * 0.08);
          }
          const restored = makeUprightBook(room, mats[code], x + 0.22, 0.36, y - 0.36);
          const ring = new T.Mesh(arrivalRing, new T.MeshBasicMaterial({
            color: '#f7d27c', side: T.DoubleSide, transparent: true, opacity: 0, depthWrite: false, toneMapped: false,
          }));
          ring.rotation.x = -Math.PI / 2;
          ring.position.set(x, 0.057, y);
          room.add(ring);
          shelfBooks.set(cell, { restored, ring });
        } else {
          box(room, rugEdge, x, 0.001, y, 0.925, 0.018, 0.925);
          box(room, rug, x, 0.011, y, 0.88, 0.012, 0.88);
          for (const side of [-1, 1]) {
            box(room, inlay, x + side * 0.37, 0.018, y, 0.013, 0.005, 0.74);
            box(room, inlay, x, 0.018, y + side * 0.37, 0.74, 0.005, 0.013);
          }
          if (cell !== 'S') continue;
          const emblem = new T.Mesh(arrivalRing, brass);
          emblem.rotation.x = -Math.PI / 2;
          emblem.position.set(x, 0.024, y);
          emblem.scale.setScalar(0.42);
          room.add(emblem);
          const tile = box(room, ink, x, 0.011, y, 0.32, 0.02, 0.32);
          tile.rotation.y = Math.PI / 4;
        }
      }
    }
    tiles.replaceChildren(grid);
    markers.replaceChildren(labels, direction);
    paint(state);
    layout();
  }

  let currentPose = [0, 0, 0];
  function pose(x, y, turn, raise = 0) {
    currentPose = [x, y, turn];
    if (renderer) {
      robot.position.set(x, 0.057 + raise, y);
      robot.rotation.y = Math.PI / 2 - turn;
      aura.position.x = x;
      aura.position.z = y;
    }
  }
  function paint(next, showReadingBook = true) {
    cancelAnimationFrame(animation);
    animation = 0;
    state = next;
    pose(next.x, next.y, next.facing * Math.PI / 2);
    if (renderer) {
      key.intensity = 2.5;
      if (readingBook) setReadingBook(showReadingBook && state.returned.size === level.books.length ? 1 : 0);
      aura.material.color.set('#dcc17f');
      movingBook.visible = false;
      for (const spark of sparks) spark.visible = false;
    }
    for (const [id, label] of shelfButtons) label.classList.toggle('visited', state.returned.has(id));
    for (const [id, { restored, ring }] of shelfBooks) {
      restored.visible = state.returned.has(id);
      ring.material.opacity = 0;
    }
    const activePiles = new Set();
    const delivered = new Set([...state.returned].map(id => level.shelves[id]));
    for (const { stack, code, tile } of pendingPiles) {
      stack.visible = !delivered.has(code);
      if (stack.visible) activePiles.add(tile);
    }
    const stackHeights = new Map();
    for (const { stack, tile } of pendingPiles) {
      if (!stack.visible) continue;
      const height = stackHeights.get(tile) ?? 0;
      stack.position.y = 0.2 + height * 0.113;
      stackHeights.set(tile, height + 1);
    }
    for (const [index, tile] of Array.from(tiles.children).entries()) {
      if (tile.classList.contains('pile')) {
        tile.textContent = (renderer ? activePiles.has(index) : delivered.size < level.queued.length) ? '▤' : '';
      }
    }
    draw();
  }

  function play(duration, signal, step, finish) {
    if (signal.aborted) return Promise.resolve();
    const start = performance.now();
    return new Promise(resolve => {
      const done = () => {
        signal.removeEventListener('abort', done);
        cancelAnimationFrame(animation);
        animation = 0;
        if (!signal.aborted) finish();
        resolve();
      };
      const frame = now => {
        const fraction = Math.min((now - start) / duration, 1);
        step(fraction);
        draw();
        if (fraction < 1) animation = requestAnimationFrame(frame);
        else done();
      };
      signal.addEventListener('abort', done, { once: true });
      animation = requestAnimationFrame(frame);
    });
  }

  function animate(previous, next, settled, duration, signal) {
    const fromAngle = previous.facing * Math.PI / 2;
    const turn = (next.facing - previous.facing + 6) % 4 - 2;
    const shelf = shelfBooks.get(settled);
    if (shelf) {
      movingBook.children.forEach((book, index) => { book.visible = index === level.shelves[settled]; });
    }
    function bookArc(t, target) {
      target.set(next.x + 0.22 * t, 0.54 + 0.59 * Math.sin(t * Math.PI) - 0.18 * t,
        next.y + 0.14 - 0.50 * t);
    }
    return play(duration, signal, t => {
      const movement = settled ? Math.min(1, t / 0.41) : t;
      const ease = movement * movement * (3 - 2 * movement);
      pose(T.MathUtils.lerp(previous.x, next.x, ease), T.MathUtils.lerp(previous.y, next.y, ease),
        fromAngle + turn * Math.PI / 2 * ease, Math.sin(movement * Math.PI) * 0.095);
      if (!renderer || !shelf || t < 0.38) return;
      const flight = Math.min(1, (t - 0.38) / 0.46);
      aura.material.color.set('#d5ffad');
      movingBook.visible = flight < 1;
      bookArc(flight, movingBook.position);
      movingBook.rotation.set(0.16 * Math.sin(flight * Math.PI), flight * Math.PI * 2, 0.27 * Math.sin(flight * Math.PI));
      shelf.restored.visible = flight >= 1;
      for (let i = 0; i < 14; i++) {
        const spark = sparks[i];
        const tail = flight - i * 0.038;
        spark.visible = tail >= 0 && flight < 1;
        if (!spark.visible) continue;
        bookArc(tail, spark.position);
        spark.position.x += Math.sin(i * 2.42) * i * 0.008;
        spark.position.y += Math.cos(i * 2.42) * i * 0.011;
        spark.scale.setScalar(0.036 - i * 0.0015);
        spark.rotation.z = t * 5 + i;
      }
      if (flight >= 1) {
        const pulse = (t - 0.84) / 0.16;
        shelf.ring.scale.setScalar(0.23 + pulse * 0.44);
        shelf.ring.material.opacity = (1 - pulse) * 0.89;
      }
    }, () => paint(next, false));
  }

  function setReadingBook(t) {
    readingBook.pages.visible = t > 0;
    readingBook.halves[0].rotation.z = (t - 1) * 1.45;
    readingBook.halves[1].rotation.z = (1 - t) * 1.45;
  }

  function celebrate(duration, signal) {
    const destinations = [...level.positions].filter(([id]) => id !== 'S');
    board.classList.add('celebrating');
    return play(duration, signal, t => {
      if (!renderer) return;
      key.intensity = 2.5 + Math.sin(t * Math.PI) * 1.25;
      if (readingBook) setReadingBook(Math.max(0, Math.min(1, (t - 0.41) * 2.4)));
      destinations.forEach(([id, { x, y }], index) => {
        const phase = Math.max(0, Math.min(1, (t - index * 0.042) / 0.71));
        const strength = Math.sin(phase * Math.PI);
        const ring = shelfBooks.get(id).ring;
        ring.material.opacity = strength * 0.95;
        ring.scale.setScalar(0.2 + 0.56 * phase);
        for (let j = 0; j < 6; j++) {
          const spark = sparks[index * 6 + j];
          const angle = (j / 6 + phase * 0.17) * Math.PI * 2;
          const spread = 0.11 + phase * 0.55;
          spark.visible = strength > 0;
          spark.position.set(x + Math.sin(angle) * spread, 0.33 + phase * 0.85 + (j % 3) * 0.087,
            y + Math.cos(angle) * spread);
          spark.scale.setScalar(0.1 * strength);
          spark.rotation.set(phase * 3, angle, phase * 4);
        }
      });
    }, () => paint(state)).finally(() => board.classList.remove('celebrating'));
  }
  return { setLevel, paint, animate, celebrate };
}
