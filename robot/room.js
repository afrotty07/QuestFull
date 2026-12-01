import * as T from '../flight/vendor/three-r187.min.js';
import { GLTFLoader } from '../flight/vendor/gltf-loader-r187.min.js';
import { category } from './levels.js';

const colors = {
  0: '#a76f37', 2: '#4877ad', 3: '#ab654c', 4: '#53926b',
  5: '#577e8e', 6: '#a16f43', 7: '#a5648d', 8: '#6f72ac', 9: '#938637',
};

export function createRoom(canvas, tiles, markers, onShelf) {
  const board = canvas.parentElement;
  const direction = document.createElement('span');
  direction.className = 'direction';
  direction.setAttribute('aria-hidden', 'true');
  const shelfButtons = new Map();
  let level, state, renderer, scene, camera, room, robot, aura, movingBook, animation = 0;
  const unit = new T.BoxGeometry();
  const gold = new T.MeshStandardMaterial({ color: '#ab8a57', roughness: 0.55 });
  const wood = new T.MeshStandardMaterial({ color: '#4a2e30', roughness: 0.86 });
  const darkWood = new T.MeshStandardMaterial({ color: '#2e2631', roughness: 0.86 });
  const floor = ['#674a42', '#6f5044'].map(color => new T.MeshStandardMaterial({ color, roughness: 0.9 }));
  const ink = new T.MeshBasicMaterial({ color: '#ceb67e' });
  const mats = Object.fromEntries(Object.entries(colors).map(([code, color]) => [code, new T.MeshStandardMaterial({ color, roughness: 0.74 })]));
  const coverColors = Object.values(mats);
  const screen = new T.Vector3();

  function box(parent, material, x, height, y, w, h, depth) {
    const mesh = new T.Mesh(unit, material);
    mesh.scale.set(w, h, depth);
    mesh.position.set(x, height, y);
    parent.add(mesh);
    return mesh;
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
    box(movingBook, ink, 0, 0, 0, 0.075, 0.25, 0.17);
    for (const side of [-1, 1]) {
      box(movingBook, mats[3], side * 0.042, 0, 0, 0.018, 0.275, 0.185);
    }
    movingBook.visible = false;
    scene.add(aura, robot, movingBook);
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
    const key = new T.DirectionalLight('#ffdfab', 2.5);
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
      camera.position.set(midX, 20, midY + 9.5);
      camera.lookAt(midX, 0.19, midY);
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
    }
    for (const [id, label] of shelfButtons) {
      const { x, y } = level.positions.get(id);
      position(label, x, y - (renderer ? 0.32 : 0), renderer ? 0.79 : 0);
    }
    draw();
  }
  new ResizeObserver(layout).observe(board);

  function setLevel(next, initial) {
    level = next;
    state = initial;
    if (renderer) {
      if (room) scene.remove(room);
      room = new T.Group();
      scene.add(room);
    }
    shelfButtons.clear();
    const grid = document.createDocumentFragment();
    const labels = document.createDocumentFragment();
    tiles.style.setProperty('--cols', level.map[0].length);
    for (const [y, row] of level.map.entries()) {
      for (const [x, cell] of [...row].entries()) {
        const slot = document.createElement('span');
        slot.className = cell === '#' ? 'wall' : 'tile';
        const code = level.shelves[cell];
        if (code !== undefined) {
          slot.style.background = colors[code];
          const label = document.createElement('button');
          label.type = 'button';
          label.className = 'shelf-label';
          label.dataset.shelf = cell;
          label.style.setProperty('--shelf-color', colors[code]);
          label.textContent = code + '類 ' + category[code];
          label.addEventListener('click', () => onShelf(cell));
          labels.append(label);
          shelfButtons.set(cell, label);
        }
        grid.append(slot);
        if (!renderer) continue;
        box(room, cell === '#' ? darkWood : floor[(x + y) % 2], x, -0.095, y, 0.976, 0.17, 0.976);
        if (cell === '#') {
          box(room, wood, x, 0.24, y, 0.94, 0.55, 0.89);
          box(room, darkWood, x, 0.53, y, 0.94, 0.035, 0.89);
          box(room, gold, x, 0.55, y + 0.43, 0.90, 0.025, 0.04);
          for (let i = 0; i < 5; i++) {
            const color = coverColors[(i * 3 + x + y) % coverColors.length];
            box(room, color, x + (i - 2) * 0.15, 0.24, y + 0.455, 0.12, i % 2 ? 0.29 : 0.34, 0.025);
          }
        } else if (code !== undefined) {
          box(room, mats[code], x, 0.012, y, 0.92, 0.05, 0.92);
          box(room, wood, x, 0.29, y - 0.36, 0.87, 0.66, 0.23);
          box(room, gold, x, 0.625, y - 0.36, 0.87, 0.045, 0.25);
          for (let i = 0; i < 5; i++)
            box(room, coverColors[(code + i * 3) % coverColors.length], x + (i - 2) * 0.13, 0.32, y - 0.22, 0.09, 0.3 + (i % 2) * 0.12, 0.085);
        } else if (cell === 'S') {
          box(room, ink, x, 0.012, y, 0.64, 0.03, 0.64);
          box(room, floor[0], x, 0.037, y, 0.50, 0.026, 0.50);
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
  function paint(next) {
    cancelAnimationFrame(animation);
    animation = 0;
    state = next;
    pose(next.x, next.y, next.facing * Math.PI / 2);
    if (aura) aura.material.color.set('#dcc17f');
    if (movingBook) movingBook.visible = false;
    for (const [id, label] of shelfButtons)
      label.classList.toggle('visited', state.checked.has(id));
    draw();
  }

  function animate(previous, next, effect, duration, signal) {
    if (!duration || signal.aborted) {
      if (!signal.aborted) paint(next);
      return Promise.resolve();
    }
    const fromAngle = previous.facing * Math.PI / 2;
    const turn = (next.facing - previous.facing + 6) % 4 - 2;
    const start = performance.now();
    return new Promise(resolve => {
      const done = () => {
        signal.removeEventListener('abort', done);
        cancelAnimationFrame(animation);
        animation = 0;
        if (!signal.aborted) paint(next);
        resolve();
      };
      const frame = now => {
        const t = Math.min((now - start) / duration, 1);
        const ease = t * t * (3 - 2 * t);
        const lift = Math.sin(t * Math.PI);
        pose(T.MathUtils.lerp(previous.x, next.x, ease), T.MathUtils.lerp(previous.y, next.y, ease),
          fromAngle + turn * Math.PI / 2 * ease, lift * (effect === 'return' ? 0.2 : 0.1));
        if (aura && effect) aura.material.color.set(effect === 'return' ? '#85ffbc' : '#7adfff');
        if (movingBook && (effect === 'collect' || effect === 'return')) {
          const towardRobot = effect === 'collect' ? ease : 1 - ease;
          movingBook.visible = true;
          movingBook.position.set(next.x, 0.48 + 0.39 * lift, next.y - 0.37 + 0.54 * towardRobot);
          movingBook.rotation.set(0.18, t * Math.PI * 2, 0.36 * lift);
        }
        draw();
        if (t < 1) animation = requestAnimationFrame(frame);
        else done();
      };
      signal.addEventListener('abort', done, { once: true });
      animation = requestAnimationFrame(frame);
    });
  }
  return { setLevel, paint, animate };
}
