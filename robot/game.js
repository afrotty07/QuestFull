import { levels, category, newExploration, checkCondition, perform } from './levels.js';
import { createRoom } from './room.js';

const $ = id => document.getElementById(id);
const B = window.Blockly;
const actions = {
  forward: ['↑  1マス進む', 174, '今向いているほうへ進むよ。'],
  left: ['↶  左を向く', 202, '同じマスのまま、向きだけ変わるよ。'],
  right: ['↷  右を向く', 202, '同じマスのまま、向きだけ変わるよ。'],
  inspect: ['✦  たなを調べる', 284, '色つきのマスで調べよう。まいごの本を見つけたら、その場であずかるよ。'],
  deliver: ['↥  本を戻す', 25, '本の行き先と同じたなの色つきマスで使おう。'],
};
B.common.defineBlocksWithJsonArray([
  { type: 'robot_start', message0: '⚑  スタート', nextStatement: null, colour: 39 },
  ...Object.entries(actions).map(([type, [message0, colour, tooltip]]) =>
    ({ type, message0, colour, tooltip, previousStatement: null, nextStatement: null })),
  {
    type: 'repeat_route', message0: '%1 回くり返す', args0: [{ type: 'field_number', name: 'COUNT', value: 2, min: 1, max: 12, precision: 1 }],
    message1: '%1', args1: [{ type: 'input_statement', name: 'DO' }],
    previousStatement: null, nextStatement: null, colour: 137,
    tooltip: '中に入れたブロックを同じ順番で何回か行うよ。',
  },
  {
    type: 'if_route', message0: 'もし %1 なら', args0: [{ type: 'field_dropdown', name: 'TEST', options: [
      ['前が通れる', 'ahead'], ['たながある', 'shelf'], ['ここに戻せる本がある', 'return'],
    ] }],
    message1: '%1', args1: [{ type: 'input_statement', name: 'DO' }],
    previousStatement: null, nextStatement: null, colour: 261,
    tooltip: 'えらんだ条件に当てはまるときだけ、中のブロックを行うよ。',
  },
]);

const workspace = B.inject($('blockly'), {
  media: './vendor/media/',
  toolbox: { kind: 'flyoutToolbox', contents: [...Object.keys(actions), 'repeat_route', 'if_route'].map(type => ({ kind: 'block', type })) },
  theme: B.Theme.defineTheme('library', { base: B.Themes.Classic, componentStyles: {
    workspaceBackgroundColour: '#fff9ee', flyoutBackgroundColour: '#e6ebde', flyoutOpacity: 1,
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

let levelIndex = -1, level, state, start, activeRun = null;
const programs = new Map();
const cleared = new Set();
const room = createRoom($('room'), $('tiles'), $('markers'), showShelf);
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
new ResizeObserver(() => B.svgResize(workspace)).observe($('blockly'));

function tell(message) {
  $('status').textContent = message;
}

function showShelf(id) {
  if (activeRun) return;
  const code = level.shelves[id];
  tell(code + '類「' + category[code] + '」のたな。' + (state.checked.has(id)
    ? 'ここは調べたよ。'
    : 'ロボットを色つきのマスまで動かして調べよう。'));
}

function showState() {
  $('checked').textContent = state.checked.size + ' / ' + Object.keys(level.shelves).length;
  $('carried').textContent = state.carried.size + '冊';
  $('returned').textContent = state.returned.size + ' / ' + level.books.length;
  $('bag').hidden = state.carried.size === 0;
  $('bag-list').replaceChildren(...[...state.carried].map(id => {
    const book = level.books[id], code = level.shelves[book.home];
    const row = document.createElement('li');
    const badge = document.createElement('span');
    badge.textContent = code + '類 ' + category[code];
    row.append(book.title, badge);
    return row;
  }));
}

function openLevel(index) {
  stopRun();
  if (levelIndex >= 0) programs.set(levelIndex, B.serialization.workspaces.save(workspace));
  levelIndex = index;
  level = levels[index];
  state = newExploration(level);
  const saved = programs.get(index);
  B.Events.disable();
  try {
    workspace.clear();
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
  $('intro').textContent = level.intro;
  $('hint').textContent = level.hint;
  const buttons = levels.map((entry, number) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.level = number;
    button.setAttribute('aria-current', number === index ? 'step' : 'false');
    button.textContent = (cleared.has(number) ? '✓ ' : number + 1 + '　') + entry.name;
    button.addEventListener('click', () => { if (number !== levelIndex) openLevel(number); });
    return button;
  });
  $('levels').replaceChildren(...buttons);
  tell('ロボットは右を向いているよ。ブロックをつないで、実行してみよう。');
  room.setLevel(level, state);
  showState();
}

function stopRun() {
  if (activeRun) activeRun.abort();
  activeRun = null;
  workspace.highlightBlock(null);
  $('blockly').inert = false;
  $('undo').disabled = false;
  $('clear').disabled = false;
  $('run').textContent = '▶ 実行する';
}

function completed() {
  return state.checked.size === Object.keys(level.shelves).length && state.returned.size === level.books.length;
}

function showSuccess() {
  cleared.add(levelIndex);
  const button = $('levels').children[levelIndex];
  button.textContent = '✓ ' + level.name;
  const last = levelIndex === levels.length - 1;
  $('complete-title').textContent = last ? '図書館の見回り、大成功！' : 'この部屋の見回り、成功！';
  $('complete-line').textContent = last
    ? 'ありがとう！ リベルくんのロボットが、きみのプログラムで全部のたなを調べて、本を元の場所に届けたよ。'
    : '全部のたなを調べて、まいごの本を元のたなに戻せたよ！';
  $('continue').hidden = last;
  $('complete').showModal();
}

function blockProgram(first) {
  const instructions = [];
  for (let block = first; block; block = block.getNextBlock()) {
    const command = { id: block.id, type: block.type };
    if (block.type === 'repeat_route' || block.type === 'if_route') {
      command.body = blockProgram(block.getInputTargetBlock('DO'));
      command.count = Number(block.getFieldValue('COUNT'));
      command.condition = block.getFieldValue('TEST');
    }
    instructions.push(command);
  }
  return instructions;
}

async function runProgram() {
  if (activeRun) {
    stopRun();
    room.paint(state);
    tell('とめたよ。この位置から、つぎの指示を出せるよ。');
    return;
  }
  if (completed()) {
    showSuccess();
    return;
  }
  const program = blockProgram(start.getNextBlock());
  if (!program.length) { tell('まず「スタート」の下にブロックをつないでね。'); return; }
  if (workspace.getTopBlocks(false).length !== 1) {
    tell('はなれているブロックがあるよ。実行するものは「スタート」につなげてね。');
    return;
  }

  const controller = new AbortController();
  activeRun = controller;
  const { signal } = controller;
  const stepDuration = reducedMotion.matches ? 25 : $('speed').value === '2' ? 95 : 245;
  let remaining = 240;
  $('blockly').inert = true;
  $('undo').disabled = true;
  $('clear').disabled = true;
  $('run').textContent = '■ とめる';
  tell('プログラムを実行中…');

  async function execute(instructions) {
    for (const command of instructions) {
      if (signal.aborted) return false;
      if (--remaining < 0) { tell('指示が長すぎるよ。少しずつ実行してみよう。'); return false; }
      workspace.highlightBlock(command.id);
      if (command.body) {
        if (!command.body.length) { tell('くり返しや「もし」の中にも、動かすブロックを入れてね。'); return false; }
        const runs = command.type === 'repeat_route' ? command.count : Number(checkCondition(level, state, command.condition));
        for (let n = 0; n < runs; n++) if (!(await execute(command.body))) return false;
      } else {
        const previous = { x: state.x, y: state.y, facing: state.facing };
        const result = perform(level, state, command.type);
        if (result.error) { tell(result.error); return false; }
        if (result.text) tell(result.text);
        showState();
        await room.animate(previous, state, result.effect, result.effect ? Math.max(180, stepDuration) : stepDuration, signal);
        if (signal.aborted || completed()) return false;
      }
    }
    return true;
  }
  try {
    const finished = await execute(program);
    if (signal.aborted) return;
    if (completed()) {
      tell('全部のたなを調べて、まいごの本がそろったよ！');
      showSuccess();
    } else if (finished) {
      tell('ここで指示はおしまい。この位置から、残りのたなへ進もう。');
    }
  } finally {
    if (activeRun === controller) stopRun();
  }
}

$('run').addEventListener('click', runProgram);
$('reset').addEventListener('click', () => {
  stopRun();
  state = newExploration(level);
  room.paint(state);
  showState();
  tell('出発地点にもどったよ。たなの調査と本の場所も最初の状態だよ。');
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
$('continue').addEventListener('click', () => {
  $('complete').close();
  openLevel(levelIndex + 1);
});

openLevel(0);
$('run').disabled = false;
