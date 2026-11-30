import * as T from '../flight/vendor/three-r187.min.js';
import { GLTFLoader } from '../flight/vendor/gltf-loader-r187.min.js';

async function character(name, illustration) {
  const root = new T.Group();
  root.name = name;
  try {
    const url = new URL('./models/' + name + '.glb', import.meta.url);
    if (name === 'libel') url.searchParams.set('v', 'greeting1');
    const { scene: model, animations } = await new GLTFLoader().loadAsync(url.href);
    const bounds = new T.Box3().setFromObject(model);
    const center = bounds.getCenter(new T.Vector3());
    const height = bounds.getSize(new T.Vector3()).y;
    model.position.sub(center).divideScalar(height);
    model.scale.setScalar(1 / height);
    root.add(model);
    if (animations.length) {
      const mixer = new T.AnimationMixer(model);
      const action = mixer.clipAction(animations[0]);
      action.setLoop(T.LoopOnce, 1).play();
      action.paused = true;
      root.userData.poseAt = (time) => {
        action.time = Math.min(time, animations[0].duration);
        mixer.update(0);
      };
    }
  } catch {
    // The original illustration keeps the guide present if its model cannot load.
    const url = new URL('../assets/' + illustration + '.webp', import.meta.url);
    const map = await new T.TextureLoader().loadAsync(url.href);
    map.colorSpace = T.SRGBColorSpace;
    root.add(new T.Sprite(new T.SpriteMaterial({ map, toneMapped: false })));
  }
  root.visible = false;
  return root;
}

export async function loadGuides(scene) {
  const [bookrin, libel] = await Promise.all([
    character('bookrin', 'bookrin-teacher'),
    character('libel', 'libel'),
  ]);
  scene.add(bookrin, libel);
  const sparkle = new T.OctahedronGeometry(1);
  const sparks = new T.InstancedMesh(
    sparkle,
    new T.MeshBasicMaterial({ color: 0xffdc8a, toneMapped: false }),
    12,
  );
  sparks.frustumCulled = false;
  scene.add(sparks);
  const helper = new T.Object3D(),
    local = new T.Vector3();
  function place(actor, camera, x, y, height, roll, yaw) {
    const depth = 3.0,
      half = depth * Math.tan(T.MathUtils.degToRad(camera.fov / 2));
    actor.scale.setScalar(Math.min(height, height * camera.aspect) * 2 * half);
    actor.position
      .set(x * half * camera.aspect, y * half, -depth)
      .applyQuaternion(camera.quaternion)
      .add(camera.position);
    actor.quaternion.copy(camera.quaternion);
    actor.rotateZ(roll);
    actor.rotateY(yaw);
    actor.visible = true;
  }
  return function draw(view, time, camera, reduced) {
    bookrin.visible = false;
    libel.visible = false;
    sparks.visible = false;
    if (view === 'target') {
      const enter = reduced ? 1 : T.MathUtils.smootherstep(time, 0, 0.65);
      place(libel, camera, 0.70, -0.53 + 0.16 * enter, 0.33, 0.035 * (1 - enter), -0.09);
      libel.userData.poseAt?.(reduced ? 2 : time);
      return;
    }
    if (view !== 'welcome' && view !== 'tour') return;
    const intro = view === 'welcome',
      duration = intro ? 3.7 : 5.2;
    const p = reduced ? 1 : Math.min(1, time / duration);
    const s = T.MathUtils.smoothstep(p, 0, 1),
      arc = Math.sin(Math.PI * p);
    if (intro) {
      const x = -1.27 + 1.12 * T.MathUtils.smootherstep(p, 0, 0.78);
      place(bookrin, camera, x, -0.4 + 0.49 * s + 0.3 * arc, 0.35 + 0.14 * s, -0.17 * arc, 0.36 * arc);
    } else {
      // Fly above the cabinets, from the reading room toward the far end of the aisle.
      bookrin.position.set(
        -2.1 - 2.2 * s + 2.6 * Math.sin(2 * Math.PI * p),
        3.25 + 5.2 * s + 1.7 * arc,
        8 + 34 * s,
      );
      bookrin.scale.setScalar(1.3 + 2.0 * s);
      bookrin.quaternion.copy(camera.quaternion);
      bookrin.rotateZ(0.2 * Math.sin(p * Math.PI * 2));
      bookrin.rotateY(0.34 * arc);
      bookrin.visible = true;
    }
    if (!reduced && p > 0 && p < 1) {
      sparks.visible = true;
      for (let i = 0; i < sparks.count; i++) {
        const t = (time * 1.6 + i / 12) % 1,
          strength = Math.sin(Math.PI * t) * arc;
        local.set(-0.12 - t * 0.77, -0.22 - t * 0.17 + 0.09 * Math.sin(i * 7 + t * 5), -0.08 - t * 0.12);
        helper.position
          .copy(local)
          .multiplyScalar(bookrin.scale.x)
          .applyQuaternion(camera.quaternion)
          .add(bookrin.position);
        helper.scale.setScalar(0.022 * bookrin.scale.x * strength);
        helper.rotation.set(t * 4, i, t * 3);
        helper.updateMatrix();
        sparks.setMatrixAt(i, helper.matrix);
      }
      sparks.instanceMatrix.needsUpdate = true;
    }
  };
}
