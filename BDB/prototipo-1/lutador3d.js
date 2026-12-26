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

// ================= construtor de malha lisa =================
class Builder {
  constructor() { this.p = []; this.n = []; this.c = []; this.si = []; this.sw = []; this.m = []; this.ix = []; }
  // rings: [{ pts, w | wv(q) }]; col: cor ou função(ponto); mat: material; part: parte do corpo (dano)
  loft(rings, col, o = {}) {
    const N = rings[0].pts.length, vs = [], ws = [], tris = [];
    for (const r of rings) r.pts.forEach((q) => { vs.push(q); ws.push(r.wv ? r.wv(q) : r.w); });
    for (let i = 0; i < rings.length - 1; i++) for (let k = 0; k < (o.open ? N - 1 : N); k++) { const a = i * N + k, b = i * N + (k + 1) % N; tris.push([a, b, b + N, i, k], [a, b + N, a + N, i, k]); }
    const cap = (ri, fl) => { const c = [0, 0, 0]; for (const q of rings[ri].pts) for (let j = 0; j < 3; j++) c[j] += q[j] / N; const id = vs.length; vs.push(c); ws.push(rings[ri].wv ? rings[ri].wv(c) : rings[ri].w); for (let k = 0; k < N; k++) { const a = ri * N + k, b = ri * N + (k + 1) % N; tris.push(fl ? [b, a, id, ri, k] : [a, b, id, ri, k]); } };
    if (o.cap0 !== false && !o.open) cap(0, true); if (o.cap1 !== false && !o.open) cap(rings.length - 1, false);
    this.tris(vs, ws, tris, col, o);
  }
  tris(vs, ws, tris, col, o = {}) {
    let vol = 0; const cx = [0, 0, 0]; for (const v of vs) for (let j = 0; j < 3; j++) cx[j] += v[j] / vs.length;
    const fn = [], sn = vs.map(() => [0, 0, 0]);
    for (const t of tris) { const a = vs[t[0]], b = vs[t[1]], c = vs[t[2]], u0 = b[0] - a[0], u1 = b[1] - a[1], u2 = b[2] - a[2], v0 = c[0] - a[0], v1 = c[1] - a[1], v2 = c[2] - a[2]; const n = [u1 * v2 - u2 * v1, u2 * v0 - u0 * v2, u0 * v1 - u1 * v0]; vol += n[0] * (a[0] - cx[0]) + n[1] * (a[1] - cx[1]) + n[2] * (a[2] - cx[2]); fn.push(n); }
    const s = (o.flip ? -1 : 1) * (vol < 0 ? -1 : 1), flat = o.flat, base = this.p.length / 3;
    tris.forEach((t, i) => { for (const k of [0, 1, 2]) for (let j = 0; j < 3; j++) sn[t[k]][j] += fn[i][j] * s; });
    if (o.weld) { const mp = new Map(); vs.forEach((v, i) => { const k = v.map((q) => q.toFixed(2)).join(); const e = mp.get(k); if (e) { for (let j = 0; j < 3; j++) e[j] += sn[i][j]; sn[i] = e; } else mp.set(k, sn[i]); }); }
    const put = (id, n, c) => { const l = Math.hypot(n[0], n[1], n[2]) || 1; this.p.push(...vs[id]); this.n.push(n[0] / l, n[1] / l, n[2] / l); this.c.push(c[0], c[1], c[2]); this.m.push(o.mat || 0, o.part === undefined ? -1 : o.part); const w = ws[id]; let tot = 0; for (const e of w) tot += e[1]; for (let k = 0; k < 4; k++) { this.si.push(w[k] ? w[k][0] : 0); this.sw.push(w[k] ? w[k][1] / tot : 0); } };
    if (flat) tris.forEach((t, i) => { const mid = [0, 1, 2].map((j) => (vs[t[0]][j] + vs[t[1]][j] + vs[t[2]][j]) / 3), c = typeof col === 'function' ? col(t[3], t[4], mid) : col, n = fn[i].map((q) => q * s), b0 = this.p.length / 3; for (const k of s < 0 ? [0, 2, 1] : [0, 1, 2]) put(t[k], n, c); this.ix.push(b0, b0 + 1, b0 + 2); });
    else { vs.forEach((v, i) => put(i, sn[i], typeof col === 'function' ? col(v) : col)); for (const t of tris) if (s < 0) this.ix.push(base + t[0], base + t[2], base + t[1]); else this.ix.push(base + t[0], base + t[1], base + t[2]); }
  }
  box(bone, c, s, col, o = {}) { // caixa reta (objetos)
    const t = o.t || [1, 1], w = [[bone, 1]], cs = Math.cos((o.rot || 0) * D), sn = Math.sin((o.rot || 0) * D);
    const R = (y, k) => ({ pts: [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([a, b]) => { const x = a * s[0] * k[0], yy = y * s[1]; return [c[0] + x * cs - yy * sn, c[1] + x * sn + yy * cs, c[2] + b * s[2] * k[1]]; }), w });
    this.loft([R(-1, [1, 1]), R(1, t)], col, { flat: true, ...o });
  }
  blob(bone, c, r, col, o = {}) { // elipsoide; lat0/lat1 e lon recortam (pálpebras)
    const nu = o.nu || 12, nv = o.nv || 8, l0 = o.lat0 === undefined ? -90 : o.lat0, l1 = o.lat1 === undefined ? 90 : o.lat1, sp = o.lon || 360, R = [], rz = (o.rot || 0) * D, cs = Math.cos(rz), sn = Math.sin(rz);
    for (let j = 0; j <= nv; j++) { const la = lerp(l0, l1, j / nv) * D, pts = []; for (let i = 0; i < nu; i++) { const lo = (sp >= 360 ? i / nu * 360 : lerp(-sp / 2, sp / 2, i / (nu - 1))) * D, q = o.sq || 0, k = 1 + q * Math.pow(Math.abs(Math.sin(2 * lo)), 2) * Math.cos(la); const x = Math.cos(la) * Math.cos(lo) * r[0] * k, y = Math.sin(la) * r[1], z = Math.cos(la) * Math.sin(lo) * r[2] * k; pts.push([c[0] + x * cs - y * sn, c[1] + x * sn + y * cs, c[2] + z]); } R.push({ pts, w: Array.isArray(bone) ? bone : [[bone, 1]] }); }
    this.loft(R, col, { cap0: false, cap1: false, open: sp < 360, ...o });
  }
  sweep(path, rad, n, w, col, o = {}) { // tubo ao longo de um caminho: dedos, tranças, corrente, sobrancelha
    const R = path.map((p, i) => { const a = path[Math.max(0, i - 1)], b = path[Math.min(path.length - 1, i + 1)], t = V(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(), up = o.up ? V(...o.up) : Math.abs(t.z) > .8 ? V(1, 0, 0) : V(0, 0, 1), u = up.clone().cross(t).normalize(), v = t.clone().cross(u), r = Array.isArray(rad) ? rad[i] : rad, fl = o.fl || 1, pts = [];
      for (let k = 0; k < n; k++) { const q = k / n * Math.PI * 2, c = Math.cos(q) * r, d = Math.sin(q) * r * fl; pts.push([p[0] + u.x * c + v.x * d, p[1] + u.y * c + v.y * d, p[2] + u.z * c + v.z * d]); } return { pts, w: typeof w === 'function' ? w(p, i) : w }; });
    this.loft(R, col, o);
  }
  geo() { const g = new T.BufferGeometry(), F = T.Float32BufferAttribute; g.setAttribute('position', new F(this.p, 3)); g.setAttribute('normal', new F(this.n, 3)); g.setAttribute('color', new F(this.c, 3)); g.setAttribute('aM', new F(this.m, 2)); g.setAttribute('skinIndex', new T.Uint16BufferAttribute(this.si, 4)); g.setAttribute('skinWeight', new F(this.sw, 4)); g.setIndex(this.ix); return g; }
}
function ring(x, y, z, f, b, s, n, w, sq = 0) { const pts = []; for (let k = 0; k < n; k++) { const a = (k + .5) / n * Math.PI * 2, c = Math.cos(a), d = Math.sin(a), q = 1 + sq * Math.pow(Math.abs(Math.sin(2 * a)), 2); pts.push([x + c * (c > 0 ? f : b) * q, y, z + d * s * q]); } return { pts, w }; }
function ringX(x, y0, y1, hz, n, w, zc = 0) { const pts = [], cy = (y0 + y1) / 2, hy = (y1 - y0) / 2; for (let k = 0; k < n; k++) { const a = (k + .5) / n * Math.PI * 2, q = 1 + .2 * Math.pow(Math.abs(Math.sin(2 * a)), 2); pts.push([x, clamp(cy + Math.sin(a) * hy * q, y0, y1), zc + Math.cos(a) * hz * q]); } return { pts, w }; }
const cr = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
const mixW = (a, b, k) => { const m = new Map(); for (const [i, v] of a) m.set(i, (m.get(i) || 0) + v * (1 - k)); for (const [i, v] of b) m.set(i, (m.get(i) || 0) + v * k); return [...m].sort((x, y) => y[1] - x[1]).slice(0, 4); };
// suaviza anéis: coloca m anéis novos entre cada par
function sub(rings, m) { const o = []; for (let i = 0; i < rings.length - 1; i++) { const A = rings[Math.max(0, i - 1)], b = rings[i], c = rings[i + 1], d = rings[Math.min(rings.length - 1, i + 2)]; for (let j = 0; j < m; j++) { const t = j / m; o.push(j ? { pts: b.pts.map((q, k) => [0, 1, 2].map((e) => cr(A.pts[k][e], q[e], c.pts[k][e], d.pts[k][e], t))), w: mixW(b.w, c.w, t) } : b); } } o.push(rings[rings.length - 1]); return o; }
// coluna de carne ou pano: linhas [y, frente, trás, lado, pesos], disp(ângulo em graus -180..180, y) empurra a superfície
function column(rows, n, m, zc, disp, grow) {
  const o = []; for (let i = 0; i < rows.length - 1; i++) { const r = [rows[Math.max(0, i - 1)], rows[i], rows[i + 1], rows[Math.min(rows.length - 1, i + 2)]], M = i === rows.length - 2 ? m + 1 : m; for (let j = 0; j < M; j++) { const t = j / m, v = [0, 1, 2, 3].map((e) => cr(r[0][e], r[1][e], r[2][e], r[3][e], t)), g = grow ? grow(v[0]) : 0, pts = []; for (let k = 0; k < n; k++) { const a = (k + .5) / n * Math.PI * 2 - Math.PI, c = Math.cos(a), d = Math.sin(a), e = (disp ? disp(a / D, v[0]) : 0) + g; pts.push([c * ((c > 0 ? v[1] : v[2]) + e), v[0], zc + d * (v[3] + e)]); } o.push({ pts, w: mixW(r[1][4], r[2][4], t) }); } } return o;
}
const ga = (x, m, s) => Math.exp(-((x - m) * (x - m)) / (2 * s * s)), dA = (a, b) => { let q = Math.abs(a - b) % 360; return q > 180 ? 360 - q : q; }, gA = (a, m, s) => ga(dA(a, m), 0, s), ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// ================= ossos =================
const BN = ['pel', 'abd', 'che', 'nec', 'hea', 'hem', 'tail', 'band', 'jaw', 'browL', 'browR', 'eyeL', 'eyeR', 'chain'];
for (const s of 'LR') BN.push('sho' + s, 'ua' + s, 'elb' + s, 'fa' + s, 'han' + s, 'hip' + s, 'th' + s, 'kne' + s, 'sh' + s, 'foo' + s, 'cuf' + s);
const B = {}; BN.forEach((n, i) => { B[n] = i; });
const LEN = { th: 75, sh: 66, ua: 58, fa: 52, foot: 12 }, SW = 40, HW = 16.5, SY = 90, HS = .97, HY = 112, EX = 15.4, EY = 22.3, EZ = 7.7;
const REST = { pel: [0, 0, 0], abd: [0, 30, 0], che: [0, 58, 0], nec: [0, 102, 0], hea: [2, HY, 0], hem: [0, 12, 0], tail: [-20, HY + 26, 0], band: [-21, HY + 32, 5], jaw: [1, HY + 13, 0], browL: [19, HY + 28, -8], browR: [19, HY + 28, 8], eyeL: [EX, HY + EY, -EZ], eyeR: [EX, HY + EY, EZ], chain: [2, 100, 0] };
for (const [s, z] of [['L', -1], ['R', 1]]) { REST['sho' + s] = REST['ua' + s] = [0, SY, z * SW]; REST['elb' + s] = REST['fa' + s] = [0, SY - LEN.ua, z * SW]; REST['han' + s] = [0, SY - LEN.ua - LEN.fa, z * SW]; REST['hip' + s] = REST['th' + s] = [0, -4, z * HW]; REST['kne' + s] = REST['sh' + s] = [0, -4 - LEN.th, z * HW]; REST['foo' + s] = [0, -4 - LEN.th - LEN.sh, z * HW]; REST['cuf' + s] = [0, -4 - LEN.th * .55, z * HW]; }

// ================= cabeça esculpida: base por altura + relevos (nariz, órbitas, lábios, maçãs, queixo) =================
const HEAD = [[-9, 9, -3, 5], [-6, 14.5, 1, 9.5], [-2, 17.5, 7, 13], [4, 18.6, 12, 15.2], [10, 19, 16, 16.6], [16, 19.6, 19.5, 17.4], [22, 20, 21.5, 17.8], [28, 20.6, 22.6, 18.2], [35, 19.8, 22.6, 17.8], [42, 16, 19, 14.8], [47, 9, 12.5, 9], [49.4, 1.5, 2, 1.5]];
function headR(y) { let i = 0; while (i < HEAD.length - 2 && HEAD[i + 1][0] < y) i++; const r = [HEAD[Math.max(0, i - 1)], HEAD[i], HEAD[i + 1], HEAD[Math.min(HEAD.length - 1, i + 2)]], t = clamp((y - r[1][0]) / (r[2][0] - r[1][0]), 0, 1); return [1, 2, 3].map((e) => cr(r[0][e], r[1][e], r[2][e], r[3][e], t)); }
const FEAT = [[8, 27.6, 5.5, 2, 2], [0, 27, 5, 2.6, .9], [7.7, 22.4, 4.4, 2.7, -3.9], [0, 23, 1.7, 3.6, 2.6], [0, 17.5, 2.2, 3.4, 5], [0, 13.6, 2.5, 2, 4.6], [3.3, 12.2, 1.7, 1.5, 2.6], [0, 9.8, 2.6, 1.1, -.9], [12.5, 17, 4, 3.4, 1.8], [12.5, 8, 4, 4, -1.5], [0, 6.5, 5, 1.15, 2], [2.4, 7, 2, .8, .5], [0, 3.3, 4.6, 1.2, 2.2], [0, .4, 5, 1.2, -1.3], [0, -4, 5.2, 2.8, 2.6], [6.5, 9.5, 1.2, 2.4, -.7]];
function headP(a, y, g) { const [f, b, s] = headR(y), c = Math.cos(a), d = Math.sin(a), z = d * (s + g); let x = c * ((c > 0 ? f : b) + g); if (c > -.1) { let e = 0; const az = Math.abs(z); for (const q of FEAT) { const u = (az - q[0]) / q[2], v = (y - q[1]) / q[3], w = u * u + v * v; if (w < 9) e += q[4] * Math.exp(-w / 2); if (!q[0]) continue; const u2 = (az + q[0]) / q[2], w2 = u2 * u2 + v * v; if (w2 < 9) e += q[4] * Math.exp(-w2 / 2); } x += e * ss(-.1, .5, c); } return [2 + x, HY + y, z]; }
function headW(a, y, low) { // o queixo desce com o osso jaw, a testa mexe com as sobrancelhas
  const A = Math.abs(a) / D; let j = 0; if (y < 5 || (y === 5 && low)) j = lerp(1 - ss(9, 34, A), 1 - ss(48, 92, A), ss(4.6, -1, y)); if (y < -7) j *= .8;
  if (j > 0) return [[B.jaw, j], [B.hea, 1 - j]]; const bw = ss(23.5, 27, y) * (1 - ss(30, 36, y)) * ss(4, 12, A) * (1 - ss(40, 60, A)) * .75; return bw > 0 ? [[a < 0 ? B.browL : B.browR, bw], [B.hea, 1 - bw]] : [[B.hea, 1]]; }
const HAIR = [[0, 38], [28, 37], [44, 35], [58, 29], [72, 25], [80, 15], [92, 13.5], [98, 24], [112, 23], [122, 13], [140, 5], [180, 3]];
const tab = (T2, a) => { let i = 0; while (i < T2.length - 2 && T2[i + 1][0] < a) i++; return lerp(T2[i][1], T2[i + 1][1], ss(0, 1, (a - T2[i][0]) / (T2[i + 1][0] - T2[i][0]))); };
function shell(b, bone, col, grow, low, o = {}) { const n = o.n || 44, rows = o.rows || 13, top = o.top || 49.4, R = []; for (let j = 0; j <= rows; j++) { const t = j / rows, pts = []; for (let k = 0; k < n; k++) { const a = (k + .5) / n * Math.PI * 2 - Math.PI, lo = low(Math.abs(a) / D), y = lerp(lo, top, Math.pow(t, .75)), g = typeof grow === 'function' ? grow(t, a, y) : grow, q = headP(a, y, g); q[1] += g * ss(34, 49, y) * .95; if (j === 0 && !o.keep) { const z = headP(a, y, -.6); q[0] = z[0]; q[2] = z[2]; } pts.push(q); } R.push({ pts, w: [[bone, 1]] }); } b.loft(R, col, { cap0: false, mat: o.mat === undefined ? 5 : o.mat }); }

// ================= corpo + roupa =================
function buildBody(o) {
  seed = 77; const b = new Builder(), skin = hex(o.pele), top = hex(o.corCima), bot = hex(o.corBaixo), WHITE = [.86, .84, .8], BLK = [.07, .065, .075];
  const dress = o.cima !== 'sem', big = o.cima === 'moletom', tee = o.cima === 'camiseta' || o.cima === 'time', lo = tee || big, wm = (w) => w.map(([n, k]) => [B[n], k]);
  const SK = (part, d) => ({ mat: 1, part, ...d }), sc = (k) => mul(skin, k), dark = o.pele === '#5c3a22' || o.pele === '#8d5a36';
  // ---- tronco: peitoral, abdômen, dorsais e trapézio ----
  const TR = [[-16, 14, 15, 18, [['pel', 1]]], [-6, 17, 19, 23, [['pel', 1]]], [6, 18.5, 20, 28, [['pel', 1]]], [16, 19, 17.5, 27, [['pel', .6], ['abd', .4]]], [27, 19.5, 17.5, 27.5, [['abd', 1]]], [38, 20.5, 19, 30, [['abd', .6], ['che', .4]]], [49, 21.5, 21.5, 34.5, [['che', 1]]], [58, 22.5, 24, 38.5, [['che', 1]]], [68, 23, 26, 41, [['che', 1]]], [79, 20.5, 26, 40.5, [['che', 1]]], [90, 13.5, 23.5, 34, [['che', 1]]], [98, 10, 18, 23, [['che', 1]]], [105, 9, 13.5, 13.5, [['che', .5], ['nec', .5]]]].map((r) => [...r.slice(0, 4), wm(r[4])]);
  const muscle = (a, y) => { const A = Math.abs(a); let d = 0; d += 5.2 * gA(A, 33, 19) * ss(55, 60, y) * (1 - ss(70, 90, y)); d -= 2.6 * gA(A, 0, 6) * ss(50, 60, y) * (1 - ss(80, 92, y)); const ab = (1 - ss(24, 40, A)) * ss(12, 18, y) * (1 - ss(50, 56, y)); d += ab * (1.5 - 1.9 * gA(A, 0, 4.5) - 1.2 * Math.pow(Math.abs(Math.cos((y - 18) / 11 * Math.PI)), 6) - 1.1 * gA(A, 27, 5)); d += 1.7 * gA(A, 62, 16) * ga(y, 30, 12); d += 4 * gA(A, 118, 22) * ga(y, 66, 13); d += 2.6 * gA(A, 150, 17) * ga(y, 78, 9); d += 2.4 * gA(A, 158, 16) * ga(y, 93, 6); d -= 3 * gA(A, 180, 9) * ss(10, 26, y) * (1 - ss(84, 98, y)); return d; };
  b.loft(column(TR, 44, 4, 0, muscle), (q) => { const front = q[0] > 0; if (front && !dress) for (const z of [-1, 1]) { const d = Math.hypot(q[2] - z * 17, q[1] - 62); if (d < 3.4) return mul(skin, .62); } return skin; }, SK(1));
  // pescoço com trapézio e pomo
  b.loft(column([[90, 10, 21, 31, wm([['che', 1]])], [97, 11, 18.5, 21, wm([['che', .85], ['nec', .15]])], [103, 11.5, 15.5, 14.8, wm([['che', .45], ['nec', .55]])], [110, 11.8, 13.5, 13, wm([['nec', 1]])], [117, 12, 13.6, 13, wm([['nec', .4], ['hea', .6]])], [123, 9, 13, 12.5, wm([['hea', 1]])]], 28, 3, 0, (a, y) => 1.4 * gA(Math.abs(a), 42, 12) * ga(y, 106, 8) + 1.2 * gA(a, 0, 8) * ga(y, 111, 3)), sc(.95), SK(0, { cap0: false, cap1: false }));
  // ---- roupa de cima ----
  const fold = (a, y, s, k) => k * (Math.sin(a * .061 + y * .13 + s) * .6 + Math.sin(a * .105 - y * .19 + s * 2.3) * .45 + Math.sin(a * .037 + y * .31 + s * 4) * .35);
  if (dress) {
    const mat = o.cima === 'regata' ? 8 : o.cima === 'time' ? 10 : 9, G = o.cima === 'regata' ? 1.5 : big ? 6 : 3.6, H = o.cima === 'regata' ? -4 : big ? -11 : -14;
    const tw = (q) => [[B.pel, .56], [B.hem, .24], [q[2] < 0 ? B.thL : B.thR, .2 * clamp(Math.abs(q[2]) / 14, 0, 1)]];
    const LO = [[H, 31, 30, 40.5, wm([['pel', .5], ['hem', .5]])], [H + 8, 27, 28, 37, wm([['pel', .6], ['hem', .4]])], [7, 23.4, 24.6, 32.6, wm([['pel', .85], ['hem', .15]])], [16, 20.5, 20.5, 29.5, wm([['pel', .6], ['abd', .4]])]];
    const RW = [...LO, ...TR.slice(4, big ? 12 : 13)], sh = column(RW, 44, 4, 0, (a, y) => muscle(a, y) * (o.cima === 'regata' ? 1 : big ? .6 : .95) + (big ? 3 * gA(Math.abs(a), 0, 40) * ga(y, 24, 9) : 0) + fold(a, y, 1, (o.cima === 'regata' ? .5 : big ? 1.7 : 1.3) * (1 - ss(50, 84, y) * .65)), (y) => G + (big ? 2.6 : 0) * (1 - ss(-12, 4, y)) - (big ? 6 : 0) * (1 - ss(H, H + 7, y)));
    sh.forEach((r) => { const y = r.pts[0][1]; if (y < 4) r.wv = tw; }); const inn = { pts: sh[0].pts.map(([x, y, z]) => [x * .9, y + 1.5, z * .9]), wv: tw };
    b.loft([inn, ...sh], (q) => q[1] < H + 2.4 ? mul(top, .72) : big && q[1] < H + 9 ? mul(top, .86) : top, { mat, cap0: false, cap1: false });
    if (big) { b.sweep(Array.from({ length: 19 }, (_, i) => { const a = lerp(-150, 150, i / 18) * D; return [-3 + Math.cos(a + Math.PI) * -14 * (Math.abs(a) < 1.2 ? 1.25 : 1) - 0, 97 + Math.cos(a) * -5.5, Math.sin(a) * 18.5]; }), Array.from({ length: 19 }, (_, i) => 4.5 + 1.5 * Math.sin(i / 18 * Math.PI)), 10, wm([['che', 1]]), mul(top, .92), { mat: 0 });
      b.blob(B.che, [-20, 88, 0], [9, 13, 21], mul(top, .94), { mat: 0, nu: 18, nv: 12 }); for (const z of [-7, 7]) b.sweep([[19, 90, z], [25, 82, z * 1.05], [27.5, 72, z], [28.5, 62, z * 1.1]], .95, 6, [[B.chain, 1]], WHITE, { mat: 0 }); }
    else if (tee) b.sweep(Array.from({ length: 26 }, (_, i) => { const a = i / 25 * Math.PI * 2; return [-2 + Math.cos(a) * 15.6, 99.5 - Math.cos(a) * 4, Math.sin(a) * 17.5]; }), 1.7, 7, wm([['che', .85], ['nec', .15]]), mul(top, .85), { mat: 0 });
  }
  if (o.pescoco === 'corrente') { const cc = hex(o.corPescoco || '#ffcf3a'), g = dress ? 5 : 2.5, P2 = [], N = 60; for (let i = 0; i <= N; i++) { const t = i / N * 2 - 1, u = 1 - t * t; P2.push([lerp(-3, 25 + g, ss(0, .75, u)), 104 - 37 * Math.pow(u, 1.25), t * 15 * (1 + u * .25)]); } b.sweep(P2, P2.map((_, i) => i % 2 ? .75 : 1.55), 6, [[B.chain, 1]], cc, { mat: 2 }); const x = 27.5 + g; b.box(B.chain, [x, 58, 0], [1.1, 9, 1.9], cc, { mat: 2 }); b.box(B.chain, [x, 61, 0], [1.1, 1.9, 6], cc, { mat: 2 }); }
  // ---- braços ----
  for (const [s, z, part] of [['L', -1, 2], ['R', 1, 3]]) {
    const Z = z * SW, W = (...a) => a.map(([n, k]) => [B[n + (n === 'che' ? '' : s)], k]);
    const AR = [[SY + 15, 3, 4, 3, W(['che', .55], ['sho', .45])], [SY + 11, 11.6, 12.4, 10.4, W(['che', .35], ['sho', .65])], [SY, 16.6, 17.2, 15, W(['sho', .7], ['ua', .3])], [SY - 15, 16, 16.4, 15, W(['ua', 1])], [SY - 28, 14.8, 15.2, 13.2, W(['ua', 1])], [SY - 42, 13.6, 14, 12, W(['ua', 1])], [SY - 51, 12.8, 13, 12.6, W(['ua', .5], ['elb', .5])], [SY - 58, 12, 12.6, 12.6, W(['elb', 1])], [SY - 66, 13.6, 13.2, 14, W(['elb', .4], ['fa', .6])], [SY - 77, 13.4, 12.8, 13.4, W(['fa', 1])], [SY - 92, 11.8, 11.4, 11.6, W(['fa', 1])], [SY - 106, 8.8, 8.6, 7.8, W(['fa', 1])], [SY - 115, 8.8, 8.8, 7.6, W(['fa', .4], ['han', .6])]];
    const mus = (a, y) => { const u = y - SY, out = z * 90; return 2.6 * gA(a, out, 45) * ga(u, -8, 10) - 1.8 * gA(a, out, 38) * ga(u, -29, 5) + 4 * gA(a, -z * 8, 34) * ga(u, -35, 9) + 3.2 * gA(a, z * 168, 32) * ga(u, -31, 11) - 1.4 * (gA(a, z * 82, 10) + gA(a, -z * 82, 10)) * ga(u, -37, 11) + 2.8 * gA(a, z * 38, 28) * ga(u, -73, 9) + 1.6 * gA(a, -z * 120, 30) * ga(u, -77, 10) - .9 * gA(a, z * 100, 9) * ga(u, -82, 12) + 1.6 * gA(a, 180, 14) * ga(u, -58, 4); };
    const arm = column(AR, 24, 3, Z, mus), wrap = o.maos === 'faixa' ? WHITE : o.maos === 'luva' ? BLK : null;
    b.loft(arm, skin, SK(part));
    if (wrap) b.loft(column(AR.slice(9), 24, 5, Z, (a, y) => .5 + .45 * Math.abs(Math.sin(y * .55 + a * .012)), () => .9).filter((r) => r.pts[0][1] < SY - (o.maos === 'faixa' ? 88 : 99)), wrap, { mat: o.maos === 'luva' ? 6 : 0, cap0: false, cap1: false });
    const slv = (from, to, g, k, mat, cap) => { const R = column(AR.slice(from, to), 24, 3, Z, (a, y) => mus(a, y) * .8 + fold(a, y * 1.3, 3 + z, k * ss(SY + 8, SY - 20, y)), g); const L2 = R[R.length - 1]; R.push({ pts: L2.pts.map(([x, y, q]) => [x * .8, y + 1.5, Z + (q - Z) * .8]), w: L2.w }); b.loft(R, cap, { mat, cap1: false }); };
    if (tee) slv(0, 7, (y) => 2.6 + 4.4 * ss(SY - 4, SY - 48, y), 1.1, o.cima === 'time' ? 10 : 0, top);
    if (big) slv(0, 12, (y) => 5.2 + 2.2 * ss(SY - 50, SY - 92, y) - 4.5 * ss(SY - 97, SY - 103, y), 1.9, 0, (q) => q[1] < SY - 97 ? mul(top, .78) : top);
    // punho: palma, dedos dobrados e polegar
    const y0 = SY - LEN.ua - LEN.fa, hb = [[B['han' + s], 1]], cov = wrap || skin, cm = wrap ? (o.maos === 'luva' ? 6 : 0) : 1;
    b.loft(sub([ring(0, y0 + 4, Z, 8.4, 8.4, 7.6, 18, hb), ring(.5, y0 - 4, Z, 11, 9.8, 10.8, 18, hb, .06), ring(1, y0 - 13, Z, 11.5, 10, 12.6, 18, hb, .1), ring(1, y0 - 20, Z, 9.5, 9, 12, 18, hb, .1), ring(1, y0 - 23, Z, 5, 6, 8.5, 18, hb)], 2), cov, { mat: cm, part: wrap ? -1 : part });
    for (let k = 0; k < 4; k++) { const fz = Z + (k - 1.5) * 5.9, l = k === 0 || k === 3 ? .92 : 1, r = 3.25; b.sweep([[-1, y0 - 18.5, fz], [3, y0 - 21.8 * l, fz], [9, y0 - 22 * l, fz], [14, y0 - 19.6, fz], [15.8, y0 - 14.6, fz], [13.6, y0 - 9.8, fz], [9, y0 - 8.6, fz]], [2.6, r + .35, r, r, r, r - .2, r - .7], 9, hb, (q) => mul(skin, q[0] > 11 && q[1] > y0 - 12 ? .9 : 1.02), SK(part)); }
    b.sweep([[2, y0 - 3, Z - z * 11], [8, y0 - 6, Z - z * 13], [14, y0 - 10, Z - z * 11], [17.5, y0 - 12, Z - z * 5], [18, y0 - 12.5, Z - z * 1]], [4, 4.3, 3.9, 3.5, 2.6], 9, hb, skin, SK(part));
  }
  // ---- pernas ----
  for (const [s, z, part] of [['L', -1, 4], ['R', 1, 5]]) {
    const Z = z * HW, W = (...a) => a.map(([n, k]) => [B[n + (n === 'pel' ? '' : s)], k]);
    const LR = [[5, 14, 17, 11, W(['pel', .65], ['hip', .35])], [-8, 20, 23, 17.5, W(['hip', .7], ['th', .3])], [-22, 22, 22.5, 19, W(['th', 1])], [-42, 21, 20, 18, W(['th', 1])], [-60, 17.5, 16, 15.5, W(['th', 1])], [-71, 14.6, 13.6, 13.8, W(['th', .5], ['kne', .5])], [-79, 14.4, 12.6, 13.2, W(['kne', 1])], [-88, 12.6, 14, 13, W(['kne', .4], ['sh', .6])], [-101, 12, 17, 13.8, W(['sh', 1])], [-116, 10.6, 14, 11.6, W(['sh', 1])], [-132, 8.6, 9.2, 8.6, W(['sh', 1])], [-144, 8.2, 9.4, 8.2, W(['sh', .5], ['foo', .5])], [-151, 8.6, 10, 8.6, W(['foo', 1])]];
    const mus = (a, y) => 2.2 * gA(a, z * 25, 26) * ga(y, -40, 16) + 2.4 * gA(a, -z * 38, 20) * ga(y, -62, 7) - 1.1 * gA(a, 0, 8) * ga(y, -48, 14) + 2.4 * gA(a, 0, 26) * ga(y, -78, 5) + 2 * gA(a, 170, 30) * ga(y, -38, 14) + 2.8 * (gA(a, 152, 22) + gA(a, -152, 22)) * ga(y, -101, 10) - 1.3 * gA(a, 180, 9) * ga(y, -104, 10) + 1 * gA(a, 0, 10) * ga(y, -108, 14);
    b.loft(column(LR, 24, 3, Z, mus, (y) => lo ? -8 * ss(-27, -12, y) : 0), skin, SK(part));
    const leg = (to, end, g, k, mat, col) => { const rows = LR.slice(0, to), L0 = LR[to] || LR[LR.length - 1]; const R = column([...rows, end], 28, 4, Z, (a, y) => mus(a, y) * .25 * (1 - ss(-20, -60, y) * .5) + fold(a, y, 2 * z + 5, k * ss(2, -26, y)) + (o.baixo === 'jeans' || o.baixo === 'moletom' ? k * .9 * Math.sin(y * .42 + a * .02) * (ss(-108, -128, y) + .55 * ga(y, -80, 9)) : 0), (y) => g(y) + cutT(y)); const e = R[R.length - 1]; R.push({ pts: e.pts.map(([x, y, q]) => [x * .84, y + 2, Z + (q - Z) * .84]), w: e.w }); b.loft(R, col, { mat, cap1: false }); };
    const cu = [[B['cuf' + s], .55], [B['th' + s], .2], [B['kne' + s], .25]], cutT = (y) => lo ? -7 * ss(-27, -12, y) : 0;
    if (o.baixo === 'bermuda') leg(6, [-90, 21, 21, 20, cu], (y) => 2 + 6.2 * ss(-6, -74, y), 1.7, 0, (q) => q[1] < -84 ? mul(bot, .85) : bot);
    else if (o.baixo === 'shortluta') leg(4, [-56, 22, 21, 19, [[B['cuf' + s], .7], [B['th' + s], .3]]], (y) => 2.4 + 5.6 * ss(-4, -50, y), 1.5, 12, bot);
    else if (o.baixo === 'jeans') leg(11, [-150, 13.5, 15, 13, [[B['sh' + s], .8], [B['foo' + s], .2]]], (y) => 2 + 4.6 * ss(-6, -60, y) - 1.2 * ga(y, -104, 10), 1.7, 4, bot);
    else leg(11, [-147, 10, 10.5, 10, [[B['sh' + s], .85], [B['foo' + s], .15]]], (y) => 2.6 + 5.6 * ss(-6, -60, y) - 5 * ss(-136, -141, y), 1.9, 12, (q) => q[1] < -139 ? mul(bot, .75) : bot);
    // pés
    const ay = -4 - LEN.th - LEN.sh, fb = [[B['foo' + s], 1]], g0 = ay - LEN.foot, pc = hex(o.corPes), rx = (x, a, c, h) => ringX(x, a, c, h, 20, fb, Z - z * (x > 8 ? (x - 8) * .06 : 0));
    if (o.pes === 'tenis') {
      b.loft(sub([rx(-15, g0 + 4, ay + 3, 7), rx(-11, g0 + 3, ay + 10, 9.4), rx(-2, g0 + 3, ay + 11, 10), rx(7, g0 + 3, ay + 6, 10.6), rx(17, g0 + 3, ay + .5, 11.6), rx(27, g0 + 3, ay - 3, 11.2), rx(34, g0 + 3, ay - 5.4, 8), rx(37, g0 + 3.4, ay - 7, 4)], 3), (q) => q[0] > 26 ? mix(pc, WHITE, .55) : q[0] < -9 ? mul(pc, .72) : pc, { mat: 6 });
      b.loft(sub([rx(-17.5, g0 + .6, g0 + 6, 7.5), rx(-13, g0, g0 + 6.4, 10.4), rx(0, g0, g0 + 5.6, 11.4), rx(18, g0, g0 + 5.2, 12.8), rx(30, g0 + .3, g0 + 5.6, 11.6), rx(37, g0 + 1.2, g0 + 6.4, 8), rx(40, g0 + 2.6, g0 + 6.6, 3.5)], 2), WHITE, { mat: 6 });
      for (let i = 0; i < 5; i++) { const x = 6 + i * 3.7, y = ay + 7 - i * 1.95; b.sweep([[x - 1, y - 3, Z - 7], [x, y, Z - 3.6], [x + .4, y + .7, Z], [x, y, Z + 3.6], [x - 1, y - 3, Z + 7]], 1, 5, fb, WHITE, { mat: 0 }); }
      for (const q of [-1, 1]) b.sweep([[-6, g0 + 8, Z + q * 10], [4, g0 + 8, Z + q * 11], [12, g0 + 13, Z + q * 10.4]], [1.2, 1.7, 1], 6, fb, mix(pc, WHITE, .75), { mat: 6, fl: .5 });
      if (o.baixo === 'bermuda' || o.baixo === 'shortluta') b.loft(column([[ay + 2, 9.8, 10.8, 9.8, fb], [ay + 12, 10, 10.6, 9.9, [[B['sh' + s], 1]]], [ay + 21, 10.2, 12, 10.8, [[B['sh' + s], 1]]]], 18, 3, Z, (a, y) => .35 * Math.sin(a * .3)), WHITE, { mat: 0, cap0: false, cap1: false });
    } else {
      const u = o.pes === 'chinelo' ? 4 : 0; b.loft(sub([rx(-13, g0 + u, ay, 6), rx(-9, g0 + u, ay + 5, 8.4), rx(0, g0 + u, ay + 8, 8.8), rx(9, g0 + u, ay + 2.5, 9.2), rx(18, g0 + u, ay - 2.5, 10.6), rx(25, g0 + u, ay - 5.5 + u * .4, 9.6), rx(28, g0 + u + .6, ay - 6.5 + u * .4, 7)], 3), skin, SK(part));
      for (let k = 0; k < 5; k++) { const r = k ? 2.4 - k * .16 : 3.4; b.blob(B['foo' + s], [29.5 - k * k * .55, g0 + u + r, Z - z * (8.2 - k * 4)], [k ? 4.4 : 5.4, r, r], sc(1.03), SK(part, { nu: 10, nv: 6 })); }
      if (u) { b.loft(sub([rx(-17, g0, g0 + 4, 7.5), rx(-10, g0, g0 + 4, 9.8), rx(4, g0, g0 + 4, 10.4), rx(20, g0, g0 + 4, 13), rx(33, g0, g0 + 4, 10.4), rx(38, g0, g0 + 4, 5)], 2), mul(pc, .8), { mat: 6 }); for (const q of [-1, 1]) b.sweep([[23, g0 + 6, Z - z * 4], [18, ay - .2, Z + q * 4], [9, ay + 1.6, Z + q * 8.4], [2, g0 + 5, Z + q * 10.2]], [1.5, 2.1, 2.1, 1.6], 7, fb, pc, { mat: 6, fl: .6 }); }
    }
  }
  // quadril da calça, cós e cinto
  const pm = o.baixo === 'jeans' ? 4 : o.baixo === 'bermuda' ? 0 : 12, hp = column([[-19, 15, 18.5, 20, wm([['pel', 1]])], [-8, 20.5, 25, 29.5, wm([['pel', 1]])], [5, 20.4, 23.5, 30.3, wm([['pel', 1]])], [15, 20.6, 20.6, 29.4, wm([['pel', .8], ['abd', .2]])]], 36, 4, 0, (a, y) => fold(a, y, 7, .7) * ss(16, 6, y), () => tee || big ? -5 : 0); b.loft(hp, bot, { mat: pm === 12 ? 0 : pm, cap1: false });
  b.loft(column([[8.5, 21.6, 23.6, 30.8, wm([['pel', .95], ['abd', .05]])], [13, 21.6, 22.6, 30.5, wm([['pel', .85], ['abd', .15]])], [17, 21.2, 21.4, 29.9, wm([['pel', .75], ['abd', .25]])]], 36, 2, 0, (a) => o.baixo === 'jeans' ? 0 : .35 * Math.sin(a * .7)), o.baixo === 'jeans' ? BLK : o.baixo === 'shortluta' ? WHITE : mul(bot, .82), { mat: o.baixo === 'jeans' ? 6 : 0, cap0: false, cap1: false });
  if (dress) ; else if (o.baixo === 'jeans') b.box(B.pel, [22.6, 12.8, 0], [1.2, 3.6, 4.6], hex('#c9ccd2'), { mat: 2 }); else for (const z of [-2.4, 2.4]) b.sweep([[22, 12, z * .5], [24, 5, z], [23.6, -4, z * 1.5]], .85, 5, [[B.pel, .6], [B.hem, .4]], WHITE, { mat: 0 });
  // ---- rosto ----
  const hc = hex(o.corCabelo), CA = Array.from({ length: 52 }, (_, i) => { const t = (i + .5) / 26 - 1; return Math.PI * (.42 * t + .58 * t * t * t); }), YS = [-9, -7.4, -5.8, -4.2, -2.6, -1, .4, 1.6, 2.7, 3.7, 4.5, 5, 5, 5.6, 6.4, 7.3, 8.4, 9.6, 10.8, 12, 13.2, 14.4, 15.8, 17.3, 18.8, 20.2, 21.5, 22.8, 24.1, 25.4, 26.7, 28, 29.6, 31.6, 34, 37, 40, 43, 45.8, 48, 49.4], lip = mix(skin, dark ? [.34, .13, .13] : [.66, .26, .25], .5);
  const fuzz = o.rosto === 'nada' ? .06 : .16, faceC = (q, a, y, j) => { const A = Math.abs(a) / D, z = Math.abs(q[2]); if ((j === 11 || j === 12) && z < 6.4) return [.14, .03, .035]; if (z < 7.2 && y > 2.2 - .12 * z && y < 7.9 - .14 * z * z * .3) return lip; let c = skin; const ck = ga(z, 11, 4) * ga(y, 13, 4); c = mix(c, [.8, .3, .25], ck * .13); c = mix(c, mul(skin, .5), .5 * ga(z, 7.7, 5) * ga(y, 22.4, 3.2)); const st = (1 - ss(5, 11, y)) * (1 - ss(70, 100, A)); c = mix(c, hc, st * fuzz); if (o.cabelo !== 'careca' && y > tab(HAIR, A)) c = mix(c, hc, .8); return c; };
  { const vs = [], cs = [], ws = [], tr = [], N = CA.length; YS.forEach((y, j) => CA.forEach((a) => { const q = headP(a, y, 0); if (j === 11 || j === 12) q[0] -= 1.1 * (1 - ss(4, 7.5, Math.abs(q[2]))); vs.push(q); cs.push(faceC(q, a, y, j)); ws.push(headW(a, y, j === 11)); })); for (let j = 0; j < YS.length - 1; j++) for (let k = 0; k < N; k++) { const p = j * N + k, r = j * N + (k + 1) % N; tr.push([p, r, r + N], [p, r + N, p + N]); } let id = 0; b.tris(vs, ws, tr, () => cs[id++], SK(0, { weld: true })); }
  for (const [s, z] of [['L', -1], ['R', 1]]) {
    // olho, íris, pálpebras e sobrancelha
    const c = [EX, HY + EY, z * EZ], ir = hex(dark ? '#2a1508' : '#4a2c14'), sh = mul(skin, .84);
    b.blob(B.hea, c, [4, 4, 4.3], [.66, .63, .6], { mat: 3, nu: 16, nv: 10 }); b.blob(B.hea, [c[0] + 3.05, c[1] - .2, c[2] + z * .2], [1.25, 2.45, 2.45], ir, { mat: 3, nu: 12, nv: 6 }); b.blob(B.hea, [c[0] + 3.85, c[1] - .2, c[2] + z * .25], [.65, 1.25, 1.25], [.01, .01, .01], { mat: 3, nu: 10, nv: 5 }); b.blob(B.hea, [c[0] + 4.35, c[1] + .5, c[2] + .7], [.22, .36, .36], [1, 1, 1], { mat: 3, nu: 6, nv: 4 });
    b.blob(B['eye' + s], c, [4.75, 4.6, 5.3], (q) => q[1] < c[1] + 1.7 ? mul(skin, .32) : sh, { lat0: 16, lat1: 82, lon: 190, nu: 18, nv: 7, mat: 1, part: 0 }); b.blob(B.hea, c, [4.55, 4.5, 5.1], (q) => q[1] > c[1] - 1.8 ? mul(skin, .6) : sh, { lat0: -78, lat1: -20, lon: 180, nu: 16, nv: 5, mat: 1, part: 0 });
    b.sweep([2.6, 4.5, 6.5, 8.6, 10.7, 12.8].map((q, i) => { const y = 27 + [0, .9, 1.5, 1.7, 1.2, 0][i], a = Math.asin(clamp(q / 18.6, -1, 1)); const h = headP(z * a, y, .35); return [h[0], h[1], z * q]; }), [1, 1.35, 1.4, 1.3, 1.05, .5], 7, [[B['brow' + s], 1]], mul(hc, .85), { mat: 5, fl: .6 });
    // orelha
    b.sweep([[2, HY + 14, z * 17], [-1, HY + 13, z * 18.6], [-3.6, HY + 16, z * 20.3], [-5, HY + 21, z * 21], [-3.4, HY + 25.6, z * 20.4], [0, HY + 26, z * 19.2], [2, HY + 23, z * 18]], [1.5, 1.9, 1.6, 1.5, 1.6, 1.5, 1.1], 8, [[B.hea, 1]], sc(.96), SK(0)); b.blob(B.hea, [-1.2, HY + 19.5, z * 18.4], [3.4, 5.4, 1.3], sc(.72), SK(0));
  }
  for (const [bn, y] of [[B.hea, 6.6], [B.jaw, 3.6]]) b.sweep(Array.from({ length: 11 }, (_, i) => { const a = lerp(-24, 24, i / 10) * D; return [2 + Math.cos(a) * 17.4, HY + y, Math.sin(a) * 15]; }), 1.5, 6, [[bn, 1]], [.82, .79, .72], { mat: 3 });
  // ---- barba ----
  const beard = (AM, lo, hi, g) => { const R = [], N = 31; for (let j = 0; j <= 9; j++) { const pts = [], ps = []; for (let k = 0; k < N; k++) { const a = lerp(-AM, AM, k / (N - 1)), y = lerp(lo, hi(Math.abs(a)), j / 9), e = ss(0, .22, j / 9) * ss(1, .86, j / 9) * ss(1, .9, Math.abs(a) / AM); const q = headP(a * D, y, g * e - .25); pts.push(q); ps.push(headW(a * D, y, true)); } let c = 0; R.push({ pts, wv: () => ps[c++] }); } b.loft(R, hc, { open: true, mat: 5 }); };
  const mous = (r) => b.sweep([-7.4, -5, -2.6, 0, 2.6, 5, 7.4].map((z, i) => { const y = [5.6, 8, 9, 8.9, 9, 8, 5.6][i], h = headP(Math.asin(z / 18.6), y, .5); return [h[0], h[1], z]; }), [.7, 1.5, 1.75, 1.45, 1.75, 1.5, .7].map((q) => q * r), 8, [[B.hea, 1]], hc, { mat: 5, up: [1, 0, 0] });
  if (o.rosto === 'barba') { beard(100, -8.6, (a) => a < 16 ? 1.2 : a < 32 ? lerp(1.2, 7, (a - 16) / 16) : a < 70 ? 8.5 : lerp(8.5, 18, (a - 70) / 30), 1.9); mous(1.05); }
  if (o.rosto === 'cavanhaque') { beard(24, -8.4, () => 1, 2); mous(.9); for (const z of [-1, 1]) b.sweep([[0, 7.2, 5.6], [0, 7.6, 2.5], [0, 7.2, -2]].map(([, zz, y]) => { const h = headP(Math.asin(z * zz / 18.6), y, .4); return [h[0], h[1], z * zz]; }), .95, 6, [[B.jaw, .5], [B.hea, .5]], hc, { mat: 5 }); }
  if (o.rosto === 'bigode') mous(1.5);
  // ---- cabelo e chapéu ----
  const hat = o.cabeca, cap = hex(o.corCabeca), cov = hat === 'touca' || hat === 'bone', hl = (a) => tab(HAIR, a), fade = (q) => { const y = q[1] - HY, k = ss(6, 25, y + (q[0] > 6 ? 12 : 0)); return mix(mix(skin, hc, .6), hc, k); };
  if (o.cabelo === 'curto' || (cov && ['black', 'moicano'].includes(o.cabelo))) shell(b, B.hea, fade, (t) => (cov ? .5 : .5 + 1.3 * ss(0, .5, t)), hl);
  else if (o.cabelo === 'rabo') { shell(b, B.hea, hc, 1.5, hl); if (!cov) b.blob(B.tail, [-21, HY + 27, 0], [3.6, 3.6, 3.6], [.12, .1, .1], { mat: 0 }); b.sweep([[-21, HY + 27, 0], [-28, HY + 25, 0], [-33, HY + 16, 0], [-34, HY + 4, 0], [-32, HY - 8, 0], [-30, HY - 16, 0]], [3, 5.4, 6, 5.4, 3.8, .8], 12, [[B.tail, 1]], hc, { mat: 5 }); }
  else if (o.cabelo === 'moicano') { shell(b, B.hea, mix(skin, hc, .45), .35, hl); const R = []; for (let i = 0; i <= 26; i++) { const t = lerp(46, 172, i / 26) * D, c = Math.cos(t), s = Math.sin(t), r0 = 21, r1 = 34 + 5 * Math.sin((i / 26) * Math.PI) + (i % 2) * 2.2, P2 = []; for (let k = 0; k < 10; k++) { const u = k / 10 * Math.PI * 2, r = lerp(r0, r1, (Math.sin(u) + 1) / 2), w = Math.cos(u) * (3.4 - 1.6 * (Math.sin(u) + 1) / 2); P2.push([c * r, HY + 24 + s * (r + 3), w]); } R.push({ pts: P2, w: [[B.hea, 1]] }); } b.loft(R, hc, { mat: 5 }); }
  else if (o.cabelo === 'tranca') { shell(b, B.hea, hc, 1.5, (a) => hl(a) + .5, { mat: 11 }); for (let i = -3; i <= 3; i++) b.sweep([[-17 + Math.abs(i) * .8, HY + 6, i * 4.2], [-19 + Math.abs(i) * .6, HY - 2, i * 4.7], [-19, HY - 11, i * 5], [-18, HY - 20, i * 5.2]].flatMap((p, k, A) => k < 3 ? [p, A[k + 1].map((v, e) => (v + p[e]) / 2)] : [p]), [1.6, 2.2, 1.6, 2.2, 1.6, 2, .8], 7, [[B.tail, i ? .6 : .7], [B.hea, .35]], hc, { mat: 5 }); }
  else if (o.cabelo === 'black') { const R = []; for (let j = 0; j <= 18; j++) { const la = lerp(-48, 90, j / 18) * D, pts = []; for (let k = 0; k < 34; k++) { const lo = (k + .5) / 34 * Math.PI * 2, r = 1 + .035 * Math.sin(lo * 9 + j * 2.1) * Math.cos(la) + .03 * Math.sin(lo * 14 - j * 1.7), fr = Math.cos(lo) > 0 ? 25 : 31; pts.push([-4 + Math.cos(la) * Math.cos(lo) * fr * r, HY + 33 + Math.sin(la) * 28 * r, Math.cos(la) * Math.sin(lo) * 30.5 * r]); } R.push({ pts, w: [[B.hea, 1]] }); } b.loft(R, hc, { mat: 13 }); shell(b, B.hea, hc, 1, hl); }
  if (hat === 'bone') { shell(b, B.hea, cap, (t) => 3 + 1.6 * Math.sin(t * 2), (a) => a < 50 ? 33 : 27, { mat: 0, keep: 1 }); const w = [[B.hea, 1]], br = []; for (let i = 0; i <= 6; i++) { const t = i / 6; br.push(ringX(-19 - t * 24, HY + 28.5 - t * 6.5 - t * t * 3, HY + 31 - t * 6.5 - t * t * 3, 17.5 * Math.sqrt(1 - t * t * .72), 16, w)); } for (const r of br) for (const q of r.pts) q[1] -= Math.abs(q[2]) * Math.abs(q[2]) * .012; b.loft(br, mul(cap, .8), { mat: 0 }); b.sweep(Array.from({ length: 9 }, (_, i) => { const a = lerp(-42, 42, i / 8) * D, h = headP(a, 34, 3.6); return h; }), 1.3, 6, w, mul(cap, .6), { mat: 6, up: [0, 1, 0], fl: 1.7 }); b.blob(B.hea, [1, HY + 53.5, 0], [2.4, 1.3, 2.4], mul(cap, .7), { mat: 0 }); }
  if (hat === 'touca') { shell(b, B.hea, cap, (t) => 3 + 1.5 * t, () => 29, { mat: 14, keep: 1, top: 49.4 }); shell(b, B.hea, mul(cap, .85), (t) => 4 + 1.4 * Math.sin(t * 3.1), () => 26.5, { mat: 14, top: 36, rows: 5, keep: 1 }); }
  if (hat === 'bandana') { const R = [27.5, 29, 31.5, 34, 36.5, 38].map((y, i) => ({ pts: CA.map((a) => headP(a, y, [.6, 2.6, 3, 3, 2.7, .6][i])), w: [[B.hea, 1]] })); b.loft(R, cap, { mat: 0, cap0: false, cap1: false }); b.blob(B.hea, [-24, HY + 32, 3], [3.4, 3.8, 4], mul(cap, .85), { mat: 0 }); for (const z of [1, 8]) b.sweep([[-25, HY + 31, z], [-30, HY + 24, z], [-33, HY + 14, z + 1], [-35, HY + 4, z]], [1.8, 3.4, 3.8, 2.6], 8, [[B.band, 1]], mul(cap, .93), { mat: 0, fl: .3, up: [0, 0, 1] }); }
  return b.geo();
}

// ---- figuras: estampa da camisa e tatuagem (desenhadas aqui mesmo) ----
function artTex() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const x = c.getContext('2d'); x.clearRect(0, 0, 1024, 512); x.fillStyle = '#000'; x.fillRect(0, 0, 1024, 512); x.lineJoin = x.lineCap = 'round';
  // vermelho = estampa (0..512)
  x.save(); x.translate(256, 256); x.fillStyle = x.strokeStyle = '#f00'; x.font = '170px Anton, Impact, sans-serif'; x.textAlign = 'center'; x.fillText('BDB', 0, 30); x.fillRect(-190, 62, 380, 14); x.font = '62px Anton, Impact, sans-serif'; x.fillText('BOM DE BRIGA', 0, 136); x.lineWidth = 12; for (const s of [-1, 1]) { x.beginPath(); x.moveTo(s * 40, -150); x.lineTo(s * 95, -205); x.lineTo(s * 150, -150); x.stroke(); } x.beginPath(); x.moveTo(-26, -160); x.lineTo(0, -210); x.lineTo(26, -160); x.closePath(); x.fill(); x.restore();
  // verde = tatuagem que dá a volta no braço (512..1024)
  x.save(); x.beginPath(); x.rect(512, 0, 512, 512); x.clip(); x.translate(512, 0); x.fillStyle = x.strokeStyle = '#0f0'; seed = 5;
  for (let r = 0; r < 4; r++) for (let q = -1; q < 4; q++) { const X = q * 171 + (r % 2) * 85, Y = r * 128 + 64; x.save(); x.translate(X, Y); x.rotate((r % 2 ? 1 : -1) * .35); x.beginPath(); x.moveTo(-88, 34); x.bezierCurveTo(-40, -74, 50, -66, 90, 6); x.bezierCurveTo(48, -32, 4, -26, -18, 8); x.bezierCurveTo(10, -6, 40, 4, 52, 34); x.bezierCurveTo(20, 12, -20, 18, -34, 48); x.bezierCurveTo(-44, 26, -66, 24, -88, 34); x.fill(); x.lineWidth = 5; x.beginPath(); x.arc(22, 46, 26, 3.4, 6); x.stroke(); x.beginPath(); x.moveTo(60, -42); x.lineTo(84, -60); x.lineTo(78, -30); x.closePath(); x.fill(); x.restore(); }
  x.fillRect(0, 0, 512, 8); x.fillRect(0, 500, 512, 12); x.restore();
  // azul = tatuagem do peito, por cima da área da estampa
  x.save(); x.globalCompositeOperation = 'lighter'; x.translate(256, 250); x.strokeStyle = x.fillStyle = '#00f'; for (const s of [-1, 1]) { x.save(); x.scale(s, 1); for (let i = 0; i < 6; i++) { x.beginPath(); x.moveTo(18, 20 + i * 13); x.bezierCurveTo(80, -70 + i * 26, 160, -84 + i * 30, 232 - i * 22, -66 + i * 36); x.bezierCurveTo(160, -56 + i * 32, 90, -34 + i * 28, 18, 34 + i * 13); x.fill(); } x.restore(); } x.beginPath(); x.moveTo(0, -34); x.lineTo(19, 22); x.lineTo(0, 118); x.lineTo(-19, 22); x.closePath(); x.fill(); x.restore();
  const t = new T.CanvasTexture(c); t.colorSpace = T.NoColorSpace; t.anisotropy = 4; return t;
}

// ================= materiais: pele, pano, jeans, cabelo, couro e metal, com sombra de verdade =================
const U = {
  uKey: { value: V(-.5, .7, .6).normalize() }, uKeyC: { value: new T.Color(1, 1, 1) }, uSha: { value: new T.Color(.4, .4, .6) }, uRim: { value: V(.7, .4, -.6).normalize() }, uRimC: { value: new T.Color(1, .6, .2) }, uFloorC: { value: new T.Color(.3, .15, .05) }, uCam: { value: V(0, 0, 1000) }, uDim: { value: 0 },
  uSM: { value: null }, uSV: { value: new T.Matrix4() }, uSOn: { value: 0 }, uArt: { value: null }
};
const VS = `
#include <skinning_pars_vertex>
attribute vec2 aM; attribute vec3 color; varying vec3 vC, vW, vN, vP; varying vec2 vM; uniform vec4 uGlow; varying float vG;
uniform vec3 uSun; uniform mat4 uSV; varying vec3 vS;
void main(){
  vec3 transformed = position; vec3 objectNormal = normal;
  #ifdef USE_SKINNING
  mat4 sk = skinWeight.x*getBoneMatrix(skinIndex.x) + skinWeight.y*getBoneMatrix(skinIndex.y) + skinWeight.z*getBoneMatrix(skinIndex.z) + skinWeight.w*getBoneMatrix(skinIndex.w);
  sk = bindMatrixInverse * sk * bindMatrix; transformed = (sk * vec4(transformed,1.)).xyz; objectNormal = normalize((sk * vec4(objectNormal,0.)).xyz);
  #endif
  float id = skinIndex.x; vG = 0.; for (int i=0;i<4;i++) if (abs(id-uGlow[i])<.5) vG = 1.;
  vN = mat3(modelMatrix) * objectNormal; vec4 w = modelMatrix * vec4(transformed,1.); vS = (uSV * vec4(w.xyz + normalize(vN)*2.6, 1.)).xyz*.5+.5;
  #ifdef SHADOW
  w.xz -= uSun.xz * max(w.y,0.) / uSun.y; w.y = .3;
  #endif
  #ifdef MIRROR
  w.y = -w.y; vN.y = -vN.y;
  #endif
  vW = w.xyz; vC = color; vM = aM; vP = position; gl_Position = projectionMatrix * viewMatrix * w;
}`;
const FS = `
varying vec3 vC, vW, vN, vP, vS; varying vec2 vM; varying float vG; uniform vec3 uKey,uKeyC,uSha,uRim,uRimC,uFloorC,uCam; uniform float uDim,uFlash,uGlowK,uSOn,uWet; uniform sampler2D uSM,uArt; uniform vec3 uLvA,uLvB; uniform vec4 uTat;
float h3(vec3 p){ p = fract(p*.3183099+vec3(.1,.17,.13)); p *= 17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float ns(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.-2.*f); return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
float unp(vec4 c){ return dot(c.xyz, vec3(1.,1./255.,1./65025.)); }
float shad(){ if (uSOn<.5 || vS.x<.01 || vS.x>.99 || vS.y<.01 || vS.y>.99) return 1.; vec2 q = vS.xy*1024.-.5, f = fract(q); q = floor(q); float z = vS.z-.0048, s = 0.; for (int i=-1;i<=2;i++) for (int k=-1;k<=2;k++) { vec2 w = clamp(vec2(1.5)-abs(vec2(float(i),float(k))-f),0.,1.); s += w.x*w.y*step(z,unp(texture2D(uSM,(q+vec2(float(i),float(k))+.5)/1024.))); } return s/4.; }
void main(){
  float M = floor(vM.x+.5), pt = floor(vM.y+.5); vec3 P = vP, al = vC; float hy = vW.y;
  if (M == 8.) { float z = abs(P.z); if (z > mix(44.,24.5,smoothstep(56.,80.,P.y)) || (P.x > -4. ? P.y > 74.+.1*z*z : P.y > 88.+.05*z*z)) discard; al *= mix(.8,1.,smoothstep(0.,2.4, min(mix(44.,24.5,smoothstep(56.,80.,P.y))-z, (P.x > -4. ? 74.+.1*z*z : 88.+.05*z*z)-P.y))); }
  if (M == 9. && P.x > 0. && abs(P.z) < 24. && P.y > 38. && P.y < 86.) { float k = texture2D(uArt, vec2(.25-P.z/24.*.25, (P.y-38.)/48.)).r; vec3 pc = dot(vC,vec3(.33)) > .45 ? vec3(.08,.07,.09) : vec3(.86,.83,.78); al = mix(al, pc, k*.88*(.8+.2*ns(P*1.4))); }
  if (M == 10.) { float arm = step(43.,abs(P.z)+max(0.,P.y-70.)*.12); float st = mix(step(.5,fract(atan(P.z,P.x+.01)*2.546)), step(.5,fract(P.y/17.)), arm); al = mix(vec3(.86,.84,.8), vC, st); }
  if (M == 12.) { float zc = abs(P.z)-16.5; float lane = abs(atan(P.x, zc+.01)); if (P.y < 2. && zc > 0. && lane < .26) al = mix(al, vec3(.86,.84,.8), step(.09,lane)*step(lane,.24)+step(lane,.04)); }
  vec3 v = normalize(uCam - vW); 
  #ifdef MIRROR
  v = normalize(vec3(v.x,-v.y,v.z)); hy = -hy;
  #endif
  vec3 fd = cross(dFdx(vW), dFdy(vW)); vec3 n = normalize(vN); if (dot(n,v) < -.15) n = -n;
  #ifdef MIRROR
  n = normalize(vec3(vN.x,-vN.y,vN.z)); 
  #else
  float H = 0., gl = 0., sp = 0.;
  if (M == 1.) { float a = ns(P*.55), c = ns(P*2.3); H = a*.12+c*.035; al *= .97+.06*a; al = mix(al, al*vec3(1.08,.93,.9), smoothstep(.3,.8,ns(P*.07+4.))*.45); }
  else if (M == 4.) { float a = ns(P*vec3(.13,.075,.13)), c = ns(P*vec3(.34,.2,.34)+7.); H = a*2.5+c*.45; float wv = ns(P*vec3(3.4,3.4,3.4)); al *= .92+.13*c+.18*(wv-.5); al = mix(al, al*1.3+.04, smoothstep(.45,.95,a)*.5*(smoothstep(-4.,-30.,P.y)*(1.-smoothstep(-86.,-100.,P.y)))); float sm = abs(atan(P.x, abs(P.z)-16.5)); if (P.y < 0. && P.y > -148. && abs(P.z) > 16.5 && sm < .035) { al *= .62; H -= .5; } }
  else if (M == 0. || M == 8. || M == 9. || M == 10. || M == 12.) { float a = ns(P*vec3(.12,.055,.12)+2.), c = ns(P*vec3(.3,.17,.3)); H = a*2.1+c*.35; al *= .93+.09*c+.07*(ns(P*3.1)-.5); }
  else if (M == 14.) { float r = sin(atan(P.z,P.x)*46.); H = r*.5+sin(P.y*2.4)*.16; al *= .85+.17*r; }
  else if (M == 5. || M == 13.) { float a = M == 13. ? ns(P*.75)+.5*ns(P*1.8) : ns(P*vec3(1.5,.5,1.5)); H = a*(M == 13. ? 1.7 : .55); al *= .62+.7*a; }
  else if (M == 11.) { vec3 q = P-vec3(2.,134.,0.); float rw = q.z*.62, r = abs(sin(rw*1.5708)), br = abs(sin((q.x*.9+q.y*.35)+step(0.,sin(rw*3.1416))*1.6)); H = r*1.9+br*.55*r; al = mix(mix(vC,vec3(.5,.33,.24),.55), vC*(.7+.6*br), smoothstep(.18,.42,r)); }
  else if (M == 6.) { H = ns(P*.6)*.35; al *= .9+.15*ns(P*.9); }
  else if (M == 7.) { float a = ns(P*vec3(.05,1.1,.35)); al *= .78+.4*a; H = a*.5; }
  // tatuagem
  if (M == 1.) { float tk = 0.; float ang = atan(P.x, P.z-(P.z<0.?-42.:42.))/6.2832+.5; if ((pt == 2. && uTat.x > .5 || pt == 3. && uTat.y > .5) && P.y < 88. && P.y > -16.) tk = texture2D(uArt, vec2(.5+fract(ang)*.5, (P.y+16.)/104.)).g; if (pt == 1. && uTat.z > .5 && P.x > 0. && P.y > 52. && P.y < 90.) tk = max(tk, texture2D(uArt, vec2(.25+P.z/36.*.23, .26+(P.y-52.)/38.*.5)).b); if (pt == 1. && uTat.w > .5 && P.x < 0. && P.y > 26. && P.y < 92.) tk = max(tk, texture2D(uArt, vec2(.25-P.z/36.*.23, .2+(P.y-26.)/66.*.6)).b); al = mix(al, al*.22+vec3(.0,.025,.035), tk*.82); }
  // machucado conforme a vida de cada parte
  if (pt >= 0.) { float lv = pt < .5 ? uLvA.x : pt < 1.5 ? uLvA.y : pt < 2.5 ? uLvA.z : pt < 3.5 ? uLvB.x : pt < 4.5 ? uLvB.y : uLvB.z; float b = smoothstep(.62,.74,ns(P*(pt < .5 ? .16 : .085)+pt*3.7+1.3)); vec3 br = al*vec3(.72,.42,.5)+vec3(.05,.0,.03); if (M == 1.) al = mix(al, br, b*clamp(lv,0.,2.)*.42); if (pt < .5 && lv > 1.5) { vec3 q = P-vec3(19.,137.,-8.); float e = length(q*vec3(.6,1.,.8)); al = mix(al, vec3(.26,.09,.18), smoothstep(8.5,3.,e)*.75); q = P-vec3(21.,141.,7.); al = mix(al, vec3(.42,.02,.02), smoothstep(1.1,.5,abs(q.z-q.y*.2-1.))*step(abs(q.y+1.),4.)); q = P-vec3(20.,115.,5.); al = mix(al, vec3(.42,.02,.02), smoothstep(1.2,.6,abs(q.z))*step(abs(q.y+3.),3.5)); } if (lv > 2.5) al = mix(al, vec3(.27,.13,.3), .55); }
  if (uFl > .5) { vec3 f = normalize(fd); n = dot(f,v) < 0. ? -f : f; }
  vec3 dx = dFdx(vW), dy = dFdy(vW), r1 = cross(dy,n), r2 = cross(n,dx); float dt = dot(dx,r1); vec3 gr = sign(dt)*(dFdx(H)*r1 + dFdy(H)*r2); n = normalize(abs(dt)*n - gr);
  #endif
  float d = dot(n,uKey), wr = M == 1. ? .22 : .08; float kd = clamp((d+wr)/(1.+wr),0.,1.);
  #ifdef MIRROR
  float sh = 1.;
  #else
  float sh = d > -.1 ? shad() : 1.;
  #endif
  vec3 hem = mix(uFloorC*.85+uSha*.5, uSha*1.08, n.y*.5+.5); vec3 L = hem*.8 + uKeyC*kd*sh*1.02;
  if (M == 1.) L += vec3(.2,.045,.015)*smoothstep(.0,.3,kd)*(1.-smoothstep(.3,.65,kd))*sh;
  float rl = max(dot(n,uRim),0.); float fr = pow(1.-max(dot(n,v),0.),2.6); L += uRimC*(rl*.42 + fr*smoothstep(-.1,.5,dot(n,uRim))*1.15);
  L += uFloorC*max(-n.y,0.)*smoothstep(190.,0.,hy)*.75; vec3 c = al*L;
  #ifndef MIRROR
  vec3 h = normalize(uKey+v), h2 = normalize(uRim+v); float nh = max(dot(n,h),0.), nr = max(dot(n,h2),0.);
  if (M == 1.) c += uKeyC*sh*(pow(nh,14.)*.10 + pow(nh,55.)*(.16+uWet*.4)) + uRimC*pow(nr,18.)*.22;
  else if (M == 2.) c += uKeyC*(.12+.88*sh)*(pow(nh,20.)*.6+pow(nh,90.)*1.6)*(.3+vC) + uRimC*pow(nr,16.)*.8*vC;
  else if (M == 3.) c = al*(hem*.9+uKeyC*(.25+.6*max(sh,.4))) + pow(nh,60.)*.25;
  else if (M == 5. || M == 13. || M == 11.) c += (uKeyC*sh*pow(nh,16.)*.12+uRimC*pow(nr,12.)*.16);
  else if (M == 6.) c += uKeyC*sh*pow(nh,24.)*.2 + uRimC*pow(nr,16.)*.15;
  c *= mix(.72,1.,smoothstep(-4.,70.,hy)); c = c*1.12/(1.+.16*c); float lu = dot(c,vec3(.3,.59,.11)); c = max(mix(vec3(lu),c,1.08),0.);
  c = mix(c, vec3(1.,.5,.12)*(.6+lu), vG*uGlowK*.6); c = mix(c, vec3(1.,.93,.85), uFlash);
  gl_FragColor = vec4(c,1.);
  #else
  gl_FragColor = vec4(c, uMir*smoothstep(190.,0.,hy));
  #endif
}`;
const mats = (flat) => {
  const own = { uFlash: { value: 0 }, uGlowK: { value: 0 }, uGlow: { value: new T.Vector4(-1, -1, -1, -1) }, uLvA: { value: V(0, 0, 0) }, uLvB: { value: V(0, 0, 0) }, uTat: { value: new T.Vector4() }, uWet: { value: 0 }, uFl: { value: flat ? 1 : 0 }, uMir: G.mir, uSun: { value: V(.42, 1, .5) } };
  const base = { ...U, ...own }, F2 = 'uniform float uFl, uMir;\n' + FS, mk = (o) => new T.ShaderMaterial({ uniforms: base, vertexShader: VS, fragmentShader: F2, ...o });
  return { own, body: mk({ side: T.DoubleSide }),
    dep: mk({ fragmentShader: 'void main(){ float z = gl_FragCoord.z; vec3 e = fract(z*vec3(1.,255.,65025.)); e.xy -= e.yz/255.; gl_FragColor = vec4(e,1.); }', side: T.DoubleSide }),
    shadow: mk({ defines: { SHADOW: 1 }, fragmentShader: 'void main(){ gl_FragColor = vec4(.01,.0,.03,.55); }', transparent: true, depthWrite: false, depthTest: false, side: T.DoubleSide, stencilWrite: true, stencilFunc: T.EqualStencilFunc, stencilRef: 0, stencilZPass: T.IncrementStencilOp }),
    pre: mk({ defines: { MIRROR: 1 }, fragmentShader: 'void main(){ gl_FragColor = vec4(0.); }', colorWrite: false, side: T.DoubleSide }),
    mir: mk({ defines: { MIRROR: 1 }, transparent: true, depthWrite: false, depthFunc: T.LessEqualDepth, side: T.DoubleSide }) };
};

// uma malha com ossos soltos (sem hierarquia): serve pro lutador e pros objetos
class Rig {
  constructor(geo, rest, flat) {
    this.root = new T.Group(); this.back = new T.Group(); this.cast = new T.Group(); this.bones = rest.map((r) => { const b = new T.Bone(); b.position.set(...r); this.root.add(b); return b; });
    this.root.updateMatrixWorld(true); this.skel = new T.Skeleton(this.bones); this.m = mats(flat); this.meshes = [];
    const add = (mat, par, ord) => { const q = new T.SkinnedMesh(geo, mat); q.frustumCulled = false; q.renderOrder = ord; q.bind(this.skel, new T.Matrix4()); q.matrixAutoUpdate = false; par.add(q); this.meshes.push(q); };
    add(this.m.pre, this.back, 1); add(this.m.mir, this.back, 2); add(this.m.shadow, this.back, 3); add(this.m.body, this.root, 2); add(this.m.dep, this.cast, 1);
    G.back.add(this.back); G.front.add(this.root); G.cast.add(this.cast); this.show(false);
  }
  setGeo(g) { const o = this.meshes[0].geometry; for (const m of this.meshes) m.geometry = g; if (o !== g) o.dispose(); }
  show(v) { this.root.visible = this.back.visible = this.cast.visible = v; if (G.low) this.meshes[0].visible = this.meshes[1].visible = false; }
  sync() { for (const q of [this.back, this.cast]) { q.position.copy(this.root.position); q.quaternion.copy(this.root.quaternion); q.scale.copy(this.root.scale); } }
  dispose() { G.back.remove(this.back); G.front.remove(this.root); G.cast.remove(this.cast); this.meshes[0].geometry.dispose(); this.skel.dispose(); }
}

// ================= lutador: esqueleto com molas, pés plantados e quedas por quadros-chave =================
const XD = { y: 0, r: 0, hy: 0, hr: 0, sq: 0, px: 0, fab: 16, bab: 18, fyw: 6, byw: 6, ffb: 16, bfb: 18, ffy: -6, bfy: -8, la: 7, lb: 9 };
const swing = () => ({ a: 0, v: 0 });
const spr = (s, tg, k, c, dt) => { s.v += ((tg - s.a) * k - s.v * c) * dt; s.a = clamp(s.a + s.v * dt, -95, 95); return s.a; };
const GRP = { t: 1, y: 1, r: 1, hd: 2, hy: 2, hr: 2, dy: 0, sq: 0, px: 0, la: 0, lb: 0, fl0: 0, fl1: 0, bl0: 0, bl1: 0 }; // 0 quadril/perna, 1 tronco, 2 cabeça, 3 braço
const flat = (p) => { const o = { t: p.t, hd: p.hd, dy: p.dy || 0 }; for (const k in XD) o[k] = p[k] === undefined ? XD[k] : p[k]; for (const l of ['fa', 'ba', 'fl', 'bl']) { o[l + 0] = p[l][0]; o[l + 1] = p[l][1]; } return o; };
const mixF = (a, b, k) => { const o = {}; for (const q in a) o[q] = lerp(a[q], b[q], k); return o; };
// osso apontado: -y segue d, z é o eixo da dobra
const qDir = (d, z) => { const Y = d.clone().multiplyScalar(-1).normalize(), X = Y.clone().cross(z).normalize(), Z = X.clone().cross(Y); return Q().setFromRotationMatrix(new T.Matrix4().makeBasis(X, Y, Z)); };
// dois ossos até o alvo; pole = pra onde a junta aponta; s = 1 braço (dobra pra frente), -1 perna
function ik2(a, e, l1, l2, pole, s) {
  const d = e.clone().sub(a), L = clamp(d.length(), Math.abs(l1 - l2) + 4, l1 + l2 - .4); d.normalize(); const p = pole.clone().sub(a); p.addScaledVector(d, -p.dot(d)); if (p.lengthSq() < .5) p.set(s, .01, 0).addScaledVector(d, -d.x * s); p.normalize();
  const c = clamp((l1 * l1 + L * L - l2 * l2) / (2 * l1 * L), -1, 1), m = a.clone().addScaledVector(d, l1 * c).addScaledVector(p, l1 * Math.sqrt(1 - c * c)), en = a.clone().addScaledVector(d, L);
  const z = p.clone().cross(d).multiplyScalar(-1).normalize(); if (s < 0) z.multiplyScalar(-1); return { m, e: en, q1: qDir(m.clone().sub(a), z), q2: qDir(en.clone().sub(m), z) };
}
// quadros-chave do corpo inteiro (x pra frente do lutador). p quadril, pt/t inclinação do quadril/peito, F/B pés e X/Y mãos da frente/de trás [x, y, afasta, ângulo do pé]
const KF = {
  tras: [[0, { p: [-4, 138], pt: -4, t: -12, hd: -26, F: [30, 12, 15, 0], B: [-34, 12, 19, 0], X: [34, 205, 48], Y: [12, 190, 56] }], [.2, { p: [-20, 118], pt: -10, t: -30, hd: -34, F: [32, 13, 15, 8], B: [-26, 12, 20, 0], X: [40, 236, 56], Y: [-2, 214, 66] }], [.4, { p: [-46, 72], pt: -30, t: -46, hd: 16, F: [38, 18, 16, 22], B: [2, 12, 22, 0], X: [14, 176, 56], Y: [-112, 96, 62] }], [.56, { p: [-62, 24], pt: -58, t: -66, hd: 22, F: [40, 40, 17, 34], B: [28, 24, 24, 18], X: [-4, 110, 60], Y: [-146, 14, 66] }], [.68, { p: [-66, 21], pt: -84, t: -90, hd: -16, F: [46, 82, 18, 70], B: [36, 62, 25, 60], X: [-70, 70, 66], Y: [-168, 10, 78] }], [.84, { p: [-68, 25], pt: -80, t: -84, hd: 14, F: [40, 62, 18, 60], B: [54, 34, 26, 60], X: [-88, 30, 72], Y: [-160, 12, 80] }], [1.02, { p: [-68, 20], pt: -90, t: -91, hd: -8, F: [24, 13, 20, 4], B: [66, 11, 28, 68], X: [-92, 10, 70], Y: [-158, 8, 82] }], [1.3, { p: [-68, 20], pt: -90, t: -90, hd: -4, F: [22, 12, 22, 2], B: [68, 10, 30, 72], X: [-90, 8, 66], Y: [-156, 8, 84] }]],
  frente: [[0, { p: [-6, 136], pt: 6, t: 14, hd: 14, F: [26, 12, 15, 0], B: [-36, 12, 19, 0], X: [40, 178, 42], Y: [28, 166, 44] }], [.22, { p: [-22, 112], pt: 4, t: 26, hd: 26, F: [18, 12, 16, 0], B: [-52, 13, 20, -14], X: [18, 124, 40], Y: [6, 116, 46] }], [.44, { p: [-38, 76], pt: 0, t: 20, hd: 34, F: [-98, 13, 18, -78], B: [-110, 13, 20, -80], X: [4, 74, 44], Y: [-12, 78, 50] }], [.62, { p: [-32, 64], pt: 26, t: 48, hd: 20, F: [-100, 13, 18, -80], B: [-112, 13, 20, -80], X: [42, 40, 46], Y: [22, 44, 52] }], [.8, { p: [-34, 28], pt: 74, t: 86, hd: -4, F: [-138, 14, 18, -86], B: [-146, 16, 22, -84], X: [72, 9, 54], Y: [34, 9, 64] }], [.92, { p: [-36, 24], pt: 84, t: 84, hd: -16, F: [-152, 26, 18, -92], B: [-156, 14, 24, -86], X: [76, 8, 58], Y: [36, 8, 66] }], [1.1, { p: [-36, 19], pt: 90, t: 91, hd: 2, hy: 62, F: [-160, 13, 20, -88], B: [-162, 12, 26, -88], X: [78, 8, 60], Y: [30, 8, 68] }], [1.4, { p: [-36, 19], pt: 90, t: 91, hd: 2, hy: 66, F: [-160, 12, 20, -88], B: [-162, 12, 26, -88], X: [78, 8, 60], Y: [28, 8, 68] }]],
  deTras: [[0, { p: [-68, 20], pt: -90, t: -90, hd: -4, F: [22, 12, 22, 2], B: [68, 10, 30, 72], X: [-90, 8, 66], Y: [-156, 8, 84] }], [.13, { p: [-68, 21], pt: -84, t: -72, hd: 26, F: [10, 13, 21, 4], B: [44, 12, 28, 40], X: [-54, 56, 52], Y: [-160, 8, 70] }], [.28, { p: [-64, 24], pt: -58, t: -40, hd: 24, F: [-2, 12, 20, 0], B: [14, 12, 28, 8], X: [-14, 74, 40], Y: [-134, 8, 58] }], [.42, { p: [-56, 36], pt: -34, t: -14, hd: 20, F: [2, 12, 19, 0], B: [-62, 13, 34, -50], X: [-2, 70, 34], Y: [-112, 10, 52] }], [.56, { p: [-42, 72], pt: 8, t: 30, hd: 16, F: [6, 12, 18, 0], B: [-104, 14, 26, -72], X: [0, 92, 26], Y: [-36, 62, 46] }], [.7, { p: [-32, 84], pt: 14, t: 38, hd: 6, F: [8, 12, 18, 0], B: [-98, 15, 24, -66], X: [4, 92, 24], Y: [-4, 92, 40] }], [.84, { p: [-16, 116], pt: 10, t: 34, hd: 0, F: [16, 12, 17, 0], B: [-58, 14, 21, -24], X: [22, 118, 32], Y: [8, 128, 44] }], [1, { p: [-4, 134], pt: 4, t: 18, hd: 0, F: [26, 12, 15, 0], B: [-38, 12, 19, 0], X: [40, 210, 34], Y: [32, 214, 30] }]],
  deFrente: [[0, { p: [-36, 19], pt: 90, t: 91, hd: 2, hy: 66, F: [-160, 12, 20, -88], B: [-162, 12, 26, -88], X: [78, 8, 60], Y: [28, 8, 68] }], [.14, { p: [-38, 21], pt: 84, t: 74, hd: -30, hy: 10, F: [-160, 13, 20, -84], B: [-160, 13, 26, -84], X: [52, 8, 52], Y: [40, 8, 54] }], [.3, { p: [-60, 56], pt: 52, t: 58, hd: -10, F: [-118, 13, 20, -78], B: [-126, 13, 24, -80], X: [46, 8, 48], Y: [36, 8, 50] }], [.46, { p: [-52, 76], pt: 30, t: 46, hd: 4, F: [-24, 18, 19, 6], B: [-116, 14, 24, -76], X: [24, 26, 40], Y: [14, 14, 48] }], [.6, { p: [-38, 80], pt: 12, t: 34, hd: 12, F: [6, 12, 18, 0], B: [-102, 14, 24, -72], X: [2, 92, 25], Y: [-8, 80, 44] }], [.72, { p: [-32, 86], pt: 14, t: 38, hd: 4, F: [8, 12, 18, 0], B: [-98, 15, 24, -64], X: [4, 94, 24], Y: [-2, 94, 40] }], [.85, { p: [-16, 116], pt: 10, t: 34, hd: 0, F: [16, 12, 17, 0], B: [-58, 14, 21, -24], X: [22, 118, 32], Y: [8, 128, 44] }], [1, { p: [-4, 134], pt: 4, t: 18, hd: 0, F: [26, 12, 15, 0], B: [-38, 12, 19, 0], X: [40, 210, 34], Y: [32, 214, 30] }]]
};
const KF_SOM = { tras: [[.56, 'queda', 1], [1, 'arrasto', .4]], frente: [[.42, 'joelho', .9], [.8, 'queda', 1]], deTras: [[.05, 'dor', .5], [.14, 'arrasto', .6], [.5, 'joelho', .5], [.82, 'pe', .7], [.92, 'pe', .6]], deFrente: [[.05, 'dor', .5], [.16, 'arrasto', .6], [.44, 'pe', .7], [.6, 'joelho', .4], [.84, 'pe', .7]] };
function key(tr, u) { let i = 0; while (i < tr.length - 2 && tr[i + 1][0] <= u) i++; const A = tr[Math.max(0, i - 1)][1], b = tr[i], c = tr[i + 1], e = tr[Math.min(tr.length - 1, i + 2)][1], t = clamp((u - b[0]) / (c[0] - b[0]), 0, 1), f = (w, x, y, z) => { const s = t * t * (3 - 2 * t), q = cr(w, x, y, z, t); return lerp(lerp(x, y, s), q, .45); }, o = {}; for (const k of ['p', 'pt', 't', 'hd', 'hy', 'F', 'B', 'X', 'Y']) { const g = (m) => m[k] === undefined ? 0 : m[k]; o[k] = Array.isArray(b[1][k]) ? b[1][k].map((_, n) => f(A[k][n] || 0, b[1][k][n] || 0, c[1][k][n] || 0, e[k][n] || 0)) : f(g(A), g(b[1]), g(c[1]), g(e)); } return o; }

class Fighter3 {
  constructor() { this.key = ''; this.rig = null; this.tail = swing(); this.hem = swing(); this.chain = swing(); this.ex = { bt: 0, by: 0, e: 1, m: .2, w: 1 }; this.px0 = null; this.vx = 0; this.blink = 2; this.used = 0; this.S = null; this.ft = null; this.sc = 0; this.sid = 0; this.kw = 0; this.com = swing(); this.seedN = Math.random() * 99; this.sfxI = 0; this.sfxK = ''; }
  prepare(f) {
    const PM = { cabeca: 120, tronco: 150, bracoE: 70, bracoD: 70, pernaE: 80, pernaD: 80 }, lv = {};
    for (const k in PM) { const h = f.parts ? f.parts[k] / PM[k] : 1; lv[k] = h <= 0 ? 3 : h < .35 ? 2 : h < .65 ? 1 : 0; }
    this.lv = lv; const key = JSON.stringify(f.outfit); if (key === this.key) return; this.key = key;
    const g = buildBody(f.outfit), tt = f.outfit.tattoo; if (this.rig) this.rig.setGeo(g); else this.rig = new Rig(g, BN.map((n) => REST[n]));
    this.rig.m.own.uTat.value.set(tt === 'braco' || tt === 'bracos' || tt === 'tudo' ? 1 : 0, tt === 'bracos' || tt === 'tudo' ? 1 : 0, tt === 'peito' || tt === 'tudo' ? 1 : 0, tt === 'peito' || tt === 'tudo' ? 1 : 0);
  }
  // alvo de cada junta agora, com o quadril saindo antes do ombro e o ombro antes do punho
  aim(f, pose, now) {
    const a = f.atk, P2 = G.POSE; let W = [16, 14, 13, 17], Z = .8;
    if (f.st === 'attack' && a && !a.special && P2) {
      const wp = flat(P2[a.w]), ap = flat(P2[a.a]), gd = flat(P2.block), kick = a.kind === 'k', st = a.st, tt = f.t, hv = a.strong ? 1 : .55, lead = [Math.min(.12, st * .55), Math.min(.07, st * .34), Math.min(.06, st * .3), Math.min(.026, st * .16)], hold = st + a.ac + a.rc * (a.strong ? .3 : .16);
      wp.px = (kick ? -5 : -13) * hv + (wp.px || 0); ap.px = (kick ? 7 : 25) * hv + (ap.px || 0); wp.y *= 1.45; ap.y *= 1.34; if (!kick) { wp.sq += 7 * hv; ap.sq += 5 * hv; }
      const pre = mixF(ap, wp, 1 + .22 * hv), pas = mixF(wp, ap, 1 + .1 * hv), o = {};
      for (const k in ap) { let g = GRP[k] === undefined ? 3 : GRP[k]; if (kick && (k.startsWith('fl') || k.startsWith('bl'))) g = 3; o[k] = tt < st - lead[g] ? pre[k] : tt < st + a.ac ? pas[k] : tt < hold ? ap[k] : gd[k]; }
      if (tt < st * .7) W = a.strong ? [19, 19, 20, 24] : [34, 34, 28, 44]; else if (tt < st + a.ac) W = [40, 50, 34, a.strong ? 88 : 105]; else if (tt < hold) W = [22, 20, 18, 26]; else W = a.strong ? [12, 13, 13, 15] : [18, 19, 17, 24]; Z = tt < st + a.ac ? .92 : .84; return [o, W, Z];
    }
    const o = flat(f.tgt && f.parts && f.st !== 'win' ? f.tgt : pose), n = this.seedN;
    if (f.st === 'attack') W = [34, 40, 30, 70];
    else if (f.st === 'hit') { W = [15, 17, 13, 18]; Z = .62; } else if (f.st === 'blockstun') { W = [24, 24, 18, 34]; Z = .7; } else if (f.st === 'stun') { W = [8, 8, 7, 9]; Z = .6; } else if (f.st === 'dash' || f.st === 'dodge') W = [24, 24, 18, 24]; else if (f.st === 'win' || f.st === 'taunt') { W = [12, 12, 11, 13]; Z = .7; }
    if (f.st === 'idle' || f.st === 'walk' || f.st === 'run') { // nunca fica parado: peso de um pé pro outro, mãos vivas, cabeça medindo
      const s = (w, p) => Math.sin(now * w + n + p), tired = f.parts && f.stam < 30 ? 1 : 0, sl = Math.max(0, Math.sin(now * .37 + n) - .72) * 3.5; o.px += s(1.15, 0) * 7; o.sq += 3.5 + s(2.3, 1) * 3; o.y += s(1.15, .7) * 6; o.r += s(1.15, .2) * 3 + sl * 7 * Math.sin(n * 7); o.t += s(2.05, 0) * 1.6 + sl * 5; o.hd -= s(2.05, .5) * 1.4; o.hy += s(.63, 2) * 5;
      o.fa0 += s(1.9, 0) * 5 + s(3.1, 1) * 2; o.fa1 -= s(1.9, .8) * 9 + 6; o.ba0 += s(1.6, 2) * 3; o.ba1 += s(2.4, 1) * 4; if (tired) { o.fa1 -= 26; o.ba1 -= 22; o.t += 7 + s(4.2, 0) * 4; o.hd += 8; } }
    return [o, W, Z];
  }
  impact(k, part, side, up) { const S = this.S; if (!S) return; const v = (n, q) => { if (S[n]) S[n].v += q; }; // pancada: soma velocidade nas molas
    if (part === 'cabeca') { v('hd', -(up ? 1500 : 620) * k); v('hy', side * 1900 * k); v('hr', side * 800 * k); v('t', -(up ? 520 : 300) * k); v('y', side * 700 * k); v('px', -170 * k); v('dy', (up ? -260 : 0) * k); v('sq', 90 * k); }
    else if (part === 'tronco') { v('t', 620 * k); v('hd', 420 * k); v('px', -330 * k); v('sq', 220 * k); v('y', side * 260 * k); v('fa0', 300 * k); v('ba0', 260 * k); }
    else if (part === 'guarda') { v('t', -210 * k); v('px', -210 * k); v('fa0', -340 * k); v('ba0', -320 * k); v('hd', -160 * k); }
    else { v('r', side * 420 * k); v('sq', 330 * k); v('t', 260 * k); v('px', -70 * k); } }
  pose(f, pose, dt, x, scale, cheat, extraYaw) {
    const R = this.rig, bn = R.bones, P = (n) => bn[B[n]], s = f.lead === 'R' ? -1 : 1, fs = s > 0 ? 'L' : 'R', bs = s > 0 ? 'R' : 'L', zs = { L: -1, R: 1 }, now = performance.now() / 1000, raw = !(dt >= 0) || !this.S || this.sid === -1;
    // ---- molas ----
    const [tg, W, Z] = raw ? [flat(pose), [1, 1, 1, 1], 1] : this.aim(f, pose, now); if (!this.S || raw) { this.S = {}; for (const k in tg) this.S[k] = { a: tg[k], v: 0 }; }
    else if (dt > 0) { const n = Math.ceil(dt / .004), h = dt / n; for (const k in tg) { const q = this.S[k] || (this.S[k] = { a: tg[k], v: 0 }), w = W[GRP[k] === undefined ? 3 : GRP[k]]; for (let i = 0; i < n; i++) { q.v += (w * w * (tg[k] - q.a) - 2 * Z * w * q.v) * h; q.a += q.v * h; } } }
    const g = (k) => this.S[k].a, open = (s > 0) === (f.face > 0), stance = f.st === 'calmo' ? 8 : open ? 32 : 15, t = g('t'), tw = g('y'), hipY = -s * (stance * .7 + tw * .66), cheY = -s * (stance + tw), roll = s * g('r');
    // ---- corpo inteiro no chão ----
    const root = R.root, spin = f.st === 'attack' && f.atk && f.atk.spin && f.t < f.atk.st ? 360 * ss(0, 1, f.t / f.atk.st) : 0;
    let sc = 0, K = null, kt = 0; if (f.st === 'down' || f.st === 'ko') { kt = f.t; K = KF[f.fallK || 'tras']; sc = ss(0, .13, kt); this.sn = f.fallK || 'tras'; } else if (f.st === 'getup') { kt = clamp(f.t / G.GET, 0, 1); this.sn = f.fallK === 'frente' ? 'deFrente' : 'deTras'; K = KF[this.sn]; sc = 1 - ss(.84, 1, kt); } else this.sn = '';
    if (this.sn !== this.sfxK) { this.sfxK = this.sn; this.sfxI = 0; } if (this.sn && dt > 0) { const L = KF_SOM[this.sn]; while (this.sfxI < L.length && kt >= L[this.sfxI][0]) { if (!(f.st === 'ko' && kt > 1.6)) G.ev('som', L[this.sfxI][1], x, L[this.sfxI][2]); this.sfxI++; } }
    const ks = K ? key(K, kt) : null, fy = (f.fallY || 0) * (f.st === 'getup' ? 1 - ss(.2, .8, kt) : ss(.05, .7, kt)) * (K ? 1 : 0);
    root.position.set(x, 0, 0); root.scale.setScalar(scale || 1); root.quaternion.copy(qy((f.face > 0 ? -cheat : 180 + cheat) - spin * s + (extraYaw || 0) + fy)); root.updateMatrix(); const inv = root.matrix.clone().invert();
    // ---- quadril, tronco ----
    const fk = {}; let low = 1e9; for (const [k, sd, ab] of [['fl', fs, g('la')], ['bl', bs, g('lb')]]) { const z = zs[sd], a1 = g(k + 0), a2 = g(k + 1), qT = qx(-z * ab).multiply(qz(a1)), qS = qx(-z * ab * .5).multiply(qz(a1 + a2)); const kn = V(0, -LEN.th, 0).applyQuaternion(qT), an = V(0, -LEN.sh, 0).applyQuaternion(qS).add(kn); fk[sd] = { kn, an, a: a1 + a2, lead: k === 'fl', k }; low = Math.min(low, an.y, kn.y - 3); }
    const air = clamp(-g('dy') / 34, 0, 1); let hh = clamp(-low + LEN.foot + 4 - g('dy') - g('sq'), 40, 330), px = g('px') + (this.com.a || 0), pt = t * .35;
    if (sc) { hh = lerp(hh, ks.p[1], sc); px = lerp(px, ks.p[0], sc); pt = lerp(pt, ks.pt, sc); } const tc = sc ? lerp(t, ks.t, sc) : t, hY = lerp(hipY, -s * 8, sc), cY = lerp(cheY, -s * 14, sc), rl = roll * (1 - sc);
    const qP = qz(-pt).multiply(qy(hY)), qA = qz(-lerp(pt, tc, .6)).multiply(qy(lerp(hY, cY, .5))).multiply(qx(rl * .5)), qC = qz(-tc).multiply(qy(cY)).multiply(qx(rl)), pp = V(px, hh, 0);
    const abd = V(0, 30, 0).applyQuaternion(qP).add(pp), che = V(0, 28, 0).applyQuaternion(qA).add(abd), br = 1 + Math.sin(now * (f.parts && f.stam < 35 ? 5 : 2.1) + this.seedN) * .012;
    P('pel').position.copy(pp); P('pel').quaternion.copy(qP); P('abd').position.copy(abd); P('abd').quaternion.copy(qA); P('che').position.copy(che); P('che').quaternion.copy(qC); P('che').scale.set(br * 1.004, 1, br);
    // ---- pés: ficam plantados no mundo e só andam dando passo ----
    const kickL = f.st === 'attack' && f.atk && f.atk.kind === 'k' ? (f.atk.limb === 'fl' ? fs : bs) : null; const spd = this.vx; this.kw = lerp(this.kw, kickL && f.t < f.atk.st + f.atk.ac + f.atk.rc * .42 ? 1 : 0, raw ? 1 : 1 - Math.exp(-dt * (kickL ? 26 : 11))); if (kickL) this.kl = kickL; if (raw) this.kl = null;
    const run = Math.abs(spd) > 230 && f.st === 'run', want = {}; for (const sd of 'LR') { const q = fk[sd], ox = run ? 8 : clamp(q.an.x * .92, -62, 62), oz = zs[sd] * (f.st === 'calmo' ? 26 : q.lead ? 15 : 21) * (run ? .7 : 1); want[sd] = V(ox + (fs === sd ? 4 : -4), LEN.foot, oz).applyMatrix4(root.matrix); }
    if (!this.ft || raw || Math.abs(this.ft.L.p.x - want.L.x) > 190) this.ft = { L: { p: want.L.clone(), s: 1, h: 0 }, R: { p: want.R.clone(), s: 1, h: 0 } };
    if (dt > 0 && !sc) { const er = {}; for (const sd of 'LR') er[sd] = this.ft[sd].p.distanceTo(want[sd]); for (const sd of er.L > er.R ? 'LR' : 'RL') { const q = this.ft[sd], o = this.ft[sd === 'L' ? 'R' : 'L'], sp = Math.abs(spd);
        if (q.s < 1) { q.s = Math.min(1, q.s + dt / q.d); const e = ss(0, 1, q.s), to = want[sd].clone(); to.x += q.l * f.face * (1 - q.s * .3); q.p.lerpVectors(q.a, to, e); q.h = Math.sin(Math.PI * q.s) * q.H; if (q.s >= 1) { q.p.y = LEN.foot; q.h = 0; q.hit = .1; G.ev('passo', x, sp); } }
        else if (er[sd] > (run ? 20 : sp > 60 ? 13 : 17) && (o.s >= 1 || (run && o.s > .55)) && !(this.kl === (sd === 'L' ? 'R' : 'L') && this.kw > .25)) { q.s = 0; q.a = q.p.clone(); q.d = run ? .17 : clamp(.23 - sp * .0005, .13, .23); q.H = run ? 26 : 5 + sp * .03; q.l = clamp(spd * q.d * .55, -34, 34); } } }
    else if (sc > .6) for (const sd of 'LR') { const q = this.ft[sd]; q.s = 1; q.h = 0; const e = ks[fk[sd].lead ? 'F' : 'B']; q.p.copy(V(e[0], LEN.foot, zs[sd] * e[2]).applyMatrix4(root.matrix)); }
    const lf = this.ft.L.p.clone().applyMatrix4(inv), rf = this.ft.R.p.clone().applyMatrix4(inv); if (dt > 0) spr(this.com, clamp((lf.x + rf.x) / 2, -40, 40) * .34 * (1 - air), 160, 20, dt);
    const tgtP = this.contact(f, inv, scale);
    for (const sd of 'LR') { const q = fk[sd], z = zs[sd], hip = V(0, -4, z * HW).applyQuaternion(qP).add(pp), F0 = this.ft[sd]; let an = (sd === 'L' ? lf : rf).clone(), pole = hip.clone().add(V(90, -30, z * (q.lead ? 16 : 34))), fp = 0; an.y = LEN.foot + F0.h; if (F0.h) fp = -F0.h * .9;
      const w = Math.max(air, this.kl === sd ? this.kw : 0), fA = q.an.clone().add(hip), fK = q.kn.clone().add(hip); if (this.kl === sd && tgtP && tgtP.w > 0) { const c = tgtP.p.clone().sub(hip); if (c.length() < 176) { c.setLength(Math.min(c.length() - 12, LEN.th + LEN.sh - 2)); fA.lerp(c.add(hip), tgtP.w); } }
      if (w > .001) { an.lerp(fA, w); pole.lerp(fK, w); fp = lerp(fp, q.a > 35 ? q.a - 8 : Math.min(0, q.a) * .5 - 18, w); }
      if (sc) { const e = ks[q.lead ? 'F' : 'B']; an.lerp(V(e[0], e[1], z * e[2]), sc); fp = lerp(fp, e[3] || 0, sc); const up = V(0, 1, 0).applyQuaternion(qz(-pt)), fr = V(1, 0, 0).applyQuaternion(qz(-pt)); pole = hip.clone().addScaledVector(fr, 90).addScaledVector(up, -40).add(V(0, 0, z * 16)); }
      else { const ex = an.distanceTo(hip) - (LEN.th + LEN.sh - 3); if (ex > 0 && w < .5) { const l = Math.min(26, ex * 2.1); an.y += l * .86; an.x += l * .55 * Math.sign(hip.x - an.x); fp -= l * 1.9; } }
      const r = ik2(hip, an, LEN.th, LEN.sh, pole, -1), qF = qy(-z * (q.lead ? 7 : 32) * (1 - w) * (1 - sc) + (q.lead ? 0 : -s * tw * .32 * (1 - w) * (1 - sc))).multiply(qz(fp));
      P('hip' + sd).position.copy(hip); P('hip' + sd).quaternion.copy(qP).slerp(r.q1, .5); P('th' + sd).position.copy(hip); P('th' + sd).quaternion.copy(r.q1); P('kne' + sd).position.copy(r.m); P('kne' + sd).quaternion.copy(r.q1).slerp(r.q2, .5); P('sh' + sd).position.copy(r.m); P('sh' + sd).quaternion.copy(r.q2); P('foo' + sd).position.copy(r.e); P('foo' + sd).quaternion.copy(qF);
      P('cuf' + sd).position.set(0, -LEN.th * .55, 0).applyQuaternion(r.q1).add(hip); P('cuf' + sd).quaternion.copy(qz(this.hem.a * .4)).multiply(r.q1); }
    // ---- braços ----
    const atL = f.st === 'attack' && f.atk && f.atk.kind === 'p' ? (f.atk.limb === 'fa' ? fs : bs) : null;
    for (const [k, sd, ab, yw, fb, fyw] of [['fa', fs, 'fab', 'fyw', 'ffb', 'ffy'], ['ba', bs, 'bab', 'byw', 'bfb', 'bfy']]) {
      const z = zs[sd], a1 = g(k + 0), a2 = g(k + 1), sh = V(0, SY - 58, z * SW).applyQuaternion(qC).add(che); let qU = qy(-z * g(yw)).multiply(qx(-z * g(ab))).multiply(qz(a1)), qL = qy(-z * g(fyw)).multiply(qx(-z * g(fb))).multiply(qz(a1 + a2)), el = V(0, -LEN.ua, 0).applyQuaternion(qU).add(sh), wr = V(0, -LEN.fa, 0).applyQuaternion(qL).add(el);
      let w = 0, to = wr, pole = el; if (atL === sd && tgtP && tgtP.w > 0) { const c = tgtP.p.clone().sub(sh), L = c.length(); if (L < 158) { c.setLength(clamp(L - 20, 40, LEN.ua + LEN.fa - 1)); to = wr.clone().lerp(c.add(sh), tgtP.w); w = tgtP.w; } }
      if (sc) { const e = ks[k === 'fa' ? 'X' : 'Y']; to = to.clone().lerp(V(e[0], e[1], z * e[2]), sc); const bk = V(-1, 0, 0).applyQuaternion(qC); pole = el.clone().lerp(sh.clone().addScaledVector(bk, 50).add(V(0, tc > 40 ? 30 : -12, z * 46)), sc); w = Math.max(w, sc); }
      if (w > .001) { const r = ik2(sh, to, LEN.ua, LEN.fa, pole, 1), m = ss(0, .5, w); el = r.m; wr = r.e; qU = qU.slerp(r.q1, m); qL = qL.slerp(r.q2, m); if (m > .99) { qU = r.q1; qL = r.q2; } }
      P('sho' + sd).position.copy(sh); P('sho' + sd).quaternion.copy(qC).slerp(qU, .5); P('ua' + sd).position.copy(sh); P('ua' + sd).quaternion.copy(qU); P('elb' + sd).position.copy(el); P('elb' + sd).quaternion.copy(qU).slerp(qL, .5); P('fa' + sd).position.copy(el); P('fa' + sd).quaternion.copy(qL); P('han' + sd).position.copy(wr); P('han' + sd).quaternion.copy(qL); P('han' + sd).scale.setScalar(.93);
    }
    // ---- cabeça: estabiliza o olhar no oponente e atrasa no golpe ----
    const nec = V(0, 44, 0).applyQuaternion(qC).add(che), hdA = lerp(t * .34 + g('hd') * .8, sc ? tc * .92 + ks.hd : 0, sc), look = lerp(-s * g('hy') + (open ? -6 : 0) * f.face, sc ? ks.hy * s : 0, sc), qH = qz(-hdA).multiply(qy(look)).multiply(qx(g('hr') * s * (1 - sc))), qN = qC.clone().slerp(qH, .5), hea = V(2, 10, 0).applyQuaternion(qN).add(nec);
    P('nec').position.copy(nec); P('nec').quaternion.copy(qN); P('hea').position.copy(hea); P('hea').quaternion.copy(qH); P('hea').scale.setScalar(HS);
    const onHead = (n, q) => { const r = REST[n], b = P(n); b.position.set(r[0] - 2, r[1] - 112, r[2]).multiplyScalar(HS).applyQuaternion(qH).add(hea); b.quaternion.copy(qH); if (q) b.quaternion.multiply(q); b.scale.setScalar(HS); return b; };
    if (dt > 0) { const nx = x * f.face; if (this.px0 === null || Math.abs(nx - this.px0) > 150) this.px0 = nx; const v = (nx - this.px0) / dt; this.px0 = nx; this.vx = lerp(this.vx, v, .35); const wv = this.vx * .09 + (tc - (this.pt || 0)) / dt * .03 + (hdA - (this.ph || 0)) / dt * .03 + (hh - (this.pv || hh)) / dt * .05; this.pt = tc; this.ph = hdA; this.pv = hh; spr(this.tail, -wv + Math.sin(now * 2) * 3, 90, 7, dt); spr(this.hem, -wv * .6 + Math.sin(now * 2.4) * 2, 110, 9, dt); spr(this.chain, -wv * .5, 130, 8, dt); }
    onHead('tail', qz(this.tail.a)); onHead('band', qz(this.tail.a * 1.25).multiply(qx(Math.sin(now * 5) * 5)));
    P('hem').position.set(0, 12, 0).applyQuaternion(qP).add(pp); P('hem').quaternion.copy(qz(clamp(this.hem.a * .55, -22, 22))).multiply(qP); P('chain').position.set(2, 42, 0).applyQuaternion(qC).add(che); P('chain').quaternion.copy(qC).multiply(qz(clamp(this.chain.a * .5 + clamp(tc, 0, 50) * .5, -6, 40)));
    // ---- expressão ----
    const E = this.express(f, now), ex = this.ex, kk = dt > 0 ? Math.min(1, dt * 22) : 1; for (const k in E) ex[k] = lerp(ex[k], E[k], kk);
    if (dt > 0) { this.blink -= dt; if (this.blink < -.12) this.blink = 1.5 + Math.random() * 3; } const ey = this.blink < 0 ? .1 : ex.e;
    for (const [sd, z] of [['L', -1], ['R', 1]]) { const bw = onHead('brow' + sd, qx(-z * ex.bt * .62)); bw.position.add(V(0, ex.by * .7, 0).applyQuaternion(qH)); onHead('eye' + sd, qz(-(1 - clamp(ey, 0, 1.1)) * 40)); } onHead('jaw', qz(-Math.max(0, ex.m - .12) * 11));
    const u = R.m.own; u.uGlowK.value = 0; u.uFlash.value = f.squash > .17 ? .1 : 0; const lv = this.lv; u.uLvA.value.set(lv.cabeca, lv.tronco, lv.bracoE); u.uLvB.value.set(lv.bracoD, lv.pernaE, lv.pernaD); u.uWet.value = f.parts ? clamp(1 - f.stam / 100, 0, 1) : .25;
    R.sync(); R.show(true); this.sid = 1;
  }
  // onde o golpe encosta de verdade no oponente
  contact(f, inv, scale) { const a = f.atk; if (f.st !== 'attack' || !a || a.special || !a.kind || !f.foe) return null; const m = pool.get(f.foe); if (!m || !m.rig) return null; const w = ss(a.st - Math.min(.05, a.st * .4), a.st, f.t) * (1 - ss(a.st + a.ac * .7, a.st + a.ac + .13, f.t)); if (w <= 0) return null;
    const b = m.rig.bones, h = new T.Vector3(), at = (n) => b[B[n]].getWorldPosition(h); if (a.part === 'cabeca') { at('hea'); h.y += a.name === 'UPPERCUT' ? 2 : 13; h.x -= f.face * 13; } else if (a.part === 'tronco') { at('abd'); h.y += 12; h.x -= f.face * 12; } else { const L = m.rig.bones[B.kneL].getWorldPosition(new T.Vector3()), R = m.rig.bones[B.kneR].getWorldPosition(new T.Vector3()); h.copy(Math.abs(L.x - f.x) < Math.abs(R.x - f.x) ? L : R); h.y += a.name === 'RASTEIRA' ? -38 : 14; }
    return { p: h.clone().applyMatrix4(inv), w: w * .95 }; }
  express(f, now) {
    switch (f.st) {
      case 'hit': return { bt: -16, by: 3, e: .12, m: 1.3, w: 1 }; case 'ko': return { bt: -8, by: 1, e: .05, m: .7, w: 1 }; case 'down': return { bt: -14, by: 2, e: .12, m: .9, w: 1 }; case 'stun': return { bt: -14, by: 2.5, e: .5, m: .9, w: 1 }; case 'getup': return { bt: 14, by: -1, e: .5, m: .8, w: 1 };
      case 'attack': return f.atk && (f.atk.strong || f.atk.special) ? { bt: 24, by: -2.5, e: 1, m: 1.15, w: 1 } : { bt: 20, by: -2, e: .85, m: .45, w: 1 }; case 'taunt': return { bt: 12, by: 1.5, e: 1, m: .4 + Math.abs(Math.sin(now * 13)) * .8, w: 1 }; case 'win': return { bt: 8, by: 1.5, e: .85, m: .9, w: 1 }; case 'blockstun': return { bt: 20, by: -2, e: .4, m: .4, w: 1 }; case 'calmo': return { bt: 9, by: -.6, e: .84, m: .1, w: 1 };
    }
    if (f.parts && f.stam < 30) return { bt: -8, by: 1, e: .65, m: .7 + Math.sin(now * 6) * .3, w: 1 }; return { bt: 17, by: -1.6, e: .8, m: .1, w: 1 };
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
varying vec2 vS; uniform sampler2D uMap, uDep; uniform vec2 uRes; uniform vec4 uTf; uniform float uAsp, uCx, uFloor, uT, uDim, uBlur, uMode, uMk; uniform vec3 uC1, uC2; uniform vec4 uP[3]; uniform vec3 uPC[3];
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
  if (uMode > .5) { float L = dot(c,vec3(.3,.59,.11)); vec3 gr = mix(vec3(L)*vec3(.86,.93,1.06), c, .62);
    if (uMode < 1.5) { float x = vS.x; c = gr*mix(.2,.86,smoothstep(.3,.8,x))*uC1*2.; float bm = exp(-pow((x-.76+(vS.y-.5)*.2)*4.6,2.)); c += uC2*bm*(.05+.16*smoothstep(.2,1.,vS.y)); c *= 1.-.5*smoothstep(.22,0.,vS.y); }
    else { float q = vS.x-.5+(vS.y-.5)*.12*uRes.y/uRes.x*2.; vec3 sd = q < 0. ? uC1 : uC2; c = gr*.42 + sd*(.07+.3*exp(-pow((abs(q)-.25)*5.,2.))*smoothstep(-.2,1.,vS.y)); c *= smoothstep(0.,.006,abs(q)); c += vec3(1.)*exp(-abs(q)*520.)*.9; } }
  vec2 vg = vS-.5; c *= 1.-dot(vg,vg)*.55; gl_FragColor = vec4(c,1.);
}`;

// ---- objetos: cada pedaço é um osso, então quebra sem criar nada novo ----
function buildProps(list) {
  seed = 41; const b = new Builder(), rest = [[0, -999, 0]], items = []; const lf = b.loft, bx0 = b.box; b.loft = (r, c, o = {}) => lf.call(b, r, c, { flat: true, ...o });
  const WOOD = hex('#a8713c'), PL = hex('#e9e6dc'), bott = [hex('#3f7a3a'), hex('#7a4a1c'), hex('#2f6a5a')];
  const X = [128, 330, 872, 1076], Z = [-78, -120, -122, -74];
  const piece = (it, p) => { rest.push(p); const i = rest.length - 1; it.pc.push(i); return i; };
  list.forEach((k, n) => {
    const x = X[n], z = Z[n], it = { k, x, pc: [], broken: false }; items.push(it);
    if (k === 'caixote') { const h = 31, y = 32; for (const sd of [[0, 0, 1], [0, 0, -1], [1, 0, 0], [-1, 0, 0]]) for (const j of [-1, 0, 1]) { const i = piece(it, [x + sd[0] * h, y + j * 20, z + sd[2] * h]); b.box(i, rest[i], sd[0] ? [2.6, 8.6, h - 3] : [h, 8.6, 2.6], mul(WOOD, .85 + rand() * .35), { mat: 7 }); if (j === 0 && sd[2]) { b.box(i, [x - h + 5, y, z + sd[2] * (h + 3.4)], [4.5, 31, 1.6], mul(WOOD, .7), { mat: 7 }); b.box(i, [x + h - 5, y, z + sd[2] * (h + 3.4)], [4.5, 31, 1.6], mul(WOOD, .7), { mat: 7 }); } } }
    else if (k === 'garrafas') { for (let j = 0; j < 4; j++) { const bx = x + (j - 1.5) * 17 + rand() * 5, bz = z + (j % 2) * 14, c = bott[j % 3]; const i = piece(it, [bx, 11, bz]), i2 = piece(it, [bx, 32, bz]); b.loft([ring(bx, 0, bz, 6, 6, 6, 7, [[i, 1]]), ring(bx, 22, bz, 6.2, 6.2, 6.2, 7, [[i, 1]])], (q) => q === 0 && rand() > .4 ? mul(c, 1.2) : c, { mat: 2 }); b.loft([ring(bx, 22, bz, 6.2, 6.2, 6.2, 7, [[i2, 1]]), ring(bx, 30, bz, 3, 3, 3, 7, [[i2, 1]]), ring(bx, 42, bz, 2.6, 2.6, 2.6, 7, [[i2, 1]])], c, { mat: 2 }); b.loft([ring(bx, 8, bz, 6.7, 6.7, 6.7, 7, [[i, 1]]), ring(bx, 17, bz, 6.8, 6.8, 6.8, 7, [[i, 1]])], j % 2 ? hex('#ffcf3a') : hex('#c8432b'), { cap0: false, cap1: false, ink: 0 }); } }
    else if (k === 'cone') { const i = piece(it, [x, 28, z]), O = hex('#ee6a1c'); b.box(i, [x, 3, z], [24, 3, 24], mul(O, .75)); b.loft([[6, 18], [22, 14], [38, 9.5], [54, 6], [66, 3]].map(([y, r]) => ring(x, y, z, r, r, r, 9, [[i, 1]])), (q) => q === 1 || q === 3 ? PL : O); }
    else if (k === 'cadeira') { const f = n < 2 ? 1 : -1; let i = piece(it, [x, 50, z]); b.box(i, [x, 50, z], [23, 2.4, 22], PL); for (let j = 0; j < 4; j++) { const lx = x + (j % 2 ? 19 : -19), lz = z + (j < 2 ? 18 : -18); i = piece(it, [lx, 25, lz]); b.box(i, [lx, 24, lz], [3, 24, 3], mul(PL, .9), { t: [.8, .8] }); } for (const q of [-1, 0, 1]) { i = piece(it, [x - f * 22, 82, z + q * 13]); b.box(i, [x - f * 23, 80, z + q * 13], [2, 28, 4.6], PL); } i = piece(it, [x - f * 23, 108, z]); b.box(i, [x - f * 23, 108, z], [2.6, 4.6, 21], PL); }
    else if (k === 'mesa') { let i = piece(it, [x, 68, z]); b.box(i, [x, 68, z], [40, 3, 34], PL); b.box(i, [x, 63, z], [36, 3, 30], mul(PL, .8)); for (let j = 0; j < 4; j++) { const lx = x + (j % 2 ? 31 : -31), lz = z + (j < 2 ? 25 : -25); i = piece(it, [lx, 31, lz]); b.box(i, [lx, 31, lz], [3.4, 31, 3.4], mul(PL, .88)); } for (const q of [-14, 10]) { i = piece(it, [x + q, 88, z + 6]); b.loft([[71, 5.6], [90, 5.8], [98, 2.6], [108, 2.4]].map(([y, r]) => ring(x + q, y, z + 6, r, r, r, 7, [[i, 1]])), bott[q > 0 ? 1 : 0], { mat: 2 }); } }
    else if (k === 'balde') { const i = piece(it, [x, 20, z]), c = hex('#2f6bd1'); b.loft([[0, 16], [38, 22], [42, 23.5], [41, 20], [30, 18]].map(([y, r]) => ring(x, y, z, r, r, r, 11, [[i, 1]])), (q) => q === 1 ? mul(c, 1.3) : q > 2 ? mul(c, .5) : c); }
    else if (k === 'vaso') { const c = hex('#b5562f'); for (let j = 0; j < 5; j++) { const a0 = j / 5 * 6.283, i = piece(it, [x + Math.cos(a0 + .6) * 17, 18, z + Math.sin(a0 + .6) * 17]); const R = (y, r) => { const p = []; for (const [rr, m] of [[r, 1], [r - 4, -1]]) for (let q = 0; q <= 2; q++) { const a = a0 + (m > 0 ? q : 2 - q) / 2 * 1.2566; p.push([x + Math.cos(a) * rr, y, z + Math.sin(a) * rr]); } return { pts: p, w: [[i, 1]] }; }; b.loft([R(0, 15), R(32, 22), R(33, 25), R(40, 25)], (q) => q >= 1 ? mul(c, 1.15) : c); } const i = piece(it, [x, 34, z]); b.loft([ring(x, 30, z, 17, 17, 17, 9, [[i, 1]]), ring(x, 36, z, 18, 18, 18, 9, [[i, 1]])], hex('#3a2415')); for (let j = 0; j < 9; j++) { const a = j * 2.4, r = 13 + (j % 3) * 6, h = 60 + (j % 4) * 9; b.tris([[x, 34, z - 3], [x, 34, z + 3], [x + Math.cos(a) * r, h, z + Math.sin(a) * r - 5], [x + Math.cos(a) * r, h, z + Math.sin(a) * r + 5], [x + Math.cos(a) * r * 2, h - 5, z + Math.sin(a) * r * 2], [x + Math.cos(a) * r, h - 3, z + Math.sin(a) * r]], Array(6).fill([[i, 1]]), [[0, 1, 3], [0, 3, 2], [2, 3, 4], [0, 5, 1], [2, 4, 5], [3, 5, 4], [0, 2, 5], [1, 5, 3]], mul(hex('#3f8a3a'), .75 + (j % 3) * .25), { flat: true }); } }
  });
  return { geo: b.geo(), rest, items };
}
class Props {
  constructor(list) { const q = buildProps(list); this.items = q.items; this.rest = q.rest; this.rig = new Rig(q.geo, q.rest, true); this.ph = q.rest.map(() => null); this.rig.sync(); }
  hit(x, pow) { // pow 1: alguém caiu; .6: golpe pesado perto
    let br = 0;
    for (const it of this.items) { const d = Math.abs(it.x - x);
      if (!it.broken && d < 135 * (pow >= 1 ? 1.1 : .75)) { it.broken = true; br++; G.broke.push(it.k); for (const i of it.pc) { const r = this.rest[i], dir = Math.sign(r[0] - x) || 1; this.ph[i] = { v: V(dir * (60 + Math.random() * 240), 180 + Math.random() * 330, -20 + (Math.random() - .6) * 190), w: V((Math.random() - .5) * 14, (Math.random() - .5) * 10, (Math.random() - .5) * 16), fl: it.k === 'cone' || it.k === 'balde' ? 15 : 4, n: 0 }; } }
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
const G = { GET: 1.5, broke: [], POSE: null, ev: () => {}, on: false, dim: 0, mir: { value: .3 }, queue: [], back: null, front: null, cast: null };
let shR, shC;
let ren, cam, bgS, bgM, cur = -1, props = null, rain, motes, smoke, pool = new Map(), stamp = 0, tms = 0, tn = 0, resK = 1, tex = [], dimS = 0, orbit = 0, flick = [1, 1, 1], keyBase = new T.Color(), PW = 0, PH = 0;
function depthTex(far) { const c = document.createElement('canvas'); c.width = 200; c.height = 112; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 200, 112); x.fillStyle = '#fff'; x.filter = 'blur(3px)'; for (const p of far) { x.beginPath(); p.forEach(([a, b]) => x.lineTo(a / 4, b / 4)); x.closePath(); x.fill(); } const t = new T.CanvasTexture(c); t.flipY = false; return t; }
G.init = function (canvas, imgs) {
  try {
    T.ColorManagement.enabled = false;
    ren = new T.WebGLRenderer({ canvas, antialias: true, stencil: true, alpha: false, powerPreference: 'high-performance' });
    ren.outputColorSpace = T.LinearSRGBColorSpace || 'srgb-linear'; ren.autoClear = false;
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); G.on = false; canvas.style.display = 'none'; });
    G.back = new T.Scene(); G.front = new T.Scene(); G.cast = new T.Scene(); shR = new T.WebGLRenderTarget(1024, 1024, { minFilter: T.NearestFilter, magFilter: T.NearestFilter }); shC = new T.OrthographicCamera(-640, 640, 420, -420, 10, 2400); U.uSM.value = shR.texture; U.uArt.value = artTex(); if (document.fonts) document.fonts.load('40px Anton').then(() => { U.uArt.value.dispose(); U.uArt.value = artTex(); }).catch(() => {}); cam = new T.PerspectiveCamera(30, 1, 200, 4000); bgS = new T.Scene();
    G.imgs = imgs; G.deps = SC.map((s) => depthTex(s.far));
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
    bgM = new T.ShaderMaterial({ uniforms: { uMap: { value: null }, uDep: { value: null }, uRes: { value: new T.Vector2() }, uTf: { value: new T.Vector4() }, uAsp: { value: 2 }, uCx: { value: 600 }, uFloor: { value: .7 }, uT: { value: 0 }, uDim: { value: 0 }, uBlur: { value: 0 }, uMode: { value: 0 }, uMk: { value: 1 }, uC1: { value: new T.Color() }, uC2: { value: new T.Color() }, uP: { value: [0, 0, 0].map(() => new T.Vector4(0, 0, 1, 0)) }, uPC: { value: [0, 0, 0].map(() => new T.Color(0, 0, 0)) } }, vertexShader: 'varying vec2 vS; void main(){ vS = position.xy*.5+.5; gl_Position = vec4(position.xy,0.,1.); }', fragmentShader: BGF, depthTest: false, depthWrite: false });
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
  if (o.live) { tms = lerp(tms || 16, o.rawMs, .05); if (++tn > 90) { if (tms > 27 && resK > .65) { resK -= .15; tn = 0; } else if (tms > 30 && !G.low) { G.low = true; tn = 0; } else tn = 60; } }
  const pr = dpr * resK, w = Math.round(W * pr), h = Math.round(H * pr); if (w !== PW || h !== PH) { PW = w; PH = h; ren.setSize(w, h, false); }
  const s = SC[Math.max(0, cur)];
  // luzes que piscam
  for (let k = 0; k < 3; k++) { const ty = s.pts[k] && s.pts[k][4]; let v = 1; if (ty === 'poste') v = Math.sin(now * .7) > .93 ? (Math.sin(now * 47) > 0 ? .35 : 1.05) : 1 + Math.sin(now * 9) * .03; else if (ty === 'lampada') v = 1 + Math.sin(now * 1.7) * .06 + Math.sin(now * 13) * .03; else if (ty === 'tv') v = .8 + .5 * Math.abs(Math.sin(now * 3.1) * Math.sin(now * 7.3)); else if (ty === 'neon') v = Math.sin(now * 2.3) > -.75 ? 1.5 : .4; else if (ty === 'brasa') v = 1.3 + Math.sin(now * 5) * .3 + Math.sin(now * 11) * .2; else if (ty === 'refletor2') v = Math.sin(now * .5 + 1) > .96 ? (Math.sin(now * 39) > 0 ? .5 : 1) : 1; flick[k] = v; bgM.uniforms.uP.value[k].w = v; }
  const key = s.pts[0][4] === 'fixa' ? 1 : lerp(1, flick[0], .3); dimS = lerp(dimS, G.dim, Math.min(1, dt * 9)); U.uKeyC.value.copy(keyBase).multiplyScalar(key);
  const u = bgM.uniforms; u.uRes.value.set(W, H); u.uTf.value.set(tf.ox, tf.oyb === undefined ? tf.oy : tf.oyb, tf.kb, 0); const po = o.poster; u.uMode.value = po ? po.m : 0; if (po) { u.uMk.value = po.k; u.uC1.value.set(po.a); u.uC2.value.set(po.b); } u.uCx.value = cx; u.uT.value = now; u.uDim.value = dimS; u.uBlur.value = o.blur || 0;
  // câmera: o plano da luta (z=0) cai exatamente em cima das medidas 2D
  const vh = H / tf.k, DD = 1350; cam.fov = 2 * Math.atan(vh / 2 / DD) / D; cam.aspect = W / H; cam.position.set((W / 2 - tf.ox) / tf.k, (tf.oy - H / 2) / tf.k, DD); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); U.uCam.value.copy(cam.position);
  orbit = lerp(orbit, o.orbit || 0, Math.min(1, dt * 5));
  stamp++;
  for (const [f, x, scale, cheat, yaw] of G.queue) { let m = pool.get(f); if (!m) { m = new Fighter3(); pool.set(f, m); } m.used = stamp; m.prepare(f); m.pose(f, o.poseOf(f), gdt, x, scale, cheat + orbit * (f.face > 0 ? 1 : -1) * 1, yaw); }
  for (const [f, m] of pool) if (m.used !== stamp) { if (m.rig) m.rig.show(false); if (stamp - m.used > 600) { if (m.rig) m.rig.dispose(); pool.delete(f); } }
  G.queue.length = 0;
  rain.visible = !!s.rain && !po; if (props) { props.rig.show(!!o.props); props.step(gdt); }
  rain.material.uniforms.uT.value = motes.material.uniforms.uT.value = smoke.material.uniforms.uT.value = now; motes.material.uniforms.uK.value = smoke.material.uniforms.uK.value = tf.k * pr;
  if (s.smoke) smoke.material.uniforms.uO.value.set(600 + (s.smoke[0] - .5) * 800 * u.uAsp.value + (cx - 600) * .5, 656 - s.smoke[1] * 800, -20);
  G.front.updateMatrixWorld(); shC.position.set(cx, 130, 0).addScaledVector(U.uKey.value, 1100); shC.lookAt(cx, 130, 0); shC.updateMatrixWorld(); U.uSV.value.multiplyMatrices(shC.projectionMatrix, shC.matrixWorldInverse);
  U.uSOn.value = G.low ? 0 : 1; if (!G.low) { ren.setRenderTarget(shR); ren.setClearColor(0xffffff, 1); ren.clear(); ren.render(G.cast, shC); ren.setRenderTarget(null); ren.setClearColor(0, 1); }
  ren.clear(); ren.render(bgS, cam); ren.render(G.back, cam); ren.clearDepth(); ren.render(G.front, cam);
};
// fotos: desenha um lutador num canto da tela 3D e copia pra uma imagem pequena (retrato do placar e miniaturas das peças)
let snapF = null;
const SHOT = { cara: ['hea', 0, 25, 0, 74, 38], cabelo: ['hea', -3, 31, 0, 92, 42], rosto: ['hea', 4, 12, 0, 56, 50], busto: ['che', 0, 28, 0, 150, 40], cima: ['che', 0, 0, 0, 158, 34], pescoco: ['che', 6, 26, 0, 84, 58], baixo: ['pel', 0, -62, 0, 176, 38], pes: ['fooL', 8, 2, 14, 74, 44], acao: ['che', 34, 20, 0, 268, 30], maosE: ['hanL', 0, -6, 0, 58, 30], maos: ['hanR', 0, -6, 0, 58, 30], tattoo: ['che', 0, -4, 0, 150, 52] };
G.impact = (f, k, part, side, up) => { const m = pool.get(f); if (m) m.impact(k, part, side, up); };
G.snap = function (f, shot, px, bg, lv) {
  const c = document.createElement('canvas'); c.width = c.height = px; if (!G.on) return c;
  if (!snapF) snapF = new Fighter3(); const m = snapF, S0 = SHOT[shot]; m.prepare(lv ? f : { ...f, parts: null });
  const hid = []; for (const q of G.front.children) if (q !== m.rig.root && q.visible) { hid.push(q); q.visible = false; }
  let pose = G.poseGuard(); pose.fa = shot === 'maos' ? [40, 70] : [6, 14]; pose.ba = shot === 'maos' ? [52, 78] : [-4, 18]; pose.fl = [9, -8]; pose.bl = [-9, -4]; pose.t = 0; pose.hd = 0; pose.fab = pose.bab = 18; if (shot === 'acao') pose = { ...G.POSE.crossA, y: -62, px: 18 };
  m.pose({ face: f.face || 1, lead: 'L', outfit: f.outfit, st: lv && lv > 1 ? 'stun' : 'idle', t: 0, glow: 0, squash: 0 }, pose, NaN, 0, 1, S0[5], 0); m.rig.root.updateMatrixWorld(true);
  const h = new T.Vector3(); m.rig.bones[B[S0[0]]].getWorldPosition(h);
  const w = Math.min(px, G.canvas.width, G.canvas.height), k = new T.PerspectiveCamera(2 * Math.atan(S0[4] / 2 / 700) / D, 1, 100, 2000); k.position.set(h.x + S0[1] * (f.face || 1), h.y + S0[2], h.z + S0[3] + 700); k.updateMatrixWorld();
  U.uSOn.value = 0; const oc = U.uCam.value.clone(), ok = U.uKey.value.clone(), kc = U.uKeyC.value.clone(), sc = U.uSha.value.clone(), rc = U.uRimC.value.clone(); U.uCam.value.copy(k.position); U.uKey.value.set(-.3, .7, .75).normalize(); U.uKeyC.value.set('#fff1dc'); U.uSha.value.set('#5a5678'); U.uRimC.value.set('#ffd9a0');
  const sz = ren.getSize(new T.Vector2()); ren.setViewport(0, 0, w, w); ren.setScissor(0, 0, w, w); ren.setScissorTest(true); ren.setClearColor(new T.Color(bg || '#2c3342'), 1); ren.clear(); ren.render(G.front, k);
  c.getContext('2d').drawImage(G.canvas, 0, G.canvas.height - w, w, w, 0, 0, px, px);
  ren.setScissorTest(false); ren.setViewport(0, 0, sz.x, sz.y); ren.setClearColor(0, 1); U.uCam.value.copy(oc); U.uKey.value.copy(ok); U.uKeyC.value.copy(kc); U.uSha.value.copy(sc); U.uRimC.value.copy(rc);
  for (const q of hid) q.visible = true; m.rig.show(false); return c;
};
G.cut = function (f, shot, px, lv) { const a = G.snap(f, shot, px, '#000000', lv), b = G.snap(f, shot, px, '#ffffff', lv); if (!G.on) return a; const x = a.getContext('2d'), A = x.getImageData(0, 0, px, px), W2 = b.getContext('2d').getImageData(0, 0, px, px).data, d = A.data; for (let i = 0; i < d.length; i += 4) { const al = 255 - (W2[i + 1] - d[i + 1]), k = al > 4 ? 255 / al : 0; d[i] *= k; d[i + 1] *= k; d[i + 2] *= k; d[i + 3] = al; } x.putImageData(A, 0, 0); return a; };
G.XD = XD; G.info = () => ({ res: resK, ms: tms, tris: ren.info.render.triangles, scene: cur, err: G.err }); G.canvasEl = () => G.canvas; G.ren = () => ren;
window.G3 = G;
})();
