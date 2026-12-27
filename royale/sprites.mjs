// Original pixel art for Pixel Royale. Every sprite is a grid of palette keys.
export const FW = 24, FH = 24; // character frame size; feet are at (12, 23)

export const grid = (w, h) => Array.from({ length: h }, () => Array(w).fill('.'));
export function put(g, x, y, rows) {
  rows.forEach((r, j) => [...r].forEach((c, i) => {
    if (c !== '.' && g[y + j]?.[x + i] !== undefined) g[y + j][x + i] = c;
  }));
  return g;
}
export function outline(g, c = 'K') {
  const src = g.map(r => [...r]);
  src.forEach((r, y) => r.forEach((v, x) => {
    if (v !== '.') return;
    if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => { const n = src[y + b]?.[x + a]; return n && n !== '.'; })) g[y][x] = c;
  }));
  return g;
}

// Characters face right, in a 10x16 box.
const HEADS = {
  hoodie: ['..HHHHH...', '.HHHHHHH..', '.HHHHHHHH.', 'HHhSSSSSH.', 'WWSSESES..', 'WWSSSSSS..', 'HWWWWSSS..', '.HHHHHH...'],
  cap:    ['..........', '..HHHHH...', '.HHHHHHH..', '.HHHHHHHHH', '..SSESES..', '..SSSSSS..', '..SSSSSS..', '...SSSS...'],
  mohawk: ['...HHHH...', '..HHHHH...', '..HHSSSS..', '.HSSSSSS..', '.HSSESES..', '..SSSSSS..', '..SSSSSS..', '...SSSS...'],
  astro:  ['..WWWWWW..', '.WWWWWWWW.', '.WWHHHHHH.', '.WHHHWHHH.', '.WHHWHHHH.', '.WHHHHHHH.', '.WWWWWWWW.', '..WWWWWW..'],
  robot:  ['....R.....', '....W.....', '.WWWWWWWW.', '.WHHHHHHW.', '.WHHRHRHW.', '.WHHHHHHW.', '.WWWWWWWW.', '...WWWW...'],
  cat:    ['.H.....H..', '.HH...HH..', '.HHHHHHHH.', '.HHSSSSSH.', '.HSSESES..', '.HSSSSSS..', '.HHSSSSH..', '..HHHHH...'],
  pot:    ['..WWWWWW..', '..WWWWWW..', '.WWWWWWWWW', '..HHSSSS..', '..HSESES..', '..HSSSSS..', '..SSSSSS..', '...SSSS...'],
  wizard: ['....HH....', '...HHHH...', '..HHYHHH..', '.HHHHHHHH.', '..SSESES..', '..SSSSSS..', '..WWWWWW..', '...WWWW...'],
};
const LEGS = {
  stand: ['..PPPPPP..', '..PP..PP..', '..FF..FFF.'],
  run1:  ['..PPPPPP..', '.PP....PP.', '.F......FF'],
  run2:  ['..PPPPPP..', '...PPPP...', '...FFFF...'],
  kick:  ['..PPPPPP..', '..PP...PPF', '..FF......'],
  kickL: ['..PPPPPP..', 'FPP...PP..', '......FF..'],
};
const BODY = ['..BBBBBB..', '..BBBBBB..', '..BBBBBB..', '..bbbbbb..'];

export const CAST = [
  { id: 'me', name: 'TECHSNAZZY', head: 'hoodie', H: '#00ff41', h: '#00a82d', S: '#e0a878', B: '#00ff41', b: '#00b834', P: '#38445a', F: '#f0f6fc', W: '#59636e' },
  { id: 'p1', name: 'REBOOT',  head: 'cap',    H: '#f0523d', S: '#8d5a3c', B: '#f5c542', b: '#c4922a', P: '#3b5b92', F: '#f0f6fc' },
  { id: 'p2', name: 'GLITCH',  head: 'mohawk', H: '#ff5fa2', S: '#f2c79c', B: '#39424e', b: '#20262e', P: '#8a5a3a', F: '#ff5fa2' },
  { id: 'p3', name: 'ORBIT',   head: 'astro',  H: '#3aa0ff', S: '#e8ecf0', B: '#e8ecf0', b: '#aab4be', P: '#c8d0d8', F: '#f58f29' },
  { id: 'p4', name: 'BEEPBOT', head: 'robot',  H: '#1c2733', S: '#9aa7b3', B: '#8494a3', b: '#5f6e7c', P: '#6b7a88', F: '#48545f' },
  { id: 'p5', name: 'MEWTEX',  head: 'cat',    H: '#f58f29', S: '#f2c79c', B: '#f58f29', b: '#c46a14', P: '#7a4a2a', F: '#ffe2b8' },
  { id: 'p6', name: 'STOCKPOT', head: 'pot',   H: '#5a3820', S: '#c98d62', B: '#d94f4f', b: '#a13232', P: '#f0f0e8', F: '#5a3820' },
  { id: 'p7', name: 'SUDO',    head: 'wizard', H: '#2f6bff', S: '#e0a878', B: '#2f6bff', b: '#1e47b0', P: '#1e47b0', F: '#f5c542' },
];
export const BASE = { K: '#0b0f14', W: '#b8c4cf', E: '#10151b', T: '#9a6336', t: '#6e4322', M: '#dfe7ee', G: '#4a5560', Y: '#ffd84a', R: '#ff4a4a', O: '#ff9d2e', C: '#fff4d6', c: '#d9c79a', V: '#e8593a', v: '#a93620', X: '#ffffff', '@': '#e0a878', N: '#2b3440', n: '#3e4a58', L: '#7fe3ff', w: '#c98a50' };

export const F = { idle: 0, bob: 1, run1: 2, run2: 3, up: 4, down: 5, aim: 6, fire: 7, hang: 8, d1: 9, d2: 10, d3: 11, d4: 12, hurt: 13 };
const POSES = [
  { legs: 'stand', arm: 'idle' }, { legs: 'stand', arm: 'idle', bob: 1 },
  { legs: 'run1', arm: 'swing' }, { legs: 'run2', arm: 'idle' },
  { legs: 'stand', arm: 'up' }, { legs: 'stand', arm: 'down', bob: 1 },
  { legs: 'stand', arm: 'aim' }, { legs: 'stand', arm: 'fire' },
  { legs: 'run2', arm: 'hang' },
  { legs: 'kick', arm: 'danceR' }, { legs: 'stand', arm: 'hang', bob: 1 },
  { legs: 'kickL', arm: 'danceL' }, { legs: 'stand', arm: 'hips', bob: 1 },
  { legs: 'run1', arm: 'hang', flash: 1 },
];
export function charFrame(ch, pose) {
  const g = grid(FW, FH), ox = 7, oy = 7, b = pose.bob || 0;
  put(g, ox, oy + 13, LEGS[pose.legs]);
  put(g, ox, oy + 9 + b, BODY.slice(0, 4));
  put(g, ox, oy + 1 + b, HEADS[ch.head]);
  const at = (x, y, rows) => put(g, ox + x, oy + y + b, rows);
  const A = pose.arm;
  if (A === 'idle') at(4, 9, ['bb', 'bb', 'SS']);
  if (A === 'swing') at(5, 9, ['bb.', '.bb', '..S']);
  if (A === 'hang') { at(0, 5, ['S', 'b', 'b', 'b', 'bb']); at(8, 5, ['.S', '.b', '.b', '.b', 'bb']); }
  if (A === 'danceR') { at(8, 5, ['..S', '..b', '.bb', 'bb.']); at(-1, 9, ['.bb', 'Sb.']); }
  if (A === 'danceL') { at(-1, 5, ['S..', 'b..', 'bb.', '.bb']); at(8, 9, ['bb.', '.bS']); }
  if (A === 'hips') { at(0, 9, ['.b', 'b.', 'bS']); at(8, 9, ['b.', '.b', 'Sb']); }
  if (A === 'up') { at(7, 6, ['..S', '.bb', 'bb.', 'b..']); at(8, 0, ['.MMM', '.MMM', '.TM.', '.T..', '.T..', '.T..']); }
  if (A === 'down') { at(5, 9, ['bbb.', '.bbS']); at(9, 9, ['..MM', 'TTMM', '..MM', '...M']); }
  if (A === 'aim') { at(5, 9, ['bbb.', '.bbS']); at(8, 8, ['.GGGGG', 'GGGG..', 'G.....']); }
  if (A === 'fire') { at(4, 9, ['bbb.', '.bbS']); at(7, 8, ['.GGGGG.O', 'GGGG..OY', 'G......O']); }
  outline(g);
  if (pose.flash) g.forEach(r => r.forEach((v, i) => { if (v !== '.' && v !== 'K') r[i] = (i % 2) ? 'X' : v; }));
  return g;
}
export const charFrames = ch => POSES.map(p => charFrame(ch, p));

// ---------- blimp: 84x44, two propeller frames ----------
export function blimp(frame) {
  const g = grid(88, 46), cx = 46, cy = 15, rx = 37, ry = 13;
  put(g, 2, 3, ['VVVVVV......', 'VVVVVVVV....', 'vVVVVVVVVV..', 'vvVVVVVVVVVV', '.vvvVVVVVVVV']);
  put(g, 2, 22, ['.vvvVVVVVVVV', 'vvVVVVVVVVVV', 'vVVVVVVVVV..', 'vvvvvvvv....', 'vvvvvv......']);
  for (let y = 0; y < 46; y++) for (let x = 0; x < 88; x++) {
    const d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;
    if (d > 1) continue;
    const band = Math.abs(y - cy) <= 5;
    let c = band ? 'C' : 'V';
    if (y > cy + 5) c = 'v';
    if (band && y > cy + 3) c = 'c';
    if (y < cy - 8 && x > cx - 16 && x < cx + 14 && (x + y) % 2 === 0) c = 'O';
    if ((x - cx + 60) % 18 === 0 && !band) c = 'v';
    g[y][x] = c;
  }
  // terminal prompt emblem: >_
  put(g, 36, 11, ['NN.......', '.NN......', '..NN.....', '...NN....', '..NN.....', '.NN......', 'NN...NNNN', '.....NNNN']);
  put(g, 80, 13, ['YY.', 'YYY', 'YYY', 'YYY', 'YY.']);
  // gondola, windows, two little cannons
  put(g, 36, 27, ['.G....G....G....G.', '.G....G....G....G.']);
  put(g, 32, 29, ['TTTTTTTTTTTTTTTTTTTTTTTTTT', 'TLLLTLLLTLLLTLLLTLLLTLLLTT', 'TLLLTLLLTLLLTLLLTLLLTLLLTT', 'TTTTTTTTTTTTTTTTTTTTTTTTTT', 'tttttttttttttttttttttttttt', '.tttttttttttttttttttttttt.', '...tttttttttttttttttttt...']);
  put(g, 58, 31, ['GGGGGG', 'GGGGGM', 'GGGGGG']);
  put(g, 26, 31, ['..GG..', 'GGGGGG', '..GG..']);
  put(g, 24, 28, frame ? ['.W', '.W', '.W', '.W', 'W.', 'W.', 'W.', 'W.', '..'] : ['..', '..', '..', 'WW', 'WW', 'WW', '..', '..', '..']);
  return outline(g);
}

export const chute = outline(put(grid(26, 24), 2, 1, [
  '.......AAAAAAAA.......', '....AAABBBAABBBAAA....', '..AAAABBBBAABBBBAAAA..', '.AAAABBBBBAABBBBBAAAA.',
  'AAAAABBBBBAABBBBBAAAAA', 'AAAAABBBBBAABBBBBAAAAA', 'A...A....A..A....A...A',
]));
export const chuteLines = put(grid(26, 24), 3, 8, ['G..................G', '.G................G.', '..G..............G..', '...G............G...', '....G..........G....', '.....G........G.....', '......G......G......']);

export const ART = {
  wallSide: outline(put(grid(9, 20), 1, 1, Array.from({ length: 18 }, (_, i) => i % 6 === 5 ? 'ttttttt' : i % 6 === 0 ? 'wwwwwww' : i % 6 === 2 ? 'TTtTTTT' : 'TTTTTTT'))),
  wallCrack: outline(put(grid(9, 20), 1, 1, Array.from({ length: 18 }, (_, i) => ['wwwKwww', 'TTKTTTT', 'TTKKTTT', 'TTTTKTT', 'TTTKTTT', 'ttKtttt'][i % 6]))),
  wallLow: outline(put(grid(24, 9), 1, 1, ['wwwwwwwwwwwwwwwwwwwwww', 'TTTTTTtTTTTTTTtTTTTTTT', 'TTTTTTtTTTTTTTtTTTTTTT', 'tttttttttttttttttttttt', 'wwwwwwwwwwwwwwwwwwwwww', 'TTTtTTTTTTTtTTTTTTtTTT', 'tttttttttttttttttttttt'])),
  crown: outline(put(grid(11, 7), 1, 1, ['Y...Y...Y', 'YY.YYY.YY', 'YYYYYYYYY', 'YRYYLYYRY', 'OOOOOOOOO'])),
  log: outline(put(grid(11, 7), 1, 1, ['.TTTTTTT.', 'TwwTTTTTT', 'wTTwTTtTT', 'TwwTTTTTt', '.ttttttt.'])),
  person: outline(put(grid(9, 8), 1, 1, ['.*****.', '*******', '**@@@@.', '*@K@K@.', '*@@@@@.', '.****..'])),
  head: outline(put(grid(9, 8), 1, 1, ['.MMMMM.', 'MMMMMMM', 'MKKMKKM', 'MMMMMMM', '.MMMMM.', '.M.M.M.'])),
  marker: outline(put(grid(9, 6), 1, 1, ['*******', '.*****.', '..***..', '...*...'])),
  shot: outline(put(grid(8, 4), 1, 1, ['OOYYYX', 'OOYYYX'])),
  shotMe: outline(put(grid(8, 4), 1, 1, ['***XXX', '***XXX'])),
  chips: put(grid(13, 11), 0, 0, ['.....w.....T.', '.T...........', '......T..w...', '...w.........', '.........TT..', '.TT..........', '.....w.......', '..........w..', '..T..........', '.......T.....', '.w.........T.']),
  chips2: put(grid(13, 11), 0, 0, ['T...........w', '.............', '..w......T...', '.............', 'T...........T', '.............', '.............', '.w.........w.', '.............', '....T....T...', 'w...........T']),
  poof1: put(grid(20, 20), 4, 4, ['...XXXXX....', '.XXXXXXXXX..', 'XXXXLLLXXXX.', 'XXLLLLLLLXX.', 'XXLLLLLLLXXX', 'XXLLLLLLXXXX', '.XXXLLLXXXX.', '.XXXXXXXXX..', '...XXXXX....']),
  poof2: put(grid(20, 20), 0, 0, ['XX......LL......XX..', 'XX......LL......XX..', '....................', '....LL........LL....', '....LL........LL....', '....................', '....................', 'XX...............XX.', 'XX...............XX.', '....................', '....................', '....LL.......LL.....', '....LL.......LL.....', '....................', '........XX..........', 'LL......XX......LL..', 'LL..............LL..']),
  loot: outline(put(grid(11, 9), 1, 2, ['.TTTTTTT.', 'TwwwwwwwT', 'TTTTYTTTT', 'TTTTYTTTT', 'ttttttttt'])),
  dust: put(grid(16, 5), 0, 0, ['...X........X...', '.XXX.X....X.XXX.', 'XXXXXX....XXXXXX', '.XXXX......XXXX.']),
  bolt: put(grid(9, 22), 0, 0, ['.....XX..', '....XX...', '....XX...', '...XX....', '...XX....', '..XXXXX..', '.....XX..', '....XX...', '....XX...', '...XX....', '...XX....', '..XXXXXX.', '.....XX..', '....XX...', '...XX....', '...XX....', '..XX.....', '..XX.....', '.XX......', '.X.......', 'X........']),
};

// ---------- 3x5 pixel font ----------
const FONT = Object.fromEntries(`A:010101111101101 B:110101110101110 C:011100100100011 D:110101101101110 E:111100110100111 F:111100110100100 G:011100101101011 H:101101111101101 I:111010010010111 J:001001001101010 K:101101110101101 L:100100100100111 M:101111111101101 N:110101101101101 O:010101101101010 P:110101110100100 Q:010101101111011 R:110101110101101 S:011100010001110 T:111010010010010 U:101101101101111 V:101101101101010 W:101101111111101 X:101101010101101 Y:101101010010010 Z:111001010100111 0:111101101101111 1:010110010010111 2:110001010100111 3:110001010001110 4:101101111001001 5:111100110001110 6:011100111101111 7:111001010010010 8:111101111101111 9:111101111001110 !:010010010000010 #:101111101111101 +:000010111010000 -:000000111000000 /:001001010100100 .:000000000000010 ::000010000010000 >:100010001010100`.split(' ').map(s => [s[0], s.slice(2)]));
export function text(str, c = '#', scale = 1, shadow) {
  const w = str.length * 4 * scale, g = grid(w + 1, 5 * scale + 1);
  const draw = (ox, oy, col) => [...str].forEach((ch, i) => {
    const f = FONT[ch]; if (!f) return;
    for (let k = 0; k < 15; k++) if (f[k] === '1') for (let a = 0; a < scale; a++) for (let b = 0; b < scale; b++)
      g[oy + (k / 3 | 0) * scale + a][ox + i * 4 * scale + (k % 3) * scale + b] = col;
  });
  if (shadow) draw(1, 1, shadow);
  draw(0, 0, c);
  return g;
}
export const textW = (s, scale = 1) => (s.length * 4 - 1) * scale;

// ---------- 5x7 banner font ----------
const BIG = {
  W: ['#...#', '#...#', '#...#', '#.#.#', '#.#.#', '##.##', '#...#'], I: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '#####'],
  N: ['#...#', '##..#', '#.#.#', '#..##', '#...#', '#...#', '#...#'], E: ['#####', '#....', '#....', '####.', '#....', '#....', '#####'],
  R: ['####.', '#...#', '#...#', '####.', '#.#..', '#..#.', '#...#'], '!': ['..#..', '..#..', '..#..', '..#..', '..#..', '.....', '..#..'],
  L: ['#....', '#....', '#....', '#....', '#....', '#....', '#####'], M: ['#...#', '##.##', '#.#.#', '#.#.#', '#...#', '#...#', '#...#'],
  A: ['.###.', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'], T: ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '..#..'],
  D: ['####.', '#...#', '#...#', '#...#', '#...#', '#...#', '####.'],
};
export function banner(str, k = 3) { // outlined block letters
  const g = grid(str.length * 6 * k + 3, 7 * k + 4);
  [...str].forEach((ch, i) => BIG[ch].forEach((r, y) => [...r].forEach((v, x) => {
    if (v === '#') for (let a = 0; a < k; a++) for (let b = 0; b < k; b++) g[1 + y * k + a][1 + (i * 6 + x) * k + b] = y > 3 ? '=' : '#';
  })));
  const o = outline(g, 'K');
  for (let y = o.length - 1; y > 0; y--) for (let x = 0; x < o[0].length; x++) if (o[y][x] === '.' && o[y - 1][x] === 'K') o[y][x] = 'k';
  o.forEach(r => r.forEach((v, i) => { if (v === 'k') r[i] = 'K'; }));
  return o;
}
