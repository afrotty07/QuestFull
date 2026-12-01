export const directions = [[1, 0], [0, 1], [-1, 0], [0, -1]];
export const category = [
  '総記', '哲学', '歴史', '社会科学', '自然科学', '技術', '産業', '芸術', '言語', '文学',
];
// One guide book per class plus these companions makes 300 volumes.
export const companions = [43,21,36,17,32,24,35,19,33,30];
export const shelfDetail = ['事典や本のこと', '心や考え方', 'むかしのこと', '社会のしくみ'];
const forward = 'forward', repeat = 'repeat_route';

export const levels = [
  {
    name: '0類に1冊', objective: '事典を0類「総記」のたなへ',
    intro: '『こども百科事典』を1冊のせたよ。まずは「前へ進む」をつないで、0類（総記）のたなへ案内してね。',
    hint: 'ロボットは右を向いているよ。「前へ進む」を3つつなぐと、0類の色つきマスに着くよ。',
    actions: [forward],
    map: ['########', '#TTT...#', '#S..A..#', '#......#', '########'],
    shelves: { A: 0 },
    books: [{ title: 'こども百科事典', home: 'A' }],
  },
  {
    name: '1・2類をforで', objective: '哲学と歴史の2冊を片づける',
    intro: '1類は哲学（心や考え方）、2類は歴史。右へ1マスずつ進むと、順番に2冊を届けられるよ。',
    hint: 'for のわくの中に「前へ進む」を1つ入れて、回数を2にしよう。1マスずつ進んで、たなに着くたび本が入るよ。',
    actions: [forward, repeat],
    map: ['#######', '#TT...#', '#SAB..#', '#.....#', '#######'],
    shelves: { A: 1, B: 2 },
    books: [
      { title: '考えるって何だろう', home: 'A' },
      { title: '日本の歴史', home: 'B' },
    ],
  },
  {
    name: '3〜9類に7冊', objective: '2つの通路を回り、7冊を片づける',
    intro: '3類は社会科学（社会のしくみ）。3類から9類のたなを、for と向きを変えるブロックで回ろう。',
    hint: '下の通路に4つ、上に3つのたながあるよ。下を右へ進むなら、4回進む → 左を向く → 2回進む → 左を向く → 3回進む、と分けられるよ。',
    actions: [forward, 'left', 'right', repeat],
    map: ['#########', '#.GFE...#', '#.###...#', '#SABCD..#', '#..TTT..#', '#########'],
    shelves: { A: 3, B: 4, C: 5, D: 6, E: 7, F: 8, G: 9 },
    books: [
      { title: '町のしくみ', home: 'A' },
      { title: '星空の図鑑', home: 'B' },
      { title: 'ロボット工作', home: 'C' },
      { title: 'お米ができるまで', home: 'D' },
      { title: '楽器の図鑑', home: 'E' },
      { title: 'ことわざ事典', home: 'F' },
      { title: '雨の日の冒険', home: 'G' },
    ],
  },
].map((level, index, chapters) => {
  const positions = new Map();
  const table = [];
  level.map.forEach((row, y) => [...row].forEach((cell, x) => {
    if (cell === 'T') table.push({ x, y });
    if (cell === 'S' || Object.hasOwn(level.shelves, cell)) positions.set(cell, { x, y });
  }));
  const queued = chapters.slice(index).flatMap(chapter => Object.values(chapter.shelves));
  return { ...level, positions, table, queued };
});

export function newExploration(level) {
  return { ...level.positions.get('S'), facing: 0, returned: new Set(), usedFor: false };
}

export function perform(level, state, command) {
  if (command === 'left' || command === 'right') {
    state.facing = (state.facing + (command === 'right' ? 1 : 3)) % directions.length;
    return {};
  }
  const [dx, dy] = directions[state.facing];
  const x = state.x + dx, y = state.y + dy;
  const target = level.map[y]?.[x] ?? '#';
  if (target === '#' || target === 'T') {
    return { x, y, error: target === 'T' ? '行く先に机があるよ。' : '行く先に本だながあるよ。' };
  }
  Object.assign(state, { x, y });
  const book = level.books.find(entry => entry.home === target && !state.returned.has(target));
  if (!book) return {};
  state.returned.add(target);
  return { settled: target, text: '『' + book.title + '』を' + level.shelves[target] + '類のたなに片づけたよ！' };
}
