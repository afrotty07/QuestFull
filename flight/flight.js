import * as T from './vendor/three-r187.min.js';
import { v } from './library.js';

export const duration = 6.35;
const clamp = T.MathUtils.clamp;
const smooth = (a, b, x) => T.MathUtils.smoothstep(x, a, b);
const pi = Math.PI;
function glints() {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const g = canvas.getContext('2d'),
    glow = g.createRadialGradient(32, 32, 0, 32, 32, 31);
  glow.addColorStop(0, '#fff');
  glow.addColorStop(0.2, '#ffefb5b0');
  glow.addColorStop(1, '#ffe1a500');
  g.fillStyle = glow;
  g.fillRect(0, 0, 64, 64);
  g.fillStyle = '#fff';
  g.beginPath();
  g.moveTo(32, 2);
  g.lineTo(35, 28);
  g.lineTo(59, 32);
  g.lineTo(35, 36);
  g.lineTo(32, 62);
  g.lineTo(29, 36);
  g.lineTo(5, 32);
  g.lineTo(29, 28);
  g.closePath();
  g.fill();
  return new T.CanvasTexture(canvas);
}
function points(scene, count, map, size, opacity) {
  const positions = new Float32Array(count * 3),
    geo = new T.BufferGeometry();
  const buffer = new T.BufferAttribute(positions, 3).setUsage(T.DynamicDrawUsage);
  geo.setAttribute('position', buffer);
  const mat = new T.PointsMaterial({
    map,
    color: 0xffe5a4,
    size,
    transparent: true,
    opacity,
    blending: T.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
  const cloud = new T.Points(geo, mat);
  cloud.frustumCulled = false;
  scene.add(cloud);
  return { positions, buffer, cloud };
}
function ribbon(scene, color) {
  const segments = 30,
    positions = new Float32Array((segments + 1) * 6);
  const uv = [],
    indices = [];
  for (let j = 0; j <= segments; j++) {
    uv.push(j / segments, 0, j / segments, 1);
    if (j < segments) {
      const n = j * 2;
      indices.push(n, n + 1, n + 2, n + 2, n + 1, n + 3);
    }
  }
  const geo = new T.BufferGeometry(),
    buffer = new T.BufferAttribute(positions, 3).setUsage(T.DynamicDrawUsage);
  geo.setAttribute('position', buffer);
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(indices);
  const mat = new T.ShaderMaterial({
    uniforms: { tint: { value: new T.Color(color) } },
    side: T.DoubleSide,
    depthWrite: false,
    transparent: true,
    blending: T.AdditiveBlending,
    vertexShader:
      'varying vec2 vUv; void main(){vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader: `uniform vec3 tint; varying vec2 vUv;
      void main(){float w=abs(vUv.y*2.0-1.0); float core=exp(-w*9.0); float edge=exp(-w*3.7);
      gl_FragColor=vec4(mix(tint,vec3(1.0),core*0.83),vUv.x*(core+edge*0.68));
      #include <colorspace_fragment>
      }`,
  });
  const mesh = new T.Mesh(geo, mat);
  mesh.frustumCulled = false;
  scene.add(mesh);
  return { mesh, buffer, positions, segments };
}
// Two engraved rings turn in opposite directions as the books reach their shelf.
function arrivalGate(scene) {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d');
  g.translate(256, 256);
  g.strokeStyle = '#c5ffed';
  g.fillStyle = '#fce6a6';
  for (const r of [193, 201, 232]) {
    g.beginPath();
    g.arc(0, 0, r, 0, 2 * pi);
    g.lineWidth = r === 201 ? 2.3 : 1.3;
    g.stroke();
  }
  for (let i = 0; i < 64; i++) {
    g.save();
    g.rotate((i * pi) / 32);
    g.fillRect(-1, 201, 2, i % 4 === 0 ? 15 : 5);
    if (i % 8 === 0) {
      g.beginPath();
      g.moveTo(0, 233);
      g.lineTo(5, 222);
      g.lineTo(0, 214);
      g.lineTo(-5, 222);
      g.closePath();
      g.fill();
    }
    g.restore();
  }
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  const geo = new T.PlaneGeometry(2, 2);
  const rings = [0xe4ffe5, 0xffd792].map((color) => {
    const mat = new T.MeshBasicMaterial({
      map,
      color,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      toneMapped: false,
    });
    const ring = new T.Mesh(geo, mat);
    ring.position.set(0, 2.69, 1.29);
    scene.add(ring);
    return ring;
  });
  return (time, reduced) => {
    const strength = smooth(2.8, 3.85, time) * (1 - smooth(5.05, 5.92, time));
    rings.forEach((ring, i) => {
      ring.visible = !reduced && strength > 0.005;
      if (!ring.visible) return;
      const r = (i ? 2.77 : 3.24) * (0.76 + 0.24 * smooth(2.8, 3.9, time));
      ring.scale.setScalar(r);
      ring.rotation.z = (i ? -0.4 : 0.34) * (time - 3);
      ring.material.opacity = strength * (i ? 0.38 : 0.65);
    });
  };
}
export function makeFlight(scene, camera, library, hallView) {
  const sparkle = glints();
  const gate = arrivalGate(scene);
  const dust = points(scene, 105, sparkle, 0.08, 0.62);
  const marks = points(scene, library.moving.length, sparkle, 0.36, 0.97);
  const glitter = points(scene, library.moving.length * 9, sparkle, 0.14, 0.88);
  const scratch = v(),
    ahead = v(),
    across = v(),
    sight = v();
  const dustSeeds = [];
  for (let i = 0; i < 105; i++)
    dustSeeds.push(v(Math.sin(i * 11.723) * 13, 0.55 + (((i * 71) % 100) / 100) * 8, Math.cos(i * 7.39) * 5));
  const paths = library.moving.map((book) => {
    const { origin: o, goal: g, i } = book,
      sign = Math.sign(o.x);
    // In the full hall, lift clear of the cabinets, cross the aisle, then sweep back to shelf 3.
    const curve = new T.CatmullRomCurve3(hallView && o.z > 3 ? [
      o.clone(),
      v(o.x, o.y + 0.05, o.z + 1.12),
      v(o.x - sign * 0.4, 5.6 + i % 3, o.z + 2.7),
      v(o.x * 0.60, 7.7 + (i % 4) * 0.65, o.z + 2.2),
      v(sign * (1.8 + (i % 4) * 0.52), 6.7 + (i % 3) * 0.58, 3.8 + o.z * 0.48),
      v(g.x + sign * 0.8, g.y + 1.7, 3.5),
      v(g.x, g.y + 0.09, g.z + 0.86),
      g.clone(),
    ] : [
      o.clone(),
      v(o.x, o.y + 0.04, o.z + 0.97),
      v(o.x - sign * 0.4, o.y + 1.18 + (i % 3) * 0.22, 2.7 + (i % 4) * 0.22),
      v(o.x * 0.72, 3.25 + (i % 4) * 0.53, 5.3 + (i % 3) * 0.68),
      v(o.x * 0.32 + g.x * 0.33, 3.45 + (i % 5) * 0.42, 5.7 + (i % 2) * 0.55),
      v(g.x + sign * 0.53, g.y + 0.94, 2.65),
      v(g.x, g.y + 0.08, g.z + 0.82),
      g.clone(),
    ]);
    return {
      curve,
      start: 0.63 + (i % 5) * 0.105 + (i > 7 ? 0.15 : 0),
      length: 4.4 + (i % 3) * 0.09,
      trail: ribbon(scene, [0x76eadb, 0xffcc6e, 0xb0bfff, 0xffdc87][i % 4]),
    };
  });
  const haloGeo = new T.RingGeometry(0.79, 1, 36);
  const halos = library.moving.map((book, i) => {
    const mesh = new T.Mesh(
      haloGeo,
      new T.MeshBasicMaterial({
        color: i % 2 ? 0xffd782 : 0x93efdf,
        transparent: true,
        blending: T.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      }),
    );
    mesh.position.copy(book.goal);
    mesh.position.z += 0.35;
    scene.add(mesh);
    return mesh;
  });
  function location(path, p, out) {
    return path.curve.getPoint(smooth(0, 1, clamp(p, 0, 1)), out);
  }
  function trace(path, p) {
    const { trail } = path;
    trail.mesh.visible = p > 0 && p < 1.23;
    if (!trail.mesh.visible) return;
    for (let j = 0; j <= trail.segments; j++) {
      const k = j / trail.segments,
        u = p - (1 - k) * 0.21;
      location(path, u, scratch);
      location(path, u + 0.0007, ahead);
      across.subVectors(ahead, scratch);
      sight.subVectors(camera.position, scratch);
      const width = hallView ? clamp(sight.length() * 0.065, 1, 6) : 1;
      across
        .cross(sight)
        .normalize()
        .multiplyScalar(width * ((0.033 + k * 0.1) * Math.sin(pi * clamp(p, 0, 1)) + 0.018));
      const off = j * 6;
      trail.positions[off] = scratch.x - across.x;
      trail.positions[off + 1] = scratch.y - across.y;
      trail.positions[off + 2] = scratch.z - across.z;
      trail.positions[off + 3] = scratch.x + across.x;
      trail.positions[off + 4] = scratch.y + across.y;
      trail.positions[off + 5] = scratch.z + across.z;
    }
    trail.buffer.needsUpdate = true;
  }
  function draw(time, ambient, ready, reduced) {
    let landed = 0;
    gate(time, reduced);
    library.moving.forEach((book, i) => {
      const path = paths[i],
        p = (time - path.start) / path.length,
        u = clamp(p, 0, 1);
      const lift = Math.sin(u * pi),
        twist = Math.sin(u * pi * 2);
      location(path, p, book.group.position);
      // Bank in flight to show the embossed cover, then align the spine with its gap.
      const side = Math.sign(book.origin.x);
      book.group.rotation.set(
        0.13 * twist,
        side * lift * (1.48 + 0.3 * Math.cos(u * pi * 2)),
        side * lift * 0.62 + twist * 0.22,
      );
      book.group.scale.setScalar(1 + lift * (i === 0 ? 1.05 : 0.73));
      if (p >= 1) landed++;
      const hl = halos[i],
        after = (p - 1) * path.length;
      hl.visible = !reduced && after >= 0 && after < 0.6;
      if (hl.visible) {
        const q = after / 0.6;
        hl.scale.setScalar(0.05 + 0.63 * q);
        hl.material.opacity = 0.76 * (1 - q);
      }
      if (reduced) path.trail.mesh.visible = false;
      else trace(path, p);
      marks.positions[i * 3] = book.group.position.x;
      marks.positions[i * 3 + 1] = hallView && p >= 1 ? -100 : book.group.position.y + 0.57 + Math.sin(ambient * 1.5 + i) * 0.065;
      marks.positions[i * 3 + 2] = book.group.position.z + 0.29;
      if (!ready && !reduced) {
        for (let k = 0; k < 9; k++) {
          const offset = (i * 9 + k) * 3;
          if (p <= 0.015 || p >= 1.05) {
            glitter.positions[offset + 1] = -100;
            continue;
          }
          location(path, p - 0.012 - (k % 5) * 0.025, scratch);
          const r = 0.05 + k * 0.014,
            angle = i * 3 + k * 7 + u * 18;
          glitter.positions[offset] = scratch.x + Math.cos(angle) * r;
          glitter.positions[offset + 1] = scratch.y + Math.sin(angle) * r;
          glitter.positions[offset + 2] = scratch.z + Math.sin(angle * 2) * r;
        }
      }
    });
    marks.cloud.visible = ready || (!reduced && (hallView ? landed < library.moving.length : time < 0.7));
    if (hallView) marks.cloud.material.size = clamp(camera.position.length() * 0.021, 0.36, 1.85);
    marks.buffer.needsUpdate = true;
    glitter.cloud.visible = !ready && !reduced && time < 5.9;
    if (glitter.cloud.visible) glitter.buffer.needsUpdate = true;
    for (let i = 0; i < dustSeeds.length; i++) {
      const pt = dustSeeds[i];
      dust.positions[i * 3] = pt.x + Math.sin(ambient * 0.25 + i) * 0.13;
      dust.positions[i * 3 + 1] = pt.y + Math.sin(ambient * 0.38 + i * 2) * 0.27;
      dust.positions[i * 3 + 2] = pt.z;
    }
    dust.buffer.needsUpdate = true;
    library.gaps.visible = landed < library.moving.length;
    library.gaps.material.opacity = 0.64 + 0.22 * Math.cos(ambient * 2.4);
    library.syncBooks();
    return landed;
  }
  const eye = v(),
    target = v(),
    bookPos = v();
  function view(time, aspect, mode, reduced) {
    const narrow = Math.max(1, 1.72 / aspect),
      extra = narrow - 1;
    eye.set(0.55, 5.15 + extra * 1.8, 17.75 * narrow);
    target.set(0, 3.45, 0);
    if (mode === 'cinema' && !reduced) {
      // Stay in the same room throughout the shot. Dolly alongside the first volume,
      // then pull back just enough to see all one hundred books in shelf 3.
      const path = paths[0],
        p = (time - path.start) / path.length;
      location(path, p, bookPos);
      const follow = smooth(0.5, 2.27, time) * (1 - smooth(3.7, 5.48, time));
      scratch.set(2.1, 1.3, 5.85 + extra * 2.8).add(bookPos);
      eye.lerp(scratch, follow);
      scratch.set(0.42, 0.13, -0.38).add(bookPos);
      target.lerp(scratch, follow);
      const finish = smooth(3.85, 5.85, time);
      eye.lerp(scratch.set(0.35, 3.75 + extra * 0.9, 11.8 * Math.max(1, 1.2 / aspect)), finish);
      target.lerp(scratch.set(0, 2.62, 0.1), finish);
    }
    if (hallView) {
      // Start high enough to see every departure; wide mode holds that view until the books arrive.
      const reveal = mode === 'wide' || reduced ? 1 - smooth(4.4,6.3,time) : 1 - smooth(.75,3.2,time);
      const farEye = ahead, farAim = across;
      hallView(farEye,farAim,aspect);
      eye.lerp(farEye,reveal);
      target.lerp(farAim,reveal);
    }
    camera.position.copy(eye);
    camera.lookAt(target);
  }
  return { draw, view };
}
