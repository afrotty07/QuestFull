export const directions = [[1, 0], [0, 1], [-1, 0], [0, -1]];
export const category = {
  0: '事典', 1: '考え方・心', 2: '歴史・地理', 3: '社会科学', 4: '自然・科学',
  5: '技術', 6: '産業', 7: '芸術・スポーツ', 8: 'ことば', 9: '文学・物語',
};

export const levels = [
  {
    name: 'はじめての見回り',
    intro: 'わたしが作ったフクロウ型ロボットに、道を教えてね。2つのたなを調べて、本を戻そう。',
    hint: '出発したら右へ2マスで「歴史・地理」。そこから右へ1マス進み、左を向いて1マス進むと「社会科学」だよ。',
    map: ['#####', '##.B#', 'S.A.#', '#####'],
    shelves: { A: 2, B: 3 },
    books: [{ title: '町のおまつり', from: 'A', home: 'B' }],
  },
  {
    name: 'ふたつの通り道',
    intro: 'ここは道がぐるっとつながっているよ。5つのたなを、どんな順番で見回る？',
    hint: '行き止まりでは、左を2回押すと反対を向けるよ。何マスか続けて進むときは「くり返す」も便利。',
    map: ['##A...B', '##.##.#', 'S..C..D', '##.#.##', '##E..##'],
    shelves: { A: 8, B: 4, C: 3, D: 7, E: 6 },
    books: [
      { title: '町の安全', from: 'A', home: 'C' },
      { title: '星空の図鑑', from: 'D', home: 'B' },
      { title: 'ことわざ事典', from: 'E', home: 'A' },
    ],
  },
  {
    name: '図書館まるごと探検',
    intro: '8つのたなに5冊のまいご。行く順番はきみしだい。ぜんぶ調べて本を届けよう！',
    hint: '部屋の外側を1周すると5つのたなに寄れるよ。まんなかを通る道も使えそう。先に本を集めて、あとでまとめて届けてもいいよ。',
    map: ['..A...B..', '.###.###.', 'C...D...E', '.#.#.#.#.', '..F...G..', '.###.###.', 'S...H....'],
    shelves: { A: 9, B: 8, C: 2, D: 0, E: 7, F: 4, G: 5, H: 3 },
    books: [
      { title: 'みんなの法律', from: 'A', home: 'H' },
      { title: '植物のひみつ', from: 'H', home: 'F' },
      { title: 'ロボット工作', from: 'C', home: 'G' },
      { title: '雨の日の冒険', from: 'E', home: 'A' },
      { title: 'ことわざ事典', from: 'D', home: 'B' },
    ],
  },
].map(level => {
  const positions = new Map();
  level.map.forEach((row, y) => [...row].forEach((cell, x) => {
    if (cell !== '.' && cell !== '#') positions.set(cell, { x, y });
  }));
  return { ...level, positions };
});

export function newExploration(level) {
  return {
    ...level.positions.get('S'),
    facing: 0,
    checked: new Set(),
    carried: new Set(),
    returned: new Set(),
  };
}

export function cellAt(level, x, y) {
  return level.map[y]?.[x] ?? '#';
}

export function checkCondition(level, state, condition) {
  const here = cellAt(level, state.x, state.y);
  if (condition === 'shelf') return Object.hasOwn(level.shelves, here);
  if (condition === 'return') return [...state.carried].some(id => level.books[id].home === here);
  const [dx, dy] = directions[state.facing];
  return cellAt(level, state.x + dx, state.y + dy) !== '#';
}

export function perform(level, state, command) {
  const here = cellAt(level, state.x, state.y);
  if (command === 'forward') {
    if (!checkCondition(level, state, 'ahead')) return { error: '前は通れないよ。曲がるブロックを足してみよう。' };
    const [dx, dy] = directions[state.facing];
    state.x += dx;
    state.y += dy;
    return {};
  }
  if (command === 'left' || command === 'right') {
    state.facing = (state.facing + (command === 'right' ? 1 : 3)) % directions.length;
    return {};
  }
  if (!Object.hasOwn(level.shelves, here)) return { error: 'たなの色つきマスに立ってから、このブロックを使おう。' };
  if (command === 'inspect') {
    state.checked.add(here);
    const found = [];
    level.books.forEach((book, id) => {
      if (book.from !== here || state.carried.has(id) || state.returned.has(id)) return;
      state.carried.add(id);
      found.push(book.title);
    });
    return { effect: found.length ? 'collect' : 'inspect', text: found.length ? found.map(title => '『' + title + '』').join('、') + 'を見つけてあずかったよ！' : 'このたなを調べたよ。まいごの本はないね。' };
  }
  const delivered = [...state.carried].filter(id => level.books[id].home === here);
  if (!delivered.length) return { error: state.carried.size
    ? 'ここに戻せる本はないよ。「あずかっている本」の行き先を見てね。'
    : 'まだ本をあずかっていないよ。先に、まいごの本があるたなを調べよう。' };
  for (const id of delivered) {
    state.carried.delete(id);
    state.returned.add(id);
  }
  return { effect: 'return', text: delivered.map(id => '『' + level.books[id].title + '』').join('、') + 'が元のたなに戻ったよ！' };
}
