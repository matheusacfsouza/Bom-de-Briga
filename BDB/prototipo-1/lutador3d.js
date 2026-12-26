/* Bom de Briga — motor 3D: lutadores low poly, luz do cenário, fundo com profundidade e objetos que quebram.
   Tudo é gerado por código. Se o aparelho não tiver WebGL, o index.html volta sozinho pro desenho antigo. */
(function () {
'use strict';
const T = window.THREE; if (!T) return;
const D = Math.PI / 180, clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, k) => a + (b - a) * k;
const V = (x, y, z) => new T.Vector3(x, y, z), Q = () => new T.Quaternion();
const AX = V(1, 0, 0), AY = V(0, 1, 0), AZ = V(0, 0, 1);
const qx = (a) => Q().setFromAxisAngle(AX, a * D), qy = (a) => Q().setFromAxisAngle(AY, a * D), qz = (a) => Q().setFromAxisAngle(AZ, a * D);
const hex = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; };
const mul = (c, k) => c.map((v) => clamp(v * k, 0, 1)), mix = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
let seed = 1; const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

// ================= construtor de malha: cada peça é um "loft" (anéis ligados), com cor por face e peso por osso =================
class Builder {
  constructor() { this.p = []; this.n = []; this.c = []; this.si = []; this.sw = []; this.m = []; }
  // rings: [{ pts: [[x,y,z]...], w: [[osso, peso], ...] }], col: cor ou função(anel, lado, centro) ; mat: 1 pele, 0 pano, 2 olho/brilho
  loft(rings, col, o = {}) {
    const N = rings[0].pts.length, vs = [], ws = [];
    for (const r of rings) r.pts.forEach((q, k) => { vs.push(q); ws.push(r.wv ? r.wv(q) : r.w); });
    const tris = [];
    for (let i = 0; i < rings.length - 1; i++) for (let k = 0; k < N; k++) {
      if (o.skip && o.skip(i, k)) continue;
      const a = i * N + k, b = i * N + (k + 1) % N, c = a + N, d = b + N;
      if ((i + k) % 2) tris.push([a, b, d, i, k], [a, d, c, i, k]); else tris.push([a, b, c, i, k], [b, d, c, i, k]);
    }
    const cap = (ri, flip) => {
      const c = [0, 0, 0]; for (const q of rings[ri].pts) for (let j = 0; j < 3; j++) c[j] += q[j] / N;
      const id = vs.length; vs.push(c); ws.push(rings[ri].w);
      for (let k = 0; k < N; k++) { const a = ri * N + k, b = ri * N + (k + 1) % N; tris.push(flip ? [b, a, id, ri, k] : [a, b, id, ri, k]); }
    };
    if (o.cap0 !== false) cap(0, true); if (o.cap1 !== false) cap(rings.length - 1, false);
    this.tris(vs, ws, tris, col, o);
  }
  tris(vs, ws, tris, col, o = {}) {
    let vol = 0; const cx = [0, 0, 0]; for (const v of vs) for (let j = 0; j < 3; j++) cx[j] += v[j] / vs.length;
    const fn = [], sn = vs.map(() => [0, 0, 0]);
    const cr = (t) => { const [a, b, c] = [vs[t[0]], vs[t[1]], vs[t[2]]]; const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]; return [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; };
    for (const t of tris) { const n = cr(t), a = vs[t[0]]; vol += n[0] * (a[0] - cx[0]) + n[1] * (a[1] - cx[1]) + n[2] * (a[2] - cx[2]); fn.push(n); }
    const s = vol < 0 ? -1 : 1;
    tris.forEach((t, i) => { for (const k of [0, 1, 2]) for (let j = 0; j < 3; j++) sn[t[k]][j] += fn[i][j] * s; });
    for (const n of sn) { const l = Math.hypot(...n) || 1; for (let j = 0; j < 3; j++) n[j] /= l; }
    const jit = o.jit === undefined ? .07 : o.jit;
    for (const t of tris) {
      const ord = s < 0 ? [t[0], t[2], t[1]] : [t[0], t[1], t[2]];
      const mid = [0, 1, 2].map((j) => (vs[t[0]][j] + vs[t[1]][j] + vs[t[2]][j]) / 3);
      let c = typeof col === 'function' ? col(t[3], t[4], mid) : col; c = mul(c, 1 + (rand() - .5) * jit * 2);
      for (const id of ord) {
        this.p.push(...vs[id]); this.n.push(...sn[id]); this.c.push(...c); this.m.push(o.mat === undefined ? 0 : o.mat, o.ink === undefined ? 1 : o.ink);
        const w = ws[id], tot = w.reduce((q, e) => q + e[1], 0);
        for (let k = 0; k < 4; k++) { this.si.push(w[k] ? w[k][0] : 0); this.sw.push(w[k] ? w[k][1] / tot : 0); }
      }
    }
  }
  // caixa com cantos afinados; c centro, s meia-medida, t afinamento no topo
  box(bone, c, s, col, o = {}) {
    const t = o.t || [1, 1], w = [[bone, 1]], rx = o.rot || 0, cs = Math.cos(rx * D), sn = Math.sin(rx * D);
    const R = (y, k) => [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([a, b]) => { const x = a * s[0] * k[0], yy = y * s[1], z = b * s[2] * k[1]; return [c[0] + x * cs - yy * sn, c[1] + x * sn + yy * cs, c[2] + z]; });
    this.loft([{ pts: R(-1, [1, 1]), w }, { pts: R(1, t), w }], col, o);
  }
  geo() {
    const g = new T.BufferGeometry(), F = T.Float32BufferAttribute;
    g.setAttribute('position', new F(this.p, 3)); g.setAttribute('normal', new F(this.n, 3)); g.setAttribute('color', new F(this.c, 3)); g.setAttribute('aM', new F(this.m, 2));
    g.setAttribute('skinIndex', new T.Uint16BufferAttribute(this.si, 4)); g.setAttribute('skinWeight', new F(this.sw, 4)); return g;
  }
}
// anel deitado (plano xz): frente, trás e lado com raios próprios; sq deixa mais quadrado
function ring(x, y, z, f, b, s, n, w, sq = 0) {
  const pts = []; for (let k = 0; k < n; k++) { const a = (k + .5) / n * Math.PI * 2, c = Math.cos(a), d = Math.sin(a), q = 1 + sq * Math.pow(Math.abs(Math.sin(2 * a)), 2); pts.push([x + c * (c > 0 ? f : b) * q, y, z + d * s * q]); }
  return { pts, w };
}
// anel em pé (plano yz), pra pés e mãos
function ringX(x, y0, y1, hz, n, w, zc = 0) {
  const pts = [], cy = (y0 + y1) / 2, hy = (y1 - y0) / 2; for (let k = 0; k < n; k++) { const a = (k + .5) / n * Math.PI * 2, q = 1 + .22 * Math.pow(Math.abs(Math.sin(2 * a)), 2); pts.push([x, clamp(cy + Math.sin(a) * hy * q, y0, y1), zc + Math.cos(a) * hz * q]); }
  return { pts, w };
}

// ================= ossos =================
const BN = ['pel', 'abd', 'che', 'nec', 'hea', 'hem', 'tail', 'band', 'jaw', 'browL', 'browR', 'eyeL', 'eyeR', 'mou', 'chain'];
for (const s of 'LR') BN.push('sho' + s, 'ua' + s, 'elb' + s, 'fa' + s, 'han' + s, 'hip' + s, 'th' + s, 'kne' + s, 'sh' + s, 'foo' + s, 'cuf' + s);
const B = {}; BN.forEach((n, i) => { B[n] = i; });
const LEN = { th: 75, sh: 66, ua: 58, fa: 52, foot: 12 }, SW = 39, HW = 16, SY = 90, HS = 1.14;
const REST = { pel: [0, 0, 0], abd: [0, 30, 0], che: [0, 58, 0], nec: [0, 102, 0], hea: [2, 112, 0], hem: [0, 12, 0], tail: [-20, 142, 0], band: [-20, 138, 6], jaw: [2, 112, 0], browL: [22, 137, -8], browR: [22, 137, 8], eyeL: [21, 131, -8], eyeR: [21, 131, 8], mou: [21, 118, 0], chain: [2, 98, 0] };
for (const [s, z] of [['L', -1], ['R', 1]]) {
  REST['sho' + s] = REST['ua' + s] = [0, SY, z * SW]; REST['elb' + s] = REST['fa' + s] = [0, SY - LEN.ua, z * SW]; REST['han' + s] = [0, SY - LEN.ua - LEN.fa, z * SW];
  REST['hip' + s] = REST['th' + s] = [0, -4, z * HW]; REST['kne' + s] = REST['sh' + s] = [0, -4 - LEN.th, z * HW]; REST['foo' + s] = [0, -4 - LEN.th - LEN.sh, z * HW]; REST['cuf' + s] = [0, -4 - LEN.th * .55, z * HW];
}

// ---- cabeça: superfície por ângulo e altura ----
const HY = 112;
const HEAD = [ // y, frente, trás, lado
  [-5, 13, -2, 6], [-1, 17.5, 6, 11], [6, 20, 13, 15], [14, 20.5, 18, 17], [22, 20.5, 21, 18], [28, 21.5, 22.5, 18.5], [35, 20.5, 22.5, 18], [42, 16.5, 19, 15], [47, 9, 12, 9], [49, 2, 3, 2]];
function headR(y) { let i = 0; while (i < HEAD.length - 2 && HEAD[i + 1][0] < y) i++; const a = HEAD[i], b = HEAD[i + 1], k = clamp((y - a[0]) / (b[0] - a[0]), 0, 1); return [1, 2, 3].map((j) => lerp(a[j], b[j], k)); }
// casca por cima da cabeça (cabelo, boné, touca): low(ang) = até onde desce; grow = folga
function shell(b, bone, col, grow, low, o = {}) {
  const n = 14, rows = o.rows || 5, top = o.top || 50, rings = [];
  for (let j = 0; j <= rows; j++) {
    const pts = []; for (let k = 0; k < n; k++) {
      const a = (k + .5) / n * Math.PI * 2, lo = low(Math.abs(((a + Math.PI) % (Math.PI * 2)) - Math.PI) / D), y = lerp(lo, top - 1, Math.pow(j / rows, .8)), [f, bk, s] = headR(Math.min(y, 48)), g = typeof grow === 'function' ? grow(j / rows, k) : grow;
      const c = Math.cos(a), d = Math.sin(a); pts.push([2 + c * ((c > 0 ? f : bk) + g), HY + y + g * (j / rows) * .9, d * (s + g)]);
    } rings.push({ pts, w: [[bone, 1]] });
  }
  b.loft(rings, col, { cap0: false, mat: o.mat || 0, jit: o.jit });
}
const hairLow = (a) => a < 45 ? 36 : a < 75 ? 27 : a < 110 ? 16 : 5;

// ================= corpo + roupa =================
function buildBody(o, lv) {
  seed = 77; const b = new Builder();
  const skin0 = hex(o.pele), bru = mix(skin0, [.42, .12, .3], .55), INKC = [.07, .05, .06];
  const skinOf = (part, soft) => { const l = lv[part] || 0; return l >= 3 ? mix(skin0, [.32, .14, .4], .55) : skin0; };
  const top = hex(o.corCima), bot = hex(o.corBaixo), WHITE = [.95, .92, .86];
  const dress = o.cima !== 'sem', loose = o.cima === 'camiseta' || o.cima === 'time' || o.cima === 'moletom';
  // ---- tronco ----
  const G = o.cima === 'moletom' ? 4.5 : o.cima === 'camiseta' || o.cima === 'time' ? 2.5 : 0;
  const Tn = 14; // y, frente, trás, lado, pesos
  const TR = [
    [-16, 13, 15, 19, [['pel', 1]]], [-6, 16.5, 20, 26, [['pel', 1]]], [6, 16.5, 18, 26, [['pel', 1]]], [16, 16, 15.5, 24.5, [['pel', .6], ['abd', .4]]],
    [27, 16.5, 14.5, 24.5, [['abd', 1]]], [38, 17, 16, 26.5, [['abd', .6], ['che', .4]]], [49, 20.3, 19, 31.5, [['che', 1]]], [57, 22.6, 21, 35, [['che', 1]]],
    [68, 24.3, 23, 38, [['che', 1]]], [79, 22.5, 23.5, 38, [['che', 1]]], [90, 14.5, 20, 31, [['che', 1]]], [98, 9.5, 14, 19, [['che', 1]]], [104, 8, 11, 11.5, [['che', .5], ['nec', .5]]]];
  const wmap = (w) => w.map(([n, k]) => [B[n], k]);
  const tl = lv.tronco || 0;
  const torsoCol = (i, k, m) => {
    const y = m[1], front = m[0] > 5, az = Math.abs(m[2]);
    if (y < 10) return bot;
    if (o.cima === 'regata') { if (y < 80 || (y < 98 && az > 9 && az < 24)) return az > 25 && y > 66 ? skinOf('tronco') : top; }
    else if (o.cima === 'camiseta') { if (y < 97) return front && y > 50 && y < 66 && az < 24 ? mix(top, top[0] + top[1] + top[2] > 1.6 ? [.1, .1, .12] : WHITE, .75) : top; }
    else if (o.cima === 'time') { if (y < 97) return k % 2 ? top : WHITE; }
    else if (o.cima === 'moletom') { if (y < 100) return front && y > 14 && y < 36 && az < 20 ? mul(top, .8) : top; }
    let c = skinOf('tronco');
    if (front && y > 15 && y < 48 && az < 13) c = mul(c, (i % 2) ? .93 : 1.04); // abdômen
    if (tl >= 1 && front && m[2] > 6 && y > 34 && y < 52) c = bru; if (tl >= 2 && front && m[2] < -4 && y > 52 && y < 74) c = bru;
    return c;
  };
  for (const r of TR) { const u = r[0] > 20 && r[0] < 95; r[1] *= u ? 1.17 : 1.08; r[2] *= u ? 1.17 : 1.06; r[3] *= u ? 1.1 : 1.05; }
  b.loft(TR.map(([y, f, bk, s, w], i) => ring(0, y, 0, f + (y > 10 && y < 98 ? G : 1.2), bk + (y > 10 && y < 98 ? G : 1.2), s + (y > 10 && y < 92 ? G : 1.2), Tn, wmap(w), .05)), torsoCol, { mat: dress ? 0 : 1 });
  if (!dress) { // peitoral marcado
    for (const z of [-1, 1]) b.loft([ring(22, 57, z * 14.5, 5, 6, 12, 8, [[B.che, 1]]), ring(24, 65, z * 15.5, 6.5, 8, 13.5, 8, [[B.che, 1]]), ring(20, 76, z * 15.5, 4, 6, 12, 8, [[B.che, 1]])], tl >= 2 && z < 0 ? bru : mul(skinOf('tronco'), 1.03), { mat: 1, ink: .0 });
  }
  // barra solta da camisa, balança com o osso "hem"
  if (dress) {
    const h = loose ? -12 : -2, fl = loose ? 8.5 : 5, tw = (q) => [[B.pel, .38], [B.hem, .27], [q[2] < 0 ? B.thL : B.thR, .35 * clamp(Math.abs(q[2]) / 12, 0, 1)]], w1 = [[B.abd, .6], [B.pel, .4]], w2 = [[B.pel, .45], [B.hem, .55]];
    b.loft([ring(0, 28, 0, 20 + G, 18 + G, 27.5 + G, Tn, w1, .05), ring(0, 8, 0, 20 + G, 21.5 + G, 29.5 + G, Tn, [[B.pel, .7], [B.hem, .3]], .05), { ...ring(0, h, 0, 20.5 + fl, 22 + fl, 30 + fl, Tn, w2, .05), wv: tw }, { ...ring(0, h + 1.5, 0, 16 + fl, 18 + fl, 25 + fl, Tn, w2, .05), wv: tw }],
      (i, k, m) => o.cima === 'time' && i < 2 ? (k % 2 ? top : WHITE) : i >= 2 ? mul(top, .6) : m[1] < h + 7 && o.cima === 'moletom' ? mul(top, .75) : top, { cap0: false, cap1: false });
  }
  // cintura / cós
  if (!dress) b.loft([ring(0, 4, 0, 19.8, 21.5, 29, Tn, [[B.pel, 1]], .05), ring(0, 15.5, 0, 20.4, 20.5, 28.8, Tn, [[B.pel, 1]], .05)], o.baixo === 'shortluta' ? WHITE : mul(bot, .7), { cap0: false, cap1: false });
  // pescoço e trapézio
  const nk = skinOf('cabeca');
  b.loft([ring(-1, 90, 0, 12, 18, 27, 10, [[B.che, 1]]), ring(0, 99, 0, 11, 14.5, 17, 10, [[B.che, .6], [B.nec, .4]]), ring(1, 107, 0, 11.5, 13.5, 13, 10, [[B.nec, 1]]), ring(2, 118, 0, 11.5, 13.5, 13, 10, [[B.nec, .4], [B.hea, .6]])], (i) => i === 0 && loose ? top : mul(nk, .94), { mat: 1, cap0: false, cap1: false });
  if (o.cima === 'moletom') { // capuz caído e cordão
    b.loft([ring(-9, 88, 0, 8, 13, 23, 10, [[B.che, 1]]), ring(-10, 98, 0, 11, 14, 25, 10, [[B.che, 1]]), ring(-8, 107, 0, 9, 11, 20, 10, [[B.che, .7], [B.nec, .3]]), ring(-6, 104, 0, 4, 6, 13, 10, [[B.che, 1]])], mul(top, .88));
    for (const z of [-6, 6]) b.box(B.chain, [27, 80, z], [1.2, 9, 1.2], WHITE);
  }
  if (o.pescoco === 'corrente') { // corrente: elos em curva, presos no osso que balança
    const cc = hex(o.corPescoco || '#ffcf3a');
    for (let i = 0; i <= 14; i++) { const a = (i / 14) * Math.PI, z = Math.cos(a) * 17, dn = Math.sin(a); b.box(B.chain, [2 + dn * (23 + G) * (dn > .5 ? 1.13 : 1), 102 - dn * 27, z], [2.1, 2.4, 2.1], i % 2 ? cc : mul(cc, .72), { mat: 2 }); }
    b.box(B.chain, [31 + G, 70, 0], [1.6, 6, 5], cc, { mat: 2 });
  }
  // ---- braços ----
  for (const [s, z, part] of [['L', -1, 'bracoE'], ['R', 1, 'bracoD']]) {
    const Z = z * SW, sk = skinOf(part), l = lv[part] || 0, W = (...a) => a.map(([n, k]) => [B[n + (['che'].includes(n) ? '' : s)], k]);
    const AR = [ // y, frente, trás, lado de fora/dentro, peso
      [SY + 13, 5, 6, 6, W(['che', .5], ['sho', .5])], [SY + 8, 13, 14, 13, W(['che', .25], ['sho', .75])], [SY - 2, 17.5, 18, 17, W(['sho', .6], ['ua', .4])], [SY - 15, 17.5, 17.5, 16.5, W(['ua', 1])], [SY - 28, 16.5, 16, 14, W(['ua', 1])],
      [SY - 42, 15, 14.5, 12.5, W(['ua', 1])], [SY - 52, 12, 12, 11.5, W(['ua', .5], ['elb', .5])], [SY - 58, 11.5, 12, 11.5, W(['elb', 1])], [SY - 65, 13, 13, 13, W(['elb', .4], ['fa', .6])], [SY - 76, 14, 13, 13.5, W(['fa', 1])], [SY - 92, 11.5, 11, 11, W(['fa', 1])], [SY - 108, 8.6, 8.6, 8, W(['fa', 1])], [SY - 114, 8.6, 8.6, 8, W(['fa', .4], ['han', .6])]];
    const mk = (g, a, c) => AR.slice(a, c).map(([y, f, bk, sd, w]) => ring(0, y, Z, f + g, bk + g, sd + g, 9, w, .04));
    const wrapC = o.maos === 'faixa' ? WHITE : o.maos === 'luva' ? [.13, .12, .14] : null;
    b.loft(mk(0, 0, 13), (i, k, m) => { if (wrapC && i >= 10) return mul(wrapC, i % 2 ? .9 : 1); if (l === 1 && i === 8 && k < 4) return bru; if (l >= 2 && l < 3 && (i === 8 || i === 3) && k < 6) return bru; return sk; }, { mat: 1 });
    if (o.cima === 'camiseta' || o.cima === 'time') { const R = mk(3.4, 1, 6); R[0] = ring(0, SY + 11, Z - z * 3, 14, 16, 15, 9, W(['che', .4], ['sho', .6])); R.push(ring(0, SY - 41, Z, 12, 12, 10, 9, W(['ua', 1]))); b.loft(R, (i) => o.cima === 'time' ? (i === 4 ? top : i % 2 ? top : WHITE) : i >= 3 ? mul(top, .82) : top, { cap1: false }); }
    if (o.cima === 'moletom') { const R = mk(4.6, 1, 12); b.loft(R, (i) => i >= 9 ? mul(top, .68) : i === 5 || i === 6 ? mul(top, .9) : top, { cap1: false }); }
    // punho fechado
    const y0 = SY - LEN.ua - LEN.fa, hb = [[B['han' + s], 1]], gl = o.maos === 'luva', fw = o.maos === 'faixa';
    const hc = gl ? [.13, .12, .14] : fw ? WHITE : sk;
    b.loft([ring(0, y0 + 3, Z, 8, 8.5, 9, 8, hb, .1), ring(1, y0 - 4, Z, 12, 11, 12.5, 8, hb, .14), ring(2, y0 - 13, Z, 14, 11, 13.5, 8, hb, .16), ring(2, y0 - 21, Z, 12.5, 10, 12, 8, hb, .14)], (i) => i >= 2 && (gl || fw) ? sk : hc, { mat: gl || fw ? 0 : 1 });
    for (let k = 0; k < 4; k++) b.box(B['han' + s], [9.5, y0 - 18.5, Z + (k - 1.5) * 6], [5.6, 4.6, 2.7], mul(sk, k % 2 ? .97 : 1.05), { mat: 1, ink: .35 });
    b.box(B['han' + s], [13, y0 - 9, Z - z * 7], [4, 3.6, 7], mul(sk, 1.02), { mat: 1, ink: .4 });
  }
  // ---- pernas ----
  for (const [s, z, part] of [['L', -1, 'pernaE'], ['R', 1, 'pernaD']]) {
    const Z = z * HW, sk = skinOf(part), l = lv[part] || 0, W = (...a) => a.map(([n, k]) => [B[n + (n === 'pel' ? '' : s)], k]);
    const LR = [
      [4, 15, 17, 13, W(['pel', .6], ['hip', .4])], [-8, 20, 22, 17.5, W(['hip', .7], ['th', .3])], [-22, 21.5, 21, 18.5, W(['th', 1])], [-42, 20, 18.5, 17, W(['th', 1])], [-60, 16.5, 15, 14.5, W(['th', 1])], [-71, 14, 13, 13.2, W(['th', .5], ['kne', .5])], [-79, 14.5, 12, 13, W(['kne', 1])],
      [-88, 12.5, 14, 12.5, W(['kne', .4], ['sh', .6])], [-101, 11.5, 17.5, 13.2, W(['sh', 1])], [-116, 10.5, 14, 11.5, W(['sh', 1])], [-132, 8.6, 9, 8.6, W(['sh', 1])], [-144, 8.2, 9, 8.2, W(['sh', .5], ['foo', .5])], [-150, 8.5, 9.5, 8.5, W(['foo', 1])]];
    const mk = (g, a, c) => LR.slice(a, c).map(([y, f, bk, sd, w], i) => { const e = typeof g === 'function' ? g(i + a) : g; return ring(0, y, Z, f + e, bk + e, sd + e * (y > -12 ? .6 : 1), 10, w, .04); });
    b.loft(mk(0, 0, 13), (i, k) => (l === 1 && i === 7 && k < 4) || (l === 2 && (i === 7 || i === 4) && k < 5) ? bru : sk, { mat: 1 });
    const stripe = (k) => z > 0 ? (k === 2) : (k === 7);
    if (o.baixo === 'bermuda') { const R = mk((i) => 2.5 + i * .75, 0, 7); const e = [[B['kne' + s], .5], [B['cuf' + s], .5]]; R.push(ring(0, -84, Z, 21, 19, 19.5, 10, e, .04), ring(0, -83, Z, 14, 13, 13, 10, e, .04)); b.loft(R, (i, k) => i >= 7 ? mul(bot, .5) : i === 6 ? mul(bot, .8) : i === 3 && k % 9 > 5 ? mul(bot, .86) : bot, { cap1: false }); }
    else if (o.baixo === 'shortluta') { const R = mk((i) => 3 + i * 1.6, 0, 4); const e = [[B['cuf' + s], .7], [B['th' + s], .3]]; R.push(ring(0, -53, Z, 27, 26, 23, 10, e, .04), ring(0, -52, Z, 17, 16, 15, 10, e, .04)); b.loft(R, (i, k) => i >= 4 ? mul(bot, .5) : stripe(k) || i === 3 && k % 2 === 9 ? WHITE : bot, { cap1: false }); }
    else { const sweat = o.baixo === 'moletom'; const R = mk((i) => (sweat ? 4 : 2.2) + (i > 7 ? (sweat ? 2 : 2.6) : 0) - (sweat && i > 10 ? 4.5 : 0), 0, 12); R.push(ring(0, -146, Z, 9, 9, 9, 10, [[B['sh' + s], 1]], .04)); b.loft(R, (i, k) => sweat ? (i >= 10 ? mul(bot, .65) : stripe(k) ? WHITE : bot) : (i >= 10 ? mix(bot, WHITE, .35) : stripe(k) ? mul(bot, .72) : i === 3 || i === 2 ? mix(bot, WHITE, .12) : i === 6 ? mix(bot, WHITE, .2) : bot), { cap1: false }); }
    // pés: origem do tornozelo, frente = +x
    const ay = -4 - LEN.th - LEN.sh, fb = [[B['foo' + s], 1]], g0 = ay - LEN.foot, pc = hex(o.corPes);
    if (o.pes === 'tenis') {
      b.loft([ringX(-14, g0 + 4, ay + 5, 8.5, 8, fb, Z), ringX(-6, g0 + 4, ay + 9, 10, 8, fb, Z), ringX(6, g0 + 4, ay + 5, 10.5, 8, fb, Z), ringX(18, g0 + 4, ay - 1, 11.5, 8, fb, Z), ringX(29, g0 + 4, ay - 4.5, 10, 8, fb, Z), ringX(34, g0 + 4, ay - 6.5, 6, 8, fb, Z)], (i, k, m) => i >= 3 ? mul(pc, .85) : pc);
      b.loft([ringX(-16, g0, g0 + 5.5, 9, 8, fb, Z), ringX(0, g0, g0 + 5, 11, 8, fb, Z), ringX(20, g0, g0 + 5, 12.5, 8, fb, Z), ringX(31, g0, g0 + 5.5, 11, 8, fb, Z), ringX(37, g0 + 1.5, g0 + 6, 6, 8, fb, Z)], WHITE);
      for (const x of [6, 11, 16]) b.box(B['foo' + s], [x, ay + 4.5 - (x - 6) * .42, Z], [1.3, 1.4, 6.5], WHITE, { ink: 0 });
      b.loft([ring(-1, ay + 4, Z, 10, 10, 9.8, 8, fb), ring(-1, ay + 15, Z, 10.2, 10.6, 10, 8, [[B['sh' + s], 1]])], WHITE, { cap0: false, cap1: false, ink: .5 });
    } else {
      const up = o.pes === 'chinelo' ? 4 : 0;
      b.loft([ringX(-12, g0 + up, ay + 2, 7.5, 8, fb, Z), ringX(-4, g0 + up, ay + 7, 9, 8, fb, Z), ringX(8, g0 + up, ay + 2, 9.5, 8, fb, Z), ringX(18, g0 + up, ay - 3, 11, 8, fb, Z), ringX(26, g0 + up, ay - 6 + up * .5, 10, 8, fb, Z)], sk, { mat: 1 });
      for (let k = 0; k < 5; k++) b.box(B['foo' + s], [28 - k * 1.3, g0 + up + 3, Z - z * (8 - k * 4.1)], [k ? 4 : 5.4, 2.8, k ? 1.8 : 2.8], mul(sk, 1.04), { mat: 1, ink: .3 });
      if (up) { b.loft([ringX(-16, g0, g0 + 4, 8.5, 8, fb, Z), ringX(2, g0, g0 + 4, 10, 8, fb, Z), ringX(20, g0, g0 + 4, 13, 8, fb, Z), ringX(34, g0, g0 + 4, 9, 8, fb, Z)], mul(pc, .75)); for (const q of [-1, 1]) b.box(B['foo' + s], [14, ay - .5, Z + q * 6], [8, 1.8, 2.4], pc, { rot: -22, ink: .5 }); }
    }
  }
  // ---- cabeça ----
  const hs = skinOf('cabeca'), hl = lv.cabeca || 0, H1 = [[B.hea, 1]], hcol = hex(o.corCabelo), n = 14;
  const fcol = (i, k, m) => { const y = m[1] - HY, fr = m[0] > 8; if (hl >= 1 && fr && m[2] > 9 && y > 10 && y < 22) return mix(hs, [.8, .15, .15], .4); if (hl >= 2 && fr && m[2] < -3 && y > 17 && y < 34) return bru; if (o.cabelo === 'careca' ? 0 : y > 34 && m[0] < 12) return mul(hcol, .9); return hs; };
  b.loft(HEAD.map(([y, f, bk, s]) => ring(2, HY + y, 0, f, bk, s, n, H1, .06)), fcol, { mat: 1 });
  // mandíbula e nariz
  b.box(B.hea, [17.6, HY + .5, 0], [4, 3.6, 6], hs, { mat: 1, t: [1.1, 1.15], ink: 0 });
  b.tris([[21, HY + 25, 0], [22, HY + 12, -5.4], [22, HY + 12, 5.4], [30.5, HY + 13.5, -2.4], [30.5, HY + 13.5, 2.4], [21, HY + 10, 0]], Array(6).fill(H1), [[0, 1, 3], [0, 3, 4], [0, 4, 2], [1, 5, 3], [3, 5, 4], [4, 5, 2]], mul(hs, 1.04), { mat: 1, ink: .4 });
  for (const z of [-1, 1]) { // orelha, olho, sobrancelha
    b.box(B.hea, [-1, HY + 18, z * 19], [4, 6.5, 2], mul(hs, .95), { mat: 1, t: [1.1, 1] });
    const s = z < 0 ? 'L' : 'R', ex = 21.2, puff = hl >= 2 && z < 0;
    b.box(B['eye' + s], [ex, HY + 20, z * 8.2], [2.3, puff ? 2 : 3.6, 5], [.97, .96, .93], { mat: 3, jit: 0, ink: .55, t: [1, .85] });
    b.box(B['eye' + s], [ex + 2.2, HY + 19.7, z * 7.2], [.6, puff ? 1.6 : 2.9, 2.1], [.08, .05, .04], { mat: 3, jit: 0, ink: 0 });
    b.box(B['eye' + s], [ex + 2.8, HY + 21, z * 7.2 + .7], [.2, .8, .7], [1, 1, 1], { mat: 3, jit: 0, ink: 0 });
    if (puff) b.box(B.hea, [21.4, HY + 24, z * 8.4], [3, 2.6, 6], bru, { mat: 1, ink: 0 });
    b.box(B['brow' + s], [22.6, HY + 26.4, z * 8.4], [2.4, 1.7, 6.2], o.cabelo === 'careca' ? mul(hcol, .9) : mul(hcol, .8), { ink: 0, t: [1, .9] });
  }
  b.box(B.mou, [20.8, HY + 6, 0], [1.7, 3.6, 6.6], [.24, .05, .06], { mat: 3, jit: 0, ink: 0, t: [1, 1] });
  b.box(B.mou, [21.7, HY + 8.2, 0], [1.2, 1.3, 5.6], [.96, .94, .9], { mat: 3, jit: 0, ink: 0 });
  b.box(B.mou, [21.2, HY + 2.2, 0], [1.9, 1.1, 6], mix(hs, [.6, .2, .2], .4), { mat: 1, ink: 0 });
  if (hl >= 3) b.box(B.hea, [22.3, HY + 31, 5], [.8, 3.4, 1.2], [.6, .05, .06], { ink: 0, rot: 12 });
  // barba
  const beard = (lo, hi, amax, g) => { const N = 9, R = []; for (let j = 0; j <= 3; j++) { const pts = []; for (let k = 0; k < N; k++) { const a = lerp(-amax, amax, k / (N - 1)) * D, y = lerp(lo, hi(Math.abs(a / D)), j / 3), [f, bk, s] = headR(y), c = Math.cos(a); pts.push([2 + c * ((c > 0 ? f : bk) + g) + (j < 1 ? 1 : 0), HY + y, Math.sin(a) * (s + g)]); } for (let k = N - 1; k >= 0; k--) { const q = pts[k]; pts.push([q[0] - Math.sign(q[0]) * 3, q[1], q[2] * .9]); } R.push({ pts, w: H1 }); } b.loft(R, mul(hcol, .92), { ink: .4 }); };
  if (o.rosto === 'barba') { beard(-6, (a) => a < 30 ? 1 : a < 60 ? 8 : 17, 95, 1.8); b.box(B.hea, [22.2, HY + 10.6, 0], [1.8, 1.7, 8.4], mul(hcol, .92), { ink: 0 }); }
  if (o.rosto === 'cavanhaque') { b.box(B.hea, [18.6, HY - 2.4, 0], [4.2, 4.4, 4.6], mul(hcol, .92), { t: [1, 1.2], ink: .4 }); b.box(B.hea, [22.2, HY + 10.6, 0], [1.8, 1.5, 7.4], mul(hcol, .92), { ink: 0 }); }
  if (o.rosto === 'bigode') { for (const z of [-1, 1]) b.box(B.hea, [23, HY + 10, z * 4.6], [2.4, 2.2, 5], mul(hcol, .95), { ink: .3 }); }
  // cabelo e o que vai na cabeça
  const hat = o.cabeca, cap = hex(o.corCabeca), covered = hat === 'touca' || hat === 'bone';
  if (o.cabelo === 'curto' || o.cabelo === 'rabo' || (covered && ['black', 'moicano', 'tranca'].includes(o.cabelo))) shell(b, B.hea, hcol, covered ? 1 : (t, k) => 2.4 + (k % 2) * 1.1, hairLow);
  else if (o.cabelo === 'moicano') { shell(b, B.hea, mix(hs, hcol, .55), .7, hairLow); for (let i = 0; i < 7; i++) { const a = lerp(52, 166, i / 6) * D; b.box(B.hea, [2 + Math.cos(a) * 22, HY + 24 + Math.sin(a) * 27, 0], [5, 11 + Math.sin(a) * 4, 3.6], mul(hcol, i % 2 ? 1 : 1.25), { rot: a / D - 90, t: [.45, .4] }); } }
  else if (o.cabelo === 'tranca') { shell(b, B.hea, (i, k) => k % 2 ? hcol : mix(hcol, hs, .55), (t, k) => 1 + (k % 2) * 2.2, hairLow); for (const z of [-10, -4, 4, 10]) b.box(B.tail, [-20, HY + 2, z], [2.6, 10, 2.4], hcol, { t: [1, 1] }); }
  else if (o.cabelo === 'black') { const R = []; for (let j = 0; j <= 7; j++) { const a = lerp(-52, 88, j / 7) * D, r = Math.cos(a); R.push(ring(-4, HY + 34 + Math.sin(a) * 27, 0, 26 * r, 32 * r, 32 * r, 13, H1, .03)); } b.loft(R, (i, k) => mul(hcol, (i + k) % 3 ? 1 : 1.35), { jit: .14 }); }
  if (o.cabelo === 'rabo') { b.box(B.tail, [-22, HY + 30, 0], [4, 3.4, 4], mul(hcol, 1.5)); b.loft([ring(-24, HY + 30, 0, 4, 4, 4, 7, [[B.tail, 1]]), ring(-31, HY + 24, 0, 6.5, 6.5, 7, 7, [[B.tail, 1]]), ring(-34, HY + 8, 0, 6, 6, 6.5, 7, [[B.tail, 1]]), ring(-32, HY - 10, 0, 1.5, 1.5, 1.5, 7, [[B.tail, 1]])], hcol); }
  if (hat === 'bone') { shell(b, B.hea, (i, k) => k % 4 === 0 ? mul(cap, .85) : cap, 3.6, (a) => a < 40 ? 32 : 28); b.loft([ringX(-20, HY + 26, HY + 30, 15, 8, H1), ringX(-32, HY + 23, HY + 26.5, 14.5, 8, H1), ringX(-41, HY + 19, HY + 22, 9, 8, H1)], mul(cap, .75)); b.box(B.hea, [23.5, HY + 34, 0], [1.4, 2.4, 9], mul(cap, .7), { ink: .3 }); b.box(B.hea, [0, HY + 53.5, 0], [2.6, 1.4, 2.6], mul(cap, .8)); }
  if (hat === 'touca') { shell(b, B.hea, (i, k) => k % 2 ? cap : mul(cap, .88), 3.6, () => 30, { top: 51 }); shell(b, B.hea, mul(cap, .74), 4.6, () => 27, { top: 36, rows: 1 }); }
  if (hat === 'bandana') { const R = [28, 31, 36].map((y) => { const [f, bk, s] = headR(y); return ring(2, HY + y, 0, f + 3.4, bk + 3.4, s + 3.4, n, H1, .05); }); b.loft(R, (i, k) => k % 3 ? cap : mul(cap, .8), { cap0: false, cap1: false }); for (const z of [2, 9]) b.loft([ring(-24, HY + 32, z, 2, 2, 3, 6, [[B.band, 1]]), ring(-30, HY + 22, z, 1.5, 1.5, 4, 6, [[B.band, 1]]), ring(-34, HY + 6, z, 1.2, 1.2, 3.4, 6, [[B.band, 1]])], z > 5 ? cap : mul(cap, .85)); b.box(B.hea, [-25, HY + 32, 4], [3, 3.6, 3.6], mul(cap, .8)); }
  return b.geo();
}

// ================= materiais =================
const U = { // valores divididos por todos os materiais
  uKey: { value: V(-.5, .7, .6).normalize() }, uKeyC: { value: new T.Color(1, 1, 1) }, uSha: { value: new T.Color(.4, .4, .6) }, uRim: { value: V(.7, .4, -.6).normalize() }, uRimC: { value: new T.Color(1, .6, .2) }, uFloorC: { value: new T.Color(.3, .15, .05) }, uCam: { value: V(0, 0, 1000) }, uDim: { value: 0 }
};
const VS = `
#include <skinning_pars_vertex>
attribute vec2 aM; attribute vec3 color; varying vec3 vC, vW; varying vec2 vM; uniform float uInk; uniform vec4 uGlow; varying float vG;
#ifdef SHADOW
uniform vec3 uSun;
#endif
void main(){
  vec3 transformed = position; vec3 objectNormal = normal;
  #ifdef USE_SKINNING
  mat4 boneMatX = getBoneMatrix(skinIndex.x), boneMatY = getBoneMatrix(skinIndex.y), boneMatZ = getBoneMatrix(skinIndex.z), boneMatW = getBoneMatrix(skinIndex.w);
  mat4 sk = skinWeight.x*boneMatX + skinWeight.y*boneMatY + skinWeight.z*boneMatZ + skinWeight.w*boneMatW;
  sk = bindMatrixInverse * sk * bindMatrix;
  transformed = (sk * vec4(transformed,1.)).xyz; objectNormal = normalize((sk * vec4(objectNormal,0.)).xyz);
  #endif
  float id = skinIndex.x; vG = 0.; for (int i=0;i<4;i++) if (abs(id-uGlow[i])<.5) vG = 1.;
  transformed += objectNormal * uInk * aM.y;
  vec4 w = modelMatrix * vec4(transformed,1.);
  #ifdef SHADOW
  w.xz -= uSun.xz * max(w.y,0.) / uSun.y; w.y = .3;
  #endif
  #ifdef MIRROR
  w.y = -w.y;
  #endif
  vW = w.xyz; vC = color; vM = aM; gl_Position = projectionMatrix * viewMatrix * w;
}`;
const FS = `
varying vec3 vC, vW; varying vec2 vM; varying float vG; uniform vec3 uKey,uKeyC,uSha,uRim,uRimC,uFloorC,uCam; uniform float uDim,uFlash,uGlowK;
void main(){
  vec3 n = normalize(cross(dFdx(vW), dFdy(vW))); vec3 v = normalize(uCam - vW); float hy = vW.y;
  #ifdef MIRROR
  n.y = -n.y; v.y = -v.y; hy = -hy;
  #endif
  if (dot(n,v) < 0.) n = -n;
  float d = dot(n,uKey);
  float b1 = smoothstep(-.12,.06,d), b2 = smoothstep(.42,.6,d), b3 = smoothstep(.8,.95,d);
  vec3 sh = vC*uSha, md = vC*mix(uSha,uKeyC,.68), lt = vC*uKeyC*1.04;
  vec3 c = mix(sh, md, b1); c = mix(c, lt, b2); c += vC*uKeyC*.16*b3;
  c *= .92 + .16*(d*.5+.5);
  c += uFloorC * vC * max(-n.y,0.) * smoothstep(190.,0.,hy) * 1.6;
  c *= mix(.78,1.,smoothstep(-5.,95.,hy));
  float fr = 1.-max(dot(n,v),0.); float rm = smoothstep(.38,.75,fr) * smoothstep(-.05,.45,dot(n,uRim));
  c += uRimC * rm * (.35+.65*vC) * 1.05;
  if (vM.x > .5 && vM.x < 1.5) { vec3 h = normalize(uKey+v); c += uKeyC * smoothstep(.93,.985,dot(n,h)) * .2; }
  if (vM.x > 1.5 && vM.x < 2.5) { vec3 h = normalize(uKey+v); c += uKeyC * smoothstep(.72,.95,dot(n,h)) * .75; }
  if (vM.x > 2.5) c = vC * mix(uSha,uKeyC,.8);
  c = mix(c, vec3(1.,.5,.12)*1.25, vG*uGlowK); c = mix(c, vec3(1.), uFlash);
  float a = 1.;
  #ifdef MIRROR
  a = uMir * smoothstep(210.,0.,hy); 
  #endif
  gl_FragColor = vec4(c, a);
}`;
const fsMir = FS.replace('varying vec3 vC', 'uniform float uMir; varying vec3 vC');
const mats = () => {
  const own = { uFlash: { value: 0 }, uGlowK: { value: 0 }, uGlow: { value: new T.Vector4(-1, -1, -1, -1) } };
  const base = { ...U, ...own };
  return { own,
    body: new T.ShaderMaterial({ uniforms: { ...base, uInk: { value: 0 } }, vertexShader: VS, fragmentShader: FS }),
    ink: new T.ShaderMaterial({ uniforms: { ...base, uInk: { value: 1.9 } }, vertexShader: VS, fragmentShader: 'varying vec3 vC; void main(){ gl_FragColor = vec4(vC*.10+vec3(.018,.012,.02),1.); }', side: T.BackSide }),
    shadow: new T.ShaderMaterial({ defines: { SHADOW: 1 }, uniforms: { ...base, uInk: { value: 0 }, uSun: { value: V(.25, 1, .4) } }, vertexShader: VS, fragmentShader: 'varying vec3 vW; void main(){ gl_FragColor = vec4(.01,.0,.03,.5); }', transparent: true, depthWrite: false, depthTest: false, side: T.DoubleSide, stencilWrite: true, stencilFunc: T.EqualStencilFunc, stencilRef: 0, stencilZPass: T.IncrementStencilOp }),
    pre: new T.ShaderMaterial({ defines: { MIRROR: 1 }, uniforms: { ...base, uInk: { value: 0 } }, vertexShader: VS, fragmentShader: 'void main(){ gl_FragColor = vec4(0.); }', colorWrite: false, side: T.DoubleSide }),
    mir: new T.ShaderMaterial({ defines: { MIRROR: 1 }, uniforms: { ...base, uInk: { value: 0 }, uMir: G.mir }, vertexShader: VS, fragmentShader: fsMir, transparent: true, depthWrite: false, depthFunc: T.LessEqualDepth, side: T.DoubleSide }) };
};

// uma malha com ossos soltos (sem hierarquia): serve pro lutador e pros objetos
class Rig {
  constructor(geo, rest) {
    this.root = new T.Group(); this.back = new T.Group(); this.bones = rest.map((r) => { const b = new T.Bone(); b.position.set(...r); this.root.add(b); return b; });
    this.root.updateMatrixWorld(true); this.skel = new T.Skeleton(this.bones); this.m = mats(); this.meshes = [];
    const add = (mat, par, ord) => { const q = new T.SkinnedMesh(geo, mat); q.frustumCulled = false; q.renderOrder = ord; q.bind(this.skel, new T.Matrix4()); q.matrixAutoUpdate = false; par.add(q); this.meshes.push(q); };
    add(this.m.pre, this.back, 1); add(this.m.mir, this.back, 2); add(this.m.shadow, this.back, 3); add(this.m.ink, this.root, 1); add(this.m.body, this.root, 2);
    G.back.add(this.back); G.front.add(this.root); this.show(false);
  }
  setGeo(g) { const o = this.meshes[0].geometry; for (const m of this.meshes) m.geometry = g; if (o !== g) o.dispose(); }
  show(v) { this.root.visible = this.back.visible = v; }
  // os ossos ficam no espaço do root; "back" copia o root
  sync() { this.back.position.copy(this.root.position); this.back.quaternion.copy(this.root.quaternion); this.back.scale.copy(this.root.scale); }
  dispose() { G.back.remove(this.back); G.front.remove(this.root); this.meshes[0].geometry.dispose(); this.skel.dispose(); }
}

// ================= lutador =================
const XD = { y: 0, r: 0, hy: 0, hr: 0, sq: 0, fab: 16, bab: 18, fyw: 6, byw: 6, ffb: 16, bfb: 18, ffy: -6, bfy: -8, la: 7, lb: 9 }; // extras 3D de cada pose e o valor padrão
const swing = () => ({ a: 0, v: 0 });
const spr = (s, tg, k, c, dt) => { s.v += ((tg - s.a) * k - s.v * c) * dt; s.a = clamp(s.a + s.v * dt, -95, 95); return s.a; };
class Fighter3 {
  constructor() { this.key = ''; this.rig = null; this.tail = swing(); this.hem = swing(); this.chain = swing(); this.ex = { bt: 0, by: 0, e: 1, m: .2, w: 1 }; this.px = null; this.vx = 0; this.blink = 2; this.used = 0; this.hitT = 0; }
  prepare(f) {
    const PM = { cabeca: 120, tronco: 150, bracoE: 70, bracoD: 70, pernaE: 80, pernaD: 80 }, lv = {};
    for (const k in PM) { const h = f.parts ? f.parts[k] / PM[k] : 1; lv[k] = h <= 0 ? 3 : h < .35 ? 2 : h < .65 ? 1 : 0; }
    const key = JSON.stringify(f.outfit) + JSON.stringify(lv); if (key === this.key) return; this.key = key;
    const g = buildBody(f.outfit, lv); if (this.rig) this.rig.setGeo(g); else this.rig = new Rig(g, BN.map((n) => REST[n]));
  }
  // transforma os ângulos da pose em ossos
  pose(f, pose, dt, x, scale, cheat, extraYaw) {
    const R = this.rig, bn = R.bones, P = (n) => bn[B[n]], g = (k) => pose[k] === undefined ? XD[k] : pose[k], s = f.lead === 'R' ? -1 : 1; // s=1: esquerda na frente
    const fs = s > 0 ? 'L' : 'R', bs = s > 0 ? 'R' : 'L', zs = { L: -1, R: 1 }, now = performance.now() / 1000;
    const open = (s > 0) === (f.face > 0), stance = open ? 30 : 13; // peito virado pra câmera abre mais
    const hipY = -s * (stance * .7 + g('y') * .45), cheY = -s * (stance + g('y')), t = pose.t, roll = s * g('r');
    const qP = qz(-t * .35).multiply(qy(hipY)), qA = qz(-t * .75).multiply(qy(lerp(hipY, cheY, .5))).multiply(qx(roll * .5)), qC = qz(-t).multiply(qy(cheY)).multiply(qx(roll));
    // pernas primeiro, pra achar a altura do quadril
    const legs = {}; let low = 1e9;
    for (const [k, sd, ab] of [['fl', fs, g('la')], ['bl', bs, g('lb')]]) {
      const z = zs[sd], a1 = pose[k][0], a2 = pose[k][1], out = qx(-z * ab), qT = out.clone().multiply(qz(a1)), qS = qx(-z * ab * .5).multiply(qz(a1 + a2));
      const hip = V(0, -4, z * HW).applyQuaternion(qP), kne = V(0, -LEN.th, 0).applyQuaternion(qT).add(hip), ank = V(0, -LEN.sh, 0).applyQuaternion(qS).add(kne);
      legs[sd] = { hip, kne, ank, qT, qS, a: a1 + a2, z, lead: k === 'fl' }; low = Math.min(low, ank.y, kne.y - 3);
    }
    const lying = this.lie(f), hy = lerp(-low + LEN.foot - (pose.dy || 0) - g('sq'), 128, lying.k);
    const pp = V(0, hy, 0);
    P('pel').position.copy(pp); P('pel').quaternion.copy(qP);
    const abd = V(0, 30, 0).applyQuaternion(qP).add(pp), che = V(0, 28, 0).applyQuaternion(qA).add(abd);
    P('abd').position.copy(abd); P('abd').quaternion.copy(qA); P('che').position.copy(che); P('che').quaternion.copy(qC);
    for (const sd of 'LR') {
      const l = legs[sd]; for (const q of [l.hip, l.kne, l.ank]) q.y += hy;
      const h = l.ank.y - LEN.foot, air = clamp((h - 3) / 34, 0, 1);
      const qF = qy(-l.z * (l.lead ? 6 : 26) * (1 - air)).multiply(qz(lerp(clamp(-h * 1.6, -30, 0), l.a - (l.a > 35 ? 8 : -28), air)));
      P('hip' + sd).position.copy(l.hip); P('hip' + sd).quaternion.copy(qP).slerp(l.qT, .5); P('th' + sd).position.copy(l.hip); P('th' + sd).quaternion.copy(l.qT);
      P('kne' + sd).position.copy(l.kne); P('kne' + sd).quaternion.copy(l.qT).slerp(l.qS, .5); P('sh' + sd).position.copy(l.kne); P('sh' + sd).quaternion.copy(l.qS);
      P('foo' + sd).position.copy(l.ank); P('foo' + sd).quaternion.copy(qF);
      P('cuf' + sd).position.set(0, -LEN.th * .55, 0).applyQuaternion(l.qT).add(l.hip); P('cuf' + sd).quaternion.copy(qz(this.hem.a * .5)).multiply(l.qT);
    }
    for (const [k, sd, ab, yw, fb, fy] of [['fa', fs, g('fab'), g('fyw'), g('ffb'), g('ffy')], ['ba', bs, g('bab'), g('byw'), g('bfb'), g('bfy')]]) {
      const z = zs[sd], a1 = pose[k][0], a2 = pose[k][1];
      const qU = qy(-z * yw).multiply(qx(-z * ab)).multiply(qz(a1)), qL = qy(-z * fy).multiply(qx(-z * fb)).multiply(qz(a1 + a2));
      const sh = V(0, SY - 58, z * SW).applyQuaternion(qC).add(che), el = V(0, -LEN.ua, 0).applyQuaternion(qU).add(sh), wr = V(0, -LEN.fa, 0).applyQuaternion(qL).add(el);
      P('sho' + sd).position.copy(sh); P('sho' + sd).quaternion.copy(qC).slerp(qU, .5); P('ua' + sd).position.copy(sh); P('ua' + sd).quaternion.copy(qU);
      P('elb' + sd).position.copy(el); P('elb' + sd).quaternion.copy(qU).slerp(qL, .5); P('fa' + sd).position.copy(el); P('fa' + sd).quaternion.copy(qL); P('han' + sd).position.copy(wr); P('han' + sd).quaternion.copy(qL);
    }
    // cabeça olha pro oponente, com folga no golpe
    const nec = V(0, 44, 0).applyQuaternion(qC).add(che), look = -s * g('hy') + (open ? -6 : 0) * f.face, qH = qz(-(t * .45 + pose.hd * .8)).multiply(qy(look)).multiply(qx(g('hr') * s)), qN = qC.clone().slerp(qH, .5), hea = V(2, 10, 0).applyQuaternion(qN).add(nec);
    P('nec').position.copy(nec); P('nec').quaternion.copy(qN); P('hea').position.copy(hea); P('hea').quaternion.copy(qH); P('hea').scale.setScalar(HS);
    const onHead = (n, q, sc) => { const r = REST[n], b = P(n); b.position.set(r[0] - 2, r[1] - 112, r[2]).multiplyScalar(HS).applyQuaternion(qH).add(hea); b.quaternion.copy(qH); if (q) b.quaternion.multiply(q); b.scale.set(...(sc || [1, 1, 1])).multiplyScalar(HS); return b; };
    // coisas que balançam
    if (dt > 0) { const nx = x * f.face; if (this.px === null || Math.abs(nx - this.px) > 150) this.px = nx; const v = (nx - this.px) / dt; this.px = nx; this.vx = lerp(this.vx, v, .3); const wv = this.vx * .09 + (t - (this.pt || 0)) / dt * .03 + (pose.hd - (this.ph || 0)) / dt * .03; this.pt = t; this.ph = pose.hd; spr(this.tail, -wv + Math.sin(now * 2) * 3, 90, 7, dt); spr(this.hem, -wv * .6 + Math.sin(now * 2.4) * 2, 110, 9, dt); spr(this.chain, -wv * .5, 130, 8, dt); }
    onHead('tail', qz(this.tail.a)); onHead('band', qz(this.tail.a * 1.25).multiply(qx(Math.sin(now * 5) * 5))); P('jaw').position.copy(hea); P('jaw').quaternion.copy(qH);
    P('hem').position.set(0, 12, 0).applyQuaternion(qP).add(pp); P('hem').quaternion.copy(qz(clamp(this.hem.a * .55, -22, 22))).multiply(qP);
    P('chain').position.set(2, 40, 0).applyQuaternion(qC).add(che); P('chain').quaternion.copy(qC).multiply(qz(clamp(this.chain.a * .5 + (t > 0 ? t * .5 : 0), -6, 40)));
    // expressão
    const E = this.express(f, now), ex = this.ex, kk = dt > 0 ? Math.min(1, dt * 22) : 1; for (const k in E) ex[k] = lerp(ex[k], E[k], kk);
    if (dt > 0) { this.blink -= dt; if (this.blink < -.12) this.blink = 1.5 + Math.random() * 3; } const ey = this.blink < 0 ? .1 : ex.e;
    for (const [sd, z] of [['L', -1], ['R', 1]]) { const bw = onHead('brow' + sd, qx(-z * ex.bt)); bw.position.add(V(0, ex.by, 0).applyQuaternion(qH)); onHead('eye' + sd, null, [1, Math.max(.08, ey), 1]); }
    onHead('mou', null, [1, ex.m, ex.w]);
    // corpo inteiro
    const root = R.root, spin = f.st === 'attack' && f.atk && f.atk.spin && f.t < f.atk.st ? 360 * (1 - Math.cos(Math.PI * f.t / f.atk.st)) / 2 : 0;
    root.position.set(x, 0, 0); root.scale.setScalar(scale || 1);
    root.quaternion.copy(qy((f.face > 0 ? -cheat : 180 + cheat) - spin * s + (extraYaw || 0))).multiply(qz(lying.k * 86));
    if (lying.k) root.position.x += f.face * 70 * lying.k; root.position.y = lying.hop + lying.k * 25;
    // brilho do golpe forte e flash do impacto
    const u = R.m.own; u.uGlowK.value = f.glow > 0 && f.glowLimb ? .45 + Math.sin(now * 28) * .2 : 0;
    if (f.glowLimb) { const sd = f.glowLimb[0] === 'f' ? fs : bs; if (f.glowLimb[1] === 'a') u.uGlow.value.set(B['fa' + sd], B['han' + sd], -1, -1); else u.uGlow.value.set(B['sh' + sd], B['foo' + sd], -1, -1); }
    u.uFlash.value = f.squash > .15 ? .55 : 0;
    R.sync(); R.show(true);
  }
  lie(f) {
    if (f.st === 'ko' || f.st === 'down') { const k = clamp(f.t / .42, 0, 1), e = k * k; const b = f.t > .42 && f.t < .72 ? Math.sin((f.t - .42) / .3 * Math.PI) * 11 : 0; return { k: e, hop: b + Math.sin(k * Math.PI) * 34 }; }
    if (f.st === 'getup') { const k = 1 - clamp(f.t / .7, 0, 1); return { k: k * k * (3 - 2 * k), hop: 0 }; }
    return { k: 0, hop: 0 };
  }
  express(f, now) { // bt inclina a sobrancelha, by sobe, e olho, m abre a boca, w largura da boca
    switch (f.st) {
      case 'hit': return { bt: -16, by: 3, e: .12, m: 1.5, w: 1.05 };
      case 'ko': case 'down': return { bt: -12, by: 2, e: .08, m: .9, w: .8 };
      case 'stun': return { bt: -14, by: 2.5, e: .55, m: .9, w: .7 };
      case 'attack': return f.atk && (f.atk.strong || f.atk.special) ? { bt: 24, by: -2.5, e: 1.1, m: 1.7, w: 1.1 } : { bt: 20, by: -2, e: .85, m: .7, w: 1.05 };
      case 'taunt': return { bt: 12, by: 1.5, e: 1, m: .5 + Math.abs(Math.sin(now * 13)) * 1, w: 1.05 };
      case 'win': return { bt: 4, by: 2.5, e: .8, m: 1.15, w: 1.35 };
      case 'blockstun': case 'getup': return { bt: 20, by: -2, e: .4, m: .5, w: 1.2 };
    }
    if (f.parts && f.stam < 30) return { bt: -8, by: 1, e: .65, m: .7 + Math.sin(now * 6) * .3, w: .75 };
    return { bt: 17, by: -1.6, e: .72, m: .1, w: .95 };
  }
}

// ================= cenários =================
// luz: direção/cor principal, cor da sombra, luz de trás. pontos: luzes do desenho [u, v, raio, cor, tipo]
const SC = [
  { floor: .765, key: [.35, .75, .7], keyC: '#ffd9a8', sha: '#46587e', rim: [.85, .5, -.5], rimC: '#ff9a3c', fl: '#7a3e10', mir: .3, rain: 1, far: [[[250, 0], [620, 0], [600, 60], [530, 70], [520, 180], [250, 180]]], pts: [[.878, .08, .10, '#ffa53a', 'poste'], [.41, .49, .16, '#ff9a30', 'fixa'], [.625, .72, .05, '#4af0ff', 'neon']], props: ['caixote', 'garrafas', 'cone', 'caixote'] },
  { floor: .69, key: [-.15, .85, .6], keyC: '#ffdca0', sha: '#6a4a48', rim: [0, .8, -.6], rimC: '#ffb040', fl: '#8a4a10', mir: .28, dust: 1, far: [], pts: [[.48, .205, .14, '#ffb84a', 'lampada'], [.652, .265, .05, '#7affb0', 'tv']], props: ['cadeira', 'garrafas', 'mesa', 'cadeira'] },
  { floor: .68, key: [-.6, .6, .65], keyC: '#ffd2b0', sha: '#52407c', rim: [.7, .7, -.5], rimC: '#c06aff', fl: '#6a3018', mir: .26, smoke: [.275, .57], far: [[[185, 0], [750, 0], [750, 230], [185, 230]]], pts: [[.06, .4, .10, '#ff9a30', 'lampada'], [.79, .095, .06, '#e8c8ff', 'fixa'], [.275, .60, .05, '#ff5a20', 'brasa']], props: ['balde', 'caixote', 'vaso', 'garrafas'] },
  { floor: .665, key: [-.5, .8, .6], keyC: '#dfe6e8', sha: '#3e5a78', rim: [.8, .7, -.5], rimC: '#a8d8ff', fl: '#24465a', mir: .32, rain: .7, far: [[[0, 0], [800, 0], [800, 100], [620, 110], [250, 110], [0, 130]]], pts: [[.142, .11, .12, '#dff0ff', 'refletor'], [.862, .108, .12, '#dff0ff', 'refletor2']], props: ['cone', 'caixote', 'garrafas', 'cone'] }];

const BGF = `
varying vec2 vS; uniform sampler2D uMap, uDep; uniform vec2 uRes; uniform vec4 uTf; uniform float uAsp, uCx, uFloor, uT, uDim, uBlur; uniform vec4 uP[3]; uniform vec3 uPC[3];
vec2 mir(vec2 u){ u.x = abs(mod(u.x+1.,2.)-1.); u.y = clamp(u.y,.002,.998); return u; }
void main(){
  vec2 px = vec2(vS.x, 1.-vS.y)*uRes; float lx = (px.x-uRes.x*.5)/uTf.z, wy = (px.y-uTf.y)/uTf.z; float v = (wy+656.)/800.; float IW = 800.*uAsp;
  float fx = clamp((v-uFloor)/(.82-uFloor),0.,3.); float s = v > uFloor ? mix(.5,1.,fx) : .5;
  float u0 = (lx+(uCx-600.)*s)/IW+.5;
  if (v < uFloor) { float d = texture2D(uDep, mir(vec2(u0,v))).r; s = .5 - .32*d; u0 = (lx+(uCx-600.)*s)/IW+.5; }
  vec2 uv = vec2(u0,v); float fl = smoothstep(uFloor,uFloor+.04,v);
  uv.x += fl*(sin(v*420.+uT*2.1)*.0011+sin(v*170.-uT*1.3)*.0009)*(.4+fx*.4);
  uv = mir(uv); vec3 c = texture2D(uMap, vec2(uv.x,1.-uv.y), uBlur*(1.-fl*.5)).rgb;
  c *= mix(1., .72, smoothstep(.86,1.05,v));
  for (int i=0;i<3;i++){ vec2 q = vec2((u0-uP[i].x)*uAsp, v-uP[i].y); float r = length(q)/uP[i].z; float k = uP[i].w; float lum = dot(c,vec3(.33));
    c += uPC[i]*exp(-r*r*2.2)*.34*k; float core = exp(-r*r*7.); c *= 1.+core*(k-1.)*.7;
    if (v>uFloor) { float rx = abs(u0-uP[i].x)*uAsp/(uP[i].z*.55); c *= 1.+exp(-rx*rx)*(k-1.)*.5*fl; } }
  float g = dot(c,vec3(.3,.59,.11)); c = mix(c, vec3(g)*vec3(.8,.75,1.), uDim*.55); c *= 1.-uDim*.72;
  vec2 vg = vS-.5; c *= 1.-dot(vg,vg)*.55; gl_FragColor = vec4(c,1.);
}`;

// ---- objetos: cada pedaço é um osso, então quebra sem criar nada novo ----
function buildProps(list) {
  seed = 41; const b = new Builder(), rest = [[0, -999, 0]], items = [];
  const WOOD = hex('#a8713c'), PL = hex('#e9e6dc'), bott = [hex('#3f7a3a'), hex('#7a4a1c'), hex('#2f6a5a')];
  const X = [128, 330, 872, 1076], Z = [-78, -120, -122, -74];
  const piece = (it, p) => { rest.push(p); const i = rest.length - 1; it.pc.push(i); return i; };
  list.forEach((k, n) => {
    const x = X[n], z = Z[n], it = { k, x, pc: [], broken: false }; items.push(it);
    if (k === 'caixote') { const h = 31, y = 32; for (const sd of [[0, 0, 1], [0, 0, -1], [1, 0, 0], [-1, 0, 0]]) for (const j of [-1, 0, 1]) { const i = piece(it, [x + sd[0] * h, y + j * 20, z + sd[2] * h]); b.box(i, rest[i], sd[0] ? [2.6, 8.6, h - 3] : [h, 8.6, 2.6], mul(WOOD, .85 + rand() * .35)); if (j === 0 && sd[2]) { b.box(i, [x - h + 5, y, z + sd[2] * (h + 3.4)], [4.5, 31, 1.6], mul(WOOD, .7)); b.box(i, [x + h - 5, y, z + sd[2] * (h + 3.4)], [4.5, 31, 1.6], mul(WOOD, .7)); } } }
    else if (k === 'garrafas') { for (let j = 0; j < 4; j++) { const bx = x + (j - 1.5) * 17 + rand() * 5, bz = z + (j % 2) * 14, c = bott[j % 3]; const i = piece(it, [bx, 11, bz]), i2 = piece(it, [bx, 32, bz]); b.loft([ring(bx, 0, bz, 6, 6, 6, 7, [[i, 1]]), ring(bx, 22, bz, 6.2, 6.2, 6.2, 7, [[i, 1]])], (q) => q === 0 && rand() > .4 ? mul(c, 1.2) : c, { mat: 2 }); b.loft([ring(bx, 22, bz, 6.2, 6.2, 6.2, 7, [[i2, 1]]), ring(bx, 30, bz, 3, 3, 3, 7, [[i2, 1]]), ring(bx, 42, bz, 2.6, 2.6, 2.6, 7, [[i2, 1]])], c, { mat: 2 }); b.loft([ring(bx, 8, bz, 6.7, 6.7, 6.7, 7, [[i, 1]]), ring(bx, 17, bz, 6.8, 6.8, 6.8, 7, [[i, 1]])], j % 2 ? hex('#ffcf3a') : hex('#c8432b'), { cap0: false, cap1: false, ink: 0 }); } }
    else if (k === 'cone') { const i = piece(it, [x, 28, z]), O = hex('#ee6a1c'); b.box(i, [x, 3, z], [24, 3, 24], mul(O, .75)); b.loft([[6, 18], [22, 14], [38, 9.5], [54, 6], [66, 3]].map(([y, r]) => ring(x, y, z, r, r, r, 9, [[i, 1]])), (q) => q === 1 || q === 3 ? PL : O); }
    else if (k === 'cadeira') { const f = n < 2 ? 1 : -1; let i = piece(it, [x, 50, z]); b.box(i, [x, 50, z], [23, 2.4, 22], PL); for (let j = 0; j < 4; j++) { const lx = x + (j % 2 ? 19 : -19), lz = z + (j < 2 ? 18 : -18); i = piece(it, [lx, 25, lz]); b.box(i, [lx, 24, lz], [3, 24, 3], mul(PL, .9), { t: [.8, .8] }); } for (const q of [-1, 0, 1]) { i = piece(it, [x - f * 22, 82, z + q * 13]); b.box(i, [x - f * 23, 80, z + q * 13], [2, 28, 4.6], PL); } i = piece(it, [x - f * 23, 108, z]); b.box(i, [x - f * 23, 108, z], [2.6, 4.6, 21], PL); }
    else if (k === 'mesa') { let i = piece(it, [x, 68, z]); b.box(i, [x, 68, z], [40, 3, 34], PL); b.box(i, [x, 63, z], [36, 3, 30], mul(PL, .8)); for (let j = 0; j < 4; j++) { const lx = x + (j % 2 ? 31 : -31), lz = z + (j < 2 ? 25 : -25); i = piece(it, [lx, 31, lz]); b.box(i, [lx, 31, lz], [3.4, 31, 3.4], mul(PL, .88)); } for (const q of [-14, 10]) { i = piece(it, [x + q, 88, z + 6]); b.loft([[71, 5.6], [90, 5.8], [98, 2.6], [108, 2.4]].map(([y, r]) => ring(x + q, y, z + 6, r, r, r, 7, [[i, 1]])), bott[q > 0 ? 1 : 0], { mat: 2 }); } }
    else if (k === 'balde') { const i = piece(it, [x, 20, z]), c = hex('#2f6bd1'); b.loft([[0, 16], [38, 22], [42, 23.5], [41, 20], [30, 18]].map(([y, r]) => ring(x, y, z, r, r, r, 11, [[i, 1]])), (q) => q === 1 ? mul(c, 1.3) : q > 2 ? mul(c, .5) : c); }
    else if (k === 'vaso') { const c = hex('#b5562f'); for (let j = 0; j < 5; j++) { const a0 = j / 5 * 6.283, i = piece(it, [x + Math.cos(a0 + .6) * 17, 18, z + Math.sin(a0 + .6) * 17]); const R = (y, r) => { const p = []; for (const [rr, m] of [[r, 1], [r - 4, -1]]) for (let q = 0; q <= 2; q++) { const a = a0 + (m > 0 ? q : 2 - q) / 2 * 1.2566; p.push([x + Math.cos(a) * rr, y, z + Math.sin(a) * rr]); } return { pts: p, w: [[i, 1]] }; }; b.loft([R(0, 15), R(32, 22), R(33, 25), R(40, 25)], (q) => q >= 1 ? mul(c, 1.15) : c); } const i = piece(it, [x, 34, z]); b.loft([ring(x, 30, z, 17, 17, 17, 9, [[i, 1]]), ring(x, 36, z, 18, 18, 18, 9, [[i, 1]])], hex('#3a2415')); for (let j = 0; j < 9; j++) { const a = j * 2.4, r = 13 + (j % 3) * 6, h = 60 + (j % 4) * 9; b.tris([[x, 34, z - 3], [x, 34, z + 3], [x + Math.cos(a) * r, h, z + Math.sin(a) * r - 5], [x + Math.cos(a) * r, h, z + Math.sin(a) * r + 5], [x + Math.cos(a) * r * 2, h - 5, z + Math.sin(a) * r * 2], [x + Math.cos(a) * r, h - 3, z + Math.sin(a) * r]], Array(6).fill([[i, 1]]), [[0, 1, 3], [0, 3, 2], [2, 3, 4], [0, 5, 1], [2, 4, 5], [3, 5, 4], [0, 2, 5], [1, 5, 3]], mul(hex('#3f8a3a'), .75 + (j % 3) * .25)); } }
  });
  return { geo: b.geo(), rest, items };
}
class Props {
  constructor(list) { const q = buildProps(list); this.items = q.items; this.rest = q.rest; this.rig = new Rig(q.geo, q.rest); this.ph = q.rest.map(() => null); this.rig.sync(); }
  hit(x, pow) { // pow 1: alguém caiu; .6: golpe pesado perto
    let br = 0;
    for (const it of this.items) { const d = Math.abs(it.x - x);
      if (!it.broken && d < 135 * (pow >= 1 ? 1.1 : .75)) { it.broken = true; br++; for (const i of it.pc) { const r = this.rest[i], dir = Math.sign(r[0] - x) || 1; this.ph[i] = { v: V(dir * (60 + Math.random() * 240), 180 + Math.random() * 330, -20 + (Math.random() - .6) * 190), w: V((Math.random() - .5) * 14, (Math.random() - .5) * 10, (Math.random() - .5) * 16), fl: it.k === 'cone' || it.k === 'balde' ? 15 : 4, n: 0 }; } }
      else if (pow >= 1 && d < 520) for (const i of it.pc) if (!this.ph[i] || this.ph[i].rest) { if (!it.broken) this.ph[i] = { v: V(0, 45 + Math.random() * 25, 0), w: V(0, 0, 0), hop: this.rest[i][1] }; } }
    return br;
  }
  step(dt) {
    if (dt <= 0) return;
    this.ph.forEach((p, i) => { if (!p || p.rest) return; const b = this.rig.bones[i]; p.v.y -= 950 * dt; b.position.addScaledVector(p.v, dt);
      if (p.hop !== undefined) { if (b.position.y <= p.hop) { b.position.y = p.hop; this.ph[i] = null; } return; }
      const l = p.w.length(); if (l > .01) b.quaternion.premultiply(Q().setFromAxisAngle(p.w.clone().divideScalar(l), l * dt));
      if (b.position.z > -34) { b.position.z = -34; p.v.z *= -.3; }
      if (b.position.y < p.fl) { b.position.y = p.fl; p.v.y = Math.abs(p.v.y) * .32; p.v.x *= .6; p.v.z *= .6; p.w.multiplyScalar(.5); if (++p.n > 6 || p.v.length() < 26) { p.rest = true; } } });
  }
}

// ================= motor =================
const G = { on: false, dim: 0, mir: { value: .3 }, queue: [], back: null, front: null };
let ren, cam, bgS, bgM, cur = -1, props = null, rain, motes, smoke, pool = new Map(), stamp = 0, tms = 0, tn = 0, resK = 1, tex = [], dimS = 0, orbit = 0, flick = [1, 1, 1], keyBase = new T.Color(), PW = 0, PH = 0;
function depthTex(far) { const c = document.createElement('canvas'); c.width = 200; c.height = 112; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 200, 112); x.fillStyle = '#fff'; x.filter = 'blur(3px)'; for (const p of far) { x.beginPath(); p.forEach(([a, b]) => x.lineTo(a / 4, b / 4)); x.closePath(); x.fill(); } const t = new T.CanvasTexture(c); t.flipY = false; return t; }
G.init = function (canvas, imgs) {
  try {
    T.ColorManagement.enabled = false;
    ren = new T.WebGLRenderer({ canvas, antialias: true, stencil: true, alpha: false, powerPreference: 'high-performance' });
    ren.outputColorSpace = T.LinearSRGBColorSpace || 'srgb-linear'; ren.autoClear = false;
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); G.on = false; canvas.style.display = 'none'; });
    G.back = new T.Scene(); G.front = new T.Scene(); cam = new T.PerspectiveCamera(30, 1, 200, 4000); bgS = new T.Scene();
    G.imgs = imgs; G.deps = SC.map((s) => depthTex(s.far));
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
    bgM = new T.ShaderMaterial({ uniforms: { uMap: { value: null }, uDep: { value: null }, uRes: { value: new T.Vector2() }, uTf: { value: new T.Vector4() }, uAsp: { value: 2 }, uCx: { value: 600 }, uFloor: { value: .7 }, uT: { value: 0 }, uDim: { value: 0 }, uBlur: { value: 0 }, uP: { value: [0, 0, 0].map(() => new T.Vector4(0, 0, 1, 0)) }, uPC: { value: [0, 0, 0].map(() => new T.Color(0, 0, 0)) } }, vertexShader: 'varying vec2 vS; void main(){ vS = position.xy*.5+.5; gl_Position = vec4(position.xy,0.,1.); }', fragmentShader: BGF, depthTest: false, depthWrite: false });
    const m = new T.Mesh(g, bgM); m.frustumCulled = false; bgS.add(m);
    // chuva
    const rp = [], rn = 170; seed = 9; for (let i = 0; i < rn; i++) { const x = rand() * 1700 - 250, y = rand() * 640, z = rand() * 560 - 380; rp.push(x, y, z, x, y, z + .001); }
    const rg = new T.BufferGeometry(); rg.setAttribute('position', new T.Float32BufferAttribute(rp, 3)); rg.setAttribute('aE', new T.Float32BufferAttribute(Array.from({ length: rn * 2 }, (_, i) => i % 2), 1));
    rain = new T.LineSegments(rg, new T.ShaderMaterial({ uniforms: { uT: { value: 0 }, uA: { value: 1 } }, transparent: true, depthWrite: false, vertexShader: 'attribute float aE; uniform float uT; void main(){ vec3 p = position; float sp = 900.+mod(p.x*7.,300.); p.y = mod(p.y-uT*sp,640.)+aE*26.; p.x += p.y*.09; gl_Position = projectionMatrix*viewMatrix*vec4(p,1.); }', fragmentShader: 'uniform float uA; void main(){ gl_FragColor = vec4(.75,.87,1.,.2*uA); }' })); rain.frustumCulled = false; rain.renderOrder = 9; G.front.add(rain);
    const pts = (n, f, vs, fs, sc, ord) => { const a = []; for (let i = 0; i < n; i++) a.push(...f(i)); const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(a, 3)); const p = new T.Points(q, new T.ShaderMaterial({ uniforms: { uT: { value: 0 }, uK: { value: 1 }, uO: { value: V(0, 0, 0) }, uC: { value: new T.Color(1, 1, 1) } }, transparent: true, depthWrite: false, vertexShader: vs, fragmentShader: fs })); p.frustumCulled = false; p.renderOrder = ord; sc.add(p); return p; };
    motes = pts(60, () => [rand() * 1300 - 50, rand() * 420, rand() * 400 - 260], 'uniform float uT,uK; varying float a; void main(){ vec3 p=position; p.x+=sin(uT*.3+p.y)*30.; p.y=mod(p.y+uT*7.,420.); a=.5+.5*sin(uT*1.3+position.x); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); gl_PointSize=2.6*uK; }', 'uniform vec3 uC; varying float a; void main(){ float r=length(gl_PointCoord-.5); gl_FragColor=vec4(uC,smoothstep(.5,.1,r)*a*.5); }', G.front, 8);
    smoke = pts(14, (i) => [i / 14, rand(), rand()], 'uniform float uT,uK; uniform vec3 uO; varying float a; void main(){ float k=fract(position.x+uT*.09); vec3 p=uO+vec3((position.y-.5)*24.+k*k*70.+sin(uT+position.z*9.)*8.*k, k*250., 0.); a=(1.-k)*smoothstep(0.,.15,k); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); gl_PointSize=(34.+k*120.)*uK; }', 'uniform vec3 uC; varying float a; void main(){ float r=length(gl_PointCoord-.5); gl_FragColor=vec4(uC,smoothstep(.5,0.,r)*a*.16); }', G.back, 0);
    G.on = true; G.canvas = canvas;
  } catch (e) { G.on = false; G.err = String(e); canvas.style.display = 'none'; }
  return G.on;
};
G.scene = function (i) { // troca o cenário (e devolve os objetos inteiros)
  if (!G.on) return; const im = G.imgs[i], s = SC[i];
  if (!tex[i] && im.ok) { const t = new T.Texture(im); t.colorSpace = T.NoColorSpace; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.anisotropy = 2; t.needsUpdate = true; tex[i] = t; }
  cur = i; const u = bgM.uniforms; u.uMap.value = tex[i]; u.uDep.value = G.deps[i]; u.uAsp.value = im.width / im.height || 2; u.uFloor.value = s.floor; G.mir.value = s.mir;
  U.uKey.value.set(...s.key).normalize(); keyBase.set(s.keyC); U.uSha.value.set(s.sha); U.uRim.value.set(...s.rim).normalize(); U.uRimC.value.set(s.rimC); U.uFloorC.value.set(s.fl);
  for (let k = 0; k < 3; k++) { const p = s.pts[k]; if (p) { u.uP.value[k].set(p[0], p[1], p[2], 1); u.uPC.value[k].set(p[3]); } else { u.uP.value[k].set(-5, 0, .01, 1); u.uPC.value[k].set(0, 0, 0); } }
  rain.visible = !!s.rain; rain.material.uniforms.uA.value = s.rain || 0; motes.visible = !!s.dust || !!s.smoke; motes.material.uniforms.uC.value.set(s.dust ? '#ffd890' : '#ff9a50'); smoke.visible = !!s.smoke; smoke.material.uniforms.uC.value.set('#c8b8d8');
  if (props) props.rig.dispose(); props = new Props(s.props);
};
G.push = (f, x, scale, cheat, yaw) => { G.queue.push([f, x, scale, cheat, yaw]); };
G.smash = (x, pow) => props ? props.hit(x, pow) : 0;
// quadro: tf = {ox, oy, k} em pixels de tela (tela = o + mundo*k)
G.render = function (o) {
  const { W, H, dpr, tf, cx, dt, gdt } = o, now = performance.now() / 1000;
  if (cur < 0 || !tex[cur]) { const i = G.imgs.findIndex((m) => m.ok); if (i >= 0) G.scene(o.bg >= 0 && G.imgs[o.bg].ok ? o.bg : i); }
  // resolução se adapta ao aparelho
  if (o.live) { tms = lerp(tms || 16, o.rawMs, .05); if (++tn > 90) { if (tms > 27 && resK > .65) { resK -= .15; tn = 0; } else tn = 60; } }
  const pr = dpr * resK, w = Math.round(W * pr), h = Math.round(H * pr); if (w !== PW || h !== PH) { PW = w; PH = h; ren.setSize(w, h, false); }
  const s = SC[Math.max(0, cur)];
  // luzes que piscam
  for (let k = 0; k < 3; k++) { const ty = s.pts[k] && s.pts[k][4]; let v = 1; if (ty === 'poste') v = Math.sin(now * .7) > .93 ? (Math.sin(now * 47) > 0 ? .35 : 1.05) : 1 + Math.sin(now * 9) * .03; else if (ty === 'lampada') v = 1 + Math.sin(now * 1.7) * .06 + Math.sin(now * 13) * .03; else if (ty === 'tv') v = .8 + .5 * Math.abs(Math.sin(now * 3.1) * Math.sin(now * 7.3)); else if (ty === 'neon') v = Math.sin(now * 2.3) > -.75 ? 1.5 : .4; else if (ty === 'brasa') v = 1.3 + Math.sin(now * 5) * .3 + Math.sin(now * 11) * .2; else if (ty === 'refletor2') v = Math.sin(now * .5 + 1) > .96 ? (Math.sin(now * 39) > 0 ? .5 : 1) : 1; flick[k] = v; bgM.uniforms.uP.value[k].w = v; }
  const key = s.pts[0][4] === 'fixa' ? 1 : lerp(1, flick[0], .3); dimS = lerp(dimS, G.dim, Math.min(1, dt * 9)); U.uKeyC.value.copy(keyBase).multiplyScalar(key);
  const u = bgM.uniforms; u.uRes.value.set(W, H); u.uTf.value.set(tf.ox, tf.oy, tf.kb, 0); u.uCx.value = cx; u.uT.value = now; u.uDim.value = dimS; u.uBlur.value = o.blur || 0;
  // câmera: o plano da luta (z=0) cai exatamente em cima das medidas 2D
  const vh = H / tf.k, DD = 1350; cam.fov = 2 * Math.atan(vh / 2 / DD) / D; cam.aspect = W / H; cam.position.set((W / 2 - tf.ox) / tf.k, (tf.oy - H / 2) / tf.k, DD); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); U.uCam.value.copy(cam.position);
  orbit = lerp(orbit, o.orbit || 0, Math.min(1, dt * 5));
  stamp++;
  for (const [f, x, scale, cheat, yaw] of G.queue) { let m = pool.get(f); if (!m) { m = new Fighter3(); pool.set(f, m); } m.used = stamp; m.prepare(f); m.pose(f, o.poseOf(f), gdt, x, scale, cheat + orbit * (f.face > 0 ? 1 : -1) * 1, yaw); }
  for (const [f, m] of pool) if (m.used !== stamp) { if (m.rig) m.rig.show(false); if (stamp - m.used > 600) { if (m.rig) m.rig.dispose(); pool.delete(f); } }
  G.queue.length = 0;
  if (props) { props.rig.show(!!o.props); props.step(gdt); }
  rain.material.uniforms.uT.value = motes.material.uniforms.uT.value = smoke.material.uniforms.uT.value = now; motes.material.uniforms.uK.value = smoke.material.uniforms.uK.value = tf.k * pr;
  if (s.smoke) smoke.material.uniforms.uO.value.set(600 + (s.smoke[0] - .5) * 800 * u.uAsp.value + (cx - 600) * .5, 656 - s.smoke[1] * 800, -20);
  ren.clear(); ren.render(bgS, cam); ren.render(G.back, cam); ren.clearDepth(); ren.render(G.front, cam);
};
// retrato: desenha só a cabeça uma vez e guarda numa imagem pequena
G.portrait = function (f, px) {
  const c = document.createElement('canvas'); c.width = c.height = px; if (!G.on) return c;
  const m = new Fighter3(); m.prepare(f); const pose = G.poseGuard(); pose.fa = [10, 20]; pose.ba = [0, 20];
  const hid = []; for (const q of G.front.children) { if (q !== m.rig.root && q.visible) { hid.push(q); q.visible = false; } }
  m.pose({ ...f, st: 'idle', glow: 0, squash: 0, parts: null, face: f.face }, pose, 0, 0, 1, 34, 0); G.front.updateMatrixWorld(true);
  const h = new T.Vector3(); m.rig.bones[B.hea].getWorldPosition(h);
  const k = new T.PerspectiveCamera(8, 1, 50, 2000); k.position.set(h.x, h.y + 27, 610); k.updateMatrixWorld(); const oc = U.uCam.value.clone(), ow = PW, oh = PH; U.uCam.value.copy(k.position);
  ren.setSize(px, px, false); ren.setClearColor(f.ai ? 0x5a1a22 : 0x1c3a5e, 1); ren.clear(); ren.render(G.front, k); c.getContext('2d').drawImage(G.canvas, 0, 0); ren.setClearColor(0, 1);
  U.uCam.value.copy(oc); PW = 0; for (const q of hid) q.visible = true; m.rig.dispose(); return c;
};
G.XD = XD; G.info = () => ({ res: resK, ms: tms, tris: ren.info.render.triangles, scene: cur, err: G.err }); G.canvasEl = () => G.canvas; G.ren = () => ren;
window.G3 = G;
})();
