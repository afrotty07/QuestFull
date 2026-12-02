import * as T from '../flight/vendor/three-r187.min.js';
import { GLTFLoader } from '../flight/vendor/gltf-loader-r187.min.js';
import { category } from './levels.js?v=9';
import { makeBookStacks } from './book-stacks.js?v=7';
import { makeStoryProps, fallbackScenery, encyclopediaCover, makeRewardLetter } from './story-props.js?v=letter-1';

const colors = {
  0: encyclopediaCover, 1: '#9171a8', 2: '#4877ad', 3: '#ab654c', 4: '#53926b',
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
  const keywordGoal = document.createElement('span');
  keywordGoal.className = 'keyword-goal';
  keywordGoal.textContent = '★ ぶっくりん';
  const goalPortrait = document.createElement('img');
  goalPortrait.className = 'keyword-portrait';
  goalPortrait.src = '../assets/bookrin-thanks.webp';
  goalPortrait.alt = '';
  const shelfBooks = new Map();
  const loaded = new Set();
  const cargo = new Map();
  const sparks = [];
  const letter = makeRewardLetter();
  let level, state, renderer, scene, camera, room, robot, carrier, lift, liftArm, bookrin, libel, aura, arrow, readingBook, key;
  let animation = 0, storyFrame = 0, storyShot = 0, targetShelf = null;
  let storyReveal = 0, pullbackProgress = 0, pullbackAspect = null;
  let stacks, props, endFocus = 0, storyArrival = 0;
  let libelMixer, libelAction;
  const libelClips = new Map();
  let libelCue = 'Introduce', libelProgress = 0;
  let libelFace, libelExpressions;
  const stepMark = document.createElement('span');
  stepMark.className = 'step-mark';
  stepMark.setAttribute('aria-hidden', 'true');
  const restartMark = document.createElement('span');
  restartMark.className = 'restart-mark';
  restartMark.setAttribute('aria-hidden', 'true');
  restartMark.hidden = true;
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
  const trayPosition = new T.Vector3();
  const liftPosition = new T.Vector3();
  const armAnchor = new T.Vector3();
  const armAxis = new T.Vector3();
  const up = new T.Vector3(0, 1, 0);
  let heldBook = false;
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
    const staticModel = new URL('../story/models/' + name + '.glb', import.meta.url);
    const loader = new GLTFLoader();
    const attach = ({ scene: model, animations }) => {
      const bounds = new T.Box3().setFromObject(model);
      const scale = height / bounds.getSize(new T.Vector3()).y;
      const center = bounds.getCenter(new T.Vector3());
      model.scale.setScalar(scale);
      model.position.set(-center.x * scale, -bounds.min.y * scale, -center.z * scale);
      actor.add(model);
      if (name === 'libel' && animations.length) {
        libelMixer = new T.AnimationMixer(model);
        for (const clip of animations) libelClips.set(clip.name, clip);
        const cues = model.getObjectByName('Libel_Rig')?.userData.libelExpressionCues;
        const face = model.getObjectByName('Libel');
        if (cues && face?.material?.map) {
          libelFace = face;
          libelExpressions = JSON.parse(cues);
        }
        poseLibel(libelCue, libelProgress);
      }
      canvas.dataset[name] = 'loaded';
      draw();
    };
    const useIllustration = () => {
      new T.TextureLoader().load(new URL('../assets/' + illustration + '.webp', import.meta.url).href, map => {
        map.colorSpace = T.SRGBColorSpace;
        const sprite = new T.Sprite(new T.SpriteMaterial({ map, toneMapped: false }));
        sprite.center.set(0.5, 0);
        sprite.scale.set(height, height, 1);
        actor.add(sprite);
        draw();
      });
    };
    if (name === 'libel') {
      const animatedModel = new URL('./assets/libel-animated.glb?v=4', import.meta.url);
      loader.load(animatedModel.href, attach, undefined, () => {
        loader.load(staticModel.href, ({ scene }) => attach({ scene, animations: [] }), undefined, useIllustration);
      });
    } else {
      loader.load(staticModel.href, attach, undefined, useIllustration);
    }
    return actor;
  }

  function poseLibel(cue, progress) {
    libelCue = cue;
    libelProgress = progress;
    const clip = libelClips.get('AN_Libel_' + cue);
    if (!clip) return;
    if (libelAction?.getClip() !== clip) {
      libelAction?.stop();
      libelAction = libelMixer.clipAction(clip);
      libelAction.reset().setLoop(T.LoopOnce, 1).play();
      libelAction.paused = true;
    }
    // Sample on the storyboard's timeline so animations pause with the scene.
    libelAction.time = Math.min(clip.duration * progress, clip.duration - 0.0001);
    libelMixer.update(0);
    const expression = libelExpressions?.[cue]?.findLast(([time]) => time <= progress);
    if (expression) {
      // The GLB packs the four expressions in a 2×2 texture atlas.
      const [, tile] = expression;
      libelFace.material.map.offset.set((tile % 2) * 0.5, Math.floor(tile / 2) * 0.5);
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
    arrow = new T.Mesh(new T.ShapeGeometry(arrowShape), brass);
    arrow.rotation.x = -Math.PI / 2;
    carrier = new T.Group();
    carrier.position.set(0, 0.23, -0.52);
    box(carrier, lacquer, 0, -0.046, 0, 0.87, 0.092, 0.46);
    box(carrier, brass, 0, -0.008, -0.234, 0.88, 0.048, 0.032);
    box(carrier, gold, 0, -0.108, 0.29, 0.18, 0.10, 0.25);
    for (const side of [-1, 1]) {
      box(carrier, brass, side * 0.426, 0.018, 0, 0.026, 0.080, 0.46);
      const wheel = new T.Mesh(new T.CylinderGeometry(0.088, 0.088, 0.048, 14), darkWood);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(side * 0.388, -0.144, -0.085);
      carrier.add(wheel);
    }
    robot.add(carrier);
    lift = new T.Group();
    for (const x of [-0.114, 0.114]) {
      box(lift, brass, x, -0.025, 0, 0.054, 0.034, 0.33);
    }
    box(lift, lacquer, 0, 0.017, -0.14, 0.29, 0.090, 0.035);
    liftArm = new T.Mesh(unit, gold);
    lift.visible = liftArm.visible = false;
    scene.add(aura, arrow, robot, lift, liftArm);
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
    scene.add(props.scenery, props.book, letter.mesh);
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
      bookLabel.hidden = storyShot !== 2 || heldBook || loaded.has(0) || pullbackAspect !== null;
      if (!bookLabel.hidden) {
        const { x, y, z } = stacks.top(0);
        position(bookLabel, x, z, y + 0.10);
        bookLabel.style.top = `max(35px, ${bookLabel.style.top})`;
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
      if (storyShot === 4) {
        const wide = innerWidth > 700;
        half = Math.max(1.52, (wide ? 2.75 : 1.64) / aspect);
        const focus = wide ? 4.04 : 5.18;
        camera.position.set(focus + 0.42, 3.35, 8.8);
        look.set(focus, 1.14, 1.87);
      } else if (storyShot === 3) {
        const center = level.table[Math.floor(level.table.length / 2)];
        const wide = innerWidth > 700;
        // Leave room beside the last shot for Bookrin's dialogue.
        const clearWidth = wide ? 0.61 : 1;
        const closeHalf = Math.max(1.32, 3.03 / (aspect * clearWidth));
        const framing = center.x + 0.25 + closeHalf * aspect * (1 - clearWidth);
        const centerHeight = wide ? 1.03 : 0.83;
        camera.position.lerp(new T.Vector3(framing, 3.32, center.y + 7.2), endFocus);
        look.lerp(new T.Vector3(framing, centerHeight, center.y - 0.22), endFocus);
        half=T.MathUtils.lerp(half,closeHalf,endFocus);
      } else if (storyShot) {
        const storyAspect = pullbackAspect ?? aspect;
        const wide = storyAspect > 1.42;
        const nominalFocus = T.MathUtils.lerp(wide ? 2.88 : 1.89, wide ? 3.07 : 2.14, storyReveal);
        const storyHalf = Math.max(T.MathUtils.lerp(1.62 + .18*(1-storyArrival), 1.72, storyReveal),
          T.MathUtils.lerp(1.87, 2.28, storyReveal) / storyAspect);
        const startX = level.positions.get('S').x;
        // Keep the wings and cart inside the shot at the wide-layout breakpoint.
        const storyFocus = Math.min(nominalFocus, startX - 0.64 + storyHalf * storyAspect);
        camera.position.set(T.MathUtils.lerp(storyFocus, gameX, pullbackProgress),
          T.MathUtils.lerp(T.MathUtils.lerp(2.42, 2.83, storyReveal), 15.2, pullbackProgress),
          T.MathUtils.lerp(8.18, midY + 10.4, pullbackProgress));
        look.set(T.MathUtils.lerp(storyFocus, midX, pullbackProgress),
          T.MathUtils.lerp(T.MathUtils.lerp(1.26, 1.22, storyReveal), 0.19, pullbackProgress),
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
      const { x, y, angle } = level.positions.get(id);
      position(label, renderer ? x - 0.36 * Math.sin(angle) : x,
        y - (renderer ? 0.36 * Math.cos(angle) : 0.17), renderer ? 0.92 : 0);
      const stepWidth = renderer ? board.clientWidth / (camera.right - camera.left) : board.clientWidth / level.map[0].length;
      label.style.setProperty('--label-width', Math.floor(stepWidth - 5) + 'px');
      label.hidden = storyShot === 1 || storyShot >= 3;
      label.tabIndex = storyShot ? -1 : 0;
    }
    placeStep();
    if (!restartMark.hidden) placeRestartMark();
    if (level.goal) {
      const { x, y } = level.goal;
      position(keywordGoal, x, renderer ? y - 1.26 : y, renderer ? 1.55 : 0);
      if (!renderer) position(goalPortrait, x, y - 1);
    }
    direction.hidden = storyShot === 1 || storyShot >= 3;
    if (render) draw();
  }
  new ResizeObserver(() => layout()).observe(canvas);

  function setLevel(next, initial) {
    level = next;
    state = initial;
    fallback.hidden = true;
    leaveStory();
    markStep();
    restartMark.hidden = true;
    if (renderer) {
      if (room) scene.remove(room);
      stacks?.dispose();
      stacks = null;
      for (const ring of shelfBooks.values()) ring.material.dispose();
      room = new T.Group();
      scene.add(room);
    }
    shelfButtons.clear();
    shelfBooks.clear();
    cargo.clear();
    heldBook = false;
    routeMarks.length = 0;
    if (bookrin) bookrin.visible = false;
    if (libel) libel.visible = false;
    bookLabel.hidden = true;
    bookLabel.textContent = level.books[0]?.title ?? '';
    loaded.clear();
    const codes = Object.values(level.shelves);
    const columns = Math.min(4, codes.length);
    for (const [index, code] of codes.entries()) {
      cargo.set(code, new T.Vector3((index % columns - (columns - 1) / 2) * 0.203, 0,
        codes.length <= 4 ? 0 : (Math.floor(index / columns) - 0.5) * 0.205));
    }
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
        if (cell === 'K') slot.classList.add('keyword-tile');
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
          const bay = new T.Group();
          bay.position.set(x, 0, y);
          bay.rotation.y = level.positions.get(cell).angle;
          room.add(bay);
          for (const side of [-1, 1]) {
            box(room, brass, x + side * 0.43, 0.039, y, 0.012, 0.008, 0.87);
            box(room, brass, x, 0.039, y + side * 0.43, 0.87, 0.008, 0.012);
            box(bay, lacquer, side * 0.41, 0.33, -0.36, 0.066, 0.63, 0.31);
          }
          box(bay, darkWood, 0, 0.3, -0.47, 0.84, 0.59, 0.08);
          box(bay, lacquer, 0, 0.13, -0.37, 0.84, 0.055, 0.31);
          box(bay, lacquer, 0, 0.34, -0.37, 0.84, 0.035, 0.31);
          box(bay, lacquer, 0, 0.62, -0.37, 0.9, 0.06, 0.34);
          box(bay, gold, 0, 0.625, -0.19, 0.86, 0.022, 0.017);
          const ring = new T.Mesh(arrivalRing, new T.MeshBasicMaterial({
            color: '#f7d27c', side: T.DoubleSide, transparent: true, opacity: 0, depthWrite: false, toneMapped: false,
          }));
          ring.rotation.x = -Math.PI / 2;
          ring.position.set(x, 0.057, y);
          room.add(ring);
          shelfBooks.set(cell, ring);
        } else {
          box(room, rugEdge, x, 0.001, y, 0.925, 0.018, 0.925);
          box(room, rug, x, 0.011, y, 0.88, 0.012, 0.88);
          for (const side of [-1, 1]) {
            box(room, inlay, x + side * 0.37, 0.018, y, 0.013, 0.005, 0.74);
            box(room, inlay, x, 0.018, y + side * 0.37, 0.74, 0.005, 0.013);
          }
          if (cell !== 'S' && cell !== 'K') continue;
          const emblem = new T.Mesh(arrivalRing, brass);
          emblem.rotation.x = -Math.PI / 2;
          emblem.position.set(x, 0.024, y);
          emblem.scale.setScalar(0.42);
          room.add(emblem);
          if (cell === 'K') {
            const star = new T.Shape();
            for (let point = 0; point < 10; point++) {
              const angle = Math.PI * (.5 + point / 5);
              const radius = point % 2 ? .13 : .31;
              const px = Math.cos(angle) * radius, py = Math.sin(angle) * radius;
              if (point === 0) star.moveTo(px, py);
              else star.lineTo(px, py);
            }
            star.closePath();
            const sign = new T.Mesh(new T.ShapeGeometry(star), brass);
            sign.rotation.x = -Math.PI / 2;
            sign.position.set(x, .029, y);
            room.add(sign);
          } else {
            const tile = box(room, ink, x, 0.011, y, 0.32, 0.02, 0.32);
            tile.rotation.y = Math.PI / 4;
          }
        }
      }
    }
    if (renderer) {
      if (level.table.length) addSortingTable();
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
    markers.replaceChildren(labels, bookLabel, direction, stepMark, restartMark);
    if (level.goal) markers.append(keywordGoal, goalPortrait);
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
        for (const id of next.returned) {
          const code = level.shelves[id];
          stacks.deposit(code, cargoPosition(code), robot.rotation.y, level.positions.get(id), 1);
        }
      }
      key.intensity = 2.5;
      if (readingBook) setReadingBook(showReadingBook && state.returned.size === level.books.length ? 1 : 0);
      aura.material.color.set('#dcc17f');
      lift.visible = liftArm.visible = false;
      for (const spark of sparks) spark.visible = false;
    }
    for (const [id, label] of shelfButtons) {
      const done = state.returned.has(id);
      label.classList.toggle('visited', done);
      label.classList.toggle('target', id === targetShelf && !done);
    }
    for (const [id, ring] of shelfBooks) {
      ring.scale.setScalar(0.44);
      ring.material.opacity = id === targetShelf && !state.returned.has(id) ? 0.85 : 0;
    }
    syncCargo();

    draw();
  }

  function cargoPosition(code) {
    return carrier.localToWorld(trayPosition.copy(cargo.get(code)));
  }

  function positionLift(position, yaw) {
    lift.visible = liftArm.visible = true;
    lift.position.copy(position);
    lift.rotation.y = yaw;
    carrier.localToWorld(armAnchor.set(0, -0.085, 0.15));
    armAxis.subVectors(lift.position, armAnchor);
    liftArm.position.copy(armAnchor).addScaledVector(armAxis, 0.5);
    liftArm.scale.set(0.048, Math.max(0.01, armAxis.length()), 0.063);
    liftArm.quaternion.setFromUnitVectors(up, armAxis.normalize());
  }

  function syncCargo(skip) {
    if (!renderer) return;
    for (const [id, code] of Object.entries(level.shelves)) {
      if (id !== skip && loaded.has(code) && !state.returned.has(id)) {
        stacks.load(code, cargoPosition(code), robot.rotation.y, 1);
      }
    }
  }

  function lightLibraryAtDusk() {
    props.scenery.visible = true;
    props.scenery.position.set(3.5, 1.91, -.65);
    props.scenery.scale.set(1, .47, 1);
    props.nightfall(0);
    key.color.set('#ffd09d');
    arrow.visible = aura.visible = false;
    routeMarks.forEach(mark => { mark.visible = false; });
  }

  function showTitle() {
    storyShot = 4;
    if (!renderer) {
      fallbackScenery(fallback, 4);
    } else {
      lightLibraryAtDusk();
      robot.visible = libel.visible = bookrin.visible = true;
      robot.position.set(5.22, .025, 2.80);
      robot.rotation.set(0, -.14, 0);
      robot.scale.setScalar(1.76);
      libel.position.set(6.15, .026, 2.08);
      libel.rotation.set(0, -.23, 0);
      libel.scale.setScalar(1.08);
      poseLibel('Introduce', 0.9);
      bookrin.position.set(4.06, .025, 2.13);
      bookrin.rotation.set(0, .13, -.05);
      bookrin.scale.setScalar(1.04);
    }
    layout();
  }

  function opening(reduced) {
    storyShot = 1;
    storyReveal = 0;
    if (!renderer) fallbackScenery(fallback, 1);
    if (renderer) {
      lightLibraryAtDusk();
      robot.scale.setScalar(1);
      robot.rotation.set(0, 0, 0);
      robot.visible = libel.visible = false;
      bookrin.visible = true;
      bookrin.scale.setScalar(1);
      libel.scale.setScalar(1);
      poseLibel('Introduce', 0);
      const began = performance.now();
      let last = -Infinity;
      const worry = now => {
        if (now - last >= 30) {
          const progress = reduced ? 0 : (now - began) / 1000;
          storyArrival = reduced ? 1 : T.MathUtils.smootherstep(progress,0,1.8);
          // The row sways towards the waiting hands, lands, and stays settled.
          const catchBeat = reduced ? 0 : Math.sin(Math.PI*T.MathUtils.smoothstep(progress,.36,2.0));
          const stride = Math.sin(progress*2.65);
          stacks.sway(5, catchBeat);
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
        poseLibel('Introduce', 1);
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
      poseLibel('Introduce', t);
      libel.position.set(T.MathUtils.lerp(3.40, 2.96, storyReveal),
        0.05 + 0.18 * Math.sin(Math.PI * T.MathUtils.smoothstep(t, 0, 0.43)), 2.17);
      if (t >= 0.31) {
        robot.visible = true;
        robot.position.set(state.x,
          0.057 + Math.sin(Math.PI * entry) * 0.12, T.MathUtils.lerp(state.y + .52, state.y, entry));
        robot.rotation.y = T.MathUtils.lerp(0.26, 0, entry);
      }
      layout(false);
    }, reveal);
  }

  function openEncyclopedia(duration) {
    if (!renderer) { fallbackPage = true; fallbackScenery(fallback,2,true); return Promise.resolve(); }
    const top = stacks.top(0);
    const liftPosition = new T.Vector3();
    heldBook = true;
    const lifted = new T.Vector3(1.69,1.69,1.96);
    const finish = () => {
      if (!renderer) return;
      stacks.inspect(0, false);
      props.book.position.copy(lifted);
      props.book.scale.setScalar(1.36);
      props.unfold(1);
      poseLibel('Inspect', 1);
      bookLabel.hidden = true;
      draw();
    };
    bookLabel.hidden = true;
    return play(duration,new AbortController().signal,t => {
      if (!renderer) return;
      const lift=T.MathUtils.smootherstep(t,0,.5);
      liftPosition.lerpVectors(top, lifted, lift);
      stacks.inspect(0, t < 0.45, liftPosition);
      props.book.position.copy(liftPosition);
      props.book.scale.setScalar(1.36);
      props.unfold(T.MathUtils.smootherstep(t,.44,1));
      poseLibel('Inspect', t);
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
      syncCargo();
      arrow.visible = t > 0.46;
      routeMarks.forEach(mark => { mark.visible = t > 0.46; });
      routeInk.opacity = 0.76 * T.MathUtils.smoothstep(t, 0.46, 0.87);
      layout(false);
    }, finish);
  }

  function handoff(duration, story) {
    const codes = Object.values(level.shelves);
    const finish = () => {
      codes.forEach(code => loaded.add(code));
      paint(state);
      if (renderer && story) {
        robot.rotation.y = 0;
        poseLibel('CheckLoad', 1);
        syncCargo();
        draw();
      }
    };
    if (!renderer) {
      finish();
      return Promise.resolve();
    }
    const inspection = props.book.position.clone();
    const returning = new T.Vector3();
    return play(duration, new AbortController().signal, t => {
      if (!renderer) return;
      if (story) {
        poseLibel('CheckLoad', t);
        const fold = T.MathUtils.smoothstep(t, 0, 0.18);
        props.unfold(1 - fold);
        if (t < 0.36) {
          const slide = T.MathUtils.smoothstep(t, 0.18, 0.36);
          stacks.inspect(0, fold >= 1, returning.lerpVectors(inspection, stacks.top(0), slide));
          return;
        }
        t = (t - 0.36) / 0.64;
      }
      const front = story ? 0 : Math.PI / 2;
      robot.rotation.y = front + Math.sin(Math.PI * t) * (story ? 1.92 : -0.68);
      let lifting = false;
      for (const [index, code] of codes.entries()) {
        const progress = t * codes.length - index;
        const pack = T.MathUtils.smootherstep(progress, 0.08, 0.89);
        const tray = cargoPosition(code);
        stacks.load(code, tray, robot.rotation.y, pack);
        if (progress >= 0 && progress < 0.95) {
          liftPosition.lerpVectors(stacks.base(code), tray, pack);
          liftPosition.y += Math.sin(Math.PI * pack) * 0.17;
          positionLift(liftPosition, robot.rotation.y);
          lifting = true;
        }
      }
      if (!lifting) lift.visible = liftArm.visible = false;
      aura.material.color.set(t > 0.82 ? '#dbffa7' : '#dcc17f');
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
    const ring = shelfBooks.get(settled);
    const code = level.shelves[settled];
    return play(duration, signal, t => {
      const movement = settled ? Math.min(1, t / 0.43) : t;
      const ease = T.MathUtils.smoothstep(movement, 0, 1);
      pose(T.MathUtils.lerp(previous.x, next.x, ease), T.MathUtils.lerp(previous.y, next.y, ease),
        fromAngle + turn * Math.PI / 2 * ease, Math.sin(movement * Math.PI) * 0.070);
      if (!renderer) return;
      syncCargo(settled);
      if (!ring) return;
      const unload = T.MathUtils.smoothstep(t, 0.43, 0.98);
      const tray = cargoPosition(code);
      const bay = level.positions.get(settled);
      stacks.deposit(code, tray, robot.rotation.y, bay, unload);
      const slide = T.MathUtils.smoothstep(unload, 0, 0.86);
      liftPosition.set(bay.x - 0.36 * Math.sin(bay.angle), 0.34,
        bay.y - 0.36 * Math.cos(bay.angle)).lerp(tray, 1 - slide);
      liftPosition.y += Math.sin(Math.PI * slide) * 0.18;
      if (unload > 0 && unload < 0.93) positionLift(liftPosition, robot.rotation.y * (1 - slide));
      else lift.visible = liftArm.visible = false;
      const glow = Math.sin(Math.PI * T.MathUtils.smoothstep(t, 0.59, 1));
      ring.scale.setScalar(0.28 + 0.40 * t);
      ring.material.opacity = glow * 0.86;
    }, () => paint(next, false, false));
  }

  function placeRestartMark() {
    const { x, y } = level.positions.get('S');
    position(restartMark, x, y + (renderer ? .46 : 0), .12);
  }

  async function returnToStart(next, reduced, signal, onArrival) {
    const [fromX, fromY, fromTurn] = currentPose;
    const distance = Math.hypot(next.x - fromX, next.y - fromY);
    const returnTurn = Math.atan2(next.y - fromY, next.x - fromX);
    const startTurn = next.facing * Math.PI / 2;
    const fullTurn = Math.PI * 2;
    const shortTurn = (from, to) => T.MathUtils.euclideanModulo(to - from + Math.PI, fullTurn) - Math.PI;
    restartMark.hidden = false;
    restartMark.textContent = '↶ スタート';
    restartMark.classList.remove('arrived');
    placeRestartMark();
    const arrive = () => {
      paint(next);
      restartMark.textContent = '✓ スタートに到着';
      restartMark.classList.add('arrived');
      onArrival();
    };
    try {
      if (signal.aborted) return;
      if (reduced || distance < .01) arrive();
      else {
        const duration = Math.min(1060, 630 + distance * 65);
        await play(duration, signal, t => {
          const glide = T.MathUtils.smoothstep(t, .12, .90);
          const lift = .85 * T.MathUtils.smoothstep(t, 0, .22) * (1 - T.MathUtils.smoothstep(t, .67, 1));
          const turn = fromTurn + shortTurn(fromTurn, returnTurn) * T.MathUtils.smoothstep(t, 0, .18)
            + shortTurn(returnTurn, startTurn) * T.MathUtils.smoothstep(t, .71, 1);
          pose(T.MathUtils.lerp(fromX, next.x, glide), T.MathUtils.lerp(fromY, next.y, glide), turn, lift);
          if (renderer) syncCargo();
        }, arrive);
      }
      await play(reduced ? 330 : 500, signal, () => {}, () => {});
    } finally {
      restartMark.hidden = true;
    }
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
    poseLibel('Introduce', 0);
    if (robot) robot.visible=aura.visible=arrow.visible=true;
  }

  function readingNight(duration,signal) {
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
    // Bookrin reads from the far side. Libel stands past the right edge.
    bookrin.position.set(x - 0.40, 0.022, z - 1.02);
    libel.position.set(x + 2.47, 0.015, z - 0.04);
    bookrin.scale.setScalar(1.38);
    libel.scale.setScalar(1.30);
    bookrin.rotation.set(0, 0.22, -0.04);
    libel.rotation.set(0, -0.20, 0.02);
    poseLibel('ReadingClub', 0);
    arrow.visible=aura.visible=false;
    const from=robot.position.clone();
    const seat = new T.Vector3(x - 2.09, 0.064, z + 0.38);
    const warm = new T.Color('#ffdfab'), lamplight = new T.Color('#ffd399');
    return play(duration,signal,t=>{
      if (!renderer) return;
      endFocus=T.MathUtils.smootherstep(t,0,.80);
      props.nightfall(T.MathUtils.smoothstep(t,.14,.76));
      key.color.lerpColors(warm, lamplight, endFocus);
      const glide = T.MathUtils.smootherstep(t, 0, 0.72);
      robot.position.lerpVectors(from, seat, glide);
      robot.position.y += 1.18 * Math.sin(Math.PI * glide);
      robot.rotation.y = 0.12 + 0.24 * (1 - endFocus);
      props.unfold(T.MathUtils.smootherstep(t,.34,.66));
      poseLibel('ReadingClub', T.MathUtils.smoothstep(t, 0.06, 1));
      layout(false);
    },()=>layout());
  }

  function beginKeywordRoute(route, initial) {
    setLevel(route, initial);
    if (renderer) {
      const { x, y } = route.goal;
      props.scenery.position.set(x, 2.32, -.58);
      props.scenery.scale.set(1, .66, 1);
      props.scenery.visible = true;
      props.nightfall(1);
      key.color.set('#ffd399');
      bookrin.visible = true;
      bookrin.position.set(x, .024, y - .71);
      bookrin.rotation.set(0, .26, 0);
    }
    layout();
  }

  async function sendKeywordLetter(reduced, signal) {
    const envelope = new Image();
    envelope.src = letter.image;
    envelope.alt = '';
    envelope.className = 'reward-envelope';
    await envelope.decode().catch(() => {});
    const { x, y } = level.goal;
    const start = new T.Vector3(x + .26, .59, y - .56);
    const towardViewer = new T.Vector3();
    const across = new T.Vector3();
    const tilt = new T.Quaternion();
    const letterAxis = new T.Vector3(0, 0, 1);
    if (renderer) {
      camera.getWorldDirection(towardViewer).negate();
      across.set(1, 0, 0).applyQuaternion(camera.quaternion);
    }
    markStep();
    await play(reduced ? 1 : 910, signal, t => {
      if (!renderer) return;
      const hop = T.MathUtils.smoothstep(t, 0, .63);
      bookrin.position.y = .024 + .15 * Math.sin(Math.PI * hop);
      bookrin.rotation.z = -.14 * Math.sin(2 * Math.PI * hop);
      const glide = T.MathUtils.smoothstep(t, .13, 1);
      letter.mesh.visible = t >= .13;
      letter.mesh.position.copy(start).addScaledVector(towardViewer, 3.2 * glide).addScaledVector(across, .78 * glide);
      letter.mesh.position.y += .52 * glide + .78 * Math.sin(Math.PI * glide);
      tilt.setFromAxisAngle(letterAxis, -.38 * (1 - glide) + .18 * Math.sin(Math.PI * glide));
      letter.mesh.quaternion.copy(camera.quaternion).multiply(tilt);
      letter.mesh.scale.setScalar(.16 + .74 * glide);
      for (const [index, spark] of sparks.slice(0, 12).entries()) {
        const angle = index * Math.PI / 6;
        spark.visible = t < 1;
        spark.position.set(x + Math.cos(angle) * t * 1.1, .35 + t * 1.1 + index % 3 * .09,
          y - .42 + Math.sin(angle) * t * .68);
        spark.scale.setScalar(.105 * (1 - t));
      }
    }, () => paint(state));
    if (signal.aborted || reduced) {
      letter.mesh.visible = false;
      draw();
      return;
    }
    const frame = (renderer ? canvas : goalPortrait).getBoundingClientRect();
    let fromX = frame.left + frame.width / 2;
    let fromY = frame.top + frame.height / 2;
    let fromWidth = Math.max(20, frame.width * .62);
    if (renderer) {
      screen.copy(letter.mesh.position).project(camera);
      fromX = frame.left + (screen.x + 1) * frame.width / 2;
      fromY = frame.top + (1 - screen.y) * frame.height / 2;
      fromWidth = letter.mesh.scale.x * frame.width / (camera.right - camera.left);
    }
    const width = Math.min(450, window.innerWidth - 38, window.innerHeight * 1.2);
    envelope.style.width = width + 'px';
    document.body.append(envelope);
    letter.mesh.visible = false;
    draw();
    const pose = (x, y, scale) => `translate(${x}px, ${y}px) translate(-50%, -50%) scale(${scale})`;
    try {
      await envelope.animate([
        { transform: pose(fromX, fromY, fromWidth / width) },
        { transform: pose(window.innerWidth / 2, window.innerHeight / 2, 1), offset: .72 },
        { transform: pose(window.innerWidth / 2, window.innerHeight / 2, 1) },
      ], { duration: 860, easing: 'cubic-bezier(.2,.7,.24,1)', fill: 'forwards' }).finished;
    } finally {
      envelope.remove();
    }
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
        const ring = shelfBooks.get(id);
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
  return { hasCargo: code => loaded.has(code), setLevel, showTitle, opening, introduceRobot, openEncyclopedia, handoff, pullBack, paint, animate, returnToStart, celebrate, markStep, readingNight, beginKeywordRoute, sendKeywordLetter, target };
}
