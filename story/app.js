const $ = (id) => document.getElementById(id);
const { titles, lessons, makeLibrary, validScope, makeWorker } = globalThis.LibraryQuestLesson;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const catalogue = makeLibrary(),
  word = $('word');
let room,
  phase = 'loading',
  step = 0,
  scope = 1,
  worker = null,
  triedRange = false;
const small = titles.map((title, i) => ({ id: i + 1, title, home: (i % 4) + 1, shelf: (i % 4) + 1 }));
const misplaced = small[Math.floor(Math.random() * small.length)];
misplaced.shelf = ((misplaced.home + Math.floor(Math.random() * 3)) % 4) + 1;
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function chapter(name) {
  phase = name;
  $('game').dataset.chapter = name;
}
function tell(name, line, image) {
  $('character').src = '../assets/' + image + '.webp';
  $('speaker').textContent = name;
  $('line').textContent = line;
}
function sayBook(line, happy = false) {
  tell('ブックリン', line, happy ? 'bookrin-teacher' : 'bookrin-worried');
}
function sayLibel(line) {
  tell('リベル', line, 'libel');
}
function locationText(name, count) {
  $('place').textContent = name;
  $('inventory').textContent = count;
}
function caption(text) {
  $('caption').textContent = text;
  $('caption').hidden = !text;
}
function next(text) {
  $('next').textContent = text;
  $('next').hidden = !text;
  if (text) $('next').focus({ preventScroll: true });
}
function playWithout3D() {
  worker?.terminate();
  room?.stop();
  chapter('unavailable');
  $('book-buttons').inert = true;
  for (const id of ['editor', 'camera-controls', 'ending', 'next', 'caption', 'titles']) $(id).hidden = true;
  const link = document.createElement('a');
  link.href = '../';
  link.textContent = '2D版で物語を遊ぶ';
  $('loading').replaceChildren('この画面では3Dを開けませんでした。', document.createElement('br'), link);
  $('loading').hidden = false;
  sayBook('2D版でもいっしょに本をさがせるよ。');
}

async function choose(book) {
  if (phase !== 'manual') return;
  if (book.home === book.shelf) {
    room.correct(book);
    caption('✓ ここで合ってるよ！');
    sayBook('『' + book.title + '』のラベルは' + book.home + '。今いるたなと同じだね。');
    return;
  }
  chapter('one-flying');
  $('book-buttons').inert = true;
  caption(book.shelf + '番のたな　→　' + book.home + '番のたな');
  sayBook('『' + book.title + '』だ！ ラベルと同じ' + book.home + '番のたなに戻そう。');
  await room.returnOne(book);
  if (phase !== 'one-flying') return;
  book.shelf = book.home;
  book.button.setAttribute(
    'aria-label',
    book.home + '番のたな。' + book.title + '、ラベル' + book.home + '番',
  );
  chapter('manual-done');
  caption('8冊、ぜんぶ正しいたなにそろった！');
  sayBook('見つけてくれてありがとう！ 奥の本棚にも、ちがう番号の本が見えるよ。', true);
  next('別の本棚も見てみよう！');
}

function inspect(n) {
  chapter('inspect-' + n);
  caption('');
  room.peek(n);
  const guests = room.library.moving.filter((b) => b.from === n);
  locationText(n + '番のたな', 'まいご ' + guests.length + '冊');
  $('titles').replaceChildren(
    ...guests.map((b) => {
      const span = document.createElement('span');
      span.textContent = '『' + b.title + '』';
      return span;
    }),
  );
  $('titles').hidden = false;
  if (n === 1) {
    sayBook('ここは1番のたな。でも、金色のラベルが「3」の本が3冊もあるよ！');
    next('2番のたなも見る');
  } else {
    sayBook('2番のたなにも2冊！ 図書室には1万冊もあるのに、どうしよう！');
    next('ブックリンについていく');
  }
}

function tour() {
  chapter('tour');
  $('titles').hidden = true;
  caption('');
  room.setView('tour');
  locationText('星あかりの図書館', room.library.stacks.fronts.size + 'この本棚');
  sayBook('上から見てみて！ あっちにも、こっちにも本棚があるよ。');
  next('リベルと作戦を立てる');
}
function program() {
  chapter('code');
  next('');
  $('titles').hidden = true;
  $('editor').hidden = false;
  room.startLesson();
  locationText('3番のたな', '87 / 100 冊');
  caption('光る空き場所が13こ。まいごの本はどこかな？');
  present();
}
function present() {
  chapter('code');
  const { key, line } = lessons[step],
    range = key === 'range';
  $('step-count').textContent = step + 1 + ' / ' + lessons.length;
  $('type-prompt').textContent = range ? '数字を変えよう' : '打ってみよう';
  $('model').textContent = range ? (triedRange ? '100' : '2') : key;
  for (const [i, lesson] of lessons.entries()) {
    const slot = $('listing').querySelector('[data-part="' + lesson.key + '"]');
    slot.classList.toggle('written', i < step);
    if (i === step) slot.replaceChildren(word);
    else slot.textContent = lesson.key === 'range' ? scope : lesson.key;
  }
  for (const row of $('listing').children) row.classList.toggle('later', Number(row.dataset.step) > step);
  word.style.setProperty('--width', (range ? 3 : key.length) + 1.4 + 'ch');
  word.value = range ? scope : '';
  word.className = '';
  word.readOnly = false;
  word.removeAttribute('aria-invalid');
  word.inputMode = range ? 'numeric' : 'text';
  $('spell-hint').textContent = range
    ? '1から100まで、好きな数字を試せるよ。'
    : '小文字で打って、return（↵）で実行。';
  $('run').disabled = false;
  $('run').textContent = key === 'sendhome' ? '✦ 13冊をたなに戻す' : '実行する ↵';
  const first = 'わたしはリベル。きみが見つけた決まりを、コードにしよう！ scan で1番のたなをえらんでね。';
  sayLibel(
    triedRange && range
      ? '星が増えたかな？ 最後は100にして、図書室ぜんぶのたなを調べよう！'
      : step === 0
        ? first
        : line,
  );
  word.focus({ preventScroll: true });
  if (range) word.select();
}
word.addEventListener('input', () => {
  const value = word.value.normalize('NFKC').trim(),
    { key } = lessons[step],
    range = key === 'range';
  const ok = range ? validScope(value) : key.startsWith(value);
  word.classList.toggle('typed', Boolean(value) && ok);
  word.classList.toggle('wrong', Boolean(value) && !ok);
  word.removeAttribute('aria-invalid');
  if (range && ok) caption('次は1番から' + value + '番まで調べるよ。');
  $('spell-hint').textContent = !value
    ? '見本を見て打ってね。'
    : !ok
      ? range
        ? '1から100の数字にしよう。'
        : '見本の ' + key + ' と見くらべよう。'
      : range || value === key
        ? 'できた！ return（↵）で実行。'
        : 'あと' + (key.length - value.length) + '文字。';
});
function retry() {
  worker?.terminate();
  worker = null;
  present();
  $('spell-hint').textContent = 'もう一度打って、実行してみてね。';
}
$('spell').addEventListener('submit', (event) => {
  event.preventDefault();
  if (phase !== 'code' || worker) return;
  const command = word.value.normalize('NFKC').trim(),
    key = lessons[step].key;
  if (key === 'range' ? !validScope(command) : command !== key) {
    word.setAttribute('aria-invalid', 'true');
    $('spell-hint').textContent =
      key === 'range' ? '1から100の数字を打ってね。' : '見本は ' + key + '。小文字を順に打とう。';
    word.focus();
    word.select();
    return;
  }
  phase = 'running';
  word.readOnly = true;
  word.className = 'typed';
  word.value = command;
  $('run').disabled = true;
  $('spell-hint').textContent = 'きみのコードを実行中…';
  try {
    worker = makeWorker($('listing'), step, command);
    worker.onmessage = (event) => {
      worker.terminate();
      worker = null;
      if (phase === 'running') void result(event.data);
    };
    worker.onerror = (event) => {
      event.preventDefault();
      if (phase === 'running') retry();
    };
    worker.postMessage(catalogue.map(({ id, home, shelf }) => ({ id, home, shelf })));
  } catch {
    retry();
  }
});
function stats(checked, found, marked) {
  $('checked').textContent = checked.toLocaleString('ja-JP');
  $('found').textContent = found;
  $('marked').textContent = marked;
}
async function result(data) {
  const { key } = lessons[step];
  scope = data.limit;
  if (key === 'sendhome') {
    const sent = new Set(data.sent);
    if (sent.size !== room.library.moving.length || !room.library.moving.every((b) => sent.has(b.id))) {
      retry();
      return;
    }
    buildRoutes(data.sent);
    await homecoming();
    return;
  }
  const close = ['scan', 'for', 'if'].includes(key);
  room.setView(close ? 'source' : 'wide');
  room.findings(data);
  locationText(close ? '1番のたな' : '調べたたな', close ? data.available + ' 冊' : scope + ' / 100 たな');
  const messages = {
    scan: '1番のたなをえらんだよ。',
    for: '1冊ずつ調べたよ。',
    if: '番号がちがう3冊が青く光ったよ！',
    mark: '本と帰る場所に、金色の星をつけたよ。',
    range: '1〜' + scope + '番を調べたら、星が' + data.marked.length + 'こ！',
  };
  if ((key === 'for' || key === 'range') && !reduced.matches) {
    caption('本を1冊ずつ調べているよ…');
    $('stage').classList.add('scanning');
    for (let i = 0; i <= 8; i++) {
      $('checked').textContent = Math.round((data.checked * i) / 8).toLocaleString('ja-JP');
      await delay(80);
      if (phase !== 'running') return;
    }
    $('stage').classList.remove('scanning');
  }
  stats(data.checked, data.found.length, data.marked.length);
  caption(messages[key]);
  if (key === 'range' && scope < 100) triedRange = true;
  else step++;
  present();
}

function buildRoutes(ids) {
  $('routes').replaceChildren(
    ...ids.map((id) => {
      const book = catalogue[id - 1],
        row = document.createElement('li'),
        from = document.createElement('span');
      from.textContent = book.shelf + '番のたなから → ' + book.home + '番へ';
      row.append('『' + book.title + '』　', from);
      return row;
    }),
  );
}

let cameraMode,
  paused = false;
const flyingCaption = () => (cameraMode === 'cinema' ? '1番のたな → 3番のたな' : '10か所のたな → 3番のたな');
const cameraButtons = [...document.querySelectorAll('[data-camera]')];
function cameraModeTo(value) {
  cameraMode = value;
  room.setCamera(value);
  if (phase === 'flight' && !paused) caption(flyingCaption());
  for (const b of cameraButtons) b.setAttribute('aria-pressed', String(b.dataset.camera === value));
}
cameraButtons.forEach((b) => b.addEventListener('click', () => cameraModeTo(b.dataset.camera)));
$('pause').addEventListener('click', () => {
  if (phase !== 'flight') return;
  paused = room.pause();
  $('pause').textContent = paused ? '続きから' : '一時停止';
  if (paused) caption('飛行中にひと休み');
  else caption(flyingCaption());
});

async function homecoming() {
  chapter('flight');
  $('ending').hidden = true;
  $('prize').hidden = true;
  $('records').open = false;
  $('gift').hidden = false;
  $('editor').hidden = true;
  $('camera-controls').hidden = false;
  $('pause').disabled = false;
  $('pause').textContent = '一時停止';
  paused = false;
  window.scrollTo({ top: 0, behavior: 'instant' });
  locationText('3番のたな', '87 / 100 冊');
  caption(flyingCaption());
  sayLibel('sendhome！ きみのコードで、13冊がいっせいに帰っていくよ。');
  $('pause').focus({ preventScroll: true });
  await room.fly((count) => {
    $('inventory').textContent = count + ' / 100 冊';
  });
  if (phase !== 'flight') return;
  for (const b of room.library.moving) catalogue[b.id - 1].shelf = catalogue[b.id - 1].home;
  chapter('shelf-full');
  $('pause').disabled = true;
  caption('3番のたなに100冊、ぜんぶそろった！');
  sayBook('わあ、どの本も自分の場所に帰れたね！', true);
  await delay(2200);
  if (phase !== 'shelf-full') return;
  chapter('done');
  $('ending').hidden = false;
  tell('ブックリン', '手伝ってくれたきみに、お礼があるよ！', 'bookrin-thanks');
  $('ending-title').focus({ preventScroll: true });
  $('ending').scrollIntoView({ block: 'start', behavior: reduced.matches ? 'instant' : 'smooth' });
}
$('gift').addEventListener('click', () => {
  if (phase !== 'done') return;
  $('gift').hidden = true;
  $('prize').hidden = false;
  $('prize').focus({ preventScroll: true });
});
$('replay').addEventListener('click', () => {
  if (phase === 'done') void homecoming();
});
$('next').addEventListener('click', () => {
  if (phase === 'welcome') {
    chapter('manual');
    room.setView('manual');
    next('');
    sayBook('読書会の本が1冊、ちがうたなに入っちゃった。白いラベルとたなの番号を見くらべて、その本を押してね。');
    $('book-buttons').querySelector('button').focus({ preventScroll: true });
  } else if (phase === 'manual-done') inspect(1);
  else if (phase === 'inspect-1') inspect(2);
  else if (phase === 'inspect-2') tour();
  else if (phase === 'tour') program();
});
$('restart').addEventListener('click', () => window.location.reload());
history.scrollRestoration = 'manual';
$('scene').addEventListener('webglcontextlost', (e) => {
  e.preventDefault();
  playWithout3D();
});
try {
  const { openRoom } = await import('./room.js?v=hall1');
  room = await openRoom($('scene'), $('book-buttons'), small, catalogue, choose);
  cameraModeTo(room.mode);
  $('loading').hidden = true;
  chapter('welcome');
  sayBook('ぼくはブックリン。この図書館の案内役だよ！ 読書会で使う本を、いっしょに見てくれる？');
  next('8冊の本を見てみよう');
} catch (error) {
  console.error(error);
  playWithout3D();
}
