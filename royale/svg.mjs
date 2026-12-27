// Turns per-tick recordings into looping SMIL animations (no JavaScript in the SVG).
export const FPS = 12;
const OFF = '-999 0';

/** Merge a pixel grid into one <path> per colour. */
export function paths(g, cls) {
  const by = {};
  g.forEach((r, y) => {
    for (let x = 0; x < r.length;) {
      const c = r[x]; let n = 1;
      while (r[x + n] === c) n++;
      if (c !== '.') (by[c] ??= []).push([x, y, n]);
      x += n;
    }
  });
  return Object.entries(by).map(([c, runs]) => {
    let d = '', px = 0, py = 0;
    for (const [x, y, n] of runs) { d += (d ? `m${x - px} ${y - py}` : `M${x} ${y}`) + `h${n}v1h-${n}z`; px = x; py = y; }
    return `<path class="${cls(c)}" d="${d.replace(/ -/g, '-')}"/>`;
  }).join('');
}

export class Stage {
  constructor(ticks) { this.n = ticks; this.dur = ticks / FPS; this.layers = {}; this.pools = {}; }
  /** inner: markup. sheet: {id,w,h} makes the entity a clipped sprite sheet. */
  ent(layer, z, inner, sheet) {
    const e = { z, inner, sheet, pos: Array(this.n).fill(OFF), fr: sheet && Array(this.n).fill(null) };
    e.at = (t, x, y, f) => { if (t >= 0 && t < this.n) { e.pos[t] = `${Math.round(x)} ${Math.round(y)}`; if (sheet) e.fr[t] = f; } };
    (this.layers[layer] ??= []).push(e);
    return e;
  }
  /** Short-lived effect from a reusable pool. fn(k) -> [x, y] for each tick of life. */
  fx(layer, key, inner, t0, life, fn) {
    const pool = (this.pools[key] ??= []);
    let e = pool.find(p => p.free <= t0);
    if (!e) pool.push(e = this.ent(layer, 500, inner));
    e.free = t0 + life;
    for (let k = 0; k < life; k++) e.at(t0 + k, ...fn(k));
  }
  anim(arr) {
    const v = [], k = [];
    arr.forEach((a, i) => { if (!i || a !== arr[i - 1]) { v.push(a); k.push(i ? +(i / this.n).toFixed(5) : 0); } });
    if (v.length === 1) return { still: v[0] };
    return { tag: `<animateTransform attributeName="transform" type="translate" calcMode="discrete" dur="${this.dur}s" repeatCount="indefinite" values="${v.join(';')}" keyTimes="${k.join(';').replace(/0\./g, '.')}"/>` };
  }
  render(layer) {
    return (this.layers[layer] || []).sort((a, b) => a.z - b.z).map(e => {
      const p = this.anim(e.pos);
      if (p.still === OFF) return '';
      let inner = e.inner;
      if (e.sheet) {
        let last = e.fr.find(f => f !== null);
        const fr = this.anim(e.fr.map(f => (last = f ?? last)));
        // clip-path, not a nested <svg>: nested ones run on their own animation clock
        inner = `<g clip-path="url(#k${e.sheet.w})"><use href="#${e.sheet.id}"${fr.still ? ` transform="translate(${fr.still})"` : ''}>${fr.tag || ''}</use></g>`;
      }
      return p.still ? `<g transform="translate(${p.still})">${inner}</g>` : `<g transform="translate(${OFF})">${p.tag}${inner}</g>`;
    }).join('\n');
  }
  /** Static picture of one tick, used for prefers-reduced-motion. */
  snapshot(layer, t) {
    return (this.layers[layer] || []).sort((a, b) => a.z - b.z).filter(e => e.pos[t] !== OFF).map(e =>
      `<g transform="translate(${e.pos[t]})">${e.sheet ? `<g clip-path="url(#k${e.sheet.w})"><use href="#${e.sheet.id}" transform="translate(${e.fr[t]})"/></g>` : e.inner}</g>`).join('');
  }
}
