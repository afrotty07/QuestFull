const $ = (id) => document.getElementById(id);
const { classes, readingShelves, classLabel, classOfShelf, shelfLabel, shelfName, lessons, makeLibrary, validScope, makeWorker, classifiedRoutes, booksPerShelf } = globalThis.LibraryQuestLesson;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const catalogue = makeLibrary({ classified: true }),
  word = $('word');
const missingCount = classifiedRoutes.length;
const restoredFrom = new Set(classifiedRoutes.map(([, sourceShelf]) => sourceShelf)).size;
const shelfCount = (count) => count + ' / ' + booksPerShelf + ' 冊';
let room,
  phase = 'title',
  step = 0,
  scope = 1,
  worker = null,
  triedRange = false;
const readingTitle = '町のおまつり';
const small = readingShelves.flatMap((home, index) =>
  (home === 3 ? [readingTitle, '町の安全'] : classes[classOfShelf(home)].titles.slice(0, 2)).map((title, n) => ({
    id: index * 2 + n + 1,
    title,
    home,
    shelf: home,
  })),
);
const misplaced = small.find((book) => book.title === readingTitle);
const otherShelves = readingShelves.filter((shelf) => shelf !== misplaced.home);
misplaced.shelf = otherShelves[Math.floor(Math.random() * otherShelves.length)];
$('class-guide').replaceChildren(...classes.map(({ name }, code) => {
  const item = document.createElement('li');
  const label = document.createElement('strong');
  label.textContent = classLabel(code);
  item.append(label, ' ' + name);
  return item;
}));
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function chapter(name) {
  phase = name;
  $('class-guide').hidden = name !== 'tour';
  $('game').dataset.chapter = name;
}
function tell(name, line, image, example = '') {
  $('character').src = '../assets/' + image + '.webp';
  $('speaker').textContent = name;
  $('line').textContent = line;
  $('speech-example').textContent = example;
  $('speech-example').hidden = !example;
}
function sayBook(line, happy = false) {
  tell('ぶっくりん', line, happy ? 'bookrin-teacher' : 'bookrin-worried');
}
function sayLibel(line, example) {
  tell('リベル', line, 'libel', example);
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
  $('next-label').textContent = text;
  $('next').hidden = !text;
  if (text) $('next').focus({ preventScroll: true });
}
function revealGame() {
  $('title-screen').hidden = true;
  $('game').inert = false;
}
function playWithout3D() {
  worker?.terminate();
  room?.stop();
  chapter('unavailable');
  $('workspace').before($('dialogue'));
  $('book-buttons').inert = true;
  for (const id of ['editor', 'shelf-stars', 'ending', 'next', 'caption', 'titles']) $(id).hidden = true;
  const link = document.createElement('a');
  link.href = '../';
  link.className = 'fallback-link';
  link.textContent = '2D版で物語を遊ぶ';
  $('loading').replaceChildren('この画面では3Dを開けませんでした。', document.createElement('br'), link);
  $('loading').hidden = false;
  sayBook('2D版でもいっしょに本をさがせるよ。');
  revealGame();
  link.focus({ preventScroll: true });
}

async function choose(book) {
  if (phase !== 'manual') return;
  if (book.home === book.shelf) {
    room.correct(book);
    book.button.classList.add('checked-book');
    book.button.setAttribute('aria-description', '調べた本。ここで合っているよ。');
    caption('✓ ここで合ってるよ！　ほかの本もクリックしよう。');
    sayBook('『' + book.title + '』のラベルは' + shelfLabel(book.home) + '。今いるたなと同じだね。');
    return;
  }
  chapter('one-flying');
  $('book-buttons').inert = true;
  caption(shelfLabel(book.shelf) + 'のたな　→　' + shelfLabel(book.home) + 'のたな');
  sayBook('『' + book.title + '』を見つけた！ ' + shelfLabel(book.home) + 'のたなに戻るところを見てね。');
  await room.returnOne(book);
  if (phase !== 'one-flying') return;
  book.shelf = book.home;
  book.button.setAttribute(
    'aria-label',
    shelfLabel(book.home) + 'のたな。' + book.title + '、ラベル' + shelfLabel(book.home),
  );
  chapter('manual-done');
  caption('8冊、ぜんぶ正しいたなにそろった！');
  sayBook('『' + readingTitle + '』が見つかった！ 明日の読書会に使うほかの本も、そろっているか見にいこう。', true);
  next('読書会のたなを見にいく');
}

function readingShelf() {
  chapter('reading-shelf');
  room.setView('reading-shelf');
  locationText('3類・読書会のたな', shelfCount(booksPerShelf - missingCount));
  caption(missingCount + '冊が見つからない！');
  sayBook('えっ、3類のたながスカスカだ！ ' + missingCount + '冊も足りないよ。明日までに必要なのに、どうしよう！');
  next('別の本棚も見てみよう！');
}

function inspect(n) {
  chapter('inspect-' + n);
  caption('');
  room.peek(n);
  const guests = room.library.moving.filter((b) => b.from === n);
  locationText(shelfLabel(n) + 'のたな', 'まいご ' + guests.length + '冊');
  $('titles').replaceChildren(
    ...guests.map((b) => {
      const span = document.createElement('span');
      span.textContent = '『' + b.title + '』';
      return span;
    }),
  );
  $('titles').hidden = false;
  if (n === 1) {
    sayBook('ここは1類「考え方・心」のたな。3類「社会のしくみ」の本が3冊もあるよ！');
    next('2類のたなも見る');
  } else {
    sayBook('2類「歴史・地理」のたなにも3類が2冊！ 図書館には1万冊もあるのに、どうしよう！');
    next('ぶっくりんについていく');
  }
}

function tour() {
  chapter('tour');
  $('titles').hidden = true;
  caption('');
  room.setView('tour');
  locationText('星あかりの図書館', room.library.stacks.fronts.size + '台の本棚');
  sayBook('0類から9類まで、どの類にも本棚が10台ずつあるよ。ぜんぶで100台！');
  next('リベルと作戦を立てる');
}
function program() {
  chapter('code');
  next('');
  $('titles').hidden = true;
  $('editor').hidden = false;
  $('spell').before($('dialogue'));
  room.startLesson();
  locationText('3類・読書会のたな', shelfCount(booksPerShelf - missingCount));
  caption(missingCount + '冊ぶんの空き。まいごの本はどこかな？');
  present();
}
function present() {
  chapter('code');
  $('spell').dataset.action = 'type';
  const { key, line, example } = lessons[step],
    range = key === 'range';
  $('step-count').textContent = step + 1 + ' / ' + lessons.length;
  $('type-prompt').textContent = range ? 'わくの数字を変えよう' : 'わくに打とう';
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
    ? '数字は調べる本棚の台数。1から100まで試せるよ。'
    : '矢印のわくに、見本と同じ小文字を打とう。';
  $('run').disabled = false;
  $('run').textContent = key === 'sendhome' ? '✦ ' + missingCount + '冊をたなに戻す' : '実行する ↵';
  if (step === 0) sayLibel('scan(1) で、まず入口から本棚を1台えらぶよ。1類のたなにまぎれた3類の本を見つけよう。');
  else if (triedRange && range) sayLibel('星が浮かんだたなに、まいごの本がいるよ。100台ぜんぶ調べてみよう！');
  else if (range) sayLibel('scan(2) にすると、入口から2台を調べるよ。見つかる本は何冊になるかな？');
  else if (key === 'if') sayLibel('if（イフ）は「もし〜なら」。本のラベルと、今いるたなの類がちがうときだけ、{ } の中に進むよ。', '1類のたななら…\nラベル1類はそのまま。ラベル3類はまいご！');
  else sayLibel(line, example);
  word.focus({ preventScroll: true });
  if (range) word.select();
}
word.addEventListener('input', () => {
  const value = word.value.normalize('NFKC').trim(),
    { key } = lessons[step],
    range = key === 'range';
  const ok = range ? validScope(value) : key.startsWith(value);
  const ready = ok && (range || value === key);
  $('spell').dataset.action = ready ? 'run' : 'type';
  word.classList.toggle('typed', Boolean(value) && ok);
  word.classList.toggle('wrong', Boolean(value) && !ok);
  word.removeAttribute('aria-invalid');
  if (range && ok) caption('次は入口から本棚を' + value + '台調べるよ。');
  $('spell-hint').textContent = !value
    ? '見本を見て打ってね。'
    : !ok
      ? range
        ? '1から100の数字にしよう。'
        : '見本の ' + key + ' と見くらべよう。'
      : ready
        ? '下のボタンか Enter キーで実行！'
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
  $('spell').dataset.action = 'wait';
  word.readOnly = true;
  word.className = 'typed';
  word.value = command;
  $('run').disabled = true;
  $('run').textContent = '実行中…';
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
    worker.postMessage(catalogue.map(({ id, home, shelf }) => ({ id, shelf, labelClass: classOfShelf(home), shelfClass: classOfShelf(shelf) })));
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

  locationText(close ? '1類のたな' : '調べたたな', close ? data.available + ' 冊' : scope + ' / 100 台');
  const messages = {
    scan: '1類のたなをえらんだよ。',
    for: 'for で1冊ずつ、' + data.checked + '冊を数えたよ。',
    if: data.checked + '冊のうち、if で類がちがった' + data.found.length + '冊が光ったよ！',
    mark: '星に、見つけた3類の本の題名が出たよ！',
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
  const shelves = room.findings(data);
  stats(data.checked, data.found.length, data.marked.length);
  caption(key === 'range' ? 'まいごの本 ' + data.found.length + '冊を発見（本棚' + shelves + '台）' : messages[key]);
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
      from.textContent = shelfName(book.shelf) + ' → ' + shelfName(book.home);
      row.append('『' + book.title + '』　', from);
      return row;
    }),
  );
}

async function homecoming() {
  chapter('flight');
  $('workspace').before($('dialogue'));
  $('ending').hidden = true;
  $('prize').hidden = true;
  $('programming-message').hidden = true;
  $('records').open = false;
  $('gift').hidden = false;
  $('editor').hidden = true;
  window.scrollTo({ top: 0, behavior: 'instant' });
  locationText('3類・読書会のたな', shelfCount(booksPerShelf - missingCount));
  caption(restoredFrom + 'か所のたなから、3類のたなへ！');
  sayLibel('sendhome！ きみのコードで' + missingCount + '冊が帰っていくよ。3類のたなを見ていてね！');
  await room.fly((count) => {
    $('inventory').textContent = shelfCount(count);
  });
  if (phase !== 'flight') return;
  for (const b of room.library.moving) catalogue[b.id - 1].shelf = catalogue[b.id - 1].home;
  chapter('shelf-full');
  caption('3類のたなに' + booksPerShelf + '冊、ぜんぶそろった！');
  sayBook('わあ、どの本も自分の場所に帰れたね！', true);
  await delay(2200);
  if (phase !== 'shelf-full') return;
  chapter('done');
  $('ending').hidden = false;
  tell('ぶっくりん', '手伝ってくれたきみに、お礼があるよ！', 'bookrin-thanks');
  $('ending-title').focus({ preventScroll: true });
  $('ending').scrollIntoView({ block: 'start', behavior: reduced.matches ? 'instant' : 'smooth' });
}
$('gift').addEventListener('click', () => {
  if (phase !== 'done') return;
  $('gift').hidden = true;
  $('prize').hidden = false;
  $('programming-message').hidden = false;
  $('prize').focus({ preventScroll: true });
  $('programming-message').scrollIntoView({ block: 'nearest', behavior: reduced.matches ? 'instant' : 'smooth' });
});
$('next').addEventListener('click', () => {
  if (phase === 'welcome') {
    chapter('manual');
    room.setView('manual');
    next('');
    caption('調べたい本のタイトルをクリック！');
    sayBook('『' + readingTitle + '』は3類の本だよ。白いラベルと、今いるたなの「類」を見くらべてね。');
    $('book-buttons').querySelector('button').focus({ preventScroll: true });
  } else if (phase === 'manual-done') readingShelf();
  else if (phase === 'reading-shelf') inspect(1);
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
async function startGame() {
  chapter('loading');
  $('start').disabled = true;
  $('start-status').textContent = '図書館を開いています…';
  $('game').hidden = false;
  try {
    const { openRoom } = await import('./room.js?v=sixty1');
    room = await openRoom($('scene'), $('book-buttons'), small, catalogue, choose);
    if (phase !== 'loading') {
      room.stop();
      return;
    }
    $('loading').hidden = true;
    chapter('welcome');
    sayBook('明日は3類「社会のしくみ」の本で読書会！ でも『' + readingTitle + '』が見つからないよ〜。いっしょにさがしてくれる？');
    revealGame();
    next('8冊の本を見てみよう');
  } catch (error) {
    console.error(error);
    if (phase === 'loading') playWithout3D();
  }
}
$('start').addEventListener('click', startGame, { once: true });
$('start').disabled = false;
if (location.hash === '#play') {
  history.replaceState(history.state, '', location.pathname + location.search);
  void startGame();
} else {
  $('start').focus({ preventScroll: true });
}
