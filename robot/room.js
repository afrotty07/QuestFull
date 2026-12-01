import * as T from '../flight/vendor/three-r187.min.js';
import { GLTFLoader } from '../flight/vendor/gltf-loader-r187.min.js';
import { category } from './levels.js?v=5';
import { makeBookStacks } from './book-stacks.js?v=5';
import { makeStoryProps, fallbackScenery } from './story-props.js?v=5';

const colors = {
  0: '#a76f37', 1: '#9171a8', 2: '#4877ad', 3: '#ab654c', 4: '#53926b',
  5: '#577e8e', 6: '#a16f43', 7: '#a5648d', 8: '#6f72ac', 9: '#938637',
};

export function createRoom(canvas, tiles, markers, onShelf) {
  const board = canvas.parentElement;
  const fallback = document.createElement('canvas');
  fallback.className = 'fallback-scene';
  fallback.hidden = true;
  canvas.after(fallback);
  let fallbackPage = false;
  const direction = document.createElement('span');
  direction.className = 'direction';
  direction.setAttribute('aria-hidden', 'true');
  const bookLabel = document.createElement('span');
  bookLabel.className = 'book-label';
  bookLabel.setAttribute('aria-hidden', 'true');
  bookLabel.hidden = true;
  const shelfButtons = new Map();
  const shelfBooks = new Map();
  const tableBooks = [];
  const loaded = new Set();
  const cargo = new Map();
  const sparks = [];
  let level, state, renderer, scene, camera, room, robot, bookrin, libel, aura, arrow, movingBook, readingBook, key;
  let animation = 0, storyFrame = 0, storyShot = 0, targetShelf = null;
  let storyReveal = 0, pullbackProgress = 0, pullbackAspect = null;
  let stacks, props, endFocus = 0, storyArrival = 0;
  const stepMark = document.createElement('span');
  stepMark.className = 'step-mark';
  stepMark.setAttribute('aria-hidden', 'true');
  let stepSquare = null;
  function markStep(x, y, text, blocked = false) {
    stepSquare = text ? { x, y, blocked } : null;
    stepMark.hidden = !stepSquare;
    stepMark.textContent = text || '';
    stepMark.classList.toggle('blocked', blocked);
    if (stepSquare) placeStep();
  }
  function placeStep() {
    if (stepSquare) position(stepMark, stepSquare.x, stepSquare.y + (renderer ? .28 : 0),
      renderer && stepSquare.blocked ? .77 : .12);
  }
  let drawingWidth = 0, drawingHeight = 0, drawingScale = 0;
  const routeMarks = [];
  const look = new T.Vector3();
  const tabletop = 0.79;
  const unit = new T.BoxGeometry();
  const gold = new T.MeshStandardMaterial({ color: '#ab8a57', roughness: 0.55 });
  const wood = new T.MeshStandardMaterial({ color: '#4a2e30', roughness: 0.86 });
  const lacquer = new T.MeshStandardMaterial({ color: '#714334', roughness: 0.81 });
  const inlay = new T.MeshStandardMaterial({ color: '#947361', roughness: 0.92 });
  const crystal = new T.MeshStandardMaterial({ color: '#e7bc76', emissive: '#dfa33c', emissiveIntensity: 0.8 });
  const gridInk = new T.MeshBasicMaterial({ color: '#b4a27d' });
  const routeInk = new T.MeshBasicMaterial({ color: '#ffe3a0', transparent: true, opacity: 0.73 });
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
  const cargoOrigin = new T.Vector3();
  const arrowShape = new T.Shape();
  arrowShape.moveTo(-0.11, -0.09);
  arrowShape.lineTo(0.12, 0);
  arrowShape.lineTo(-0.11, 0.09);
  arrowShape.lineTo(-0.065, 0);
  arrowShape.closePath();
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

  function buildStackBook(parent, code) {
    const book = new T.Group();
    const cover = mats[code];
    box(book, paper, 0, 0, 0, 0.385, 0.069, 0.49);
    for (const side of [-1, 1]) {
      box(book, cover, 0, side * 0.041, 0, 0.42, 0.014, 0.52);
    }
    box(book, cover, 0, 0, 0.251, 0.41, 0.09, 0.022);
    box(book, brass, 0.12, 0, 0.264, 0.04, 0.057, 0.006);
    for (const side of [-1,1]) {
      box(book, brass, side*.185, .05, 0, .005, .002, .46);
      box(book, brass, 0, .05, side*.23, .37, .002, .005);
    }
    box(book, paper, -.10, 0, .265, .075, .068, .006);
    parent.add(book);
    return book;
  }

  function addSortingTable() {
    const first = level.table[0], last = level.table.at(-1);
    const width = last.x - first.x + 0.92;
    const center = (first.x + last.x) / 2;
    const z = first.y;
    box(room, lacquer, center, tabletop - 0.05, z, width, 0.10, 0.88);
    box(room, wood, center, tabletop - 0.16, z + 0.36, width - 0.12, 0.14, 0.11);
    box(room, brass, center, tabletop - 0.06, z + 0.445, width - 0.08, 0.016, 0.012);
    for (const end of [-1, 1]) {
      const x = center + end * (width / 2 - 0.15);
      for (const edge of [-1, 1]) box(room, wood, x, 0.36, z + edge * 0.31, 0.105, 0.72, 0.105);
      box(room, lacquer, x, 0.24, z, 0.08, 0.085, 0.68);
    }
    box(room, gold, center, tabletop - 0.155, z + 0.421, 0.18, 0.053, 0.014);
    stacks = makeBookStacks(level,room,colors,tabletop);
    for (const code of level.queued) {
      const mesh=buildStackBook(room,code);
      const origin=stacks.top(code);
      mesh.position.copy(origin);
      mesh.scale.setScalar(.79);
      mesh.rotation.y = .1*Math.sin(code);
      tableBooks.push({mesh,code,yaw:mesh.rotation.y,origin});
    }

    if (level.queued.length !== level.books.length) return;
    const pages = new T.Group();
    pages.position.set(center, tabletop + 0.025, z);
    pages.rotation.y = 0.13;
    room.add(pages);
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

  function loadActor(name, height, illustration) {
    const actor = new T.Group();
    actor.visible = false;
    scene.add(actor);
    const modelUrl = new URL('../story/models/' + name + '.glb', import.meta.url);
    new GLTFLoader().load(modelUrl.href, ({ scene: model }) => {
      const bounds = new T.Box3().setFromObject(model);
      const scale = height / bounds.getSize(new T.Vector3()).y;
      const center = bounds.getCenter(new T.Vector3());
      model.scale.setScalar(scale);
      model.position.set(-center.x * scale, -bounds.min.y * scale, -center.z * scale);
      actor.add(model);
      canvas.dataset[name] = 'loaded';
      draw();
    }, undefined, () => {
      new T.TextureLoader().load(new URL('../assets/' + illustration + '.webp', import.meta.url).href, map => {
        map.colorSpace = T.SRGBColorSpace;
        const sprite = new T.Sprite(new T.SpriteMaterial({ map, toneMapped: false }));
        sprite.center.set(0.5, 0);
        sprite.scale.set(height, height, 1);
        actor.add(sprite);
        draw();
      });
    });
    return actor;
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
    arrow = new T.Mesh(new T.ShapeGeometry(arrowShape), brass);
    arrow.rotation.x = -Math.PI / 2;
    const carrier = new T.Group();
    carrier.position.set(0, 0.43, -0.34);
    box(carrier, wood, 0, -0.055, 0, 0.37, 0.055, 0.34);
    box(carrier, brass, 0, -0.035, -0.178, 0.39, 0.035, 0.026);
    for (const side of [-1, 1]) box(carrier, brass, side * 0.182, -0.032, 0, 0.023, 0.039, 0.345);
    for (const code of Object.keys(mats).map(Number)) {
      const book = buildStackBook(carrier, code);
      book.scale.setScalar(0.64);
      cargo.set(code, book);
    }
    robot.add(carrier);
    movingBook = new T.Group();
    Object.values(mats).forEach(material => makeUprightBook(movingBook, material, 0, 0, 0, 1.28));
    movingBook.visible = false;
    scene.add(aura, arrow, robot, movingBook);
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
    props = makeStoryProps();
    scene.add(props.scenery, props.book);
    props.scenery.visible = false;
    props.unfold(0);
    makeRobot();
    bookrin = loadActor('bookrin', 1.14, 'bookrin-worried');
    libel = loadActor('libel', 1.04, 'libel');
    board.classList.add('three');
  } catch {
    renderer = null;
  }
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    renderer = null;
    board.classList.remove('three');
    if (storyShot && pullbackAspect === null) fallbackScenery(fallback,storyShot,fallbackPage || storyShot === 3);
    layout();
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
    if (renderer) {
      if (storyShot === 2 && !props.book.visible && pullbackAspect === null) {
        const book = tableBooks.find(entry => entry.code === 0);
        bookLabel.hidden = !book?.mesh.visible;
        if (book?.mesh.visible) {
          const { x, y, z } = book.mesh.position;
          position(bookLabel, x, z, y + 0.18);
        }
      }
      renderer.render(scene, camera);
      return;
    }
    const [x, y, turn] = animation ? currentPose : [state.x, state.y, state.facing * Math.PI / 2];
    position(direction, x, y);
    direction.style.setProperty('--turn', (turn - Math.PI / 2) + 'rad');
  }

  function layout(render = true) {
    if (!level) return;
    if (renderer) {
      const width = canvas.clientWidth || 1, height = canvas.clientHeight || 1;
      const scale = Math.min(devicePixelRatio, 1.6);
      if (width !== drawingWidth || height !== drawingHeight || scale !== drawingScale) {
        renderer.setDrawingBufferSize(width, height, scale);
        [drawingWidth, drawingHeight, drawingScale] = [width, height, scale];
      }
      const aspect = width / height;
      const midX = (level.map[0].length - 1) / 2, midY = (level.map.length - 1) / 2;
      const firstRoom = level.shelves.A === 0;
      const gameX = midX + (firstRoom ? 0 : 1.25);
      let half = Math.max((level.map[0].length + 0.8) / (2 * aspect), (level.map.length * 0.9 + 0.95) / 2);
      camera.position.set(gameX, 15.2, midY + 10.4);
      look.set(midX, 0.19, midY);
      if (storyShot === 3) {
        const center = level.table[Math.floor(level.table.length / 2)];
        const framing = center.x + (aspect > 1.42 ? .85 : 0);
        const closeHalf = Math.max(1.49, 2.10/aspect);
        camera.position.lerp(new T.Vector3(framing, 2.10, center.y+7.2),endFocus);
        look.lerp(new T.Vector3(framing,1.30,center.y),endFocus);
        half=T.MathUtils.lerp(half,closeHalf,endFocus);
      } else if (storyShot) {
        const storyAspect = pullbackAspect ?? aspect;
        const wide = storyAspect > 1.42;
        const storyFocus = T.MathUtils.lerp(wide ? 2.93 : 1.71, wide ? 3.48 : 2.48, storyReveal);
        const storyHalf = Math.max(T.MathUtils.lerp(1.54 + .18*(1-storyArrival), 1.64, storyReveal),
          T.MathUtils.lerp(1.78, 2.58, storyReveal) / storyAspect);
        camera.position.set(T.MathUtils.lerp(storyFocus, gameX, pullbackProgress),
          T.MathUtils.lerp(T.MathUtils.lerp(2.42, 2.83, storyReveal), 15.2, pullbackProgress),
          T.MathUtils.lerp(8.18, midY + 10.4, pullbackProgress));
        look.set(T.MathUtils.lerp(storyFocus, midX, pullbackProgress),
          T.MathUtils.lerp(T.MathUtils.lerp(1.22, 1.03, storyReveal), 0.19, pullbackProgress),
          T.MathUtils.lerp(1.77, midY, pullbackProgress));
        const minimumWidth = T.MathUtils.lerp(storyHalf * storyAspect, half * aspect, pullbackProgress);
        half = Math.max(T.MathUtils.lerp(storyHalf, half, pullbackProgress), minimumWidth / aspect);
      }
      camera.lookAt(look);
      camera.left = -half * aspect;
      camera.right = -camera.left;
      camera.top = half;
      camera.bottom = -half;
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
    }
    for (const [id, label] of shelfButtons) {
      const { x, y } = level.positions.get(id);
      position(label, x, y - (renderer ? 0.36 : 0.17), renderer ? 0.92 : 0);
      const stepWidth = renderer ? board.clientWidth / (camera.right - camera.left) : board.clientWidth / level.map[0].length;
      label.style.setProperty('--label-width', Math.floor(stepWidth - 5) + 'px');
      label.hidden = storyShot === 1 || storyShot === 3;
      label.tabIndex = storyShot ? -1 : 0;
    }
    placeStep();
    direction.hidden = storyShot === 1 || storyShot === 3;
    if (render) draw();
  }
  new ResizeObserver(() => layout()).observe(canvas);

  function setLevel(next, initial) {
    level = next;
    state = initial;
    fallback.hidden = true;
    leaveStory();
    markStep();
    if (renderer) {
      if (room) scene.remove(room);
      stacks?.dispose();
      for (const shelf of shelfBooks.values()) shelf.ring.material.dispose();
      room = new T.Group();
      scene.add(room);
    }
    shelfButtons.clear();
    shelfBooks.clear();
    tableBooks.length = 0;
    routeMarks.length = 0;
    if (bookrin) bookrin.visible = false;
    if (libel) libel.visible = false;
    bookLabel.hidden = true;
    bookLabel.textContent = level.books[0].title;
    loaded.clear();
    targetShelf = null;
    readingBook = null;
    const grid = document.createDocumentFragment();
    const labels = document.createDocumentFragment();
    tiles.style.setProperty('--cols', level.map[0].length);
    for (const [y, row] of level.map.entries()) {
      for (const [x, cell] of [...row].entries()) {
        const slot = document.createElement('span');
        slot.className = cell === '#' ? 'wall' : cell === 'T' ? 'sorting-table' : 'tile';
        if (cell === 'T') slot.textContent = '仕分け机';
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
        if (cell !== '#') {
          box(room, gridInk, x + 0.489, 0.001, y, 0.021, 0.014, 1);
          box(room, gridInk, x, 0.001, y + 0.489, 1, 0.014, 0.021);
        }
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
        } else if (cell === 'T') {
          continue;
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
    if (renderer) {
      addSortingTable();
      if (level.shelves.A === 0) {
        const start = level.positions.get('S');
        const target = level.positions.get('A');
        for (let x = start.x + 1; x <= target.x; x++) {
          const mark = new T.Mesh(arrow.geometry, routeInk);
          mark.rotation.x = -Math.PI / 2;
          mark.scale.setScalar(1.11);
          mark.position.set(x, 0.051, start.y + 0.13);
          room.add(mark);
          routeMarks.push(mark);
        }
      }
    }
    tiles.replaceChildren(grid);
    markers.replaceChildren(labels, bookLabel, direction, stepMark);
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
      arrow.position.set(x + Math.cos(turn) * 0.44, 0.049, y + Math.sin(turn) * 0.44);
      arrow.rotation.set(-Math.PI / 2, 0, -turn);
    }
  }
  function paint(next, showReadingBook = true, syncStacks = true) {
    cancelAnimationFrame(animation);
    animation = 0;
    state = next;
    pose(next.x, next.y, next.facing * Math.PI / 2);
    if (renderer) {
      if (syncStacks && stacks) {
        stacks.reset();
        for (const id of next.returned) stacks.travel(level.shelves[id],level.positions.get(id),1);
      }
      key.intensity = 2.5;
      if (readingBook) setReadingBook(showReadingBook && state.returned.size === level.books.length ? 1 : 0);
      aura.material.color.set('#dcc17f');
      movingBook.visible = false;
      for (const spark of sparks) spark.visible = false;
    }
    for (const [id, label] of shelfButtons) {
      const done = state.returned.has(id);
      label.classList.toggle('visited', done);
      label.classList.toggle('target', id === targetShelf && !done);
    }
    for (const [id, { restored, ring }] of shelfBooks) {
      restored.visible = state.returned.has(id);
      ring.scale.setScalar(0.44);
      ring.material.opacity = id === targetShelf && !restored.visible ? 0.85 : 0;
    }
    refreshBooks();

    draw();
  }

  function refreshBooks() {
    for (const { mesh, code, origin, yaw } of tableBooks) {
      mesh.visible = !loaded.has(code);
      if (!mesh.visible) continue;
      mesh.position.copy(origin);
      mesh.rotation.set(0, yaw, 0);
      mesh.scale.setScalar(.79);
    }
    refreshCargo();
  }

  function refreshCargo() {
    const delivered = new Set([...state.returned].map(id => level.shelves[id]));
    let slot = 0;
    for (const [code, book] of cargo) {
      book.visible = loaded.has(code) && !delivered.has(code);
      if (!book.visible) continue;
      book.position.set((slot % 2 ? 0.08 : -0.08), Math.floor(slot / 2) * 0.065, 0);
      book.scale.set(0.39, 0.72, 0.61);
      slot++;
    }
  }

  function opening(reduced) {
    storyShot = 1;
    storyReveal = 0;
    if (!renderer) fallbackScenery(fallback,1);
    if (renderer) {
      props.scenery.visible = true;
      props.scenery.position.set(3.5,1.91,-.65);
      props.scenery.scale.set(1,.47,1);
      props.daylight(0);
      key.color.set('#ffd09d');
      arrow.visible = false;
      robot.visible = false;
      aura.visible = false;
      routeMarks.forEach(mark => { mark.visible = false; });
      robot.rotation.y = 0;
      bookrin.visible = true;
      const began = performance.now();
      let last = -Infinity;
      const worry = now => {
        if (now - last >= 30) {
          const progress = reduced ? 0 : (now - began) / 1000;
          storyArrival = reduced ? 1 : T.MathUtils.smootherstep(progress,0,1.8);
          // The row sways towards the waiting hands, lands, and stays settled.
          const catchBeat = reduced ? 0 : Math.sin(Math.PI*T.MathUtils.smoothstep(progress,.36,2.0));
          const stride = Math.sin(progress*2.65);
          const stack = tableBooks.filter(entry => entry.code === 5);
          stacks.sway(5,catchBeat);
          stack.forEach(({mesh,origin},i) => {
            mesh.rotation.z = -.16*catchBeat*(i+1);
            mesh.position.x = origin.x + .23*catchBeat*(i+1);
          });
          bookrin.position.set(2.32 + stride * .22 + catchBeat*.17,
            .025 + Math.abs(stride)*.05 + catchBeat*.08, 1.85);
          bookrin.rotation.set(-.10*catchBeat, Math.cos(progress*2.65)*.15, -.13*stride-.2*catchBeat);
          layout(false);
          draw();
          last = now;
        }
        if (!reduced && renderer) storyFrame = requestAnimationFrame(worry);
      };
      worry(began);
    }
    layout();
  }

  function introduceRobot(duration) {
    cancelAnimationFrame(storyFrame);
    const reveal = () => {
      storyShot = 2;
      storyReveal = 1;
      if (!renderer) fallbackScenery(fallback,2);
      targetShelf = Object.keys(level.shelves)[0];
      paint(state);
      if (renderer) {
        robot.rotation.y = 0;
        robot.visible = true;
        aura.visible = true;
        bookrin.position.set(2.10, 0.024, 2.24);
        bookrin.rotation.set(0, 0, 0);
        libel.position.set(2.96, 0.05, 2.17);
        libel.rotation.y = 0;
        libel.visible = true;
      }
      layout();
    };
    if (!renderer || duration <= 1) {
      reveal();
      return Promise.resolve();
    }
    stacks.sway(5,0);
    const fromBookrin = bookrin.position.clone();
    const besideTable = new T.Vector3(2.10, 0.024, 2.24);
    return play(duration, new AbortController().signal, t => {
      if (!renderer) return;
      storyReveal = T.MathUtils.smootherstep(t, 0, 1);
      const entry = T.MathUtils.smoothstep(t, 0.31, 1);
      bookrin.position.lerpVectors(fromBookrin, besideTable, storyReveal);
      bookrin.rotation.set(0, 0, 0);
      libel.visible = true;
      libel.position.set(T.MathUtils.lerp(4.25, 2.96, storyReveal),
        0.05 + 0.06 * Math.sin(Math.PI * storyReveal), 2.17);
      if (t >= 0.31) {
        robot.visible = true;
        robot.position.set(T.MathUtils.lerp(0.55, state.x, entry),
          0.057 + Math.sin(Math.PI * entry) * 0.12, T.MathUtils.lerp(3.48, state.y, entry));
        robot.rotation.y = T.MathUtils.lerp(0.26, 0, entry);
      }
      layout(false);
    }, reveal);
  }

  function openEncyclopedia(duration) {
    if (!renderer) { fallbackPage = true; fallbackScenery(fallback,2,true); return Promise.resolve(); }
    const entry = tableBooks.find(b => b.code === 0);
    const lifted = new T.Vector3(1.69,1.69,1.96);
    const finish = () => {
      if (!renderer) return;
      entry.mesh.visible = false;
      props.book.position.copy(lifted);
      props.book.scale.setScalar(1.36);
      props.unfold(1);
      bookLabel.hidden = true;
      draw();
    };
    bookLabel.hidden = true;
    return play(duration,new AbortController().signal,t => {
      if (!renderer) return;
      const lift=T.MathUtils.smootherstep(t,0,.5);
      entry.mesh.position.lerpVectors(entry.origin,lifted,lift);
      entry.mesh.visible=t<.45;
      props.book.position.copy(entry.mesh.position);
      props.book.scale.setScalar(1.36);
      props.unfold(T.MathUtils.smootherstep(t,.44,1));
      if (t>=.45) bookLabel.hidden=true;
    },finish);
  }

  function pullBack(duration, revealEditor) {
    pullbackAspect = (canvas.clientWidth || 1) / (canvas.clientHeight || 1);
    bookLabel.hidden = true;
    fallback.hidden = true;
    // Establish the full-width frame before CSS starts opening the editor column.
    layout();
    revealEditor();
    const finish = () => {
      storyShot = 0;
      pullbackProgress = 0;
      pullbackAspect = null;
      if (renderer) props.scenery.visible=false;
      if (renderer) {
        bookrin.position.set(2.24, 0.024, 3.39);
        libel.position.set(3.23, 0.043, 3.41);
        arrow.visible = true;
        routeMarks.forEach(mark => { mark.visible = true; });
        routeInk.opacity = 0.76;
      }
      paint(state);
      layout();
    };
    if (!renderer || duration <= 1) {
      finish();
      return Promise.resolve();
    }
    return play(duration, new AbortController().signal, t => {
      if (!renderer) return;
      pullbackProgress = T.MathUtils.smootherstep(t, 0, 1);
      const stepAside = T.MathUtils.smoothstep(t, 0.13, 0.89);
      const lift = Math.abs(Math.sin(stepAside * Math.PI * 3)) * 0.07;
      bookrin.position.set(T.MathUtils.lerp(2.10, 2.24, stepAside), 0.024 + lift,
        T.MathUtils.lerp(2.24, 3.39, stepAside));
      libel.position.set(T.MathUtils.lerp(2.96, 3.23, stepAside), 0.043 + lift,
        T.MathUtils.lerp(2.17, 3.41, stepAside));
      robot.rotation.y = Math.PI / 2 * T.MathUtils.smoothstep(t, 0.39, 0.94);
      arrow.visible = t > 0.46;
      routeMarks.forEach(mark => { mark.visible = t > 0.46; });
      routeInk.opacity = 0.76 * T.MathUtils.smoothstep(t, 0.46, 0.87);
      layout(false);
    }, finish);
  }

  function handoff(duration, story) {
    const codes = Object.values(level.shelves);
    const books = codes.map(code => tableBooks.find(entry => entry.code === code)).filter(Boolean);
    const finish = () => {
      codes.forEach(code => loaded.add(code));
      paint(state);
    };
    if (!renderer) {
      finish();
      return Promise.resolve();
    }
    const target = new T.Vector3();
    const held = new T.Vector3(1.94, 0.69, 2.49);
    const signal = new AbortController().signal;
    const popPosition = props.book.position.clone();
    return play(duration, signal, t => {
      if (!renderer) return;
      if (story) {
        props.unfold(1 - T.MathUtils.smootherstep(t,0,.23));
        if (t<.23) return;
        books[0].mesh.visible = !loaded.has(codes[0]);
        t = (t-.23)/.77;
      }
      books.forEach(({ mesh, code, origin, yaw }, index) => {
        const flight = T.MathUtils.clamp((t - index * 0.05) / ((story ? 0.8 : 0.97) - (books.length - 1) * 0.05), 0, 1);
        if (flight === 0) return;
        if (flight === 1) {
          if (!loaded.has(code)) {
            loaded.add(code);
            mesh.visible = false;
            refreshCargo();
          }
          return;
        }
        cargo.get(code).parent.getWorldPosition(target);
        const halfway = story && flight < 0.55;
        const stage = story ? (halfway ? flight / 0.49 : (flight - 0.60) / 0.40) : flight;
        const ease = T.MathUtils.smoothstep(stage, 0, 1);
        const from = story ? (halfway ? popPosition : held) : origin;
        const to = halfway ? held : target;
        mesh.position.lerpVectors(from, to, ease);
        mesh.position.y += Math.sin(Math.PI * ease) * (story ? 0.36 : 0.64);
        mesh.rotation.set(0.24 * Math.sin(flight * Math.PI), T.MathUtils.lerp(yaw, robot.rotation.y, flight), 0);
        mesh.scale.setScalar(T.MathUtils.lerp(1, 0.66, flight));
      });
      if (story) {
        bookrin.rotation.z = Math.sin(Math.PI * t) * 0.13;
        const burst = Math.max(0, (t - 0.80) * 5);
        if (burst > 0) {
          cargo.get(codes[0]).getWorldPosition(target);
          for (let i = 0; i < 9; i++) {
            const spark = sparks[i];
            const spin = i / 9 * Math.PI * 2;
            spark.visible = burst < 1;
            spark.position.set(target.x + Math.cos(spin) * (0.09 + 0.31 * burst),
              target.y + 0.09 + burst * (0.19 + i % 3 * 0.10),
              target.z + Math.sin(spin) * (0.09 + 0.31 * burst));
            spark.scale.setScalar(0.036 * (1 - burst));
          }
        }
      }
      aura.material.color.set(t > 0.79 ? '#dbffa7' : '#dcc17f');
    }, finish);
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
      target.set(T.MathUtils.lerp(cargoOrigin.x, next.x + 0.22, t),
        T.MathUtils.lerp(cargoOrigin.y, 0.36, t) + 0.67 * Math.sin(t * Math.PI),
        T.MathUtils.lerp(cargoOrigin.z, next.y - 0.36, t));
    }
    return play(duration, signal, t => {
      const movement = settled ? Math.min(1, t / 0.41) : t;
      const ease = movement * movement * (3 - 2 * movement);
      pose(T.MathUtils.lerp(previous.x, next.x, ease), T.MathUtils.lerp(previous.y, next.y, ease),
        fromAngle + turn * Math.PI / 2 * ease, Math.sin(movement * Math.PI) * 0.095);
      if (!renderer || !shelf || t < 0.38) return;
      const flight = Math.min(1, (t - 0.38) / 0.29);
      stacks.travel(level.shelves[settled],level.positions.get(settled),T.MathUtils.smoothstep(t,.47,.98));
      const delivered = cargo.get(level.shelves[settled]);
      delivered.getWorldPosition(cargoOrigin);
      delivered.visible = false;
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
        const pulse = T.MathUtils.smoothstep(t,.67,1);
        shelf.ring.scale.setScalar(0.23 + pulse * 0.44);
        shelf.ring.material.opacity = (1 - pulse) * 0.89;
      }
    }, () => paint(next, false, false));
  }

  function leaveStory() {
    cancelAnimationFrame(storyFrame);
    storyShot = 0;
    endFocus = 0;
    fallback.hidden = true;
    fallbackPage = false;
    if (!renderer) return;
    props.unfold(0);
    props.scenery.visible=false;
    key.color.set('#ffdfab');
    if (bookrin) { bookrin.visible=false; bookrin.scale.setScalar(1); }
    if (libel) { libel.visible=false; libel.scale.setScalar(1); }
    if (robot) robot.visible=aura.visible=arrow.visible=true;
  }

  function readingMorning(duration,signal) {
    storyShot=3;
    markStep();
    if (!renderer) { fallbackScenery(fallback,3,true); layout(); return Promise.resolve(); }
    const middle=level.table[Math.floor(level.table.length/2)];
    const {x, y:z}=middle;
    props.scenery.position.set(x,2.28,-.58);
    props.scenery.scale.set(1,.66,1);
    props.scenery.visible=true;
    props.book.position.set(x,tabletop+.07,z);
    props.book.scale.setScalar(1.28);
    setReadingBook(0);
    bookrin.visible=libel.visible=true;
    bookrin.position.set(x-.95,0,z-.43);
    libel.position.set(x+.94,.02,z-.45);
    bookrin.scale.setScalar(1.37); libel.scale.setScalar(1.41);
    bookrin.rotation.set(0,.24,-.07);
    libel.rotation.set(0,-.22,.055);
    arrow.visible=aura.visible=false;
    const from=robot.position.clone();
    const seat=new T.Vector3(x-.98,.064,z+.44);
    const warm=new T.Color('#ffdfab'), daylight=new T.Color('#fff0c6');
    return play(duration,signal,t=>{
      if (!renderer) return;
      endFocus=T.MathUtils.smootherstep(t,0,.80);
      props.daylight(T.MathUtils.smoothstep(t,.14,.76));
      key.color.lerpColors(warm,daylight,endFocus);
      robot.position.lerpVectors(from,seat,endFocus);
      robot.rotation.y=.36*(1-endFocus);
      props.unfold(T.MathUtils.smootherstep(t,.40,.84));
      layout(false);
    },()=>layout());
  }

  function endMorning() {
    leaveStory();
    paint(state);
    layout();
  }

  function target(id) {
    targetShelf=id;
    paint(state);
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
  return { hasCargo: code => loaded.has(code), setLevel, opening, introduceRobot, openEncyclopedia, handoff, pullBack, paint, animate, celebrate, markStep, readingMorning, endMorning, target };
}
