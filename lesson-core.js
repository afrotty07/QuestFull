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
  function makeLibrary() {
    const places = ['森', '海', '空', '月', '虹', '風', '雲', '花', '雨', '光'];
    const things = ['冒険', '手紙', '地図', '旅', '物語', '日記', '教室', '約束', '散歩', '発明'];
    const records = Array.from({ length: 10000 }, (_, index) => {
      const home = Math.floor(index / 100) + 1;
      return {
        id: index + 1,
        home,
        shelf: home,
        title:
          places[(home - 1) % 10] + 'の' + things[Math.floor(index / 10) % 10] + ' 第' + (index + 1) + '巻',
      };
    });
    for (const [position, shelf] of misplaced) records[(homeShelf - 1) * 100 + position - 1].shelf = shelf;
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
      if (book.home === book.shelf) return false;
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
    lessons,
    makeLibrary,
    validScope,
    makeWorker,
  });
})();
