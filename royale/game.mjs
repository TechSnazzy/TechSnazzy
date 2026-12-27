// Plays out the matches tick by tick and records where everything is.
import { CAST, BASE, F, FW, FH, ART, blimp, chute, chuteLines, charFrames, text, textW, grid, put, banner } from './sprites.mjs';
import { Stage, paths } from './svg.mjs';

export const W = 420, H = 156, GAME = 360; // 360 ticks at 12 fps = 30 s
const T = { count: 8, go: 44, fly: 90, flyEnd: 150, chopEnd: 205, build: 207, fight: 220, result: 312, wipe: 350 };
const KILLS = [230, 241, 252, 266, 277, 290, 308];
const ME = 0;

// colour token -> [light, dark]
export const THEME = {
  sky1: ['#8fd0ff', '#0b1026'], sky2: ['#b4e0ff', '#131a3a'], sky3: ['#d9f0ff', '#1d2650'],
  cloud: ['#ffffff', '#2a3566'], star: ['transparent', '#c9d6ff'], sun: ['#ffd84a', '#e8ecf5'], sunb: ['#ffb52e', '#b9c2d9'],
  board: ['#ffffff', '#0d1117'], edge: ['#d0d7de', '#30363d'], ink: ['#1f2328', '#e6edf3'], dim: ['#59636e', '#8b949e'],
  g0: ['#ebedf0', '#1b222b'], g1: ['#9be9a8', '#0e5a30'], g2: ['#40c463', '#118041'], g3: ['#30a14e', '#26a641'], g4: ['#216e39', '#39d353'],
  s1: ['#62b873', '#083a1e'], s2: ['#27924a', '#0a5229'], s3: ['#1e7236', '#17702b'], s4: ['#12451f', '#229a3a'],
  dirt: ['#a87448', '#5b3d28'], dirt2: ['#855632', '#412a1b'], me: ['#00c935', '#00ff41'],
  storm: ['#8a2be2', '#8a2be2'], stormE: ['#b14dff', '#c77dff'], stormL: ['#e3b8ff', '#ecd0ff'],
  wall: ['#dfe5ec', '#1a212c'], wall2: ['#cbd4de', '#222b38'], floor: ['#b7a58d', '#3a3242'], floor2: ['#a08c72', '#2e2735'],
  panel: ['#ffffff', '#0d1117'], hud: ['#ffffff', '#0d1117'],
};

const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/** weeks: [[{date,count,level,weekday}]]  results: ['win','lose',...] */
export function buildSVGs(weeks, results) {
  const N = GAME * results.length, S = new Stage(N);
  // ---------- colours ----------
  const reg = new Map();
  const col = token => { if (!reg.has(token)) reg.set(token, 'c' + reg.size.toString(36)); return reg.get(token); };
  const cls = c => col(c === '*' ? 'me' : THEME[c] ? c : BASE[c] ?? c);
  const px = g => paths(g, cls);
  const rect = (x, y, w, h, c, extra = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" class="${col(c)}"${extra}/>`;
  const label = (s, token = 'ink', scale = 1, shadow) => paths(text(s, '#', scale, shadow ? '$' : undefined), c => col(c === '$' ? shadow : token));
  const defs = [], defined = new Set();
  const def = (id, inner) => { if (!defined.has(id)) { defined.add(id); defs.push(`<g id="${id}">${inner}</g>`); } return `<use href="#${id}"/>`; };
  const art = id => def(id, px(ART[id]));

  // ---------- characters ----------
  for (const c of CAST) {
    const pal = k => col(c.id === 'me' && k === 'H' ? '#00ff41' : c[k] ?? BASE[k] ?? k);
    const fr = charFrames(c).map((g, i) => `<g transform="translate(${i * FW})">${paths(g, pal)}</g>`).join('');
    defs.push(`<g id="${c.id}r">${fr}</g><g id="${c.id}"><use href="#${c.id}r"/><use href="#${c.id}r" transform="matrix(-1 0 0 1 ${14 * FW} ${FH})"/></g>`);
  }
  const actor = (layer, z, i) => {
    const e = S.ent(layer, z, '', { id: CAST[i].id, w: FW, h: FH });
    // the mirrored row is reversed, so frame f sits at column 13-f
    e.pose = (t, x, y, f, dir = 1) => e.at(t, x - 12, y - 23, dir > 0 ? `${-f * FW} 0` : `${-(13 - f) * FW} ${-FH}`);
    return e;
  };
  defs.push(`<g id="dig">${[...'0123456789'].map((d, i) => `<g transform="translate(${i * 8})">${label(d, 'ink', 2)}</g>`).join('')}</g>`);
  def('blimp', [0, 1].map(f => `<g transform="translate(${f * 88})">${px(blimp(f))}</g>`).join(''));
  const BL = { id: 'blimp', w: 88, h: 46 };

  // ---------- graph geometry ----------
  const P = 7, gx = Math.floor((W - weeks.length * P + 1) / 2), gy = 82;
  const trees = [];
  let empty = '';
  const months = []; let lastM = -1;
  weeks.forEach((w, c) => {
    const m = +w[0].date.slice(5, 7) - 1;
    if (m !== lastM) { if (c < weeks.length - 2 && (!months.length || c - months.at(-1)[0] > 2)) months.push([c, m]); lastM = m; }
    w.forEach(d => {
      const x = gx + c * P, y = gy + d.weekday * P;
      empty += `M${x} ${y}h6v6h-6z`;
      if (d.level) trees.push({ x, y, level: d.level, count: d.count, cut: [] });
    });
  });

  // ---------- fixed scenery ----------
  const puff = put(grid(40, 12), 0, 0, ['...........####.........', '.........########..###..', '....###.###############.', '..######################', '.#######################', '########################']);
  def('cloud', paths(puff, () => col('cloud')));
  const drift = (y, secs, phase, s = 1) => `<g>${`<animateTransform attributeName="transform" type="translate" dur="${S.dur}s" repeatCount="indefinite" values="${phase} ${y};440 ${y};-60 ${y};${phase} ${y}" keyTimes="0;${((440 - phase) / 500).toFixed(4)};${((440 - phase) / 500).toFixed(4)};1"/>`}<use href="#cloud"${s > 1 ? ` transform="scale(${s})"` : ''}/></g>`;
  const R0 = rng(7);
  const stars = Array.from({ length: 34 }, () => rect(R0() * W | 0, R0() * 66 | 0, 1, 1, 'star')).join('');
  const sky = rect(0, 0, W, H, 'sky1') + rect(0, 40, W, H - 40, 'sky2') + rect(0, 62, W, H - 62, 'sky3')
    + rect(0, 38, W, 1, 'sky2') + rect(0, 60, W, 1, 'sky3') + stars
    + `<g transform="translate(372 18)">${rect(3, 0, 10, 16, 'sun')}${rect(0, 3, 16, 10, 'sun')}${rect(1, 1, 14, 14, 'sun')}${rect(9, 4, 3, 3, 'sunb')}${rect(4, 9, 2, 2, 'sunb')}</g>`;
  let under = '';
  for (let x = 14; x < 406; x += 6) under += rect(x, 144, 6, 3 + (R0() * 9 | 0), R0() > .5 ? 'dirt' : 'dirt2');
  const MN = 'JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC'.split(' ');
  const island = under + rect(12, 139, 396, 6, 'dirt') + rect(12, 143, 396, 2, 'dirt2') + rect(12, 71, 396, 68, 'edge') + rect(13, 72, 394, 66, 'board')
    + months.map(([c, m]) => `<g transform="translate(${gx + c * P} 75)">${label(MN[m], 'dim')}</g>`).join('')
    + `<path class="${col('g0')}" d="${empty}"/>`;

  // ---------- choppable squares: busier days stand taller ----------
  const stump = rect(1, 2, 4, 3, '#6e4322') + rect(1, 1, 4, 2, '#c98a50');
  for (const t of trees) {
    const h = t.level + 1, L = t.level;
    const block = def('b' + L, rect(0, 6 - h, 6, h, 's' + L) + rect(0, -h, 6, 6, 'g' + L) + rect(1, 1 - h, 1, 1, 's' + L) + rect(4, 3 - h, 1, 1, 's' + L));
    t.full = S.ent('cells', t.y, block); t.stump = S.ent('cells', t.y, def('stump', stump));
  }

  // ---------- entity helpers ----------
  const lobbyEnt = S.ent('scene', 0, '@LOBBY@'), wipeEnt = S.ent('wipe', 0, '@WIPE@');
  const chipsAt = (t, x, y) => { S.fx('fx', 'chips', art('chips'), t, 2, () => [x - 6, y - 6]); S.fx('fx', 'chips2', art('chips2'), t + 2, 2, () => [x - 6, y - 5]); };
  const hud = [0, 1, 2, 3].map(() => S.ent('hud', 1, '', { id: 'dig', w: 7, h: 11 }));
  const wins = [];

  results.forEach((result, gi) => {
    const o = gi * GAME, R = rng(1337 + gi * 101 + trees.length), win = result === 'win';
    const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = R() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };

    // ===== lobby =====
    for (let t = 0; t < T.fly; t++) lobbyEnt.at(o + t, 0, 0);
    const spots = shuffle([[52, 128], [84, 146], [112, 126], [196, 126], [226, 144], [252, 128], [28, 146]]);
    const order = shuffle([1, 2, 3, 4, 5, 6, 7]); order.splice(3, 0, ME);
    for (let i = 0; i < 8; i++) {
      const e = actor('lobby', i === ME ? 148 : spots[i - 1][1], i);
      const [sx, sy] = i === ME ? [154, 146] : spots[i - 1];
      const arrive = 54 + order.indexOf(i) * 3, lad = 333, spd = 9, run = Math.ceil(Math.abs(lad - sx) / spd), leave = arrive - run;
      const style = R() * 4 | 0, ph = R() * 12 | 0;
      for (let t = 0; t < 90; t++) {
        if (i === ME && t < 30) { const k = Math.min(1, t / 26); if (k < 1) e.pose(o + t, -12 + (sx + 12) * k, sy, t % 4 < 2 ? F.run1 : F.run2); else e.pose(o + t, sx, sy, F.hang); continue; }
        if (t < leave) {
          const q = (t + ph) % 24;
          if (i !== ME && style === 0) e.pose(o + t, sx, sy, [F.d1, F.d2, F.d3, F.d2][(t + ph >> 2) % 4], 1);
          else if (i !== ME && style === 1) e.pose(o + t, sx, sy - ([0, 4, 6, 4][q] || 0), q < 4 ? F.hang : (t >> 2) % 2, sx > 150 ? -1 : 1);
          else e.pose(o + t, sx, sy, (t + ph >> 2) % 2, sx > 160 || (i === ME && t % 40 > 34) ? -1 : 1);
        } else if (t < arrive) { const k = (t - leave) / run; e.pose(o + t, sx + (lad - sx) * k, sy + (138 - sy) * k, t % 4 < 2 ? F.run1 : F.run2); }
        else { const y = 138 - (t - arrive) * 8; if (y > 84) e.pose(o + t, lad, y, t % 2 ? F.hang : F.bob); }
      }
      if (i === ME) { const m = S.ent('lobby', 900, art('marker')); for (let t = 28; t < leave; t++) m.at(o + t, sx - 4, sy - 30 + (t >> 2) % 2); }
    }
    const lb = S.ent('lobbyBack', 0, '', BL);
    for (let t = 0; t < T.fly; t++) lb.at(o + t, 287, 36 + (t < 82 ? [0, 0, 1, 1][(t >> 3) % 4] : -(t - 82) * 5), `${-(t % 2) * 88} 0`);
    ['3', '2', '1', 'GO!'].forEach((s, k) => { const e = S.ent('lobbyBack', 5, label(s, 'me', 4)); for (let t = T.count + k * 12; t < Math.min(T.fly, T.count + k * 12 + (k === 3 ? 60 : 12)); t++) e.at(o + t, 132 - textW(s, 4) / 2, 32); });
    const gl = S.ent('lobbyBack', 5, label(`GAME ${gi + 1}`, 'dim')); for (let t = 0; t < T.fly; t++) gl.at(o + t, 72, 21);
    wins.forEach((r, k) => { const e = S.ent('lobbyBack', 5, r === 'win' ? art('crown') : art('head')); for (let t = 0; t < T.fly; t++) e.at(o + t, 77 + k * 30 + (r === 'win' ? 0 : 1), 65); });

    // ===== plan the match =====
    const P8 = CAST.map((c, i) => ({ i, c, wood: 0, kos: 0, trees: [], walls: [], log: [] }));
    const med = trees.length ? trees.map(t => t.x).sort((a, b) => a - b)[trees.length >> 1] : 210;
    const cz = clamp(med + (R() * 40 - 20) | 0, 134, 286);
    const offs = [-105, -75, -45, -16, 16, 45, 75, 105], ys = [100, 126, 108, 132, 103, 129, 108, 124];
    const mySlot = win ? (R() < .5 ? 3 : 4) : (R() < .5 ? 2 : 5);
    const others = shuffle([1, 2, 3, 4, 5, 6, 7]);
    for (let s = 0; s < 8; s++) { const p = s === mySlot ? P8[ME] : P8[others.pop()]; p.slot = s; p.sx = cz + offs[s]; p.sy = ys[s]; }
    const at = s => P8.find(p => p.slot === s), flip = R() < .5, side = (a, b) => flip ? [at(a), at(b)] : [at(b), at(a)];
    const [oA, oB] = side(0, 7), [mA, mB] = side(1, 6);
    let [iA, iB] = side(2, 5), [cA, cB] = side(3, 4);
    if (!win && iB.i !== ME) [iA, iB] = [iB, iA];
    if (win && cB.i !== ME) [cA, cB] = [cB, cA];
    // order out: edges first, storm takes one, centre players last
    const deaths = [oA, mA, mB, oB, iA, iB, cA];
    deaths.forEach((p, k) => p.dies = KILLS[k]);
    const champ = cB, stormVictim = oB;
    const killers = deaths.map((v, k) => {
      if (v === stormVictim) return null;
      if (k === 6) return champ;
      const live = P8.filter(p => p !== v && (p.dies ?? 999) > KILLS[k] + 4 && p !== stormVictim);
      if ((k === 1 || k === 4) && live.includes(P8[ME])) return P8[ME];
      return live.filter(p => p.i !== ME).sort((a, b) => Math.abs(a.sx - v.sx) - Math.abs(b.sx - v.sx))[R() * 2 | 0] ?? champ;
    });

    // ===== who chops what =====
    const free = new Set(trees), SPD = 3.4, dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
    const dropT = x => T.fly + Math.ceil((x + 44) / ((W + 90) / (T.flyEnd - T.fly)));
    const swings = t => t.level + 1;
    const turn = [P8[ME], ...shuffle(P8.slice(1))];
    const standX = (t, fromX) => t.x + 3 + (fromX <= t.x + 3 ? -11 : 11);
    for (const p of turn) { // first tree decides the landing spot; my guy calls the busiest day that is left standing
      const pick = [...free].sort((a, b) => p.i === ME ? b.level - a.level || b.count - a.count || R() - .5 : Math.abs(a.x - p.sx) - Math.abs(b.x - p.sx) + (R() * 80 - 40))[0];
      if (pick) { free.delete(pick); p.trees.push(pick); p.lx = clamp(standX(pick, p.sx < pick.x ? p.sx : 999), 20, 400); p.ly = pick.y + 7; }
      else { p.lx = clamp(p.sx + R() * 60 - 30, 20, 400); p.ly = p.sy; }
      p.drop = dropT(p.lx); p.land = p.drop + 6 + Math.ceil((p.ly - 74) / 3);
      p.t = p.land + 3 + (pick ? swings(pick) * 6 : 0); p.x = p.lx; p.y = p.ly;
    }
    for (let go = true; go;) {
      go = false;
      for (const p of turn) {
        const cand = [...free].map(t => { const x = standX(t, p.x), d = dist(p.x, p.y, x, t.y + 7) / SPD; return { t, x, end: p.t + d + swings(t) * 6, back: dist(x, t.y + 7, p.sx, p.sy) / SPD, d }; })
          .filter(c => c.end + c.back < T.chopEnd).sort((a, b) => a.d - b.d)[0];
        if (!cand) continue;
        free.delete(cand.t); p.trees.push(cand.t); p.t = cand.end + 1; p.x = cand.x; p.y = cand.t.y + 7; go = true;
      }
    }

    // ===== blimp run =====
    const fb = S.ent('air', 0, '', BL);
    for (let t = T.fly; t < T.flyEnd + 6; t++) fb.at(o + t, -90 + (t - T.fly) * (W + 90) / (T.flyEnd - T.fly), 16 + ((t >> 3) % 2), `${-(t % 2) * 88} 0`);

    // ===== per player: drop, chop, build =====
    let woodLog = Array(GAME).fill(0);
    for (const t of trees) t.gone = GAME;
    for (const p of P8) {
      p.e = actor('land', p.sy, p.i); p.pos = Array(GAME).fill(null);
      const set = (t, x, y, f, d) => { if (t < GAME) { p.pos[t] = [x, y]; p.e.pose(o + t, x, y, f, d); } };
      p.set = set;
      const cid = 'ch' + p.i, ch = def(cid, px(chuteLines) + paths(chute, k => col(k === 'A' ? (p.i === ME ? '#00ff41' : p.c.B) : k === 'B' ? BASE.C : BASE[k])));
      const chE = S.ent('land', p.sy - .1, ch);
      let t = p.drop, y = 60;
      const x0 = p.lx;
      for (let k = 0; t < p.land; t++, k++) {
        const left = p.land - t, sway = Math.round(Math.sin(k / 3) * Math.min(3, left / 3));
        y = k < 6 ? 56 + k * 3 : p.ly - (p.ly - 74) * (left / (p.land - p.drop - 6));
        set(t, x0 + sway, y, F.hang, 1);
        if (k >= 5) chE.at(o + t, x0 + sway - 13, y - 41);
      }
      S.fx('fx', 'dust', art('dust'), o + t, 3, k => [x0 - 8, p.ly - 4 + (k > 1)]);
      for (let k = 0; k < 3; k++) set(t++, x0, p.ly, F.bob, 1);
      let x = x0; y = p.ly;
      const walk = (tx, ty) => { const d = dist(x, y, tx, ty), n = Math.ceil(d / SPD), fx = x, fy = y, dir = tx >= x ? 1 : -1; for (let k = 1; k <= n; k++) set(t++, fx + (tx - fx) * k / n, fy + (ty - fy) * k / n, k % 4 < 2 ? F.run1 : F.run2, dir); x = tx; y = ty; };
      for (const tr of p.trees) {
        const sx = tr === p.trees[0] ? x : standX(tr, x); walk(sx, tr.y + 7);
        const dir = tr.x + 3 > x ? 1 : -1, n = swings(tr);
        for (let s = 0; s < n; s++) {
          for (let k = 0; k < 3; k++) set(t++, x, y, F.up, dir);
          chipsAt(o + t, tr.x + 3, tr.y);
          tr.cut.push(o + t);
          if (s === n - 1) {
            tr.gone = t; p.wood += tr.level * 10;
            const w = '+' + tr.level * 10; const tx = def('w' + w.slice(1) + (p.i === ME ? 'm' : ''), label(w, p.i === ME ? 'me' : 'ink', 1, 'board'));
            S.fx('fx', 'w' + w + (p.i === ME), tx, o + t, 11, k => [tr.x - 3, tr.y - 10 - k]);
            if (p.i === ME) for (let q = t; q < GAME; q++) woodLog[q] += tr.level * 10;
          }
          for (let k = 0; k < 3; k++) set(t++, x, y, F.down, dir);
        }
      }
      walk(p.sx, p.sy);
      const face = p.sx < cz ? 1 : -1; p.face = face;
      while (t < T.build) { set(t, x, y, (t >> 2) % 2, face); t++; }
      // small fort: one piece per 10 wood, up to three
      const parts = [[face > 0 ? 7 : -15, -18, 'wallSide', .2], [-12, -6, 'wallLow', .3], [face > 0 ? -15 : 7, -18, 'wallSide', -.3]].slice(0, Math.min(3, p.wood / 10 | 0));
      p.fall = p === stormVictim ? GAME : (p.dies ?? GAME) - 6;
      if (p === champ) p.fall = 303;
      parts.forEach(([dx, dy, id, dz], k) => {
        const e = S.ent('land', p.sy + dz, art(id)), on = T.build + 3 + k * 5, cr = id === 'wallSide' && S.ent('land', p.sy + dz, art('wallCrack'));
        const brk = Math.min(p.fall, GAME), crack = Math.min(brk, 236 + R() * 40 | 0);
        for (let q = on; q < brk; q++) (cr && q >= crack ? cr : e).at(o + q, p.sx + dx, p.sy + dy);
        chipsAt(o + on, p.sx + dx + 5, p.sy - 8);
        if (brk < GAME) chipsAt(o + brk, p.sx + dx + 5, p.sy - 8);
        if (p.i === ME) for (let q = on; q < GAME; q++) woodLog[q] -= 10;
      });
      for (let k = 0; t < T.fight; t++, k++) set(t, x, y, k < parts.length * 5 ? (k % 5 < 3 ? F.up : F.down) : F.aim, face);
      p.next = T.fight + (R() * 8 | 0); p.hop = 0; p.x = x; p.y = y;
    }
    for (const t of trees) for (let q = T.fly; q < GAME; q++) {
      if (q < t.gone) { const hit = t.cut.includes(o + q) ? 1 : t.cut.includes(o + q - 1) ? -1 : 0; t.full.at(o + q, t.x + hit, t.y); } else t.stump.at(o + q, t.x, t.y);
    }

    // ===== storm =====
    const reach = q => q < 165 ? null : q < 222 ? 238 - (238 - 122) * (q - 165) / 57 : q < 244 ? 122 : q < 286 ? 122 - 58 * (q - 244) / 42 : 64;
    const sl = S.ent('storm', 0, '@STORML@'), sr = S.ent('storm', 0, '@STORMR@');
    for (let q = 165; q < GAME; q++) { const r = reach(q), w = (q >> 1) % 2; sl.at(o + q, cz - r - 440 + w, w ? 0 : -4); sr.at(o + q, cz + r - w, w ? -4 : 0); }
    for (let q = 172; q < 345; q += 17 + (R() * 12 | 0)) { const r = reach(q), s = R() < .5 ? -1 : 1, bx = cz + s * (r + 14 + R() * 60); S.fx('storm', 'bolt', def('bolt', paths(ART.bolt, () => col('stormL'))), o + q, 2, () => [bx, 74 + (q % 5) * 7]); }

    // ===== fight =====
    const aliveAt = (p, q) => !p.dies || q < p.dies;
    for (let q = T.fight; q < GAME; q++) {
      const k = deaths.findIndex(v => v.dies > q), victim = deaths[k], killer = k >= 0 ? killers[k] : null;
      for (const p of P8) {
        if (p.dies === q) {
          S.fx('fx', 'poof1', art('poof1'), o + q, 3, () => [p.x - 10, p.y - 19]);
          S.fx('fx', 'poof2', art('poof2'), o + q + 3, 3, () => [p.x - 10, p.y - 19]);
          const l = S.ent('land', p.sy, art('loot')); for (let z = q + 3; z < GAME; z++) l.at(o + z, p.x - 5, p.y - 8);
          if (killers[deaths.indexOf(p)]) killers[deaths.indexOf(p)].kos++;
        }
        if (!aliveAt(p, q)) continue;
        if (q >= T.result && p === champ) { // victory dance
          const d = q - T.result, seq = [F.d1, F.d2, F.d3, F.d2, F.d4, F.hang, F.d4, F.hang];
          const f = seq[(d >> 2) % 8]; p.set(q, p.x, p.y - (f === F.hang ? [0, 4, 5, 2][d % 4] : 0), f, (d >> 5) % 2 ? -1 : 1); continue;
        }
        let tgt = p === victim && killer ? killer : p === killer ? victim : null;
        if (!tgt) tgt = P8.filter(e => e !== p && aliveAt(e, q)).sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x))[(q / 20 + p.i | 0) % 2] ?? P8.find(e => e !== p && aliveAt(e, q));
        const dir = tgt ? (tgt.x >= p.x ? 1 : -1) : p.face;
        const inStorm = Math.abs(p.sx - cz) > reach(q) + 2;
        if (inStorm && p === stormVictim) { // caught outside, tries to run for it
          p.x += (p.sx < cz ? 1 : -1) * 1.1; p.set(q, p.x, p.y, q % 4 < 2 ? F.hurt : F.run2, p.sx < cz ? 1 : -1); continue;
        }
        // the shot that decides it lands exactly on the scheduled tick
        const flight = tgt ? Math.max(2, Math.round(Math.abs(tgt.x - p.x) / 9)) : 3;
        const fatal = p === killer && q === victim.dies - flight;
        const hold = p === killer && q > victim.dies - flight - 5 && !fatal;
        if (p.hop === 0 && !fatal && R() < .05) p.hop = 7;
        if (p === champ && q === 301) p.hop = 7;
        const hy = p.hop ? [0, 3, 6, 8, 8, 6, 3][--p.hop] : 0;
        let f = F.aim;
        if (tgt && (fatal || (!hold && q >= p.next && q < 304))) {
          f = F.fire; p.next = q + 9 + (R() * 9 | 0);
          const x0 = p.x + dir * 9, y0 = p.y - hy - 14, walled = q + flight < tgt.fall && tgt.wood >= 10, stopX = fatal ? tgt.x : walled ? tgt.x - dir * 11 : tgt.x + dir * 26, y1 = tgt.y - (fatal || walled ? 11 : 24 + R() * 6);
          S.fx('fx', p.i === ME ? 'shotMe' : 'shot', art(p.i === ME ? 'shotMe' : 'shot'), o + q, flight, z => [x0 + (stopX - x0) * z / flight - 2, y0 + (y1 - y0) * z / flight]);
          if (walled || fatal) chipsAt(o + q + flight, stopX, y1);
        } else if (q === p.next - 8) f = F.idle;
        p.set(q, p.x, p.y - hy, f, dir);
      }
    }

    // ===== marker, crown, confetti =====
    const me = P8[ME], mk = S.ent('fx', 900, art('marker'));
    for (let q = me.drop + 6; q < Math.min(me.dies ?? GAME, win ? T.result : GAME); q++) mk.at(o + q, me.pos[q][0] - 4, me.pos[q][1] - (q < me.land ? 47 : 30) + (q >> 2) % 2);
    const cr = S.ent('fx', 901, art('crown'));
    for (let q = T.result; q < GAME; q++) cr.at(o + q, champ.pos[q][0] - 6, Math.min(champ.pos[q][1] - 27, 40 + (q - T.result) * 6));
    if (win) [0, 1, 2].forEach(k => {
      const e = S.ent('fx', 890, def('conf' + k, Array.from({ length: 26 }, () => rect(R() * 150 | 0, R() * 70 | 0, 2, 2, ['#ff5fa2', '#ffd84a', '#3aa0ff', '#00ff41', '#ff9d2e'][R() * 5 | 0])).join('')));
      for (let q = T.result; q < GAME; q++) e.at(o + q, champ.x - 75 + [0, 1, 2, 1][(q + k >> 1) % 4], -70 + ((q - T.result) * (3 + k) + k * 25) % 190);
    });

    // ===== HUD =====
    const hb = S.ent('hud', 0, '@HUD@'); for (let q = T.fly; q < GAME; q++) hb.at(o + q, 0, 0);
    for (let q = T.fly; q < GAME; q++) {
      const alive = P8.filter(p => aliveAt(p, q)).length, w = woodLog[q];
      hud[0].at(o + q, 20, 5, `${-alive * 8} 0`);
      [w / 100 | 0, (w / 10 | 0) % 10, w % 10].forEach((d, k) => hud[k + 1].at(o + q, 48 + k * 8, 5, `${-d * 8} 0`));
    }
    const say = (s, token, x, y, a, b, scale = 1) => { const id = 't' + s.replace(/\W/g, '_') + scale + token, w = textW(s, scale) + 6; const e = S.ent('hud', 2, def(id, rect(0, 0, w, 5 * scale + 6, 'hud', ' opacity=".85"') + `<g transform="translate(3 3)">${label(s, token, scale)}</g>`)); for (let q = a; q < b; q++) e.at(o + q, x === 'mid' ? (W - w) / 2 : x === 'right' ? W - w - 6 : x, y); return e; };
    const shout = (str, hi, lo, a) => { const g = banner(str), e = S.ent('hud', 3, def('B' + str.slice(0, 3), paths(g, c => col(c === '#' ? hi : c === '=' ? lo : BASE.K)))); for (let q = a; q < GAME; q++) e.at(o + q, (W - g[0].length) / 2 + 1, 20 + (q - a < 3 ? [-10, -4, 2][q - a] : 0)); };
    deaths.forEach((v, k) => { const kl = killers[k]; const mine = v.i === ME || kl?.i === ME; if (k < 6 && !(v.i === ME)) say(`${kl ? kl.c.name : 'STORM'} > ${v.c.name}`, kl?.i === ME ? 'me' : kl ? 'ink' : 'stormE', 'mid', 5, v.dies, Math.min(KILLS[k + 1] ?? 999, v.dies + 24, me.dies ?? 999)); });
    say('STORM INCOMING', 'stormE', 'right', 5, 165, 200); say('STORM CLOSING', 'stormE', 'right', 5, 244, 286);
    if (win) { shout('WINNER!', '#00ff41', '#00b834', T.result); say(`${me.c.name}  KOS ${me.kos}`, 'ink', 'mid', 48, T.result + 6, GAME); }
    else { shout('ELIMINATED', '#ff6b5e', '#d63a3a', me.dies); say('PLACED 3 OF 8', 'ink', 'mid', 48, me.dies + 5, T.result); say(`${champ.c.name} WINS THIS ONE`, 'ink', 'mid', 48, T.result, GAME); }
    for (const t of trees) t.cut.length = 0;
    wins.push(result);

    // ===== scene wipes =====
    const wipe = mid => { for (let k = -5; k <= 4; k++) wipeEnt.at((o + mid + k + N) % N, k * 104 - 20, 0); };
    wipe(T.fly); wipe(GAME);
  });

  // ---------- big shapes ----------
  let jag = '', jagR = '', edge = '', edgeR = '';
  for (let y = 0, k = 0; y < H + 8; y += 4, k++) {
    const d = [0, 3, 5, 3, 1, 4, 6, 2][k % 8];
    jag += rect(0, y, 432 + d, 4, 'storm'); jagR += rect(8 - d, y, 440, 4, 'storm');
    edge += rect(430 + d, y, 3, 4, 'stormE'); edgeR += rect(7 - d, y, 3, 4, 'stormE');
  }
  const specks = off => Array.from({ length: 60 }, () => rect(off + (R0() * 420 | 0), R0() * H | 0, 3, 1, 'stormL')).join('');
  const stormL = `<g opacity=".5">${jag}</g><g opacity=".45">${specks(5)}</g>${edge}`, stormR = `<g opacity=".5">${jagR}</g><g opacity=".45">${specks(12)}</g>${edgeR}`;
  let wipeA = '';
  for (let y = 0, k = 0; y < H; y += 12, k++) { const d = [0, 12, 24, 12][k % 4]; wipeA += rect(-24 + d, y, 484, 12, 'board') + rect(-30 + d, y, 6, 12, 'me') + rect(460 + d, y, 6, 12, 'me'); }
  const hudBox = rect(4, 2, 70, 17, 'hud', ' opacity=".85"') + `<g transform="translate(7 6)">${px(ART.person)}</g><g transform="translate(34 7)">${px(ART.log)}</g>`;

  // ---------- lobby ----------
  let lob = rect(0, 0, W, H, 'wall');
  for (let x = 0; x < 270; x += 30) lob += rect(x, 0, 1, 112, 'wall2');
  lob += rect(0, 90, W, 3, 'wall2') + rect(0, 112, W, H - 112, 'floor');
  for (const y of [112, 122, 136]) lob += rect(0, y, W, y === 112 ? 2 : 1, 'floor2');
  for (let k = 0; k < 12; k++) lob += rect(k * 38 + 10, 114, 1, 8, 'floor2') + rect(k * 42, 123, 1, 13, 'floor2') + rect(k * 48 + 20, 137, 1, 19, 'floor2');
  const door = rect(268, 8, 148, 106, 'edge') + rect(272, 12, 140, 102, 'sky1') + rect(272, 50, 140, 64, 'sky2') + rect(272, 80, 140, 34, 'sky3')
    + `<g transform="translate(280 88)"><use href="#cloud"/></g><g transform="translate(378 22)"><use href="#cloud"/></g>`
    + Array.from({ length: 23 }, (_, k) => rect(272 + k * 6, 114, 6, 4, k % 2 ? '#ffd84a' : '#2b3440')).join('');
  let ladder = rect(327, 80, 2, 56, '#59636e') + rect(338, 80, 2, 56, '#59636e');
  for (let y = 84; y < 136; y += 6) ladder += rect(329, y, 9, 2, '#8b98a5');
  const screen = rect(66, 14, 132, 72, '#2b3440') + rect(68, 16, 128, 68, 'panel') + `<g transform="translate(146 21)">${label('NEXT DROP', 'dim')}</g>`
    + [0, 1, 2, 3].map(k => rect(72 + k * 30, 61, 21, 15, 'edge') + rect(73 + k * 30, 62, 19, 13, 'panel')).join('');
  const cabinet = `<g transform="translate(18 72)">${rect(0, 0, 24, 46, '#0b0f14') + rect(1, 1, 22, 7, '#ff5fa2') + rect(1, 8, 22, 37, '#2f6bff') + rect(3, 10, 18, 13, '#0b0f14') + rect(5, 12, 4, 4, '#00ff41') + rect(13, 17, 4, 4, '#ffd84a') + rect(1, 25, 22, 5, '#1e47b0') + rect(5, 26, 3, 3, '#ff4a4a') + rect(14, 26, 3, 3, '#ffd84a')}</g>`;
  const vending = `<g transform="translate(222 66)">${rect(0, 0, 28, 52, '#0b0f14') + rect(1, 1, 26, 50, '#e8593a') + rect(3, 4, 16, 34, '#1c2733') + [0, 1, 2].map(r => [0, 1, 2].map(c => rect(5 + c * 5, 7 + r * 10, 3, 6, ['#7fe3ff', '#ffd84a', '#00ff41'][(r + c) % 3])).join('') + rect(3, 14 + r * 10, 16, 1, '#59636e')).join('') + rect(21, 8, 4, 8, '#ffd84a') + rect(4, 41, 14, 6, '#0b0f14')}</g>`;
  const lobbyFull = lob + door + screen + S.render('lobbyBack') + ladder + cabinet + vending + S.render('lobby');

  const fill = s => s.replace('@LOBBY@', () => lobbyFull).replaceAll('@WIPE@', wipeA).replaceAll('@HUD@', '<use href="#hudbox"/>').replaceAll('@STORML@', '<use href="#stl"/>').replaceAll('@STORMR@', '<use href="#str"/>');
  def('hudbox', hudBox); def('stl', stormL); def('str', stormR);
  defs.push([[FW, FH], [88, 46], [7, 11]].map(([w, h]) => `<clipPath id="k${w}"><path d="M0 0h${w}v${h}h-${w}z"/></clipPath>`).join(''));
  const layers = ['cells', 'land', 'air', 'storm', 'fx', 'hud', 'scene', 'wipe'];
  const back = `<g>${sky}</g>`;
  const moving = fill(layers.map(l => `<g>${S.render(l)}</g>`).join('\n'));
  const poster = fill(['cells', 'land', 'storm', 'fx', 'hud'].map(l => S.snapshot(l, T.result + 24)).join(''));
  const body = `<defs>${fill(defs.join('\n'))}</defs>${back}<g class="mv">${drift(24, 0, 60)}${drift(48, 0, 250)}${drift(34, 0, 390)}</g>${island}<g class="mv">${moving}</g><g class="st">${poster}</g>`;

  if (process.env.SIZES) { console.log('defs', defs.join('').length); for (const l in S.layers) console.log(l, S.layers[l].length, S.render(l).length); }
  const out = {};
  ['light', 'dark'].forEach((name, k) => {
    const css = [...reg].map(([tok, c]) => `.${c}{fill:${THEME[tok]?.[k] ?? tok}}`).join('');
    out[name] = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W * 2}" height="${H * 2}" shape-rendering="crispEdges" role="img" aria-label="Pixel battle royale played on my contribution graph"><title>Pixel battle royale played on my contribution graph</title><style>${css}.st{display:none}@media (prefers-reduced-motion:reduce){.mv{display:none}.st{display:inline}}</style>${body}</svg>`;
  });
  return out;
}
