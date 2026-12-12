/* Story 2: AFTER SCHOOL '04: SOMEBODY WROTE BACK. Same legend and rules as js/missions.js, plus
   m n hall monitors (see js/logic.js). Spring 2004, a school library network. Story, names and levels are original.
   Every mission is proved winnable by tests/missions2.test.cjs. */
(function (root) {
  'use strict';

  // The one screen of story before Story 2's first mission (skippable).
  const opening = [
    'APR 2004. 3:05 PM.',
    'The old floppy wakes up inside the last computer in a school library.',
    '30 machines, one network, one last school day.',
    'At the final bell, every student folder is wiped.',
    'Someone has been leaving messages. Carry them home.'
  ];

  const acts = [
    { from: 0, title: 'ACT I: THE LIBRARY', line: 'Quiet rows, dusty screens, and somebody typing after class.' }
  ];

  const missions = [
    { title: 'Overdue Books', intro: 'A new network, a new board. Collect every book spark, then reach the floppy in its card reader. Nothing moves until you move.',
      outro: 'A message: "hi. is anyone in there?"',
      map: ['###########',
            '#P...#...o#',
            '#.##.#.##.#',
            '#.o#...#..#',
            '#..#.#.#.##',
            '#.##.#o...#',
            '#....#..#E#',
            '###########'] },
    { title: 'Quiet Please', intro: 'The Hall Monitor (m) walks its route. If you stand in a straight line within 3 squares of it, with nothing between, it steps toward you. Walls and your own body block its view.',
      outro: 'A message: "the label says SUMMER. me too."',
      map: ['#############',
            '#P....#....o#',
            '#.###.#.###.#',
            '#.....m.....#',
            '#.###.#.###.#',
            '#o..#.#.#..o#',
            '###.#...#.###',
            '#.....#....E#',
            '#############'] },
    { title: 'The Card Catalogue', intro: 'The card catalogue is locked. Find the library key (K) before you touch the drawer (D). Two monitors share the hall.',
      outro: 'A message: "i sit here after school because the bus is late"',
      map: ['#############',
            '#P..#..K#..o#',
            '#.#.#.#.#.#.#',
            '#.#...m...#.#',
            '#.###.#.###.#',
            '#o..#...#..o#',
            '#.#.##D##.#.#',
            '#.n.......#E#',
            '#############'] }
  ];

  const ending = ['The last bell has not rung yet.', 'More of Story 2 is on its way.'];

  function actOf(i) {
    let a = acts[0];
    for (const x of acts) if (i >= x.from) a = x;
    return a;
  }

  // The 2004 colours: beige library desk, dusty green screen, amber text.
  const palettes = [
    { bg: '#1b1810', floor: '#262116', grid: '#332c1d', wall: '#8f9c6a', wallTop: '#c9d49a', wallDark: '#4d5536', glow: '#ffc35a', text: '#ffe9bf' }
  ];

  // The shortest winning route per mission, found by Logic.solve and checked by tests/missions2.test.cjs.
  const par = [33, 32, 74];

  const api = { missions: missions, ending: ending, opening: opening, acts: acts, actOf: actOf, par: par, palettes: palettes,
    title: "AFTER SCHOOL '04", subtitle: 'SOMEBODY WROTE BACK', date: 'APR 2004' };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Missions2 = api;
})(typeof self !== 'undefined' ? self : this);
