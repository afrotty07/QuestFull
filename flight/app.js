const $ = (id) => document.getElementById(id);
function unavailable(text) {
  $('stage').dataset.state = 'unavailable';
  $('cast').disabled = $('spell').disabled = true;
  document.querySelectorAll('[data-camera]').forEach((button) => (button.disabled = true));
  $('message').hidden = false;
  const link = document.createElement('a');
  link.href = '../';
  link.textContent = '元のゲームで遊ぶ';
  const video = document.createElement('video');
  video.src = './preview.mp4';
  video.controls = true;
  video.playsInline = true;
  video.preload = 'metadata';
  video.setAttribute('aria-label', '13冊の本が帰る飛行シーン');
  $('origin').hidden = $('gift').hidden = $('keyword').hidden = true;
  $('input-tip').textContent = '上の動画の再生ボタンを押してね。';
  $('message').replaceChildren(text, video, link);
}

async function openLibrary() {
  const [T, { buildLibrary }, { makeFlight, duration }] = await Promise.all([
    import('./vendor/three-r187.min.js'),
    import('./library.js'),
    import('./flight.js'),
  ]);
  const canvas = $('scene'),
    stage = $('stage');
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'low-power',
    stencil: false,
  });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.13;
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(36, 1, 0.08, 160);
  const library = buildLibrary(scene),
    flight = makeFlight(scene, camera, library);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  let state = 'ready',
    mode = reduce.matches ? 'wide' : 'cinema',
    elapsed = 0,
    ambient = 0;
  let previous = 0,
    lastPaint = 0,
    filled = -1,
    dirty = true,
    raf = 0,
    lastSlow = 0;
  let ratio = Math.min(window.devicePixelRatio || 1, 1.45);
  const total = library.moving.length,
    initial = 100 - total;
  const heroSource = library.moving[0].from;
  const cameras = [...document.querySelectorAll('[data-camera]')];
  function resize() {
    const w = stage.clientWidth,
      h = stage.clientHeight;
    renderer.setPixelRatio(Math.min(ratio, Math.sqrt(1550000 / Math.max(1, w * h))));
    renderer.setSize(w, h, false);
    camera.aspect = w / Math.max(h, 1);
    camera.updateProjectionMatrix();
    dirty = true;
  }
  function updateCamera() {
    cameras.forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.camera === mode)));
    dirty = true;
  }
  cameras.forEach((button) =>
    button.addEventListener('click', () => {
      mode = button.dataset.camera;
      updateCamera();
    }),
  );
  function change(next) {
    state = next;
    stage.dataset.state = next;
    dirty = true;
    $('spell').disabled = next !== 'ready';
    const button = $('cast');
    const captions = {
      ready: '✦ 本を飛ばす',
      playing: 'Ⅱ 一時停止',
      paused: '▶ 続きから',
      done: '↻ もう一度飛ばす',
    };
    button.textContent = captions[next];
    button.disabled = false;
    $('gift').hidden = next !== 'done';
    if (next === 'playing') {
      $('gift').setAttribute('aria-expanded', 'false');
      $('keyword').hidden = true;
      $('mascot').src = '../assets/libel.webp';
      $('speaker').textContent = 'リベル';
      $('story').textContent = 'sendhome！ 星のついた本が、光の道を通って帰っていくよ。';
      $('input-tip').textContent = 'カメラを切り替えると、別の角度から見られるよ。';
    } else if (next === 'done') {
      $('origin').hidden = true;
      $('mascot').src = '../assets/bookrin-thanks.webp';
      $('speaker').textContent = 'ブックリン';
      $('story').textContent = '100冊ぜんぶそろった！ 読書会にまにあったよ。ありがとう！';
      $('input-tip').textContent = 'もう一度、好きなカメラで見てみよう。';
    } else if (next === 'paused') {
      $('story').textContent = '本が飛んでいるところでひと休み。「続きから」でまた動くよ。';
    }
  }
  function launch() {
    if (state === 'ready' || state === 'done') {
      elapsed = 0;
      previous = 0;
      filled = -1;
      $('spell').value = 'sendhome';
      $('spell').removeAttribute('aria-invalid');
      change('playing');
    } else if (state === 'playing') change('paused');
    else if (state === 'paused') {
      previous = 0;
      change('playing');
    }
  }
  $('controls').addEventListener('submit', (event) => {
    event.preventDefault();
    if (state === 'ready') {
      const typed = $('spell').value.normalize('NFKC').trim();
      if (typed && typed !== 'sendhome') {
        $('input-tip').textContent = '小文字で send と home を続けて打とう。';
        $('spell').setAttribute('aria-invalid', 'true');
        $('spell').focus();
        $('spell').select();
        return;
      }
    }
    launch();
    $('cast').focus({ preventScroll: true });
  });
  $('spell').addEventListener('input', () => {
    $('spell').removeAttribute('aria-invalid');
    $('input-tip').textContent = 'Enterキーでも、ボタンでも飛ばせるよ。';
  });
  $('gift').addEventListener('click', () => {
    const opening = $('keyword').hidden;
    $('keyword').hidden = !opening;
    $('gift').setAttribute('aria-expanded', String(opening));
    $('gift').textContent = opening ? 'キーワードを閉じる' : 'キーワードを受け取る';
    if (opening) $('story').textContent = 'お礼のキーワードは「グローバル」だよ！';
  });
  function paint() {
    const time = reduce.matches ? (elapsed < 0.55 ? 0 : duration) : elapsed;
    flight.view(time, camera.aspect, mode, reduce.matches);
    const count =
      initial + flight.draw(time, reduce.matches ? 0 : ambient, state === 'ready', reduce.matches);
    if (count !== filled) {
      filled = count;
      $('filled').textContent = String(count);
      canvas.setAttribute('aria-label', '左右の本棚と、' + count + '冊そろった3番の本棚');
    }
    const track = state === 'playing' || state === 'paused';
    const showOrigin = track && !reduce.matches && time > 0.5 && time < 4.8;
    $('origin').hidden = !showOrigin;
    if (showOrigin) {
      const text = mode === 'cinema' ? heroSource + '番の本棚　→　3番の本棚' : '10か所の本棚　→　3番の本棚';
      if ($('origin').textContent !== text) $('origin').textContent = text;
    }
    renderer.render(scene, camera);
  }
  function frame(now) {
    if (document.hidden || state === 'unavailable') {
      raf = 0;
      return;
    }
    raf = requestAnimationFrame(frame);
    const interval = state === 'playing' ? 1000 / 36 : 1000 / 18;
    if (
      !dirty &&
      (now - lastPaint < interval || state === 'paused' || (reduce.matches && state !== 'playing'))
    )
      return;
    const delta = previous ? Math.min((now - previous) / 1000, 0.15) : 0;
    previous = lastPaint = now;
    if (state !== 'paused') ambient += delta;
    if (state === 'playing') {
      elapsed += delta;
      // Lower the framebuffer resolution if a run starts missing several frames.
      if (delta > 0.082) lastSlow++;
      else lastSlow = Math.max(0, lastSlow - 1);
      if (lastSlow >= 5 && ratio > 0.78) {
        ratio = Math.max(0.78, ratio * 0.82);
        lastSlow = 0;
        resize();
      }
      if (elapsed >= (reduce.matches ? 1.05 : duration)) {
        elapsed = duration;
        $('gift').textContent = 'キーワードを受け取る';
        change('done');
      }
    }
    paint();
    dirty = false;
  }
  const observer = new ResizeObserver(resize);
  observer.observe(stage);
  reduce.addEventListener('change', () => {
    dirty = true;
  });
  document.addEventListener('visibilitychange', () => {
    previous = 0;
    if (document.hidden) {
      cancelAnimationFrame(raf);
      raf = 0;
    } else if (!raf) {
      dirty = true;
      raf = requestAnimationFrame(frame);
    }
  });
  canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault();
    state = 'unavailable';
    cancelAnimationFrame(raf);
    raf = 0;
    unavailable('3Dの表示が中断されました。ページを読み直すと再開できます。');
  });
  resize();
  updateCamera();
  change('ready');
  paint();
  $('message').hidden = true;
  raf = requestAnimationFrame(frame);
}

openLibrary().catch((error) => {
  console.error(error);
  unavailable('このブラウザでは3D図書館を開けませんでした。');
});
