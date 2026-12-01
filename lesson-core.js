(() => {
  'use strict';
  const titles = [
    '雨の日の冒険',
    '月あかりの地図',
    '森の郵便屋さん',
    '雲の上の教室',
    '海辺のひみつ',
    '風と旅するノート',
    '小さな発明家',
    '虹のむこうの町',
  ];
  // Position on shelf 3, followed by the shelf where the book is currently sitting.
  const misplaced = [
    [3, 1],
    [19, 1],
    [54, 1],
    [8, 2],
    [77, 2],
    [14, 28],
    [26, 30],
    [35, 38],
    [48, 46],
    [63, 58],
    [82, 72],
    [91, 83],
    [96, 94],
  ];
  const homeShelf = 3;
  const booksPerShelf = 100;
  const classes = [
    { name: '百科事典など', titles: ['こども百科事典', '図書館のひみつ', 'ものしり事典'] },
    { name: '考え方・心', titles: ['心ってなんだろう', '考えるって何だろう', '生き方のヒント'] },
    { name: '歴史・地理', titles: ['昔のくらし', '日本の歴史', '世界の地図'] },
    {
      name: '社会のしくみ',
      titles: [
        '町のしくみ', '選挙のしくみ', 'お金のしくみ', '学校のきまり', '世界のくらし',
        '仕事の図鑑', 'みんなの法律', '市役所の仕事', '税金のひみつ', 'お店のしくみ',
        '世界の学校', '子どもの権利', 'みんなの福祉', '国会の一日', '裁判って何だろう',
        '国の仕事', '市長の一日', '議会のしくみ', '投票って何だろう', '世界と日本',
        '平和をつくる', '国連の仕事', '世界の助け合い', 'くらしと憲法', 'ルールのひみつ',
        '働く人の一日', '銀行のしくみ', '貯金のひみつ', 'ものの値段', 'おこづかい帳',
        '商店街の一日', '買い物のルール', '世界のお金', 'はじめての経済', '会社のしくみ',
        '家庭のしごと', '世界の結婚式', 'お正月のならわし', '世界のお祭り', '給食のじかん',
        '学校ができるまで', '世界の遊び', '町内会の仕事', '地域をつなぐ人', '手話でつながる',
        '車いすと町', 'みんなの校則', 'くらしの相談室', 'ボランティア入門', '子ども会の一日',
        '消防署の一日', '交番のしごと', '通学路の安全', '地震にそなえる町', '避難所の一日',
        'ごみと町のルール', '水道を守る人', 'くらしを運ぶバス', '新聞が届くまで', 'だれもが住める町',
      ],
    },
    { name: '自然・科学', titles: ['星空の図鑑', '植物のひみつ', '数のふしぎ'] },
    { name: '技術・ものづくり', titles: ['橋はどう作る', 'ロボット工作', '電気のしくみ'] },
    { name: '産業・仕事', titles: ['お米ができるまで', '魚をとる仕事', '電車と運輸'] },
    { name: '芸術・スポーツ', titles: ['絵をかこう', '楽器の図鑑', 'サッカー入門'] },
    { name: 'ことば', titles: ['ことわざ事典', '漢字のひみつ', 'はじめての英語'] },
    { name: '文学・物語', titles: ['雨の日の冒険', '森の郵便屋さん', '虹のむこうの町'] },
  ];
  const readingShelves = [1, 2, 3, 9];
  const classOfShelf = (shelf) => shelf % classes.length;
  const classLabel = (code) => code + '類';
  const shelfLabel = (shelf) => classLabel(classOfShelf(shelf));
  const shelfName = (shelf) => shelfLabel(shelf) + 'のたな' +
    (shelf === homeShelf ? '（読書会）' : ' ' + String.fromCharCode(65 + Math.floor((shelf - 1) / 10)));
  // Retain the first discoveries and spread the other books across the library's ten aisles.
  const classifiedRoutes = misplaced.map(([place, shelf]) => [place, shelf === 83 ? 85 : shelf]);
  const distantShelves = [
    15, 18, 21,
    22, 28, 30, 31,
    35, 38, 39,
    45, 46, 49,
    54, 57, 58,
    62, 65, 69,
    72, 76, 79,
    82, 85, 89,
    94, 97, 100,
  ];
  const seededShelves = new Set(classifiedRoutes.map(([, shelf]) => shelf));
  const remainingSources = distantShelves.filter((shelf) => !seededShelves.has(shelf)).concat(distantShelves);
  const emptyPlaces = new Set(classifiedRoutes.map(([place]) => place));
  const booksPerRow = 25;
  const gapsPerRow = 15;
  for (let row = 0; row < booksPerShelf / booksPerRow; row++) {
    const first = row * booksPerRow + 1;
    const places = Array.from({ length: booksPerRow }, (_, i) => first + i);
    const additional = gapsPerRow - places.filter((place) => emptyPlaces.has(place)).length;
    // Consecutive gaps make the empty space apparent from across the library.
    const candidates = places.slice(5).concat(places.slice(0, 5));
    for (const place of candidates.filter((candidate) => !emptyPlaces.has(candidate)).slice(0, additional)) {
      const sourceShelf = remainingSources[classifiedRoutes.length - misplaced.length];
      classifiedRoutes.push([place, sourceShelf]);
      emptyPlaces.add(place);
    }
  }
  const lessons = [
    { key: 'scan', line: 'どのたなを見る？ scan(1) で、まず1番のたなをえらぼう。' },
    {
      key: 'for',
      line: 'for（フォー）は「くり返す」。本を1冊取り出すたびに、{ } の中を行うよ。',
      example: '1冊目 → 2冊目 → … → 最後の1冊',
    },
    {
      key: 'if',
      line: 'if（イフ）は「もし〜なら」。本とたなの番号がちがうときだけ、{ } の中に進むよ。',
      example: '1番のたななら…\nラベル1はそのまま。ラベル3はまいご！',
    },
    { key: 'mark', line: 'mark は「印をつける」。if の中に書くから、まいごの本だけに印がつくよ。' },
    { key: 'range', line: 'scan の数字を2に変えてみよう。同じ for と if で、今度は1番と2番のたなを調べるよ。' },
    { key: 'sendhome', line: 'sendhome は「元のたなへ戻す」。これも if の中だから、まいごの本だけが帰るよ！' },
  ];
  function makeLibrary({ classified = false } = {}) {
    const places = ['森', '海', '空', '月', '虹', '風', '雲', '花', '雨', '光'];
    const things = ['冒険', '手紙', '地図', '旅', '物語', '日記', '教室', '約束', '散歩', '発明'];
    const records = Array.from({ length: booksPerShelf * 100 }, (_, index) => {
      const home = Math.floor(index / booksPerShelf) + 1;
      const category = classOfShelf(home);
      const subject = classes[category].titles;
      return {
        id: index + 1,
        home,
        shelf: home,
        title: classified
          ? subject[(index + home - 1) % subject.length] + ' 第' + (index + 1) + '巻'
          : places[(home - 1) % 10] + 'の' + things[Math.floor(index / 10) % 10] + ' 第' + (index + 1) + '巻',
      };
    });
    (classified ? classifiedRoutes : misplaced).forEach(([position, shelf], index) => {
      const book = records[(homeShelf - 1) * booksPerShelf + position - 1];
      book.shelf = shelf;
      if (classified) book.title = classes[classOfShelf(homeShelf)].titles[index];
    });
    return records;
  }

  function validScope(value) {
    return /^[1-9]\d{0,2}$/.test(value) && Number(value) <= 100;
  }

  // The worker instruments the iterator and game commands. The lesson itself is
  // the currently enabled part of the on-screen program, including the learner's input.
  function runLesson(records, program) {
    const result = { limit: 0, available: 0, checked: 0, found: [], marked: [], sent: [] };
    function scan(limit) {
      result.limit = limit;
      const selected = records.filter((book) => book.shelf <= limit);
      result.available = selected.length;
      return (function* () {
        for (const book of selected) {
          result.checked++;
          yield book;
        }
      })();
    }
    function isLost(book) {
      if ((book.labelClass ?? book.home) === (book.shelfClass ?? book.shelf)) return false;
      result.found.push(book.id);
      return true;
    }
    program(
      scan,
      isLost,
      (book) => result.marked.push(book.id),
      (book) => result.sent.push(book.id),
    );
    self.postMessage(result);
  }

  function makeWorker(visibleCode, step, command) {
    const listing = visibleCode.cloneNode(true);
    listing.querySelector('input').replaceWith(command);
    const source = [...listing.children]
      .filter((row) => Number(row.dataset.step) <= step)
      .map((row) => row.textContent)
      .join('\n');
    const script =
      'self.onmessage = event => (' +
      runLesson.toString() +
      ')(event.data, (scan, まいご, mark, sendhome) => {\n' +
      source +
      '\n});';
    const url = URL.createObjectURL(new Blob([script], { type: 'text/javascript' }));
    try {
      return new Worker(url);
    } finally {
      URL.revokeObjectURL(url);
    }
  }
  globalThis.LibraryQuestLesson = Object.freeze({
    titles,
    homeShelf,
    booksPerShelf,
    classes,
    readingShelves,
    classOfShelf,
    classLabel,
    shelfLabel,
    shelfName,
    classifiedRoutes,
    lessons,
    makeLibrary,
    validScope,
    makeWorker,
  });
})();
