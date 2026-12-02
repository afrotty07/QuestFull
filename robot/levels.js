export const directions = [[1, 0], [0, 1], [-1, 0], [0, -1]];
export const category = [
  '総記', '哲学', '歴史', '社会科学', '自然科学', '技術', '産業', '芸術', '言語', '文学',
];
export const bookCounts = [44, 22, 37, 18, 33, 25, 36, 20, 34, 31];
export const shelfDetail = ['事典や本のこと', '心や考え方', 'むかしのこと', '社会のしくみ'];
const forward = 'forward', repeat = 'repeat_route';

export const levels = [
  {
    name: '0類の本を運ぶ', objective: '44冊を0類「総記」のたなへ',
    intro: '『こども百科事典』と同じ0類の本を、44冊まとめてのせたよ。まずは「前へ進む」をつないで、0類（総記）のたなへ案内してね。',
    hint: 'ロボットは右を向いているよ。「前へ進む」を2つつなぐと、0類の色つきマスに着くよ。',
    actions: [forward],
    map: ['########', '#TTT...#', '#S.A...#', '#......#', '########'],
    shelves: { A: 0 },
    books: [{ title: 'こども百科事典', home: 'A' }],
  },
  {
    name: '1・2類をforで', objective: '哲学と歴史の本を片づける',
    intro: 'まずは for で前に3マス。つきあたりの1類（哲学）に届けたら、左を向いて前へ1マス。つぎのつきあたりが2類（歴史）だよ。',
    hint: 'for の中に「前へ進む」を入れて3回。そのわくの下に「左を向く」→「前へ進む」をつなごう。',
    actions: [forward, repeat, 'left'],
    map: ['#######', '#TTT###', '####B##', '#S..A##', '#######'],
    shelfAngles: { A: -Math.PI / 2 },
    shelves: { A: 1, B: 2 },
    books: [
      { title: '考えるって何だろう', home: 'A' },
      { title: '日本の歴史', home: 'B' },
    ],
  },
  {
    name: '3〜9類をコードで', objective: 'コードを書いて、7つのたなへ本を届ける',
    intro: '3類は社会科学（社会のしくみ）。3類から9類まで、たなは7つ。ブロックを見本に、JavaScript（ジャバスクリプト）で for を書いてみよう！',
    code: true,
    map: ['##########', '#........#', '#SABCDEFG#', '#........#', '#...TTT..#', '##########'],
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
    if (cell === 'S') positions.set(cell, { x, y });
    if (Object.hasOwn(level.shelves, cell)) positions.set(cell, { x, y, angle: level.shelfAngles?.[cell] ?? 0 });
  }));
  const queued = chapters.slice(index).flatMap(chapter => Object.values(chapter.shelves));
  return { ...level, positions, table, queued };
});

export const keywordRoute = {
  map: ['#######', '#.....#', '#..K..#', '#S....#', '#######'],
  positions: new Map([['S', { x: 1, y: 3 }]]),
  goal: { x: 3, y: 2 },
  shelves: {}, books: [], table: [], queued: [],
};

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
  const code = level.shelves[target];
  return { settled: target, text: code + '類の本を' + bookCounts[code] + '冊、まとめてたなに下ろしたよ！' };
}
