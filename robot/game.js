import { levels, bookCounts, category, shelfDetail, newExploration, perform, keywordRoute } from './levels.js?v=9';
import { createRoom } from './room.js?v=17';

const $ = id => document.getElementById(id);
const B = window.Blockly;
const actions = {
  forward: ['↑  前へ進む', 174, '今向いているほうへ1マス進むよ。'],
  left: ['↶  左を向く', 208, '同じマスのまま、左に90度向きを変えるよ。'],
  right: ['↷  右を向く', 208, '同じマスのまま、右に90度向きを変えるよ。'],
};
const toolbox = types => ({ kind: 'flyoutToolbox', contents: types.map(type => ({ kind: 'block', type })) });
B.common.defineBlocksWithJsonArray([
  { type: 'robot_start', message0: '⚑  スタート', nextStatement: null, colour: 37 },
  ...Object.entries(actions).map(([type, [message0, colour, tooltip]]) =>
    ({ type, message0, colour, tooltip, previousStatement: null, nextStatement: null })),
  {
    type: 'repeat_route', message0: 'for  %1 回くり返す',
    args0: [{ type: 'field_number', name: 'COUNT', value: 2, min: 1, max: 12, precision: 1 }],
    message1: '%1', args1: [{ type: 'input_statement', name: 'DO' }],
    previousStatement: null, nextStatement: null, colour: 131,
    tooltip: '中に入れた指示を、数字の回数だけ、上から順に行うよ。',
  },
]);

const workspace = B.inject($('blockly'), {
  media: './vendor/media/',
  toolbox: toolbox(levels[0].actions),
  theme: B.Theme.defineTheme('library', { base: B.Themes.Classic, componentStyles: {
    workspaceBackgroundColour: '#fff9ed', flyoutBackgroundColour: '#e9ece1', flyoutOpacity: 1,
    flyoutForegroundColour: '#193835', scrollbarColour: '#9aaf9d', scrollbarOpacity: 0.58,
  } }),
  grid: { spacing: 24, length: 3, colour: '#c6c2ae', snap: false },
  renderer: 'zelos',
  move: { scrollbars: true, drag: true, wheel: true },
  zoom: { controls: true, wheel: false, startScale: innerWidth < 720 ? 0.75 : 0.85, minScale: 0.55, maxScale: 1.25 },
  trashcan: true,
  maxBlocks: 160,
  sounds: false,
});

let levelIndex = -1, level, state, start, activeRun = null, loading = false;
let classified = false, markedBlock = null, executionStep = 0;
let hasRunRoute = false;
const programs = new Map();
const cleared = new Set();
const room = createRoom($('room'), $('tiles'), $('markers'), showShelf);
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
new ResizeObserver(() => {
  B.svgResize(workspace);
  positionStarterSlot();
}).observe($('blockly'));
workspace.addChangeListener(event => {
  updateStarterGuide();
  if (!activeRun && markedBlock && !event.isUiEvent &&
      [B.Events.BLOCK_MOVE, B.Events.BLOCK_CHANGE, B.Events.BLOCK_DELETE, B.Events.BLOCK_CREATE].includes(event.type)) clearStep();
});

function clearStep() {
  markedBlock?.classList.remove('route-step', 'route-error');
  markedBlock = null;
  room.markStep();
}

function offerRestart(message) {
  tell(message + 'ブロックを直して「実行する」を押すと、スタートから動くよ。');
  $('retry-route').hidden = false;
}

function indicate(id,x,y,blocked=false) {
  clearStep();
  markedBlock=workspace.getBlockById(id)?.getSvgRoot();
  markedBlock?.classList.add(blocked ? 'route-error' : 'route-step');
  room.markStep(x,y,blocked ? '×' : String(executionStep),blocked);
}

function positionStarterSlot() {
  if ($('starter-slot').hidden || !start) return;
  const frame = $('blockly').getBoundingClientRect();
  const root = start.getSvgRoot().getBoundingClientRect();
  $('starter-slot').style.left = Math.max(0, root.left - frame.left) + 'px';
  $('starter-slot').style.top = (root.bottom - frame.top + 4) + 'px';
}

function updateStarterGuide() {
  const firstLevel = levelIndex === 0;
  $('starter-guide').hidden = !firstLevel;
  $('starter-slot').hidden = true;
  $('program-panel').classList.remove('first-step');
  $('run').classList.remove('ready');
  if (!firstLevel || !start) return;

  const book = level.books[0];
  const goal = level.positions.get(book.home);
  const distance = Math.max(0, goal.x - state.x);
  $('delivery-book').textContent = '運ぶ本　44冊（『' + book.title + '』など）';
  $('delivery-destination').textContent = '行き先　0類・総記';
  let steps = 0;
  for (let block = start.getNextBlock(); block; block = block.getNextBlock()) steps++;
  const showSlot = distance > 0 && steps === 0;
  start.getSvgRoot().classList.toggle('starter-block', showSlot);
  $('starter-slot').hidden = !showSlot;
  $('program-panel').classList.toggle('first-step', showSlot);
  positionStarterSlot();
  $('run').classList.toggle('ready', !activeRun && distance > 0 && steps >= distance);

  $('starter-instruction').textContent = distance === 0
    ? '0類の本を44冊まとめて届けたよ！'
    : steps === 0 ? '「前へ進む」を「スタート」のすぐ下につなごう。'
    : steps < distance ? 'あと' + (distance - steps) + '個。「前へ進む」を下につなぐと、0類まで届くよ。'
    : '0類まで' + distance + 'マス。「実行する」を押そう！';
}

function tell(message) {
  $('status').textContent = message;
}

function showShelf(id) {
  if (activeRun || loading) return;
  const code = level.shelves[id];
  const book = level.books.find(entry => entry.home === id);
  const detail = shelfDetail[code] ? '。' + shelfDetail[code] + 'の本を置くところだよ' : '';
  tell(code + '類「' + category[code] + '」' + detail + '。『' + book.title +
    (state.returned.has(id) ? '』は片づけたよ。' : '』はここに入るよ。'));
}

function showState() {
  const delivered = new Set([...state.returned].map(id => level.shelves[id]));
  const total = Object.values(level.shelves).reduce((sum, code) => sum + bookCounts[code], 0);
  const placed = [...delivered].reduce((sum, code) => sum + bookCounts[code], 0);
  const carried = level.queued.reduce((sum, code) => sum + (room.hasCargo(code) && !delivered.has(code) ? bookCounts[code] : 0), 0);
  const onDesk = level.queued.reduce((sum, code) => sum + bookCounts[code], 0) - placed - carried;
  $('returned').textContent = placed + ' / ' + total + '冊';
  $('on-tray').textContent = carried + '冊';
  $('remaining').textContent = onDesk + '冊';
  $('bag-list').replaceChildren(...level.books.map(book => {
    const code = level.shelves[book.home];
    const row = document.createElement('li');
    const done = state.returned.has(book.home);
    const title = document.createElement('strong');
    title.textContent = book.title;
    const badge = document.createElement('span');
    badge.textContent = code + '類 ' + category[code] + '・' + bookCounts[code] + '冊';
    if (done) {
      row.classList.add('shelved');
      const check = document.createElement('small');
      check.textContent = '✓';
      check.setAttribute('aria-label', '片づけ済み');
      title.prepend(check);
    }
    row.append(title, badge);
    return row;
  }));
  updateStarterGuide();
}

function drawLevelNav() {
  $('levels').replaceChildren(...levels.map((entry, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.level = index;
    if (index === levelIndex) button.setAttribute('aria-current', 'step');
    button.disabled = loading || (index > 0 && !cleared.has(index - 1));
    button.textContent = (cleared.has(index) ? '✓ ' : index + 1 + '　') + entry.name;
    button.addEventListener('click', () => { if (index !== levelIndex) openLevel(index); });
    return button;
  }));
}

function loadBlockWorkspace(index) {
  const saved = programs.get(index);
  B.Events.disable();
  try {
    workspace.clear();
    workspace.updateToolbox(toolbox(level.actions));
    if (saved) B.serialization.workspaces.load(saved, workspace);
    start = workspace.getTopBlocks(false).find(block => block.type === 'robot_start');
    if (!start) {
      start = workspace.newBlock('robot_start');
      start.initSvg();
      start.render();
      start.moveBy(28, 27);
    }
    start.setDeletable(false);
    workspace.clearUndo();
  } finally {
    B.Events.enable();
  }
  workspace.scroll(0, 0);
}

async function openLevel(index, opening = false) {
  stopRun();
  $('retry-route').hidden = true;
  if (level && !level.code) programs.set(levelIndex, B.serialization.workspaces.save(workspace));
  levelIndex = index;
  level = levels[index];
  hasRunRoute = false;
  state = newExploration(level);
  $('program-panel').hidden = Boolean(level.code);
  $('route-code').hidden = !level.code;
  if (level.code) configureCodeEditor(false);
  else loadBlockWorkspace(index);
  $('objective').textContent = level.objective;
  $('intro').textContent = level.intro;
  $('hint').textContent = level.hint ?? '';
  $('level-count').textContent = 'ミッション ' + (index + 1) + ' / ' + levels.length;
  $('for-note').hidden = index === 0;
  drawLevelNav();
  room.setLevel(level, state);
  showState();
  if (opening) {
    room.showTitle();
    return;
  }
  if (index === 1 && !classified) await chooseClass();
  await loadCargo(false);
}

function chooseClass() {
  loading = true;
  drawLevelNav();
  $('run').disabled = $('reset').disabled = true;
  const card = $('classify');
  card.showModal();
  return new Promise(resolve => {
    $('class-send').addEventListener('click', () => {
      classified = true;
      card.close();
      resolve();
    }, { once: true });
  });
}
$('classify').addEventListener('cancel',event=>event.preventDefault());
$('classify').querySelectorAll('[data-choice]').forEach(button => button.addEventListener('click', () => {
  if (button.dataset.choice === '1') {
    $('class-hint').textContent = '哲学は「どう考える？」をあつかうよ。このページには、むかしの町のようすが書いてあるね。';
    return;
  }
  $('class-hint').textContent = 'ぴったり！ 『日本の歴史』は、むかしのことがわかる2類の本だよ。';
  $('classify').querySelector('.shelf-choices').hidden = true;
  $('class-send').hidden = false;
  $('class-send').focus();
  room.target('B');
}));

async function loadCargo(story) {
  loading = true;
  drawLevelNav();
  $('run').disabled = true;
  $('reset').disabled = true;
  $('run-code').disabled = true;
  tell('ロボットが、机の本を荷台にまとめて積んでいるよ。');
  await room.handoff(reducedMotion.matches ? 30 : story ? 2150 : levelIndex === 2 ? 2450 : 1300, story);
  if (story) {
    tell('44冊をまとめて積んだよ。0類のたなまでの道を見てみよう。');
    const game = $('game');
    game.classList.add('fade-dialogue');
    $('scene-time').hidden = true;
    await room.pullBack(reducedMotion.matches ? 1 : 1550, () => game.classList.remove('opening-view'));
    $('opening').hidden = true;
    $('scene-time').hidden = true;
    game.classList.remove('entry-layout', 'fade-dialogue');
    $('program-panel').inert = false;
  }
  B.svgResize(workspace);
  loading = false;
  $('run').disabled = false;
  $('reset').disabled = false;
  $('run-code').disabled = false;
  drawLevelNav();
  tell([
    '0類の44冊を積んだよ。「前へ進む」1個でロボットが1マス動くよ。',
    '前へ3マスで1類のたな。そこから左を向いて、前へ1マスで2類のたなだよ。',
    '残り197冊を積んだよ。たなの数を数えて、ブロックを見ながらコードの空欄をうめよう。',
  ][levelIndex]);
  if (levelIndex === 1) room.target('B');
  updateStarterGuide();
  showState();
  if (story) $('program-title').focus({ preventScroll: true });
}

function stopRun(keepMark = false) {
  if (!keepMark) clearStep();
  activeRun?.abort();
  activeRun = null;
  workspace.highlightBlock(null);
  $('blockly').inert = false;
  $('undo').disabled = false;
  $('clear').disabled = false;
  $('run').textContent = '▶ 実行する';
  $('run').setAttribute('aria-pressed', 'false');
  if (!keepMark) $('loop-progress').textContent = 'for は、わくの中の指示をくり返すよ。';
}

function completed() {
  return state.returned.size === level.books.length && (levelIndex === 0 || state.usedFor);
}

function showSuccess() {
  cleared.add(levelIndex);
  drawLevelNav();
  $('complete-title').textContent = '本がぴったりのたなに入ったよ！';
  $('complete-line').textContent = [
    '44冊まとめて運べたね！ 次は1類の本と2類の本を積んで、順番に届けよう。',
    '1類と2類が片づいたよ！ 次は、ブロックを見本に文字でプログラムを書いてみよう。',
  ][levelIndex];
  $('complete-learning').hidden = levelIndex !== 1;
  $('complete-learning').querySelector('p').textContent =
    'for で同じ指示をくり返せたね。「左を向く」で向きを変え、その次の「前へ進む」で2類に着いたよ。';
  $('continue').textContent = levelIndex === 0 ? '次へ　1類と2類 →' : '次へ　コードで動かそう →';
  $('complete').showModal();
}

function blockProgram(first) {
  const instructions = [];
  for (let block = first; block; block = block.getNextBlock()) {
    const command = { id: block.id, type: block.type };
    if (block.type === 'repeat_route') {
      command.body = blockProgram(block.getInputTargetBlock('DO'));
      command.count = Number(block.getFieldValue('COUNT'));
    }
    instructions.push(command);
  }
  return instructions;
}

function hasRepeatedMove(instructions, repeated = false) {
  return instructions.some(command => command.body
    ? hasRepeatedMove(command.body, repeated || command.count > 1)
    : repeated && command.type === 'forward');
}

async function runProgram() {
  if (loading) return;
  if (activeRun) {
    stopRun();
    room.paint(state);
    showState();
    tell('とめたよ。もう一度「実行する」を押すと、スタートから動くよ。');
    return;
  }
  const program = blockProgram(start.getNextBlock());
  if (!program.length) {
    tell('「前へ進む」を「スタート」の下にドラッグして、つなげよう。');
    return;
  }
  if (workspace.getTopBlocks(false).length !== 1) {
    tell('はなれているブロックがあるよ。実行するものは「スタート」につなげてね。');
    return;
  }
  if (levelIndex === 1 && !hasRepeatedMove(program)) {
    tell('「前へ進む」を for のわくの中に入れて、2回以上くり返す指示を作ろう。');
    return;
  }

  clearStep();
  $('retry-route').hidden = true;
  executionStep = 0;
  let blocked = false;
  const controller = new AbortController();
  activeRun = controller;
  const { signal } = controller;
  const stepDuration = reducedMotion.matches ? 25 : $('speed').value === '2' ? 125 : 280;
  const shelfDuration = reducedMotion.matches ? 45 : $('speed').value === '2' ? 740 : 1580;
  let remaining = 240;
  const repeatedMoves = new Set();
  $('blockly').inert = true;
  $('undo').disabled = true;
  $('clear').disabled = true;
  $('run').textContent = '■ とめる';
  $('run').setAttribute('aria-pressed', 'true');

  async function execute(instructions, repeated = false) {
    for (const command of instructions) {
      if (signal.aborted) return false;
      if (--remaining < 0) {
        offerRestart('指示が長すぎるよ。回数やブロックの数を見直そう。');
        return false;
      }
      workspace.highlightBlock(command.id);
      if (command.body) {
        if (!command.body.length) {
          offerRestart('for のわくの中に、くり返したいブロックを入れてね。');
          return false;
        }
        for (let n = 0; n < command.count; n++) {
          $('loop-progress').textContent = 'for　' + (n + 1) + ' / ' + command.count + ' 回目';
          if (!(await execute(command.body, repeated || command.count > 1))) return false;
        }
      } else {
        executionStep++;
        const previous = { x: state.x, y: state.y, facing: state.facing };
        const result = perform(level, state, command.type);
        if (result.error) {
          blocked = true;
          indicate(command.id,result.x,result.y,true);
          offerRestart(executionStep + '手目でストップ。' + result.error);
          $('loop-progress').textContent = executionStep + '手目でストップ。地図の × が進もうとしたマスだよ。';
          return false;
        }
        indicate(command.id,state.x,state.y);
        if (repeated && command.type === 'forward') {
          if (repeatedMoves.has(command.id)) state.usedFor = true;
          repeatedMoves.add(command.id);
        }
        await room.animate(previous, state, result.settled, result.settled ? shelfDuration : stepDuration, signal);
        if (signal.aborted) return false;
        if (result.text) tell(result.text);
        showState();
        if (state.returned.size === level.books.length) return false;
      }
    }
    return true;
  }

  try {
    await startFromBeginning(level, signal, tell);
    if (signal.aborted) return;
    tell('プログラムを実行中…');
    const finished = await execute(program);
    if (signal.aborted) return;
    if (completed()) {
      tell('この部屋の本は、ぜんぶ片づいたよ！');
      await room.celebrate(reducedMotion.matches ? 80 : 950, signal);
      if (!signal.aborted) showSuccess();
    } else if (state.returned.size === level.books.length) {
      offerRestart('全部とどいたね。まっすぐ進むところを for でまとめてみよう。');
    } else if (finished) {
      offerRestart('まだ本が残っているよ。');
    }
  } finally {
    if (activeRun === controller) {
      stopRun(blocked);
      updateStarterGuide();
      if (!$('retry-route').hidden) $('run').focus({ preventScroll: true });
    }
  }
}

async function finishReadingClub(signal = new AbortController().signal) {
  loading = true;
  clearStep();
  $('game').classList.add('entry-layout','opening-view','reading-club-view');
  $('route-code').hidden = true;
  $('scene-time').innerHTML = '星あかりの読書会<span>その日の夜</span>';
  $('scene-time').hidden = false;
  window.scrollTo({top:0,behavior:'instant'});
  await room.readingNight(reducedMotion.matches ? 1 : 3100,signal);
  if (signal.aborted) return;
  cleared.add(levelIndex);
  $('complete-title').textContent = '星あかりの読書会、はじまるよ！';
  $('complete-line').textContent = '300冊も片づけてくれて、ありがとう！ おかげで今夜の読書会に間に合ったよ。ロボットをわたしの所まで連れてきて。お礼のキーワードをわたすね。';
  $('complete-learning').hidden = true;
  $('continue').hidden = $('view-room').hidden = true;
  $('meet-bookrin').hidden = false;
  $('complete').classList.add('finale');
  $('complete').showModal();
}

$('complete').addEventListener('cancel', event => {
  if (loading) event.preventDefault();
});

$('meet-bookrin').addEventListener('click', () => {
  $('complete').close();
  $('meet-bookrin').hidden = true;
  $('game').classList.remove('entry-layout', 'opening-view', 'reading-club-view');
  $('game').classList.add('keyword-view');
  $('program-panel').hidden = true;
  $('levels').hidden = $('book-counts').hidden = $('bag').hidden = $('scene-time').hidden = true;
  $('retry-route').hidden = true;
  configureCodeEditor(true);
  $('route-code').hidden = false;
  $('objective').textContent = 'ロボットをぶっくりんまで届けよう';
  $('level-count').textContent = '最後のミッション';
  $('intro').textContent = 'こんどは曲がる道だよ。コードの空欄をうめて、ぶっくりんに届けよう。まよったら「ヒントを見る」を押してね。';
  tell('右へ2マス。そこで左を向いて、あと1マス進むと星のマスに着くよ。');
  hasRunRoute = false;
  room.beginKeywordRoute(keywordRoute, newExploration(keywordRoute));
  window.scrollTo({ top: 0, behavior: 'instant' });
  $('route-code-title').focus({ preventScroll: true });
});

const blankInputs = [...$('blank-coding').querySelectorAll('input')];
const blankHints = [
  ['くり返す言葉', 'for / if'],
  ['くり返す回数', '1 / 2 / 3'],
  ['くり返す命令', 'forward / left / right'],
  ['向きを変える命令', 'right / left'],
  ['最後の命令', 'left / forward / right'],
];
let hintField;

function visibleCodeInputs() {
  return $('code-turn-pair').hidden ? blankInputs.slice(0, 3) : blankInputs;
}

for (const input of blankInputs) {
  input.addEventListener('input', () => input.removeAttribute('aria-invalid'));
  input.addEventListener('focus', () => {
    hintField = input;
    if (!$('blank-code-hint').hidden) showBlankHint();
  });
}

function showBlankHint() {
  const inputs = visibleCodeInputs();
  const input = hintField ?? inputs.find(field => !field.value.trim()) ?? inputs[0];
  const [label, choices] = blankHints[blankInputs.indexOf(input)];
  const candidates = input.id === 'code-count' && !$('game').classList.contains('keyword-view')
    ? '3 / 7 / 10' : choices;
  const code = document.createElement('code');
  code.textContent = candidates;
  $('blank-code-hint').replaceChildren(label + 'の候補　', code);
  $('blank-code-hint').hidden = false;
  $('show-code-hint').setAttribute('aria-expanded', 'true');
}
$('show-code-hint').addEventListener('click', () => {
  if ($('blank-code-hint').hidden) showBlankHint();
  else {
    $('blank-code-hint').hidden = true;
    $('show-code-hint').setAttribute('aria-expanded', 'false');
  }
});

function configureCodeEditor(toBookrin) {
  $('code-repeat-example').textContent = (toBookrin ? '2' : '7') + '回くり返す';
  $('code-turn-pair').hidden = $('code-last-pair').hidden = !toBookrin;
  $('blank-code-hint').hidden = true;
  $('show-code-hint').setAttribute('aria-expanded', 'false');
  $('code-instruction').textContent = toBookrin
    ? 'ブロックを見ながら、空欄に半角の小文字や数字を打とう。'
    : '左のブロックを見て、くり返しの言葉・回数・命令の3つを入れよう。';
  for (const input of blankInputs) {
    if (toBookrin) input.value = '';
    input.removeAttribute('aria-invalid');
  }
  hintField = null;
  $('run-code').textContent = '▶ コードで動かす';
  codeFeedback('');
}

function codeFeedback(message) {
  $('code-feedback').textContent = message;
}

function repeatedCommands(count, type, field) {
  return Array.from({ length: count }, () => ({ type, field }));
}

function readBlankCode(inputs, toBookrin) {
  const [loop, count, ...moves] = inputs.map(input => input.value.trim());
  const checks = [
    loop === 'for',
    /^(?:[1-9]|1[0-2])$/.test(count),
    ...moves.map(command => Object.hasOwn(actions, command)),
  ];
  const invalid = checks.indexOf(false);
  if (invalid !== -1) {
    inputs[invalid].setAttribute('aria-invalid', 'true');
    inputs[invalid].focus();
    codeFeedback('わくの文字を見直そう。まよったら「ヒントを見る」を押してね。');
    return null;
  }
  const [repeated, turn, last] = moves;
  const commands = repeatedCommands(Number(count), repeated, 'code-loop');
  if (toBookrin) commands.push({ type: turn, field: 'code-turn' }, { type: last, field: 'code-last' });
  return commands;
}

$('route-code').addEventListener('submit', async event => {
  event.preventDefault();
  const run = $('run-code');
  if (run.disabled) return;
  const toBookrin = $('game').classList.contains('keyword-view');
  const editable = visibleCodeInputs();
  const program = readBlankCode(editable, toBookrin);
  if (!program) return;

  run.disabled = true;
  if (!toBookrin) {
    loading = true;
    drawLevelNav();
  }
  run.textContent = 'コードを実行中…';
  for (const input of editable) input.readOnly = true;
  $('show-code-hint').disabled = true;
  const route = toBookrin ? keywordRoute : level;
  room.markStep();
  const { signal } = new AbortController();
  const duration = reducedMotion.matches ? 45 : 520;
  let activeLine, retry = false;
  try {
    const routeState = await startFromBeginning(route, signal, codeFeedback);
    codeFeedback('コードの指示を、上から順に実行しているよ。');
    for (const [index, { type, field }] of program.entries()) {
      activeLine?.classList.remove('executing');
      activeLine = $(field).closest('.source-line');
      activeLine.classList.add('executing');
      const previous = { ...routeState };
      const result = perform(route, routeState, type);
      if (result.error) {
        room.markStep(result.x, result.y, '×', true);
        retry = true;
        codeFeedback((index + 1) + '手目でストップ。' + result.error + 'コードを直して、スタートからもう一度実行しよう。');
        return;
      }
      room.markStep(routeState.x, routeState.y, String(index + 1));
      const stepTime = result.settled && !reducedMotion.matches ? 820 : duration;
      await room.animate(previous, routeState, result.settled, stepTime, signal);
      if (result.settled) {
        tell(result.text);
        showState();
      }
    }
    if (!toBookrin) {
      if (routeState.returned.size !== route.books.length) {
        retry = true;
        codeFeedback('まだ本が残っているよ。たなの数と、くり返す回数を見くらべよう。');
        return;
      }
      tell('この部屋の本は、ぜんぶ片づいたよ！');
      await room.celebrate(reducedMotion.matches ? 80 : 1750, signal);
      await finishReadingClub(signal);
      return;
    }
    const { x, y } = keywordRoute.goal;
    if (routeState.x !== x || routeState.y !== y) {
      retry = true;
      codeFeedback('まだ星のマスに着いていないよ。回数や向きを見直して、スタートからもう一度実行しよう。');
      return;
    }
    codeFeedback('星のマスに到着！ ぶっくりんから手紙が届くよ。');
    await room.sendKeywordLetter(reducedMotion.matches, signal);
    $('complete').querySelector('.story-character strong').textContent = 'ぶっくりんからの手紙';
    $('complete-title').textContent = 'お片付け、ありがとう！';
    $('complete-line').textContent = 'きみが書いたコードで、ロボットがここまで来たね！ プログラミングで、このゲームみたいにキャラクターを動かしたり、絵や音が変わる作品を作ったりできるよ。';
    $('prize').hidden = $('restart-game').hidden = false;
    $('complete').classList.remove('finale');
    $('complete').classList.add('keyword-earned');
    $('complete').showModal();
    $('prize').focus();
  } finally {
    activeLine?.classList.remove('executing');
    for (const input of editable) input.readOnly = false;
    $('show-code-hint').disabled = false;
    run.disabled = false;
    run.textContent = retry ? '↺ スタートからもう一度実行' : '▶ コードで動かす';
    if (!toBookrin && !$('route-code').hidden) {
      loading = false;
      drawLevelNav();
    }
  }
});

$('run').addEventListener('click', runProgram);
async function startFromBeginning(route, signal, feedback) {
  const initial = newExploration(route);
  const updateCounts = () => {
    if (route === level) {
      state = initial;
      showState();
    }
  };
  const replay = hasRunRoute;
  hasRunRoute = true;
  if (replay) {
    feedback('ロボットがスタートにもどっています…');
    await room.returnToStart(initial, reducedMotion.matches, signal, () => {
      updateCounts();
      feedback('スタートに着いたよ。ここから指示どおりに動くよ！');
    });
  } else {
    room.paint(initial);
    updateCounts();
  }
  return initial;
}

function restartRoute() {
  $('retry-route').hidden = true;
  stopRun();
  hasRunRoute = false;
  state = newExploration(level);
  room.paint(state);
  showState();
  tell('ロボットと本がスタートにもどったよ。ブロックを直して、もう一度実行しよう。');
}
$('reset').addEventListener('click', restartRoute);
$('retry-route').addEventListener('click', () => {
  restartRoute();
  $('program-title').focus();
});
$('clear').addEventListener('click', () => {
  B.Events.setGroup(true);
  try {
    for (const block of workspace.getTopBlocks(false)) {
      if (block === start) block.getNextBlock()?.dispose(false);
      else block.dispose(false);
    }
  } finally {
    B.Events.setGroup(false);
  }
  tell('ブロックを消したよ。「1つもどす」で元に戻せるよ。');
});
$('undo').addEventListener('click', () => workspace.undo(false));
$('continue').addEventListener('click', async () => {
  $('complete').close();
  await openLevel(levelIndex + 1);
  $(level.code ? 'route-code-title' : 'run').focus();
});

$('opening-next').addEventListener('click', async () => {
  const next = $('opening-next');
  if (next.dataset.ready === 'book') {
    next.disabled = true;
    $('story-title').textContent = '1冊の中に、こんなにたくさん！';
    $('story-line').textContent = 'どうぶつ、星、乗りもの……いろんなことを調べられる『こども百科事典』は、0類「総記」のたなへ届けよう。';
    await room.openEncyclopedia(reducedMotion.matches ? 1 : 1670);
    next.textContent = '0類の44冊を積みこむ →';
    next.dataset.ready = 'deliver';
    next.disabled = false;
    return;
  }
  if (next.dataset.ready === 'deliver') {
    next.disabled = true;
    next.textContent = '44冊まとめて積んでいます…';
    $('story-title').textContent = '44冊を荷台に積みこむよ！';
    $('story-line').textContent = 'ロボットが0類の本をまとめて積むよ。きみはブロックをつないで、たなまでの道を教えてね！';
    await loadCargo(true);
    return;
  }
  next.disabled = true;
  $('story-portrait').src = '../assets/libel.webp';
  $('story-speaker').textContent = 'リベルくん';
  $('story-title').textContent = 'ロボットに手伝ってもらおう！';
  $('story-line').textContent = 'ぼくが作ったお片付けロボットだよ。プログラミングで進み方を教えて、片づけを手伝ってもらおう！ まずは本を開いて、どのたなに運ぶかたしかめよう。';
  next.textContent = '百科事典をひらく →';
  await room.introduceRobot(reducedMotion.matches ? 1 : 2000);
  next.dataset.ready = 'book';
  next.disabled = false;
});

$('begin-game').addEventListener('click', () => {
  $('title-screen').hidden = true;
  $('game').classList.remove('title-view');
  $('game-header').hidden = false;
  $('scene-time').hidden = false;
  $('opening').hidden = false;
  $('opening-next').disabled = false;
  room.opening(reducedMotion.matches);
  window.scrollTo({ top: 0, behavior: 'instant' });
  $('story-title').focus({ preventScroll: true });
});
$('restart-game').addEventListener('click', () => window.location.reload());

openLevel(0, true);
$('begin-game').disabled = false;
