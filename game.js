(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const covers = ['#335e50', '#874c39', '#496480', '#785d39', '#64556e', '#566a40', '#854e57', '#316677'];
  const miniCovers = ['#9bb99e', '#b5c6aa', '#7d9b88', '#d2c399', '#99acaa'];
  const titles = ['雨の日の冒険', '月あかりの地図', '森の郵便屋さん', '雲の上の教室', '海辺のひみつ', '風と旅するノート', '小さな発明家', '虹のむこうの町'];
  // Position on shelf 3, followed by the shelf where the book is currently sitting.
  const misplaced = [[3,1], [19,1], [54,1], [8,2], [77,2], [14,28], [26,30], [35,38], [48,46], [63,58], [82,72], [91,83], [96,94]];
  const homeShelf = 3;
  const random = max => Math.floor(Math.random() * max);
  const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
  const motion = () => !matchMedia('(prefers-reduced-motion: reduce)').matches;
  const flights = new Set();
  const lessons = [
    {key:'scan', line:'どのたなを見る？ scan(1) で、まず1番のたなをえらぼう。'},
    {key:'for', line:'for は「くり返す」。たなの本を1冊ずつ調べて、数えてみよう。'},
    {key:'if', line:'if は「もし」。ラベルとたなの番号がちがう本だけ見つけよう。'},
    {key:'mark', line:'mark は「印をつける」。まいごの本と、その本が帰る場所に星をつけよう。'},
    {key:'range', line:'数字を2に変えてみよう。2番のたなまで調べると、何冊見つかるかな？'},
    {key:'sendhome', line:'星をつけた本がそろったね。sendhome で、まとめて元の場所へ送ろう！'}
  ];
  const word = $('word');
  let step = 0, scope = 1;

  let version = 0, phase = '', smallBooks = [], books = [], worker = null;

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function guide(image, alt, name, line) {
    $('character').src = 'assets/' + image + '.webp';
    $('character').alt = alt;
    $('speaker').textContent = name;
    $('dialogue').textContent = line;
  }

  function nextButton(label) {
    $('next-scene').textContent = label;
    $('next-scene').hidden = false;
  }

  function makeLibrary() {
    const places = ['森', '海', '空', '月', '虹', '風', '雲', '花', '雨', '光'];
    const things = ['冒険', '手紙', '地図', '旅', '物語', '日記', '教室', '約束', '散歩', '発明'];
    const records = Array.from({length: 10000}, (_, index) => {
      const home = Math.floor(index / 100) + 1;
      return {id: index + 1, home, shelf: home,
        title: places[(home - 1) % 10] + 'の' + things[Math.floor(index / 10) % 10] + ' 第' + (index + 1) + '巻'};
    });
    for (const [position, shelf] of misplaced) records[(homeShelf - 1) * 100 + position - 1].shelf = shelf;
    return records;
  }

  function cubby(number) {
    const section = el('section', 'cubby');
    section.dataset.shelf = number;
    section.append(el('h3', 'shelf-no', number + '番のたな'), el('div', 'stack'));
    return section;
  }

  function spine(book, playable) {
    const node = el(playable ? 'button' : 'div', 'spine');
    node.style.setProperty('--cover', covers[(book.id - 1) % covers.length]);
    node.append(el('span', 'label', book.home), el('span', 'name', book.title));
    if (playable) {
      node.type = 'button';
      node.dataset.id = book.id;
      node.setAttribute('aria-label', book.title + '、ラベル' + book.home + '番、今は' + book.shelf + '番のたな');
    }
    return node;
  }

  function reset() {
    version++;
    worker?.terminate();
    worker = null;
    for (const animation of flights) animation.cancel();
    phase = 'manual';
    smallBooks = titles.map((title, i) => ({id: i + 1, title, home: i % 4 + 1, shelf: i % 4 + 1}));
    const lost = smallBooks[random(8)];
    lost.shelf = (lost.home + random(3)) % 4 + 1;
    books = [];
    for (const id of ['examples','magic','spell','second-speaker','next-scene','reward','prize']) $(id).hidden = true;
    $('open-reward').hidden = false;
    $('records').open = false;
    $('range-caption').hidden = $('scope-bar').hidden = true;
    $('instruction').hidden = false;
    $('manual').hidden = false;
    $('manual').inert = false;
    $('manual').replaceChildren();
    $('game').classList.remove('programming', 'peeking');
    $('chapter-one').setAttribute('aria-current','step');
    $('chapter-two').removeAttribute('aria-current');
    $('board-title').textContent = '8冊の中からさがそう';
    $('instruction').textContent = '白いラベルとたなの番号がちがう本を、押してみよう。';
    $('feedback').textContent = '';
    guide('bookrin-worried','困った顔のブックリン','ブックリン','読書会に使う本が、1冊ちがうたなに入っちゃった。いっしょにさがしてくれる？');
    for (let n = 1; n <= 4; n++) {
      const section = cubby(n);
      section.lastChild.append(...smallBooks.filter(book => book.shelf === n).map(book => spine(book, true)));
      $('manual').append(section);
    }
  }

  // All moving books share one canvas for the short trails behind their spines.
  function drawTrails(copies, canvas) {
    const ctx = canvas.getContext('2d');
    if (!ctx) return () => {};
    canvas.width = innerWidth;
    canvas.height = innerHeight;
    const paths = copies.map(() => []);
    let frame;
    function paint(now) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.lineCap = 'round';
      copies.forEach((copy, i) => {
        const rect = copy.getBoundingClientRect();
        const path = paths[i];
        path.push({x: rect.left + rect.width / 2, y: rect.top + rect.height / 2, time: now});
        while (path.length && now - path[0].time > 160) path.shift();
        for (let j = 1; j < path.length; j++) {
          ctx.globalAlpha = Math.max(0, 1 - (now - path[j].time) / 160);
          ctx.lineWidth = 1 + 4 * ctx.globalAlpha;
          ctx.strokeStyle = i % 2 ? '#fff2a3' : '#81e3d0';
          ctx.beginPath();
          ctx.moveTo(path[j-1].x, path[j-1].y);
          ctx.lineTo(path[j].x, path[j].y);
          ctx.stroke();
        }
      });
      frame = requestAnimationFrame(paint);
    }
    frame = requestAnimationFrame(paint);
    return () => cancelAnimationFrame(frame);
  }

  async function fly(moves, duration) {
    if (!motion()) return;
    const canvas = el('canvas', 'trail');
    canvas.setAttribute('aria-hidden','true');
    document.body.append(canvas);
    const copies = [], animations = [];
    for (const [index, {source, target}] of moves.entries()) {
      const a = source.getBoundingClientRect(), b = target.getBoundingClientRect();
      const copy = source.cloneNode(true);
      copy.classList.add('flight');
      copy.setAttribute('aria-hidden', 'true');
      copy.inert = true;
      copy.removeAttribute('data-id');
      Object.assign(copy.style, {top: a.top + 'px', left: a.left + 'px', width: a.width + 'px', height: a.height + 'px'});
      document.body.append(copy);
      copies.push(copy);
      source.style.visibility = 'hidden';
      const dx = b.left + b.width / 2 - a.left - a.width / 2;
      const dy = b.top + b.height / 2 - a.top - a.height / 2;
      const arc = Array.from({length: 17}, (_, k) => {
        const t = k / 16, lift = Math.sin(t * Math.PI);
        return {transform: 'translate(' + dx*t + 'px,' + (dy*t - lift*(28 + index%4*6)) + 'px) rotate(' + (-13*lift) + 'deg) scale(' + (1+lift*.2) + ')'};
      });
      const animation = copy.animate(arc, {duration, delay: index % 4 * 20, easing: 'cubic-bezier(.36,.02,.27,1)', fill: 'both'});
      animations.push(animation);
      flights.add(animation);
    }
    const stopTrails = drawTrails(copies, canvas);
    try { await Promise.allSettled(animations.map(animation => animation.finished)); }
    finally {
      stopTrails();
      canvas.remove();
      for (const copy of copies) copy.remove();
      for (const animation of animations) flights.delete(animation);
    }
  }

  $('manual').addEventListener('click', async event => {
    const node = event.target.closest('button[data-id]');
    if (!node || phase !== 'manual') return;
    const book = smallBooks[Number(node.dataset.id) - 1];
    if (book.shelf === book.home) {
      $('feedback').textContent = '『' + book.title + '』は' + book.home + '番。ここで合ってるよ！';
      node.classList.remove('correct');
      void node.offsetWidth;
      node.classList.add('correct');
      return;
    }
    phase = 'one-flying';
    $('manual').inert = true;
    const current = version;
    const sourceShelf = book.shelf;
    book.shelf = book.home;
    const target = spine(book, true);
    target.style.visibility = 'hidden';
    $('manual').querySelector('[data-shelf="' + book.home + '"] .stack').append(target);
    $('feedback').textContent = '見つけた！ ' + book.home + '番のたなへ、それっ！';
    await fly([{source: node, target}], 850);
    if (version !== current) return;
    node.remove();
    target.style.visibility = '';
    target.classList.add('correct');
    $('feedback').textContent = '『' + book.title + '』が、' + sourceShelf + '番から' + book.home + '番のたなに戻ったよ。';
    guide('bookrin-teacher','喜ぶブックリン','ブックリン','そうか、ラベルとたなの番号を見くらべるんだね！　ほかの本はどうかな？');
    nextButton('別の本棚も見てみよう！');
    phase = 'one-done';
    $('next-scene').focus({preventScroll:true});
  });

  function showExamples() {
    phase = 'examples';
    $('game').classList.add('peeking');
    books = makeLibrary();
    $('manual').hidden = true;
    $('examples').hidden = false;
    $('examples').replaceChildren();
    $('feedback').textContent = '';
    $('board-title').textContent = 'あれ？ こっちの本棚にも！';
    $('instruction').textContent = '金色のラベルを見て。どれも3番のたなの本だよ。';
    for (const n of [1,2]) {
      const section = cubby(n);
      const residents = books.filter(book => book.shelf === n && book.home === n);
      const visitors = books.filter(book => book.shelf === n && book.home !== n);
      section.firstChild.textContent += ' ・ まいご' + visitors.length + '冊';
      for (let i = 0; i < 6; i++) {
        const isLost = (n === 1 ? [1,3,5] : [2,4]).includes(i);
        const book = isLost ? visitors.shift() : residents[i*12];
        const node = spine(book, false);
        if (isLost) node.classList.add('lost');
        section.lastChild.append(node);
      }
      $('examples').append(section);
    }
    guide('bookrin-worried','困った顔のブックリン','ブックリン','1番のたなに3冊、2番にも2冊！ 図書室には1万冊もあるのに、どうしよう！');
    $('second-speaker').hidden = false;
    nextButton('リベルと魔法を作る');
    $('board-title').focus({preventScroll:true});
  }

  function renderMagicBoard() {
    const local = books.filter(book => book.home === homeShelf);
    const visitors = local.filter(book => book.shelf !== book.home);
    $('sources').classList.remove('scanning');
    $('sources').replaceChildren();
    for (const n of new Set(visitors.map(book => book.shelf).sort((a,b) => a-b))) {
      const source = el('div', 'source');
      source.dataset.source = n;
      const known = n <= 2;
      source.classList.toggle('unknown', !known);
      const heading = el('strong','',known ? n + '番' : '？');
      const tokens = el('div','tokens');
      for (const book of visitors.filter(book => book.shelf === n)) {
        const token = el('span','token');
        token.dataset.id = book.id;
        token.title = book.title + '（' + book.shelf + '番から）';
        tokens.append(token);
      }
      tokens.hidden = true;
      source.append(heading,tokens);
      $('sources').append(source);
    }
    $('target').replaceChildren();
    for (const book of local) {
      const slot = el('span', 'slot');
      slot.dataset.place = book.id;
      slot.style.setProperty('--cover', miniCovers[book.id % miniCovers.length]);
      if (book.shelf !== book.home) {
        slot.classList.add('gap');
        slot.textContent = '空';
      }
      $('target').append(slot);
    }
    $('filled').textContent = local.length - visitors.length;
    $('target').setAttribute('aria-label', '100冊のうち' + visitors.length + '冊分が空いている');
  }

  function openProgram() {
    phase = 'code';
    $('examples').hidden = true;
    $('next-scene').hidden = true;
    $('second-speaker').hidden = true;
    $('game').classList.replace('peeking','programming');
    $('chapter-one').removeAttribute('aria-current');
    $('chapter-two').setAttribute('aria-current','step');
    $('spell').hidden = false;
    $('magic').hidden = false;
    $('board-title').textContent = '3番のたなに本を戻そう';
    $('instruction').textContent = '「空」は、まいごの本が帰ってくる場所。あと13冊だよ。';
    $('sources-title').textContent = '本をさがすたな';
    guide('libel','プログラムを教えるリベル','リベル', lessons[0].line);
    step = 0;
    scope = 1;
    $('checked-count').textContent = $('found-count').textContent = $('marked-count').textContent = '0';
    renderMagicBoard();
    presentStep();
  }

  $('next-scene').addEventListener('click', () => {
    if (phase === 'one-done') showExamples();
    else if (phase === 'examples') openProgram();
  });

  function presentStep(triedRange = false) {
    phase = 'code';
    const {key, line} = lessons[step];
    const range = key === 'range';
    $('scope-bar').hidden = !range;
    $('scope-bar').value = scope;
    $('dialogue').textContent = triedRange
      ? '好きな数字でも試せるよ。最後は100にして、図書室ぜんぶに広げよう！' : line;
    $('model').textContent = range ? (triedRange ? '100' : '2') : key;
    $('step-count').textContent = (step + 1) + ' / ' + lessons.length;
    $('type-prompt').textContent = range ? '数字を変えよう' : '打ってみよう';
    for (const [i, lesson] of lessons.entries()) {
      const host = $('listing').querySelector('[data-part="' + lesson.key + '"]');
      host.classList.toggle('written', i < step);
      if (i === step) host.replaceChildren(word);
      else host.textContent = lesson.key === 'range' ? String(scope) : lesson.key;
    }
    for (const row of $('listing').children) row.classList.toggle('later', Number(row.dataset.step) > step);
    word.style.setProperty('--word-width', ((range ? 3 : key.length) + 1.3) + 'ch');
    word.value = range ? String(scope) : '';
    word.className = '';
    word.readOnly = false;
    word.inputMode = range ? 'numeric' : 'text';
    word.removeAttribute('aria-invalid');
    $('spell-hint').textContent = range ? '1から100までの数字を試せるよ。' : '小文字で打ったら、Enterで実行。';
    $('run').textContent = key === 'sendhome' ? '実行して本を戻す ✦' : '実行する ↵';
    $('run').disabled = false;
    word.focus({preventScroll:true});
    if (range) word.select();
  }

  function validScope(value) {
    return /^[1-9]\d{0,2}$/.test(value) && Number(value) <= 100;
  }

  word.addEventListener('input', () => {
    const value = word.value.normalize('NFKC').trim();
    const {key} = lessons[step];
    const range = key === 'range';
    const matches = range ? validScope(value) : key.startsWith(value);
    if (range) {
      $('scope-bar').value = matches ? Number(value) : scope;
      $('instruction').hidden = matches;
      $('range-caption').hidden = !matches;
      if (matches) $('range-caption').textContent = '次に調べるのは、1番から' + value + '番のたな！';
    }
    word.classList.toggle('has-text', !!value && matches);
    word.classList.toggle('typo', !!value && !matches);
    word.removeAttribute('aria-invalid');
    if (!value) $('spell-hint').textContent = range ? '1から100までの数字を打とう。' : '見本と同じ小文字を打ってね。';
    else if (!matches) $('spell-hint').textContent = range ? '1から100までの数字にしよう。' : '見本の ' + key + ' と見くらべよう。';
    else if (range) $('spell-hint').textContent = '1番から' + value + '番のたなまで。Enterで試そう。';
    else $('spell-hint').textContent = value === key ? 'できた！ Enterを押して動かそう。' : 'あと' + (key.length - value.length) + '文字。';
  });

  // The worker instruments the iterator and game commands. The lesson itself is
  // the currently enabled part of the on-screen program, including the learner's input.
  function runLesson(records, program) {
    const result = {limit:0, available:0, checked:0, found:[], marked:[], sent:[]};
    function scan(limit) {
      result.limit = limit;
      const selected = records.filter(book => book.shelf <= limit);
      result.available = selected.length;
      return (function* () {
        for (const book of selected) {
          result.checked++;
          yield book;
        }
      })();
    }
    function isLost(book) {
      if (book.home === book.shelf) return false;
      result.found.push(book.id);
      return true;
    }
    program(scan, isLost, book => result.marked.push(book.id), book => result.sent.push(book.id));
    self.postMessage(result);
  }

  function executeLesson(command) {
    const current = version;
    const listing = $('listing').cloneNode(true);
    listing.querySelector('input').replaceWith(command);
    const source = [...listing.children].filter(row => Number(row.dataset.step) <= step)
      .map(row => row.textContent).join('\n');
    const script = 'self.onmessage = event => (' + runLesson.toString() +
      ')(event.data, (scan, まいご, mark, sendhome) => {\n' + source + '\n});';
    const url = URL.createObjectURL(new Blob([script], {type:'text/javascript'}));
    try { worker = new Worker(url); } finally { URL.revokeObjectURL(url); }
    worker.onmessage = event => {
      if (version !== current) return;
      worker.terminate();
      worker = null;
      void showRun(event.data);
    };
    worker.onerror = event => {
      event.preventDefault();
      if (version === current) retryRun();
    };
    worker.postMessage(books.map(({id, home, shelf}) => ({id, home, shelf})));
  }

  function retryRun() {
    worker?.terminate();
    worker = null;
    phase = 'code';
    word.readOnly = false;
    word.className = 'has-text';
    $('run').disabled = false;
    $('spell-hint').textContent = 'もう一度、実行ボタンを押してみてね。';
    $('run').focus();
  }

  $('spell').addEventListener('submit', event => {
    event.preventDefault();
    if (phase !== 'code') return;
    const {key} = lessons[step];
    const command = word.value.normalize('NFKC').trim();
    if (key === 'range' ? !validScope(command) : command !== key) {
      $('spell-hint').textContent = key === 'range' ? '1から100までの数字を打ってね。' : '見本は ' + key + '。小文字を順に打ってね。';
      word.setAttribute('aria-invalid','true');
      word.focus();
      word.select();
      return;
    }
    $('range-caption').hidden = true;
    $('instruction').hidden = false;
    word.value = command;
    word.className = 'accepted';
    word.readOnly = true;
    $('run').disabled = true;
    $('spell-hint').textContent = 'きみのコードを実行中…';
    phase = 'scan';
    try { executeLesson(command); } catch { retryRun(); }
  });

  function paintFindings(result) {
    const found = new Set(result.found);
    const marked = new Set(result.marked);
    for (const group of $('sources').children) {
      const n = Number(group.dataset.source);
      const tokens = [...group.lastChild.children];
      const detected = tokens.some(token => found.has(Number(token.dataset.id)));
      const known = n <= 2 || detected;
      group.classList.toggle('unknown', !known);
      group.classList.toggle('in-range', known && n <= result.limit);
      group.firstChild.textContent = known ? n + '番' : '？';
      group.lastChild.hidden = !detected;
      for (const token of tokens) {
        const id = Number(token.dataset.id);
        token.hidden = !found.has(id);
        token.classList.toggle('starred', marked.has(id));
      }
    }
    for (const slot of $('target').querySelectorAll('.gap')) {
      const starred = marked.has(Number(slot.dataset.place));
      slot.classList.toggle('starred', starred);
      slot.textContent = starred ? '★' : '空';
    }
    $('target').setAttribute('aria-label', '13冊分の空き場所のうち、' + marked.size + 'か所に星の印');
    $('found-count').textContent = found.size;
    $('marked-count').textContent = marked.size;
  }

  async function showRun(result) {
    const current = version;
    const {key} = lessons[step];
    if (key === 'sendhome') {
      $('spell-hint').textContent = 'きみのプログラムが完成！';
      await returnGroup(result.sent.map(id => books[id - 1]));
      return;
    }
    if ((key === 'for' || key === 'range') && motion()) {
      $('instruction').textContent = '1冊、また1冊……たなの本を調べているよ。';
      $('sources').classList.add('scanning');
      for (let tick = 0; tick <= 8; tick++) {
        $('checked-count').textContent = Math.round(result.checked * tick / 8).toLocaleString('ja-JP');
        await wait(90);
        if (current !== version) return;
      }
    }
    $('sources').classList.remove('scanning');
    $('checked-count').textContent = result.checked.toLocaleString('ja-JP');
    paintFindings(result);
    scope = result.limit;
    const last = scope === 1 ? '1番のたな' : '1〜' + scope + '番のたな';
    const messages = {
      scan: '緑のわくは1番のたな。中には' + result.available + '冊の本があるよ。',
      for: result.checked + '冊を1冊ずつ調べたよ。どの本がまいごかな？',
      if: '1番のたなで、ラベルがちがう' + result.found.length + '冊が見えたよ！',
      mark: '本と帰る場所に、同じ星がついたよ。まだ本は動かないよ。',
      range: last + 'を調べたら、星が' + result.marked.length + 'こ！'
    };
    $('instruction').textContent = messages[key];
    const tryAgain = key === 'range' && scope < 100;
    if (!tryAgain) step++;
    presentStep(tryAgain);
  }

  async function returnGroup(found) {
    const current = version;
    if (phase !== 'scan') return;
    phase = 'returning';
    const routes = $('routes');
    routes.replaceChildren();
    for (const group of $('sources').children) {
      group.classList.remove('unknown');
      group.firstChild.textContent = group.dataset.source + '番';
      group.lastChild.hidden = false;
    }
    $('sources-title').textContent = 'まいごの本が見つかったたな';
    $('feedback').textContent = '1万冊を調べたよ！ ' + found.length + '冊、まとめて3番のたなへ！';
    $('board-title').focus({preventScroll:true});
    const rect = $('magic').getBoundingClientRect();
    if (rect.bottom > innerHeight || rect.top < 0) $('magic').scrollIntoView({block:'center',behavior:'instant'});
    await wait(motion() ? 720 : 120);
    if (current !== version) return;
    const moves = found.map(book => ({
      source: $('sources').querySelector('[data-id="' + book.id + '"]'),
      target: $('target').querySelector('[data-place="' + book.id + '"]')
    }));
    await fly(moves, 850);
    if (current !== version) return;
    for (const [i, book] of found.entries()) {
      const {source,target} = moves[i];
      source.remove();
      target.classList.remove('gap','starred');
      target.textContent = '';
      target.classList.add('landed');
      const row = el('li');
      row.append(el('strong','','『' + book.title + '』'), el('span','',book.shelf + '番のたなから → ' + book.home + '番へ'));
      routes.append(row);
      book.shelf = book.home;
    }
    $('filled').textContent = '100';
    $('target').setAttribute('aria-label','100冊すべてそろった3番のたな');
    $('instruction').textContent = '空いていた13か所に、本がぴったり！';
    $('feedback').textContent = '100冊、ぜんぶそろったよ！';
    await wait(2300);
    if (current !== version) return;
    $('reward').hidden = false;
    phase = 'reward';
    $('thanks').focus({preventScroll:true});
    $('reward').scrollIntoView({block:'center',behavior:motion() ? 'smooth' : 'instant'});
  }

  $('open-reward').addEventListener('click', () => {
    if (phase !== 'reward') return;
    $('open-reward').hidden = true;
    $('prize').hidden = false;
    $('prize').focus();
  });
  $('restart').addEventListener('click', () => {
    reset();
    $('title').focus({preventScroll:true});
    window.scrollTo({top:0,behavior:'instant'});
  });
  reset();
})();
