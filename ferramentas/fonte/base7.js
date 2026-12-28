/* Bom de Briga — motor 3D: lutadores com corpo humano, luz do cenário, fundo com profundidade e objetos que quebram.
   Corpo, cabelos e tênis: MakeHuman/MPFB via HumanForge (CC0). Socos e guarda: captura de movimento da CMU (mocap.cs.cmu.edu), livre. Se o aparelho não tiver WebGL, o index.html volta sozinho pro desenho antigo. */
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
  constructor() { this.uv = []; this.p = []; this.n = []; this.c = []; this.si = []; this.sw = []; this.m = []; this.ix = []; }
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
    const put = (id, n, c) => { const l = Math.hypot(n[0], n[1], n[2]) || 1; this.p.push(...vs[id]); this.n.push(n[0] / l, n[1] / l, n[2] / l); this.c.push(c[0], c[1], c[2]); this.uv.push(-1, -1); this.m.push(o.mat || 0, o.part === undefined ? -1 : o.part); const w = ws[id]; let tot = 0; for (const e of w) tot += e[1]; for (let k = 0; k < 4; k++) { this.si.push(w[k] ? w[k][0] : 0); this.sw.push(w[k] ? w[k][1] / tot : 0); } };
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
  geo() { const g = new T.BufferGeometry(), F = T.Float32BufferAttribute; g.setAttribute('position', new F(this.p, 3)); g.setAttribute('normal', new F(this.n, 3)); g.setAttribute('color', new F(this.c, 3)); g.setAttribute('aM', new F(this.m, 2)); g.setAttribute('uv', new F(this.uv, 2)); g.setAttribute('skinIndex', new T.Uint16BufferAttribute(this.si, 4)); g.setAttribute('skinWeight', new F(this.sw, 4)); g.setIndex(this.ix); return g; }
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
for (const s of 'LR') BN.push('sho' + s, 'ua' + s, 'elb' + s, 'fa' + s, 'han' + s, 'pul' + s, 'hip' + s, 'th' + s, 'kne' + s, 'sh' + s, 'foo' + s, 'cuf' + s);
const B = {}; BN.forEach((n, i) => { B[n] = i; });
const LEN = { th: 75, sh: 66, ua: 58, fa: 52, foot: 12 }, SW = 39, HW = 16.5, SY = 85, HS = 1, HY = 116, EX = 23.4, EY = 18.4, EZ = 5.9;
const REST = { pel: [0, 0, 0], abd: [0, 30, 0], che: [0, 58, 0], nec: [0, 104, 0], hea: [2, HY, 0], hem: [0, 12, 0], tail: [-13, HY + 17, 0], band: [-13, HY + 22, 3], jaw: [6, HY + 5, 0], browL: [25, HY + 22, -6], browR: [25, HY + 22, 6], eyeL: [EX, HY + EY, -EZ], eyeR: [EX, HY + EY, EZ], chain: [2, 100, 0] };
for (const [s, z] of [['L', -1], ['R', 1]]) { REST['sho' + s] = REST['ua' + s] = [0, SY, z * SW]; REST['elb' + s] = REST['fa' + s] = REST['pul' + s] = [0, SY - LEN.ua, z * SW]; REST['han' + s] = [0, SY - LEN.ua - LEN.fa, z * SW]; REST['hip' + s] = REST['th' + s] = [0, -4, z * HW]; REST['kne' + s] = REST['sh' + s] = [0, -4 - LEN.th, z * HW]; REST['foo' + s] = [0, -4 - LEN.th - LEN.sh, z * HW]; REST['cuf' + s] = [0, -4 - LEN.th * .55, z * HW]; }

// ================= corpo de verdade: malha humana (MakeHuman/HumanForge, CC0) já na pose de descanso do jogo =================
let KIT = null; // peças lidas do corpo/corpo.bin
function readKit(buf) {
  const dv = new DataView(buf), jl = dv.getUint32(4, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, jl))), o0 = 8 + jl, K = {};
  for (const k in H) { const q = H[k]; if (!q.n) { K[k] = q; continue; } const n = q.n, A = (C, o, l) => new C(buf, o0 + o, l);
    K[k] = { n, p: Float32Array.from(A(Int16Array, q.p, n * 3), (v) => v / 128), N: A(Int8Array, q.N, n * 3), u: A(Uint16Array, q.u, n * 2), i: A(Uint8Array, q.i, n * 4), w: A(Uint8Array, q.w, n * 4), f: A(Uint16Array, q.f, q.t * 3), d: q.d !== undefined ? A(Int8Array, q.d, n * 3) : null, ds: q.ds || 0, a: q.a !== undefined ? A(Uint8Array, q.a, n * 3) : null }; }
  return K;
}
const tabR = (t, r, c) => { r = clamp(r, 0, t.nr - 1.001); c = clamp(c, 0, t.nc - 1.001); const i = r | 0, j = c | 0, u = r - i, v = c - j, q = (a, b) => t.r[a * t.nc + b]; return lerp(lerp(q(i, j), q(i, j + 1), v), lerp(q(i + 1, j), q(i + 1, j + 1), v), u); };
const YM = [[-9, -11.5], [5, 1.5], [22.3, 18.4], [27, 22], [38, 30.5], [49.4, 38.9]], mapY = (y) => { let i = 0; while (i < YM.length - 2 && YM[i + 1][0] < y) i++; const a = YM[i], b = YM[i + 1]; return a[1] + (b[1] - a[1]) * (y - a[0]) / (b[0] - a[0]); };
// ponto na superfície da cabeça: ângulo, altura (medida antiga) e folga
function headP(a, y, g) { const ny = mapY(y), t = KIT.cab, r = tabR(t, (HY + ny - t.y0) / t.dy, Math.abs(a) / D / t.da) + g * .8; return [Math.cos(a) * r, HY + ny, Math.sin(a) * r]; }
function torsoP(a, y, g) { const t = KIT.tor, r = Math.min(tabR(t, (y - t.y0) / t.dy, Math.abs(a) / D / t.da) || 30, 30) + g; return [4 + Math.cos(a) * r, y, Math.sin(a) * r]; }
function headW(a, y) { const A = Math.abs(a) / D; let j = y < 5 ? (1 - ss(48, 92, A)) * ss(5.5, 1, y) : 0; return j > 0 ? [[B.jaw, j], [B.hea, 1 - j]] : [[B.hea, 1]]; }
// junta uma peça pronta na malha: mat, cor, recorte dos triângulos, empurrão pela normal, lugar no atlas
Builder.prototype.kit = function (name, col, o = {}) {
  const k = KIT[name], mp = new Map(), base0 = this.p.length / 3; let nx = base0; const dk = o.dk || 0, UV = o.uv, W = o.w;
  const put = (i) => { let j = mp.get(i); if (j !== undefined) return j; j = nx++; mp.set(i, j); const a = i * 3, N = [k.N[a] / 127, k.N[a + 1] / 127, k.N[a + 2] / 127], q = [k.p[a], k.p[a + 1], k.p[a + 2]]; if (dk && k.d) for (let e = 0; e < 3; e++) q[e] += k.d[a + e] * k.ds * dk;
    const g = typeof o.g === 'function' ? o.g(q, N, i) : o.g || 0; if (g) for (let e = 0; e < 3; e++) q[e] += N[e] * g; if (o.mv) o.mv(q, i); const c = typeof col === 'function' ? col(q, i) : col; this.p.push(q[0], q[1], q[2]); this.n.push(N[0], N[1], N[2]); this.c.push(c[0], c[1], c[2]);
    this.m.push(o.mat || 0, k.a && !o.nopart ? k.a[a] : o.part === undefined ? -1 : o.part); if (o.dens) this.uv.push(-2 - clamp(o.dens(i), 0, 1), -1); else if (UV) this.uv.push(UV[0] + k.u[i * 2] / 65535 * UV[2], UV[1] + k.u[i * 2 + 1] / 65535 * UV[2]); else this.uv.push(-1, -1);
    if (W) { const w = W(q); for (let e = 0; e < 4; e++) { this.si.push(w[e] ? w[e][0] : 0); this.sw.push(w[e] ? w[e][1] : 0); } } else for (let e = 0; e < 4; e++) { this.si.push(k.i[i * 4 + e]); this.sw.push(k.w[i * 4 + e] / 255); } return j; };
  const f = k.f; for (let t = 0; t < f.length; t += 3) { if (o.sel && !(o.sel(f[t]) && o.sel(f[t + 1]) && o.sel(f[t + 2]))) continue; if (o.hide && o.hide(f[t]) && o.hide(f[t + 1]) && o.hide(f[t + 2])) continue; this.ix.push(put(f[t]), put(f[t + 1]), put(f[t + 2])); }
};
const UVQ = { roupa: [0, 0, .5], longa: [0, .75, .25], tenis: [.25, .5, .25], curto: [.5, 0, .25], curto2: [.75, 0, .25], black: [.5, .25, .25], rabo: [.75, .25, .25], sobr: [.5, .5, .125], pele: [0, 0, 1] };


const HAIR = [[0, 38], [28, 37], [44, 35], [58, 29], [72, 25], [80, 15], [92, 13.5], [98, 24], [112, 23], [122, 13], [140, 5], [180, 3]];
const tab = (T2, a) => { let i = 0; while (i < T2.length - 2 && T2[i + 1][0] < a) i++; return lerp(T2[i][1], T2[i + 1][1], ss(0, 1, (a - T2[i][0]) / (T2[i + 1][0] - T2[i][0]))); };
function shell(b, bone, col, grow, low, o = {}) { const n = o.n || 44, rows = o.rows || 13, top = o.top || 49.4, R = []; for (let j = 0; j <= rows; j++) { const t = j / rows, pts = []; for (let k = 0; k < n; k++) { const a = (k + .5) / n * Math.PI * 2 - Math.PI, lo = low(Math.abs(a) / D), y = lerp(lo, top, Math.pow(t, .75)), g = typeof grow === 'function' ? grow(t, a, y) : grow, q = headP(a, y, g); q[1] += g * ss(34, 49, y) * .95; if (j === 0 && !o.keep) { const z = headP(a, y, -.6); q[0] = z[0]; q[2] = z[2]; } pts.push(q); } R.push({ pts, w: [[bone, 1]] }); } b.loft(R, col, { cap0: false, mat: o.mat === undefined ? 5 : o.mat }); }

function buildBody(o) {
  seed = 77; const b = new Builder(), skin = hex(o.pele), top = hex(o.corCima), bot = hex(o.corBaixo), WHITE = [.86, .84, .8], BLK = [.07, .065, .075], hc = hex(o.corCabelo);
  const C = KIT.corpo, wm = (w) => w.map(([n, k]) => [B[n], k]), lum = skin[0] * .3 + skin[1] * .59 + skin[2] * .11, dk = clamp((.56 - lum) / .28, 0, 1), dark = lum < .42, dress = o.cima !== 'sem', big = o.cima === 'moletom', A = (i, e) => C.a[i * 3 + e], y = (i) => C.p[i * 3 + 1];
  const hat = o.cabeca, cov = hat === 'touca' || hat === 'bone', hl = (a) => tab(HAIR, a), bald = o.cabelo === 'careca';
  // ---- pele: esconde o que fica por baixo da roupa ----
  let hb = 0; if (o.cima === 'camiseta' || o.cima === 'time') hb |= 1; if (big) hb |= 3; if (o.cima === 'regata') hb |= 64; hb |= o.baixo === 'jeans' || o.baixo === 'moletom' ? 4 : o.baixo === 'bermuda' ? 8 : 16; if (o.pes === 'tenis') hb |= 32;
  const stub = o.rosto === 'nada' ? .16 : .3; // sombra de barba feita
  const paint = (q, i) => { let c = skin; if (A(i, 0) || q[1] < 100) return c; const a = Math.atan2(q[2], q[0]), AA = Math.abs(a) / D, ny = q[1] - HY; const ear = Math.abs(q[2]) > 13.6 && AA > 60 && AA < 125 && ny > 2 && ny < 22; if (ear) return c;
    const hy = mapY(hl(AA)); let k = bald ? 0 : ss(-1.6, 2, ny - hy); if (o.cabelo === 'moicano') k *= .55; c = mix(c, mul(hc, .9), k * .86);
    const jw = ss(4.5, -1.5, ny - ss(40, 85, AA) * 9) * (1 - ss(82, 104, AA)) * ss(-17, -12, ny), mo = ga(ny, 5.2, 1.5) * (1 - ss(14, 22, AA)), lip = Math.max(Math.abs(q[2]) - 4.6, 0) + Math.max(Math.abs(ny - 1.4) - 1.9, 0) * 2 < 1.2 && AA < 25; if (!lip) c = mix(c, hc, clamp(Math.max(jw, mo), 0, 1) * stub); return c; };
  b.kit('corpo', paint, { mat: 1, dk, uv: UVQ.pele, hide: (i) => A(i, 2) & hb || (o.maos !== 'nada' && A(i, 1) === 6 && y(i) < -26 && (o.maos === 'faixa' || y(i) > -40 && Math.abs(C.p[i * 3 + 2]) > 37)), mv: o.pes === 'descalco' ? (q, i) => { if (A(i, 1) === 7 && q[1] < -138) q[1] = -138 + (q[1] + 138) * 1.2; } : null });
  // ---- olhos ----
  for (const [s, z] of [['L', -1], ['R', 1]]) { const c = [EX - .1, HY + EY, z * EZ], ir = hex(dark ? '#2a1508' : '#4a2c14'), k = .69; b.blob(B.hea, c, [4 * k, 4 * k, 4.1 * k], [.62, .59, .56], { mat: 3, nu: 14, nv: 9 }); b.blob(B.hea, [c[0] + 3.02 * k, c[1], c[2]], [1.2 * k, 2.1 * k, 2.1 * k], ir, { mat: 3, nu: 12, nv: 5 }); b.blob(B.hea, [c[0] + 3.86 * k, c[1], c[2]], [.55 * k, 1.05 * k, 1.05 * k], [.01, .01, .01], { mat: 3, nu: 10, nv: 5 }); b.blob(B.hea, [c[0] + 4.2 * k, c[1] + .6, c[2] + .5], [.2, .3, .3], [1, 1, 1], { mat: 3, nu: 6, nv: 4 }); }
  b.kit('sobr', mix(mul(hc, .75), [.08, .06, .05], .45), { mat: 15, uv: UVQ.sobr, dk });
  // protetor bucal
  b.sweep(Array.from({ length: 9 }, (_, i) => { const a = lerp(-30, 30, i / 8) * D; return [8 + Math.cos(a) * 13.6, HY + 2.3, Math.sin(a) * 11]; }), 1.15, 6, [[B.hea, 1]], [.8, .78, .74], { mat: 3 });
  // ---- roupa de cima ----
  if (o.cima === 'regata') b.kit('camisa', top, { mat: 8, uv: UVQ.roupa, g: -.2, sel: (i) => { let w = 0; for (let e = 0; e < 4; e++) if (/^(ua|elb|fa)/.test(BN[KIT.camisa.i[i * 4 + e]])) w += KIT.camisa.w[i * 4 + e]; return w < 150; } });
  else if (o.cima === 'camiseta') b.kit('camisa', top, { mat: 9, uv: UVQ.roupa });
  else if (o.cima === 'time') b.kit('camisa', top, { mat: 10, uv: UVQ.roupa });
  else if (big) { b.kit('longa', (q) => q[1] < -20 && Math.abs(q[2]) > 32 || q[1] < -19 ? mul(top, .82) : top, { mat: 0, uv: UVQ.longa });
    b.sweep(Array.from({ length: 23 }, (_, i) => { const a = lerp(-158, 158, i / 22) * D, c = Math.cos(a); return [1 - c * -14.5 * (c > 0 ? 1.02 : 1), 101 - c * 6.5, Math.sin(a) * 17]; }), Array.from({ length: 23 }, (_, i) => 3.2 + 2.2 * Math.pow(Math.abs(i / 11 - 1), 1.5)), 10, wm([['che', .85], ['nec', .15]]), mul(top, .93), { mat: 0 });
    b.blob(B.che, [-15, 88, 0], [8.5, 13, 18], mul(top, .93), { mat: 0, nu: 20, nv: 12 }); for (const z of [-6, 6]) b.sweep([[17, 92, z], [22.5, 84, z * 1.05], [27.5, 74, z], [29.5, 64, z * 1.1]], .8, 6, [[B.chain, 1]], WHITE, { mat: 0 }); }
  const surf = (a, yy, g) => { let r = 0; const c = Math.cos(a), d = Math.sin(a), n = C.p.length; for (let i = 0; i < n; i += 3) { if (Math.abs(C.p[i + 1] - yy) > 2.6 || C.a[i] > 1) continue; const x = C.p[i] - 4, z = C.p[i + 2], q = x * c + z * d; if (q > r && Math.abs(x * d - z * c) < 2.6) r = q; } r = Math.min(r || 14, 27) + g; return [4 + c * r, yy, d * r]; };
  if (o.pescoco === 'corrente') { const cc = hex(o.corPescoco || '#ffcf3a'), g = big ? 5.5 : dress ? 3.4 : 1.6, N = 64, P2 = []; for (let i = 0; i <= N; i++) { const a = lerp(-Math.PI, Math.PI, i / N), f = Math.pow((1 + Math.cos(a)) / 2, 2.8), yy = 104 - 36 * f, s = surf(a, yy, g); P2.push(s); } for (let q = 0; q < 3; q++) for (let i = 1; i < N; i++) for (let e = 0; e < 3; e++) P2[i][e] = (P2[i - 1][e] + P2[i][e] * 2 + P2[i + 1][e]) / 4;
    b.sweep(P2, Array.from({ length: N + 1 }, (_, i) => i % 2 ? 1 : .6), 6, (p) => { const k = ss(100, 90, p[1]); return [[B.chain, k], [B.che, 1 - k]]; }, cc, { mat: 2 }); const F = P2[N / 2]; b.blob(B.chain, [F[0] + 1, F[1] - 4, 0], [1.1, 3.6, 3], cc, { mat: 2, nu: 12, nv: 8 }); }
  // ---- calças ----
  if (o.baixo === 'jeans') b.kit('jeans', bot, { mat: 4, uv: UVQ.roupa }); else if (o.baixo === 'moletom') b.kit('calca', bot, { mat: 12, uv: UVQ.roupa }); else if (o.baixo === 'bermuda') b.kit('bermuda', bot, { mat: 12, uv: UVQ.roupa }); else b.kit('short', bot, { mat: 16, uv: UVQ.roupa });
  if (!dress && o.baixo !== 'jeans') for (const z of [-2, 2]) b.sweep([[22.5, 9, z * .5], [24.5, 3, z], [25, -4, z * 1.5]], .7, 5, [[B.pel, .6], [B.hem, .4]], WHITE, { mat: 0 });
  // ---- mãos ----
  if (o.maos === 'faixa') b.kit('corpo', WHITE, { mat: 17, nopart: 1, sel: (i) => (A(i, 1) === 6 || A(i, 1) === 8) && y(i) < -10, g: .5 });
  if (o.maos === 'luva') { b.kit('corpo', BLK, { mat: 6, nopart: 1, sel: (i) => (A(i, 1) === 6 || A(i, 1) === 8) && y(i) < -19 && (y(i) > -44 || Math.abs(C.p[i * 3 + 2]) > 36), g: (q, n) => { const s = Math.sign(q[2]), back = clamp(n[2] * s, 0, 1), low = ss(-34, -42, q[1]); return .7 + 2.4 * back * ss(-30, -38, q[1]) + 1.6 * low * clamp(-n[1], 0, 1); } }); b.kit('corpo', hex('#c8432b'), { mat: 6, nopart: 1, sel: (i) => (A(i, 1) === 6 || A(i, 1) === 8) && y(i) < -17 && y(i) > -26, g: 1.15 }); }
  // ---- pés ----
  const pc = hex(o.corPes); if (o.pes === 'tenis') { b.kit('tenis', (q) => q[1] < -151 ? WHITE : pc, { mat: 18, uv: UVQ.tenis }); if (o.baixo === 'bermuda' || o.baixo === 'shortluta') b.kit('corpo', WHITE, { mat: 19, nopart: 1, sel: (i) => A(i, 0) > 3 && y(i) < -118, hide: (i) => y(i) < -146, g: .9 }); }
  if (o.pes === 'chinelo') for (const [s, z] of [['L', -1], ['R', 1]]) { const fb = [[B['foo' + s], 1]], g0 = -157, Z = z * 17.5, rx = (x, a, c, h) => ringX(x, a, c, h, 20, fb, Z + z * (x > 0 ? x * .16 : 0)); b.loft(sub([rx(-15, g0, g0 + 3.4, 5.5), rx(-10, g0, g0 + 3.4, 8), rx(2, g0, g0 + 3.4, 8.6), rx(18, g0, g0 + 3.4, 10.4), rx(30, g0, g0 + 3.4, 9), rx(36, g0, g0 + 3.4, 4.6)], 2), mul(pc, .75), { mat: 6 }); for (const q of [-1, 1]) b.sweep([[25, g0 + 5, Z + z * 1], [19, g0 + 10.4, Z + z * 2 + q * 3], [11, g0 + 12, Z + z * 1.5 + q * 6.6], [4, g0 + 7, Z + q * 8.6], [2, g0 + 2, Z + q * 8.4]], [1.3, 1.9, 2, 1.7, 1.3], 7, fb, pc, { mat: 6, fl: .55 }); }
  // ---- barba ----
  const fio = (fn) => { for (const g of [.25, .7, 1.15]) b.kit('corpo', mul(hc, .95), { mat: 20, dk, g, sel: (i) => A(i, 0) === 0 && fn(...zf(i)) > .02, dens: (i) => fn(...zf(i)) - g * .12 - 1.4 * ss(15, 11, C.p[i * 3]) * (o.rosto === 'barba' ? .0 : 1) }); }, zf = (i) => { const x = C.p[i * 3], z = C.p[i * 3 + 2]; return [Math.abs(Math.atan2(z, x)) / D, C.p[i * 3 + 1] - HY, Math.abs(z)]; };
  const boca = (z, ny) => 1 - ss(1.15, .8, Math.hypot(z / 6.2, (ny - 1.5) / 2.5)), bigF = (a, ny, z) => ss(8.6, 7, ny + z * .25) * ss(2.4, 3.6, ny + z * .22) * ss(7.6, 6, z) * (a < 50 ? 1 : 0), queixo = (a, ny, z) => ss(-.2, -1.6, ny) * ss(-9.6, -7, ny) * ss(9.4, 7, z) * (a < 60 ? 1 : 0), cant = (a, ny, z) => ss(5, 3.4, ny) * ss(-3, -1.5, ny) * ss(5, 6, z) * ss(8.6, 7.4, z) * (a < 50 ? 1 : 0);
  if (o.rosto === 'barba') fio((a, ny, z) => a > 80 ? 0 : boca(z, ny) * Math.max(bigF(a, ny, z), ss(5 + 13 * ss(48, 88, a), 1 + 11 * ss(48, 88, a), ny) * ss(-9.8 + 10 * ss(30, 88, a), -7 + 10 * ss(30, 88, a), ny) * ss(80, 66, a) * (a < 18 ? ss(1.5, -.6, ny) : 1)));
  if (o.rosto === 'cavanhaque') fio((a, ny, z) => boca(z, ny) * Math.max(bigF(a, ny, z), queixo(a, ny, z), cant(a, ny, z)));
  if (o.rosto === 'bigode') fio((a, ny, z) => boca(z, ny) * Math.max(bigF(a, ny, z), cant(a, ny + 2, z)));
  // ---- cabelo ----
  const HM = { mat: 15, dk }, hcol = (q) => hc;
  if (o.cabelo === 'curto' && !cov) b.kit('curto', hcol, { ...HM, uv: UVQ.curto, hide: hat === 'bandana' ? (i) => 0 : null });
  else if (cov && ['black', 'moicano', 'curto'].includes(o.cabelo)) shell(b, B.hea, hc, .5, (a) => hl(a) + 2);
  else if (o.cabelo === 'black') { b.kit('black', hcol, { mat: 13, dk, uv: UVQ.black, g: 2.2 }); const R = []; for (let j = 0; j <= 14; j++) { const la = lerp(-22, 90, j / 14) * D, pts = []; for (let k = 0; k < 30; k++) { const lo = (k + .5) / 30 * Math.PI * 2, r = 1 + .03 * Math.sin(lo * 9 + j * 2.1) * Math.cos(la), fr = Math.cos(lo) > 0 ? 17.5 : 22; pts.push([5 + Math.cos(la) * Math.cos(lo) * fr * r, HY + 24 + Math.sin(la) * 19.5 * r, Math.cos(la) * Math.sin(lo) * 20 * r]); } R.push({ pts, w: [[B.hea, 1]] }); } b.loft(R, mul(hc, .9), { mat: 13 }); }
  else if (o.cabelo === 'rabo') { if (cov) shell(b, B.hea, hc, .6, (a) => hl(a) + 2); b.kit('rabo', hcol, { ...HM, uv: UVQ.rabo, sel: cov ? (i) => KIT.rabo.p[i * 3] < -13 : null }); }
  else if (o.cabelo === 'moicano') { const PT = []; for (let i = 0; i <= 30; i++) { const t = i / 30; PT.push(t < .42 ? headP(0, lerp(38, 49.2, Math.pow(t / .42, .8)), 0) : headP(Math.PI, lerp(49.2, 12, Math.pow((t - .42) / .58, 1.25)), 0)); } const cx = [6, HY + 14], R = PT.map((p, i) => { let nx = p[0] - cx[0], ny = p[1] - cx[1]; const l = Math.hypot(nx, ny); nx /= l; ny /= l; const h = (8 + 7 * Math.sin(Math.PI * Math.min(1, i / 26 + .06)) + (i % 2) * 1.8) * ss(0, 3, i) * ss(31, 27, i) + .4, P2 = []; for (let k = 0; k < 10; k++) { const u = k / 10 * Math.PI * 2, v = (Math.sin(u) + 1) / 2; P2.push([p[0] + nx * lerp(-1.5, h, v), p[1] + ny * lerp(-1.5, h, v), Math.cos(u) * (2.9 - 1.9 * v)]); } return { pts: P2, w: [[B.hea, 1]] }; }); b.loft(R, hc, { mat: 5 }); }
  else if (o.cabelo === 'tranca') { shell(b, B.hea, hc, 1.1, (a) => hl(a) + .5, { mat: 11, rows: 18, n: 60 }); for (let i = -3; i <= 3; i++) b.sweep([[-8.5 + Math.abs(i) * .9, HY + 5, i * 3.1], [-10 + Math.abs(i) * .7, HY - 2, i * 3.5], [-11, HY - 10, i * 3.8], [-11.5, HY - 18, i * 4]].flatMap((p, k, Q2) => k < 3 ? [p, Q2[k + 1].map((v, e) => (v + p[e]) / 2)] : [p]), [1.3, 1.8, 1.3, 1.8, 1.3, 1.6, .7], 7, [[B.tail, i ? .6 : .7], [B.hea, .35]], hc, { mat: 5 }); }
  // ---- chapéus ----
  const cap = hex(o.corCabeca), w = [[B.hea, 1]], bk = (yy, g) => headP(Math.PI, yy, g);
  if (hat === 'bone') { shell(b, B.hea, cap, (t) => 2 + 1.6 * Math.sin(t * 2.2), (a) => a < 50 ? 35 : 29, { mat: 0, keep: 1, rows: 16 }); const p0 = bk(29.5, 1), br = []; for (let i = 0; i <= 7; i++) { const t = i / 7; br.push(ringX(p0[0] - t * 17, p0[1] - .2 - t * 4.6 - t * t * 2, p0[1] + 1.4 - t * 4.6 - t * t * 2, 12.8 * Math.sqrt(1 - t * t * .75), 16, w)); } for (const r of br) for (const q of r.pts) q[1] -= q[2] * q[2] * .016; b.loft(br, mul(cap, .8), { mat: 0 }); b.sweep(Array.from({ length: 9 }, (_, i) => headP(lerp(-40, 40, i / 8) * D, 36.5, 2.4)), 1, 6, w, mul(cap, .6), { mat: 6, up: [0, 1, 0], fl: 1.7 }); const tp = headP(0, 49.4, 0); b.blob(B.hea, [tp[0] * 0 + 4, HY + 41.6, 0], [1.9, 1, 1.9], mul(cap, .7), { mat: 0 }); }
  if (hat === 'touca') { shell(b, B.hea, cap, (t) => 2.4 + 1.6 * t, () => 31, { mat: 14, keep: 1, rows: 16 }); shell(b, B.hea, mul(cap, .85), (t) => 3.3 + 1.2 * Math.sin(t * 3.1), () => 28.5, { mat: 14, top: 37, rows: 5, keep: 1 }); }
  if (hat === 'bandana') { const N = 56, R = [30, 31, 33, 35.5, 38, 39.4].map((yy, i) => ({ pts: Array.from({ length: N }, (_, k) => headP((k + .5) / N * Math.PI * 2 - Math.PI, yy, [.4, 2.2, 2.6, 2.6, 2.3, .4][i] + (o.cabelo === 'curto' || o.cabelo === 'rabo' ? 1.4 : 0))), w })); b.loft(R, cap, { mat: 0, cap0: false, cap1: false }); const k0 = bk(34, 3); b.blob(B.hea, [k0[0] - .6, k0[1], 2.4], [2.6, 3, 3.2], mul(cap, .85), { mat: 0 }); for (const z of [1, 6]) b.sweep([[k0[0] - 1, k0[1] - 1, z], [k0[0] - 5, k0[1] - 7, z], [k0[0] - 7.5, k0[1] - 15, z + 1], [k0[0] - 9, k0[1] - 24, z]], [1.4, 2.7, 3, 2.1], 8, [[B.band, 1]], mul(cap, .93), { mat: 0, fl: .3, up: [0, 0, 1] }); }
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
  uSM: { value: null }, uSV: { value: new T.Matrix4() }, uSOn: { value: 0 }, uArt: { value: null }, uPele: { value: null }, uPeca: { value: null }
};
const VS = `
#include <skinning_pars_vertex>
attribute vec2 aM; attribute vec3 color; varying vec2 vU; uniform vec4 uWd[8], uWk[8]; varying vec3 vC, vW, vN, vP; varying vec2 vM; uniform vec4 uGlow; varying float vG;
uniform vec3 uSun; uniform mat4 uSV; varying vec3 vS;
void main(){
  vec3 transformed = position; vec3 objectNormal = normal; vU = uv;
  #ifndef SHADOW
  if (aM.y > -.5 && aM.y < .5 && aM.x < 1.5) for (int i=0;i<8;i++) { vec3 q = (position-uWd[i].xyz)/uWd[i].w; transformed += normal*uWk[i].w*exp(-dot(q,q)*1.6)*clamp(normal.y*1.6+1.,0.,1.); }
  #endif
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
varying vec3 vC, vW, vN, vP, vS; varying vec2 vM, vU; uniform vec4 uWd[8], uWk[8]; uniform float uMus; uniform sampler2D uPele, uPeca; varying float vG; uniform vec3 uKey,uKeyC,uSha,uRim,uRimC,uFloorC,uCam; uniform float uDim,uFlash,uGlowK,uSOn,uWet; uniform sampler2D uSM,uArt; uniform vec3 uLvA,uLvB; uniform vec4 uTat;
float h3(vec3 p){ p = fract(p*.3183099+vec3(.1,.17,.13)); p *= 17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float ns(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.-2.*f); return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
float unp(vec4 c){ return dot(c.xyz, vec3(1.,1./255.,1./65025.)); }
float shad(){ if (uSOn<.5 || vS.x<.01 || vS.x>.99 || vS.y<.01 || vS.y>.99) return 1.; vec2 q = vS.xy*1024.-.5, f = fract(q); q = floor(q); float z = vS.z-.0048, s = 0.; for (int i=-1;i<=2;i++) for (int k=-1;k<=2;k++) { vec2 w = clamp(vec2(1.5)-abs(vec2(float(i),float(k))-f),0.,1.); s += w.x*w.y*step(z,unp(texture2D(uSM,(q+vec2(float(i),float(k))+.5)/1024.))); } return s/4.; }
void main(){
  float M = floor(vM.x+.5), pt = floor(vM.y+.5); vec3 P = vP, al = vC; float hy = vW.y;
  vec4 tx = vec4(1.); bool hu = vU.x > -.5; float roupa = 0.;
  if (hu) { if (M == 1.) tx = texture2D(uPele, vU); else tx = texture2D(uPeca, vU); }
  if (M == 13. || M == 15.) { if (hu) { 
    #if defined(SHADOW) || defined(MIRROR)
    if (tx.a < .5) discard;
    #else
    float aa = tx.a; aa = (aa-.42)/max(fwidth(aa),.0001)+.5; if (aa < .5) discard;
    #endif
    al *= .45+.95*tx.r; } }
  if (M == 20.) { float de = -vU.x-2.; float fi = ns(P*vec3(1.6,.55,1.9)*1.25)*.6+ns(P*vec3(3.6,1.2,3.9))*.4; if (fi > de*.95+.02) discard; al *= .5+.9*ns(P*vec3(2.6,.7,2.8)); }
  if (M == 1. && hu) { vec3 t = tx.rgb*vec3(1.161,1.428,1.72); float tl = dot(t,vec3(.33)); al = al*mix(t, vec3(tl), .35); al = mix(vec3(dot(al,vec3(.3,.59,.11))), al, .84)*vec3(.98,.95,.97); }
  if (M == 8.) { float z = abs(P.z), ya = P.x > 4. ? 82.+.055*z*z : 90.+.03*z*z, za = mix(32.5,21.,smoothstep(44.,76.,P.y)); if (z > za || P.y > ya) discard; al *= mix(.78,1.,smoothstep(0.,1.8, min(za-z, ya-P.y))); }
  if (M == 9. && P.x > 4. && abs(P.z) < 21. && P.y > 36. && P.y < 78.) { float k = texture2D(uArt, vec2(.25-P.z/21.*.25, (P.y-36.)/42.)).r; vec3 pc = dot(vC,vec3(.33)) > .45 ? vec3(.08,.07,.09) : vec3(.86,.83,.78); al = mix(al, pc, k*.88*(.8+.2*ns(P*1.4))); }
  if (M == 10.) { float arm = step(30.,abs(P.z)+max(0.,P.y-70.)*.25)*step(42.,P.y); float st = mix(step(.5,fract(atan(P.z,P.x+.01)*2.546)), step(.5,fract(P.y/17.)), arm); al = mix(vec3(.86,.84,.8), vC, st); }
  if (M == 12. || M == 16.) { float zc = abs(P.z)-16.5, lane = abs(atan(P.x-2., zc+.01)); if (P.y > 7.) al = mix(al*.8, vec3(.86,.84,.8), M == 16. ? step(9.,P.y)*step(P.y,13.) : 0.); else if (zc > 0. && lane < .3) al = mix(al, vec3(.86,.84,.8), step(.1,lane)*step(lane,.28)+step(lane,.05)); }
  vec3 v = normalize(uCam - vW); 
  #ifdef MIRROR
  v = normalize(vec3(v.x,-v.y,v.z)); hy = -hy;
  #endif
  vec3 fd = cross(dFdx(vW), dFdy(vW)); vec3 n = normalize(vN); if (dot(n,v) < -.15) n = -n;
  #ifdef MIRROR
  n = normalize(vec3(vN.x,-vN.y,vN.z)); 
  #else
  float H = 0., gl = 0., sp = 0., ferida = 0., sang = 0.;
  bool pano = M == 0. || M == 4. || M == 8. || M == 9. || M == 10. || M == 12. || M == 16.;
  if (hu && pano) { roupa = 1.; vec2 nu = vU.y > .74 ? vU : vec2(vU.x*.5, .5+vU.y*.5); vec3 tn = texture2D(uPeca, nu).rgb*2.-1.; tn.xy *= 1.7; vec3 q0 = dFdx(vW), q1 = dFdy(vW); vec2 s0 = dFdx(vU), s1 = dFdy(vU); vec3 Tn = q0*s1.y-q1*s0.y, Bn = -q0*s1.x+q1*s0.x; float ln = max(dot(Tn,Tn),dot(Bn,Bn)); if (ln > 0.) { ln = inversesqrt(ln); n = normalize(Tn*ln*tn.x - Bn*ln*tn.y + n*max(tn.z,.35)); } }
  if (M == 1.) { float a = ns(P*.55), c = ns(P*2.3); H = a*.12+c*.035; al *= .97+.06*a; al = mix(al, al*vec3(1.08,.93,.9), smoothstep(.3,.8,ns(P*.07+4.))*.45); }
  else if (M == 4. && hu) { float tl = dot(tx.rgb,vec3(.3,.59,.11)); vec3 dt = tx.rgb/max(tl,.02); al = mix(vC*tl*2.55, vC*tl*2.2*mix(vec3(1.),dt,.35), .7); al = mix(al, vec3(tl)*1.15, smoothstep(.5,.75,tl)*.45); H = ns(P*3.)*.05; }
  else if (M == 4.) { float a = ns(P*vec3(.13,.075,.13)), c = ns(P*vec3(.34,.2,.34)+7.); H = a*2.5+c*.45; float wv = ns(P*vec3(3.4,3.4,3.4)); al *= .92+.13*c+.18*(wv-.5); al = mix(al, al*1.3+.04, smoothstep(.45,.95,a)*.5*(smoothstep(-4.,-30.,P.y)*(1.-smoothstep(-86.,-100.,P.y)))); float sm = abs(atan(P.x, abs(P.z)-16.5)); if (P.y < 0. && P.y > -148. && abs(P.z) > 16.5 && sm < .035) { al *= .62; H -= .5; } }
  else if (M == 18.) { float tl = dot(tx.rgb,vec3(.33)); al *= mix(.55, 1.5, smoothstep(.05,.62,tl)); al = mix(al, vec3(.86,.84,.8), smoothstep(.5,.62,tl)*step(P.y,-151.)*0.+0.); H = tl*1.1; }
  else if (M == 17.) { float r = fract((P.y+P.z*.35*sign(P.z)*step(-34.,P.y))*.42); H = smoothstep(0.,.18,r)*.55; al *= .9+.1*smoothstep(0.,.2,r); al *= .94+.1*ns(P*3.); }
  else if (M == 19.) { H = sin(atan(P.z-16.5*sign(P.z),P.x)*20.)*.05; al *= .94; }
  else if (hu && pano) { float c = ns(P*vec3(.3,.17,.3)); H = c*.3; al *= .95+.05*c+.06*(ns(P*3.1)-.5); if (M == 16.) sp = .35; }
  else if (M == 0. || M == 8. || M == 9. || M == 10. || M == 12.) { float a = ns(P*vec3(.12,.055,.12)+2.), c = ns(P*vec3(.3,.17,.3)); H = a*2.1+c*.35; al *= .93+.09*c+.07*(ns(P*3.1)-.5); }
  else if (M == 14.) { float r = sin(atan(P.z,P.x)*46.); H = r*.5+sin(P.y*2.4)*.16; al *= .85+.17*r; }
  else if (M == 15.) { H = tx.r*.5; }
  else if (M == 5. || M == 13.) { float a = M == 13. ? ns(P*.75)+.5*ns(P*1.8) : ns(P*vec3(1.5,.5,1.5)); H = a*(M == 13. ? 1.7 : .55); al *= .62+.7*a; }
  else if (M == 11.) { vec3 q = P-vec3(5.,132.,0.); float rw = q.z*.8, r = abs(sin(rw*1.5708)), br = abs(sin((q.x*.9+q.y*.35)+step(0.,sin(rw*3.1416))*1.6)); H = r*1.9+br*.55*r; al = mix(mix(vC,vec3(.5,.33,.24),.55), vC*(.7+.6*br), smoothstep(.18,.42,r)); }
  else if (M == 6.) { H = ns(P*.6)*.35; al *= .9+.15*ns(P*.9); }
  else if (M == 7.) { float a = ns(P*vec3(.05,1.1,.35)); al *= .78+.4*a; H = a*.5; }
  // tatuagem
  if (M == 1.) { float tk = 0.; float ang = atan(P.x, P.z-(P.z<0.?-42.:42.))/6.2832+.5; if ((pt == 2. && uTat.x > .5 || pt == 3. && uTat.y > .5) && P.y < 84. && P.y > -21.) tk = texture2D(uArt, vec2(.5+fract(ang)*.5, (P.y+21.)/105.)).g; if (pt == 1. && uTat.z > .5 && P.x > 0. && P.y > 52. && P.y < 90.) tk = max(tk, texture2D(uArt, vec2(.25+P.z/36.*.23, .26+(P.y-52.)/38.*.5)).b); if (pt == 1. && uTat.w > .5 && P.x < 0. && P.y > 26. && P.y < 92.) tk = max(tk, texture2D(uArt, vec2(.25-P.z/36.*.23, .2+(P.y-26.)/66.*.6)).b); al = mix(al, al*.22+vec3(.0,.025,.035), tk*.82); }
  // machucado conforme a vida de cada parte
  if (pt >= 0.) { float lv = pt < .5 ? uLvA.x : pt < 1.5 ? uLvA.y : pt < 2.5 ? uLvA.z : pt < 3.5 ? uLvB.x : pt < 4.5 ? uLvB.y : uLvB.z;
    if (M == 1.) { float n1 = ns(P*.42+pt*3.), n2 = ns(P*1.7); float b = smoothstep(.6,.78,ns(P*(pt < .5 ? .2 : .1)+pt*3.7+1.3)); al = mix(al, al*vec3(.86,.6,.64), b*clamp(lv,0.,2.)*.3);
      for (int i=0;i<8;i++) { vec4 w = uWd[i], k = uWk[i]; if (w.w < .5) continue; vec3 q = P-w.xyz; float d = length(q)/w.w; if (d > 5.) continue; float e = d+(n1-.5)*.7+(n2-.5)*.22;
        al = mix(al, al*vec3(1.12,.5,.46)+vec3(.03,0.,0.), clamp(exp(-e*e*1.5)*k.x*.95,0.,.9));
        float bz = clamp(exp(-e*e*1.9)*k.y,0.,1.); vec3 rx = mix(vec3(.2,.055,.13), vec3(.12,.06,.17), n1); al = mix(al, mix(al*vec3(.62,.42,.55),rx,.45), bz*.85); al = mix(al, al*vec3(1.05,.95,.62), clamp(exp(-pow(e-1.25,2.)*7.)*k.y*.45,0.,.5));
        if (k.z > .02) { float an = w.x*3.7+w.y*1.3+w.z*2.1, ca = cos(an)*.94, sa = sin(an)*.5; vec2 r = vec2(q.z*sign(ca)*sqrt(1.-sa*sa)+q.y*sa, q.y*sqrt(1.-sa*sa)-q.z*sa); float L = w.w*(.34+.18*min(k.z,1.)); float cut = smoothstep(.5+.25*k.z,.12,abs(r.y+(n2-.5)*.55)*(1.+.8*abs(r.x)/L))*smoothstep(L,L*.6,abs(r.x))*step(.1,k.z); float bx = q.x > -w.w*2. ? 1. : 0.;
          float dr = 0.; for (int j=0;j<2;j++) { float fj = float(j), xo = (fj-.5)*L*.9+sin(q.y*.35+an+fj*2.)*.5, len = w.w*(1.2+2.4*fract(an*.37+fj*.61))*min(k.z,1.4); dr = max(dr, smoothstep(.75,.35,abs(q.z-xo)*(1.+.25*n2))*step(q.y,.2)*smoothstep(-len,-len+.8,q.y)); }
          float hal = exp(-dot(r/vec2(L,1.3),r/vec2(L,1.3)))*.75*smoothstep(.3,.7,n2+.25*k.z); sang = max(sang, max(dr,hal)*bx*min(k.z*1.4,1.)); ferida = max(ferida, cut*bx); } }
      al = mix(al, vec3(.36,.012,.016)*(.75+.5*n2), sang*.92); al = mix(al, vec3(.13,.0,.008), ferida); H += sang*.22-ferida*.5; }
    if (lv > 2.5) al = mix(al, al*vec3(.62,.44,.6), .7); }
  if (uFl > .5) { vec3 f = normalize(fd); n = dot(f,v) < 0. ? -f : f; }
  if (M == 1. && uFl < .5) { H += (dot(tx.rgb,vec3(.33))-.68)*.3; if (pt > .5 && pt < 1.5) { float z = abs(P.z), wz = (ns(P*.21)-.5)*2.2, fr = smoothstep(6.,17.,P.x), yy = P.y+z*z*.035+wz+(P.z>0.?.9:-.6), bd = smoothstep(16.,24.,P.y)*smoothstep(58.,50.,P.y), ry = exp(-pow((yy-27.)*.36,2.))+exp(-pow((yy-38.)*.36,2.))+.8*exp(-pow((yy-48.5)*.4,2.)); float m = -exp(-z*z*.13)*.62*smoothstep(12.,22.,P.y)*smoothstep(84.,60.,P.y); m -= ry*.5*smoothstep(12.,5.,z)*bd; m -= exp(-pow((z-13.2-(P.y-34.)*.06+wz*.5)*.3,2.))*.72*smoothstep(12.,24.,P.y)*smoothstep(62.,50.,P.y); float se = sin((P.y+z*.75)*.62+wz*.6); m += se*.26*smoothstep(15.,20.,z)*smoothstep(38.,46.,P.y)*smoothstep(70.,62.,P.y); m *= fr; if (P.x < 0.) { m -= exp(-z*z*.22)*1.3*smoothstep(10.,20.,P.y)*smoothstep(98.,84.,P.y); m -= exp(-pow((z-13.-(P.y-60.)*.12)*.28,2.))*.8*smoothstep(48.,58.,P.y)*smoothstep(90.,80.,P.y); } H += m*uMus; al *= 1.+m*.16*uMus; } }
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
  if (M == 1.) { float po = .7+.6*ns(P*1.1), sw = uWet*smoothstep(.55,.9,ns(P*vec3(1.6,.9,1.6)))*1.3; c += uKeyC*sh*(pow(nh,9.)*.075 + pow(nh,34.)*(.13+uWet*.34)*po + pow(nh,120.)*(sw+sang*1.6+ferida)*.9) + uRimC*(pow(nr,12.)*.18 + pow(nr,50.)*uWet*.45*po); }
  else if (M == 16. || M == 18.) c += uKeyC*sh*pow(nh,18.)*.16 + uRimC*pow(nr,14.)*.16;
  else if (M == 2.) c += uKeyC*(.12+.88*sh)*(pow(nh,20.)*.6+pow(nh,90.)*1.6)*(.3+vC) + uRimC*pow(nr,16.)*.8*vC;
  else if (M == 3.) c = al*(hem*.9+uKeyC*(.25+.6*max(sh,.4))) + pow(nh,60.)*.25;
  else if (M == 20.) c += uKeyC*sh*pow(nh,12.)*.08;
  else if (M == 15.) { float an = pow(max(1.-abs(dot(n,h))*.0-pow(max(dot(n,v),0.)-.62,2.)*6.,0.),2.); c += (uKeyC*sh*pow(nh,10.)*.22 + uRimC*pow(nr,9.)*.2)*(.35+tx.r)*(.6+.4*an); }
  else if (M == 5. || M == 13. || M == 11.) c += (uKeyC*sh*pow(nh,16.)*.12+uRimC*pow(nr,12.)*.16);
  else if (M == 6.) c += uKeyC*sh*pow(nh,24.)*.2 + uRimC*pow(nr,16.)*.15;
  c *= mix(.72,1.,smoothstep(-4.,70.,hy)); c = c*1.12/(1.+.16*c); float lu = dot(c,vec3(.3,.59,.11)); c = max(mix(vec3(lu),c,1.08),0.);
  c = mix(c, vec3(1.,.5,.12)*(.6+lu), vG*uGlowK*.6); c = mix(c, vec3(1.,.93,.85), uFlash);
  gl_FragColor = vec4(c,1.);
  #else
  gl_FragColor = vec4(c, uMir*smoothstep(190.,0.,hy));
  #endif
}`;
const CLP = 'varying vec2 vM, vU; varying vec3 vP; uniform sampler2D uPeca; void cl(){ float M = floor(vM.x+.5); if (M == 20.) discard; if ((M == 13. || M == 15.) && vU.x > -.5 && texture2D(uPeca, vU).a < .5) discard; if (M == 8.) { float z = abs(vP.z); if (z > mix(32.5,21.,smoothstep(44.,76.,vP.y)) || vP.y > (vP.x > 4. ? 82.+.055*z*z : 90.+.03*z*z)) discard; } } ';
const mats = (flat) => {
  const own = { uFlash: { value: 0 }, uGlowK: { value: 0 }, uGlow: { value: new T.Vector4(-1, -1, -1, -1) }, uLvA: { value: V(0, 0, 0) }, uLvB: { value: V(0, 0, 0) }, uTat: { value: new T.Vector4() }, uWet: { value: 0 }, uMus: { value: 1 }, uWd: { value: Array.from({ length: 8 }, () => new T.Vector4()) }, uWk: { value: Array.from({ length: 8 }, () => new T.Vector4()) }, uFl: { value: flat ? 1 : 0 }, uMir: G.mir, uSun: { value: V(.42, 1, .5) } };
  const base = { ...U, ...own }, F2 = 'uniform float uFl, uMir;\n' + FS, mk = (o) => new T.ShaderMaterial({ uniforms: base, vertexShader: VS, fragmentShader: F2, ...o });
  return { own, body: mk({ side: T.DoubleSide }),
    dep: mk({ fragmentShader: CLP + 'void main(){ cl(); float z = gl_FragCoord.z; vec3 e = fract(z*vec3(1.,255.,65025.)); e.xy -= e.yz/255.; gl_FragColor = vec4(e,1.); }', side: T.DoubleSide }),
    shadow: mk({ defines: { SHADOW: 1 }, fragmentShader: CLP + 'void main(){ cl(); gl_FragColor = vec4(.01,.0,.03,.55); }', transparent: true, depthWrite: false, depthTest: false, side: T.DoubleSide, stencilWrite: true, stencilFunc: T.EqualStencilFunc, stencilRef: 0, stencilZPass: T.IncrementStencilOp }),
    pre: mk({ defines: { MIRROR: 1 }, fragmentShader: CLP + 'void main(){ cl(); gl_FragColor = vec4(0.); }', colorWrite: false, side: T.DoubleSide }),
    mir: mk({ defines: { MIRROR: 1 }, transparent: true, depthWrite: false, depthFunc: T.LessEqualDepth, side: T.DoubleSide }) };
};

// uma malha com ossos soltos (sem hierarquia): serve pro lutador e pros objetos
function leve(g) { const p = g.attributes.position.array, m = g.attributes.aM.array, ix = g.index.array, n = p.length / 3, rep = new Uint32Array(n), mp = new Map(), c = 4.4, o = []; for (let i = 0; i < n; i++) { const mt = m[i * 2]; if (mt === 13 || mt === 15) { rep[i] = i; continue; } const k = (Math.round(p[i * 3] / c) + 200) + (Math.round(p[i * 3 + 1] / c) + 200) * 512 + (Math.round(p[i * 3 + 2] / c) + 200) * 262144 + (m[i * 2 + 1] + 1) * 134217728; const e = mp.get(k); if (e === undefined) { mp.set(k, i); rep[i] = i; } else rep[i] = e; }
  for (let t = 0; t < ix.length; t += 3) { if (m[ix[t] * 2] === 20) continue; const a = rep[ix[t]], b = rep[ix[t + 1]], d = rep[ix[t + 2]]; if (a !== b && b !== d && a !== d) o.push(a, b, d); } const q = new T.BufferGeometry(); for (const k in g.attributes) q.setAttribute(k, g.attributes[k]); q.setIndex(o); return q; }
class Rig {
  constructor(geo, rest, flat) {
    this.root = new T.Group(); this.back = new T.Group(); this.cast = new T.Group(); this.bones = rest.map((r) => { const b = new T.Bone(); b.position.set(...r); this.root.add(b); return b; });
    this.root.updateMatrixWorld(true); this.skel = new T.Skeleton(this.bones); this.m = mats(flat); this.meshes = []; const lo = flat ? geo : leve(geo); this.flat = flat;
    const add = (mat, par, ord) => { const q = new T.SkinnedMesh(mat === this.m.body ? geo : lo, mat); q.frustumCulled = false; q.renderOrder = ord; q.bind(this.skel, new T.Matrix4()); q.matrixAutoUpdate = false; par.add(q); this.meshes.push(q); };
    add(this.m.pre, this.back, 1); add(this.m.mir, this.back, 2); add(this.m.shadow, this.back, 3); add(this.m.body, this.root, 2); add(this.m.dep, this.cast, 1);
    G.back.add(this.back); G.front.add(this.root); G.cast.add(this.cast); this.show(false);
  }
  setGeo(g) { const o = this.meshes.map((m) => m.geometry), lo = this.flat ? g : leve(g); for (const m of this.meshes) m.geometry = m.material === this.m.body ? g : lo; for (const q of new Set(o)) if (q !== g) q.dispose(); }
  show(v) { this.root.visible = this.back.visible = this.cast.visible = v; if (G.low) this.meshes[0].visible = this.meshes[1].visible = false; }
  sync() { for (const q of [this.back, this.cast]) { q.position.copy(this.root.position); q.quaternion.copy(this.root.quaternion); q.scale.copy(this.root.scale); } }
  dispose() { G.back.remove(this.back); G.front.remove(this.root); G.cast.remove(this.cast); for (const q of new Set(this.meshes.map((m) => m.geometry))) q.dispose(); this.skel.dispose(); }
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
  const z = p.clone().cross(d).multiplyScalar(-1).normalize(); if (s > 0) z.multiplyScalar(-1); return { m, e: en, q1: qDir(m.clone().sub(a), z), q2: qDir(en.clone().sub(m), z) };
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

const MOV = {"jab":[36,25,60,"Bdf/eAff9HoLg+xPQEyv6V/fhQB0KiDaDHkW3QXWAHgI3/R6CYPqUDtPrule34UBdCkg2Qx4Ft8G1AB3Cd70eQaE51A1U6zpXd6GAnQoINkNeBXhB9IAdgrc9HkDhONQLleq6VvehgN0KCLYDXgV4gfQAHUL2/R5/4XfUCdaqOpZ4IUEcygj1g53FOIHzgB1DNr0ePuG3FAhXabrV+GFBXMnJNUPdxTjCM0AdAzZ9Hj3iNhPHF+k61XjhAVzJybTD3YT4gjMAHQM2PV49InWTxdgo+xU5IQGciYo0RB1EuAIywFzDNj1d/GK1E8UYaLtU+WEBnImKs8QdBLeB8sBcwzX9Xfvi9JPEWKh7VLlhAZxJSzNEHMR3AfMAXMN1/V37YvSUBBhoe5S5YQGcSQvyxFyD9kHzABzDdf2d+yM0lAPYaDtUeaEBnAjMckRcQ7XB8sAcw7W9nfti9FQEGGg7FHlhAZvITPIEXEN1QjKAHMP1vZ37ovRUBFhoOpR5YQEbyA2xhBwDNUJyQFyENX3dvGL0E4TYqHmUOWEA24dOMQQbwvVCscBcRHU93b2jM5MF2Oi4U/lhAJuGzrCEG4L1QvEAW8S0/d1/IzMSRtlo9pO5YQCbRk8wRBtCtYMwQFuFNL3dASOyUQgZqfRTeaEAWwXPr8QbArYDb4BaxXP93MPkMU/JWisx03nhAJsFUC+EGsJ2Q67AWkVzfZyH5bCOilptL1M6IMDaxRBvBFqB9kNuAFoFMr1cTOewTgrab2zTOiDBGoUQ7sSaQbYDLYAZxPI9XBHqcU7LGjIq0zogwVpFUS6E2gE1gq3AWcRx/VvWrfNRiph06VN54QGaRZFuRRnA9MIugFpEMb1b2rG11cnVN2jT+SEBmgYRbgVZwPQBr4CbA7F9m901uJkJUXkolHfhQRoHES4F2YDzQTEAnANxfdveN3oaCg86aRV2ocBZyFDtxhlBMsDyQJyC8f3cHfb6GUxPOunWNOJ/mYnQbgZZQbIAc4CdQrK+HJ00+hdOUHrq1zQi/tkMD65G2YJxgDTA3cIz/p1cMjoVj9F6LBg0Yr8YD04vB5nC8b/2QN5Btf7eGm86VBCSOO2Y9iIBFpPKsAhaQ3F/+ADewTh+3tfr+lOQ0rfvGbmhRNPYhTGJWsNxP7oA30C7Pp9U6LqT0JL28Np+4cmP275zSpsDcT+7wJ+Aff4fkWY6VNASNfJaxaQOCxy39QvbQ3E/vUBfgAC9n82j+lZP0HWz200oEAgcM7bNG4Mw//4AH8BCvV+J4nrYD831dRvUbM9IWzH4DduC8MA+v9/ABD0fR6G72U/LdXWcGLDNCxpx+I5bgrD"],"cruz":[38,7,60,"/vEDfgH0+n5RpdtaQj3mzXH7hiNBbPTtMXQNxP73A38A/Pl/R53dXEE7589yEIsuMXHi7zNzDcT+/QJ/AAf3fjmT32A/NunTdS+XNh1y0PM3cgzD/wIBfwAR9X0qjONlPyzs2ndNqTQVbsX4PG8LwwAF/3//GfR8Hofoaj8f8eF6Zb4nH2rB/kNsC8MBBv5//x7zexWE8G0/EPbofHbTETtewgRLZgrDAQn9f/4j9HoRgvduQAX77X196P1ZRsUKU18LwwEN/X78J/R4EIL5bUEA//F+fvb2aCrED1tXDMIAEv1++yz0dhCC92xDAATzfn/692cYuxVgUA3C/xj9ffkv9HURg/RqRgAH835+9PdgFa8cY0sNwv4b/Xz4MfR0EYPxaEkACvN+e+X1VhumJWJIDsL9Hf189jL0dBCD72VMAA3zfnbS8UomoC9dSA7C/B39fPUx9HQQg+9jUP4Q831twe8/L506V0gOw/sc/Hz0MPR0EYPuYFP7E/N9Y7LwOTSbRE9IDsP7Gvx88zD0dBKD715V+BX0fVmm8jQ1mU5HRg7E+hn9fPIv9HQTg/BcVvUY9XxOnPUvNJZWQEQOxvkY/X3xL/R1FIPyXFfyGvd8Q5T7KzCTXTlBDsf5F/198S70dROD9FxW8Bv5fDiOASkskGMyPg7J+Bb+ffAt9HURgvdcVe4c+3wsiQgpKI9nKzwOyvcV/n3wK/R2DoL6XlPsHP18IYYOKiWOaiU7Dc33FP598Cr0dgmB/WBQ6hz/fBaFFC0jj2wfPAzQ9xT9ffAo9HcEgQFjTOgdAXwLhBozIpBsGj4M0/cU/X3wJ/N3/oEEZ0bnHQJ8AYUfOSGTaxZBC9f3FPx98Cbyd/iBB2pA5R0DfPqGIj8gl2kTRQna9xX8ffEl8nj0ggluOuQdBHz0hyVFIJpmEkkI3fcW/H3xJPF48IIKcDTjHQV88YgoSSKeYxJOB+D3F/x88STxeO6DCnIw4x0FfPCJKUwkoV8TUgfh+Bj8fPIk8XjugwlzLuMdBHzxiSpOKaVcFVUH4vgZ/XzyJPF474IIcy3jHAR884krTy6oWBdYCOL4Gf588yTyePGCB3Mu5BwDfPaJK040qlUaWwrh+Bn+fPMk83jzggVyMeYcAnz7iStMOqxRHV0L4PgZ/3z0JPR59YIEcTTnGwF8AIgqSkCuTh9fDN74GAF89CP1efiBAnA36Bv/fAWHKEdFsUwhYQ3b+BcCffQi9nn6gf9uO+ob/XwLhyVESrNKImIO2PkWA330Ivd6/IH8bD/rG/x8EIchQU+1SCNjDtb6FQR99SH4ev6B+mtC7Rv6fBWGHT9Tt0cjZA7T+hUFffUg+XoAgfdpRe4b+XwYhhk8V7lGI2QO0fsVBX32IPp6AoL0aEfvG/h8GoYWOlq7RSJlDc8="],"pesado":[56,25,60,"ArQEZgW982tOnQ/ccDGrx0wBijA8bxGrJlYF3gK0BWYFvfNrUJ8R3HAvrMhN/4swPm4RqydWBN4CtAVmBL3ya1OhE95xLq3JTv6LMkBsEKwoVgPeArUGZgO982tTohThci6uylD8jDNEag+uKlcC3QG2BmcCvfNrU6IV5XMvrsxS+Yw0R2gOsCxYAdwAtgdnAb30a1GgFOp0L6/PVfeNNEtmDrIvWQDZ/7cHaP++9WxPnhLtdS6w0VbzjTRPYw21MloA1/64B2j+v/ZsTJsQ8HYtsNRY7o00VF8MuTVbANT9uQdp/cD2bUeYDfN2LK/YWemOM1haDL04XQDR/LoIavzB925Bkwr3dyuv3FvijzJeVAzCO14Az/y8CGv6w/dvOI4H/HgqruBc2ZExZUwNyD5gAc36wAht+cb4cC6KBgR4Ka3mXdCULmxBDs5CYQPL+cUHcPfK+HIkhgYNeCiu7F/GmCxyNQ/VRmEEyvfLB3P0z/l0HIQJF3cmr/JhvZ0sdyoN3UxgBsr10wZ28db5dxaEDSF2I7P4ZLikMXohCORSXAjL9NwFee7e+XkUhBEqdB+4/Wi3qzx7H/zqWlYIzPLmA3vr6Ph7FYQVMHMavwBtvrRNeR/p72NOCc7y8AF96fP3fBiFFjVyFMkCcs7AYnEh0fNrQgnQ8vj/fuf+9HwdhhQ3cQ/UA3fo0HNkILn0cjYJ0vT//X7nCfJ7IYYOOXEK4QF7CeJ7VBul9HcrCNP2BPt+5xLweiGGBjxwBe//fi70dkkWmvJ6IgjV+Af6fuga7nkehf1AbgH8+39OA2RJFZrxex0I1vkK+X7qIO13GYT1RGv/CPd+ZwxKVxem73scCdb5Dfh+6yXtdhOE7kdp/hLzfXYQLWgave96IArX+RD3fewq7HQNhOlJaP0a73t8ERN1HtnweCcL1vkU9n3sL+tzBYTlTGX9IOx5fg4BeSPu83UvDNb4GPV87DLqcf2E5FBj/CTqeH8J/Xgm7fhzNgzV9xz1e+s06XD5hOVSYPkn6nd/BAJ1Idr8cjcL1PYf9XrqNOlv9oPpVF/2KOt3fwAIbRzGAXM2C9P1IPV66TPpcPaD7VVd8intd377DGYYuQV0MwnS9B72eugx6HD4gvBVXe4o8Hd+9RBhFLEJdTAI0fMc+HvnL+lx+4L0VV3sJvN4fOwUXBOqDXUvB9DyGPl85i3qcgGB91Ne6yP3ennjGVcTphJ1LwXP8RX8fOUr63MIgfpQYO0f+nt12iBVE6MWczEFzvAT/n3kKO10D4L8TWTvGv18cNInVBSjGnE0Bc3vEAF94ybvdRaD/kln8xT/fWnKMFQWoxxuOAXN7g0DfeIi8XYchABEa/YPAX5fwjpUGKQebDwFzu0LBX3iH/J3IoYBPm/6CQJ/VL1DVRulH2lBBc/tCAZ94Rz0dyiHAjhy/AMCf0a3TFcdqB5mRgbR7AQHfeEY9XgtiQQxdf79An82sFNbH60bY0sG1OwACH3hFPZ5MIsGLHcA+AJ/JqtWYSK1F19RBdfs+wl94Q73ejKMCCd5AvIBfhamV2clvxFcVgXb7PUKfeII93s0jQoiegPtAH4JolVsKMoKWVoE4O3wCnziAfd7No4LHXwF5/99/qBTbyzVAVddAuTt7Ap84/r4ezmPDBd9B+L8e/ieUHAy3/hVXgHo7ucKe+P0+Hs8kQ0RfQrc+nrznU9vOefuU14B6+/jCnrk7/h6QZQOC34N1vd48J1ObEDt5FJdAO3v3wp55en4ekWWEAV+D9H0de2dTmhH8NtRWwDt8NsLeOfl+HlImRMAfhHL8XLsnk5jTvLTUFgA7fDXC3fo4fh4SZsW/H4TxO9v7J9PX1PyzFBUAOzx1A116d35eEmbGfp9Fb7sa+ygUVtX8chPUgLr8tEOdOra+XdImxz4fRa46mfsoVFYWu/ET1AD6fLODnPr1/p2RZof9nwXs+lj7aFSV1vtwk5PA+bzzQ5z7NX7dkKYIPZ8Ga/oX+2gUVZb7MFOTgTk88sOcu3T/HU+lyL2fBqs6Fzsn1BXWuzBTk4F4fPLD3Lu0v11O5Uj93waq+db7J5PWFrtwU5OBt8="],"gancho":[47,21,60,"/U3/ZfNG8WjdkDEQvZZ55Bhapws/RKkzQ1/3xvxN/2XyR/Fn3JM3CLeZeuMXXKoLQESqMkNf+MT8Tv9k8UjyZtyYP/6wnXriFV+tC0FGrTJDYPrC/E7/ZPFJ8mbcnUf3rKF64RJgrgs/Sq8yQmH8wPxN/2XwSPNn3KFN8qqjet8QYK4KO1CxMkFh/7/9SwBm8Ef0aN6lUe+qpHreDmCtCDNWsjQ/YQG9/kgAafFE9WngplTurKN63g1eqgYqW7I2PWEDvf9CAWzyQPZs4qVT7rGeed0NW6cCIV6xOTthBLz/OwFw8zr2cOKhT/K8lnndD1ej/xthsjw5YQS8ADMCdPUy93Tem0X9zIx43BRSn/0aYrQ+NmEFvAArAnf3KPd42JMzDeKFd9saTZv7HGO2PzNiBbz/JAJ6+R33e9OMFyD7hXXbIkqZ/CBkuT0xZAW9/hwCfPoS933WifUxF41x2yxHl/8mZLs6MGcEvf0VAn36CPd+5ozTPTGcbdw3RpYGK2S+NC9qA737EQJ++gD3fwSXuUFJr2XdRESWDjFkwi4ubQK++Q8Cfvr6934rqq0/XcRb21FClRY2ZMcmLnABvvcPAX759vd+UMG0PWnaTddcP5UcOWXMHi5yAL71EQF9+PP4fmrWyD9t9DzNZD2VIDtm0BcudAC+8xEBffbw+H135txEahUqwGU7lSM7Z9MSL3QBv/IPAX317Pl9ffLtQ1s6F7BgOpUlO2fUDjF0AsDxDAF+9On7fH/7/DxEWQaiVTiVKDpn0gszdAPA8goBfvTm+3x+/QwwLWz2l0c1liw6Zc4JNXMEwPIJAX7z5Px7fPccIyB255M7MpYyOmPKBzhyBcDzCgF+8+P8e3frKBccetiSMi6XNjthxwU6cQfA9AsCfvTi/Htv3TIOHnvKli0qlzo9X8YCPHAHwPQMAn714vt7Zs44CSV5vJ4rJZc9P1/I/z1vCMD1DQF+9eP6e1y/Owkrd6+pLCCWP0Ffy/w9bwjB9g4BfvXk+ntRsjoOMHWltS4alT9FX8/4PW8JwPcQAX725vl8R6Y3FTNyncEyFZM+SF/U9TtwCcD4EQF+9uj5fD6dMh4ycZnNNw+RPExe2vI6cAnA+BICfvfr+H02lSspL2+Y2D0IjzpQXeDvN3EJv/kTAn337/h9Lo8iNilrmeBEAY02VFvl7jVyCL/6FAJ9+PT3fiaKGUMhZ53nS/mLMllY6u4xdAi+/BUDffn4934fhhBPF2Gi7FPxii1eU/DvLnUHvf0XBH36+/d+GIMHWg9Zqe9a6okoZE708Ct3B73+GAR9+/73fxGC/2MIULDwYeWJI2lH9/QneAa9/xkFfPwB+H8LgvhqBEa48GfgiR9uQPj3I3oFvgAaBnz9A/h/B4LzbwQ+wPBs3YkccTn3/B97BL8AGwZ8/QT4fwSC73IHN8fvcNmKGXQy9AEcfAPBARwHfP4G+H8Dgu10DjHO7XPXihh2LfEGGXwCxAEdB3v+B/h/A4PsdRct1Ox11ooXdyntChZ9AccBHgd7/gf4fwaD63MhKtnqd9eKFncn6g4UfQDKAR4He/4H+X8Jg+pxKyfd6HjaiRZ3JugSE3z/zgEeB3v+B/l/DITpbTUm4eZ43YgWdifmFBJ8/tEBHgd7/gf5fxCF5mg+JeXkeeGHF3Uq5BYSfP/UAB4He/4I+n8UhuRkRiTn4nnmhhhzLeIYEnsA1wAdB3v+CPp/FofhYEsj6eF56oUYcTDfGRJ7Ado="],"upF":[44,18,60,"AAT+f/oi9nrjhhPxsp185QdhzcDTMZROYxIV1f8D/n/5IfZ644YW8a6gfOYIYMbE1TCTT2ISFdT+Av9/+R/2euSHGvGppXznCV69y9owkVJfExXU/gAAf/gd9nvlhx3zpah86QxbtNTiL45WWxYV0/39AH/3GfZ86Icd96OqfOwRWKvf7C6LWlYaFdP8+gF/9xb2fOuGHP6iq3zwF1Oi6vosiV1QHxXT/PcCf/YS933vhRkHpKl68x9LmvcJKIhfSycV0/v0An72Dfd+8oMUFKimePcpQ5QDGySJX0UwFdP78AN+9gf4fveCDSSwpHT8NDqQDy4ejVxAOxXU++wEffYC+X7+gQQ1vKNt/0ExjRhAGJVXPUYV1fvoBHz3/Pl+CYH7RcukZQNNKIwhUROgTzpRFdX75AV89/X5fhiE8lXdqFoGWR+LKF8QrUQ4XBTW++AFe/jv+X0qiuxi8rFNB2UXiy1rDb03N2UT1/vdBXr56vl9PZPqbAq+PQZvD4wxdQvPKDZsEtj72gV5+ub5fFCf7XEh0SoCeAiMMnsJ4hg1cRHY+tgFePvi+XtgrfVxNukW+30BjDN+CPYHNHQQ2frXBXj73/l6a7sBaUcFAfF+/IsyfgcJ9jJ0D9n61wR4/Nv5eXHJD1pTIO3keviKMHwGHOYwcw7a+tYDeP3Y+Hhz1B5HWTna13L1ii13BizXLXAN2vrVA3f91fh3cdwtMFlNy8pm84gpcQU6yilrDdn60wN3/tH3dmzhPBpUW7+/V/KHJGkFR70lZQ3Z+9EDdv/O93Vj4kkGT2O1tkfyhh9iBFGyIF8N2fzOA3T/zPd0Wd9U80pmrbE384QZWQVaqRtYDdn9ywNzAMn3ck7ZXeNHZqeuJ/WDFFEFYqEWUgzZ/sgCcgLG93FB0WLXRGOirhj2gg5KBmebEksM2P/GAnEDw/dvNchlzUJgnrAJ+IEIQgVslg1EC9gAxQJxBMH2biq+ZMZBXJq1/PmBAjwFcJIJPgrYAcQCcAW+9WwgtGHCQFqXuvH6gf02BHOPBjkI2ALDAm8GvPVrGatbwEBZlMHp+4H4MgJ1jAM1B9cCwQJuCLv1ahOiVMA/WpLI4vyC8y4Bd4sBMQbXA8ADbgm69GkOm0zCPlyQz978gu4rAHeK/y4E1wPAA24JufRoDJVDxj5fjdbd+4PqKgB4if0sA9cEwANtCrn0aAqPOsw9Y4vc3/uE5ikBeIn8LALXBcEDbgq59WgKizHUPGeI4eP8hOMpBXiJ+ywA1wXCBG8Lu/VpC4go3TprhuXp/IXhKQp4ifot/9cGxARwC731ag6GIec5b4To8f2F4SoRdor5L/3XBsUFcAu/9mwQhRzxOHGD6fr9heIsG3SM+TP72AfHBXELwfduFIUY+zhyg+kE/YTlLyZvjvk3+tgHyQVyC8T4bxeFFQQ6cYTpDf2D6jMyaZD6O/nZB8sGcwvH+XEchhQLPW+F6Bb+gvE2PmGS+0D42gfNBnQLyvpyIIcTEUFrh+YeAIH5N0lYlf1E+NoHzgZ0C8z7cySIFBVHZ4nlJQOBAjhUTZf+SPnbBtAGdQvP/HQoiRUWTWOL5CkHggw3XUKZ/0v63AbRB3YL0Px1K4oVF1FfjOQrC4MTNmM6mgBM+t0="],"upB":[50,24,60,"EbL+Yx+682VFntYbRGjCr0vxmLjzrmCEGfP9yRCy/mMeuvNlR5/VGkZnw65M8pm37atchRvy/McQsf1iHrnzZEmh1BpJZcauTvSateSnVoYd7vrGD7D9Yh249GRLpNMaTWLKrlD1m7TapE+HIOr6xA6w/mEct/RjTKbSGVBfzq5T9pyz0qFGiSTk+8MNsP9iG7f0Y0+o0RhUXdKuVvadscuePYwo4PzCDLEAYxq39WRRqdIWV1rVsFn1nrDFnDSOLNz/wgq0AmUYufdmU6rVE1tX2LFb9KCuwJsskC7ZAcIIuARoFrz5aVWq2BBeVNm0XvSgrr2bJpEw2APCBr4GbBTA+2xWqt0MYVHZt2DyoK68mySRMdoEwwPFB3ARxvxwWKnjCmRN2bpj8J6xvpsokDDdBMMBzAd0Dc7+dFmo6QhoSdm+Ze2at8OcMo0v5AXE/9UHdwnX/nhZqO4Ha0TawmjplMLMoUKKLO0Fxv/dB3oG4f57WqfzCG4/28Zr4o3T3KlViCr6Bcf+5Qd8A+v+fVqn9gtwOt3KbdyI7PG5aIcnCAXJ/uwHfQH1/X5ZpfYPcjbgznDdhgsLz3WJJBcEyv/yB34A/f1/VqTzFHMy5NFz6YsrI+15jCIoBMv/9Qd+/wP8f1Oi7xh0LunUdQOVRTYPcpIgNwPLAfcGf/8H/X9QoOobdCvu1nclqVRDL2GcIUYDywL2Bn7/Cv1/TZ7nG3Uo8th4SMNVTEpHqCVUA8sD9QZ+AAz+fkud5Rp3JfbZeGTgSFBcJbYtXQTKBfQFfgEO/n5KneQYeCP52Xl0+TNQY/7GOWIFyQX0BX4CEf9+S57kFngj+9l5fAsbSWDY10dhBskG9gV+AxQAfU2f4xR4JfzYeH0VAzxWuOdWWgfIBvoFfwIYAX1OoOISdyj81nh7GewsSKH2Y08IxwX+BX8CGwF8T6LgEXYs/NN3dhXWGjuSA2xDCcYEAAZ/AR4Ce0+j3RJ0MfzRdm8MwwcxixFyNgrFAwEGfwAgAntNotsUcjT8znVmALX1KYgedCkLxAMBB3//IwJ6S6LYFnA3/Mx0XfKr5yOIKnQeC8MCAgd//iUCeUih1RhwN/3Lc1Tjpd4eijdxEwzDAQIHf/0nAnlGoNIabzf/ynNL1aPaG4pCbAsMwgADCH/8KAJ4Q5/RHm82AMpzRMik2hiJTWUFDMEABAl//CkCeECe0CFvNALLcz+8qd0WiFddAQzA/wMJf/soAng9nM8kbzIEzXQ7sbDjFYZfVAEMwP4DCn/6KAJ5OprPJ28vBs91OKe56xOEZkwDDMD9Agt/+iYCeTWX0CtwKwjSdjafw/URg2tDCQzA/QALfvkkAnowk9MvcCYJ1nc1mM4CDoJvPBIMwfz+DH75IQJ6KY/XNG8hCtp5NJPZEgyDbzUdC8P7/Ax++R4CeyGL3DtuGgvfejKP5CQKhm4wKwrG+/oMfvobAnwYh+JCaxIN5HswjO42CI5oKzoJyvv4DH76GAJ9EYTpSWgKDul8Lor3SQmYYCdJCM379gx++hUBfQqC8E9kAg/ufSyJ/1kLplQlWAbR+/YLfvsSAX4FgvVUX/sQ8n0riQZmD7VGI2QE1fv2C377DwB+A4H5WVr3EPV9KokMbxXGNyJtAdj79gp++w0AfgKB+11W9Q/2fimJE3Qc1SYidP/a+/YKfvsL/34CgfpgU/cO934oihl2JeQWInj+2/v3CX77Cf5/BIH4YlD6DPd+KIsedS/yCCJ6/tv79gl++wf+fweC9mRO/wn2fieNJHE6/Pwiev7b+/QJfvsE/X8LgvNkTgYH9X4mjiprRAT0I3r/2vvzCX77Av1/DoPxZE4LBvV+JpAuZksJ8SN5ANo="],"corpoF":[28,18,60,"A8f5cQ/M7HFElf0jTl6j00rHnMtmBEzN/nQAvwPK+XMP0exzPpH9I09dotVJyJfTbBFBzwF1AL4Ezfh0D9nrdjSM+yNPXaDYSc2P5nIkLNUHdwC9BdD4dQ/h6ngnh/clTF+d3kjahwFzMhTdEHkAvQbS+HYP6el6F4TwKkVim+RH8YUbczYA5Bp5ALwH1Ph3EO7pegaD6TI8ZJnqRw6KLnUw+OskeAG8CNX3dxHy6Hv2heI7MmWZ70kvlzZ7IP/vLHYBvAjV93cR9Od76ojeRChjm/NLSac2fgkN8zJ0ArwI1vZ3Efbme+aJ3EsjYZ3zTlWyNX36FfY2cgO8B9f1dw/55XvqiN1PJF2g8VJTsTZ++Q/5N3IEvAXZ9HgN+eN78ofdTylao+1VSqg3fwID/DZzBbwD2/N5Cvbie/2G3kwxWafoWD6dMn4O9/8zdAa9ANvyeQjx4HoMhuBIOFis4loukix8F/EBLXcGvv7a8XgF7d95H4jlRDxZsNxcGIklex3vAiZ5B7/72vB4AerdeDSO70c7V7XXXv6EHXsc8QIfewfA+NrveP7n3HdHl/xSMlO51F/khhR8GfUBF30HwPbc7nj75dt2V6QKYCBNvNJhzowKfhP+/xF+B8H03+15+ePadmO0F2oLRb7RYr6T/34NB/0NfgfB9OLteffi2nVovh5u/T++0mK2mfh+Cw38C34IwPXi7Hn34tp1ZrodbABDvdRjs5v4fRAN/Q1+Cb/14ex5+OPadWCxG2YITLvYY7aZAHwYBv8Sfgq+9d/tefnm2nZWpxtiD1C53mS9lQ56I/oBGXwLvvXe7Xj669p3SZwaYRNQt+RkypEgdizsBSN6C7334O15/O/aeDmRF2EWT7XsZd+QMnEv3gctdwy8+OHtev7z2nkmiBNiF02082X6kkBvLdYINnMMvPrj7XoA9tt5E4MNZBZLtPllFphFcyTZCD1vDLv84+16AvnbeQCBBmUTS7P+ZTOhQ3sW6AdDbAy7/ePtegT83Hrwgv9lD0uzAWVNrjp/BPwHRWoMuw=="],"corpoB":[37,9,60,"8AXwfe0D3XlluON/AgP42Hi7myJxEclBEWwIv/AD8H3uBN15X7HkfggL+Np5wZknbRjEQhRrCb7wAfF97wfeeVen6X0PEPfees6VL2Uju0MaaAm+8AHxfe8M3XhMnO98ExH25HzjkTdZLLFFI2UJvfIC8H3xEd14PZH2fBYQ9ex9/pA8Ti+nRS1hCbzzBPB99BXcdyuI/HwXDvTzfhySOUktokQ2XQi89QXvffYY3HcXgwF9Fgv0+n44mC9NJKJCPloIu/cG7n34G9x2A4EFfRMK9AB+T6EdWxaqQENXCLv4Bu59+h3cdvGCCH4PC/MFfmGvCGoDuj5GVgi7+Qbuffsg3HbjhQh+DA3zCH5qu/dx8ck+R1UIu/oH7n39Itx12ocIfgoO8wl+bL70cOvHQEVVCLz6Ce59/SPdddSJB34KDvQKfme292nwukRCVQi9+grvff0j3nXPiwZ+Cgz1CX5dqvhh+a5IPFYIv/oK7339IN92yo0FfgwJ9gh+T534XQCqTTNXCMD5B/B+/B3gd8eOA34NCPcGfz6S910DqlEpWQnD+QPxfvwb4XjHjgB+Dwf4BH8sifhcAqlTHlsJxfn/8n77GOJ5yI7+fhEG+QN/GoT7W/6oVRRcCcj4/PN++hbjesqN/H0TBfoBfwiB/1v5qFUKXgjK+Pn0fvoU5HrMjPx9FQT6AH/4gQNc8qlUAmAIzPj39X75EeV7zov8fRgE+gB/6oMGXe2rUfxiB8739vd++Q7ne9GK/XwbBPn/f96GCV/or034ZQbP9/T4fvgL6HzTif57HgX4AH/ViQti47RI9mgG0ff0+X74B+l814j+eiII9gB/zowNZd+7QvZsBdH38/p++AXqfduG/ngnCvMAfsuODmrdwzv4cATR9/P7fvgC7H3hhf12LQ7v/37Kjg9v38wz+3QD0Pjx/X73/+196YP8cjQS6/59zY0QdefVKwB3A8/48P9++PzvfvKC/G08F+f9fNOLEnrz3iMFegPM+e4Afvj58X79gftnRRvj+3vbiBR8A+UbC3wDyfnrAn359/N+CIH7X04f3vp654UWexXrFBB8A8f65wR8+vT0fhGC/VdWItv4efWEGXco7wwVfQLE++QEfPrx9X4Zg/5PXSPX9ngEhBtwO/EGGH0BwvvhBXv77vZ9H4X/R2Ml1PR2EYYeZkrxABt8AMH73wV6/Ov3fSOGAD9nJtHzdRyJIFxW8PsdfP/A/N4Fev3p930mhwA6aijO8XQkiyJTXvD4HXv9wfzdBXr+6Pd8KYgBNWwpzPBzKY0iTGTw9R57/ML83QV6/+f3fCuIATJtKsvvciuNIUho8PMee/vE/N0Eev/n93wsiQExbSzK7nIsjSBFafDyHnv6xg=="],"guarda":[75,0,30,"A5MDQRGc/UwghQndX02G3/D3hOjlRWeJEtb/3AGXBEQOnf5NIIcR3WJIh9/y/YTz6kxdjA7h/toAnAZICqD/Tx+IGd5lQ4fh9v+E/fJSUo8O7v3a/qMHTwal/lQeiR/kaT+H5PwAhAT9VkiVEP372v2rCFcCrP1aG4kj7Ww7iOoF/4UKC1k+mxMO+938swhd/7P7YBiKJvluOInwEP2GEBtZNaIYH/vf+7kHY/u5+2UWiicEbjiK9hv6hxcrWS2oHTD83/u+B2j5v/lqFIopDG82ivsj94ccOVomrCFA/d37wgZt9sH5bBGKKxFxNIn+KPSIIkRcIq0lTf7a+8gGcvbE9m8Qii0SczOI/ynxiChNYB+sJ1f/1/vHBXH5wfRtEIosC3E5hvsi8IkoSmEjpydSANj7xQNw+770bBKJKQVvPoX3HO+IJ0ZjJqIlTf/b+8MCb/y982sUiSb/bUGE8xnviCVCZCmfJEn/3/zBAm79u/NqF4gj/WxDhe8Z8YckP2UrnCJH/uT8wQJu/rv0ahuIIPxrRIXsG/KHIz5mLJwgR/7p/MEDbv+99WseiB7+akWH6h/0hyM/ZymcH0j+6/zBBW7/vvdsIIgcAGtFiOkk94cmPWgmnR5K/uv7wQZu/7/6bSKJHABsQ4roKPyIKTprJJ0cS//o+sAIbv7A/W4lih0Abj+L5ysCiCs2biKeGU0A4/rBCW79wf9uJ4wg/3A8jeYuCIgpM28inxVPAd76wAlt/cIAbymNIv9xOo3mMAyHJjFwIqESUv7Z+r8IbP7D/28qjSP/cjiO5zEMhiMycCKjEVX61/u+B2z+xP1wKIwiAHE5jegwCoYhNm0kpBJV9dn7vwVt/sT7cCSLIQJwPIzpLgOFHztqJqMVVPLd+70EbP7D+m8hiR8Dbz2K6yv7hSA/ZiqhGFDy4/y7A2r+wPhuHIgeBG4/iO0n9IUfQWMvnRxK9On8twNn/rz4axmHHQNtQYfuIe2GHEBgNpgeQvju/LIEZP+492gYhx3/bUKF7hrphRg8YDuTHzn98PyvBGL/s/hlF4cf+mxChO0T6IUTM2I/jR4tA/D9rgRh/6/6YhaII/RtQIPsCuaEDilgSIkdIAjr/a8EYf+s+18ViSfubj2D6gHlhAkhXk+GHBIO4/2xA2P/qvtdFIst5nA3g+j55IQHGGFOhBwGEdf8swJl/6n6XBKNMuJxMYTn8+WEBhFkTIQa/BDN+rMCZQCp+FwRjTPhcTCF5+/nhAUMZkuEGPcOxvqxAmQAqfhcD4wy4nAzheft6oMECmdKgxb3DML6sANiAKn4XA6LMOJuN4Xo7O2CAwpmS4MU+gvE+64DYQGo+VwPiizhbTmF5+3uggQNZkqCE/8KyvytA2ACqPlcEoor4W05hebv7oIEEmRNghIGCtP8rQNgAqn5XBWKK+BtOYXl8+6CBBdjTIMSDgnc/K0DYAGr+F4ZjC7ibjiE4/ruggUcYkyEExcG4v2wA2IArvhgHI0v5m83hOQD7oIGImFKhxMgA+f9sgNkALL3ZB6OL+xxN4XlDe2DCSliRooVKQDp/bUDZv+192YfjS30cTiF6BbtgwwxYUONFjH96P22A2f/ufhpH4wo/HI5h+sf7oMPNmA/kRc4+uP9tgJnALz4ax6KJAJxOojtJO6DETlfPpMXPfnd/rQAZgK9+GsciB8FcDuI7ybxgxI7Xj+VFkD31v2zAGUEvPZqF4YaBm8+h/Ek84MSO1tClRVA99L9sQBkBLn1aRSFFwVsQobxH/SDDzlZRpMTPvjR/LAAYgW29mcThRkBa0SE8Rjzggw1WkmQEzn60fytAGAFs/dlEoUa/WtFg/AR8YILMF1JjRMy/NT8qgBeBa/4YROFG/ZrQ4PtCe+DDSpgSIkVKf/Y/KcBWgWr+l4Whh3ta0GD6QHsgw8kYkiHFh4C3f2jAlcGp/tbGYgg5Go/hOT664QSHmRIhRYUBuP/oQNUCKX8WB2JIt1pPYXg9uuEExhmSIMVDAfoAJ8DUgmk+1YgiiTZaTyG3fXuhBESZkmDEwYE6wGeA1ELpPlWIYsm2Wk7h9z38IMMDWFRghEC/+sCnQNQDKT3ViGMJ91qPIbc+/GCBApbWIIQ//rpA5wDTg2l9FYgiyXiaz2G3gHwgv8IXlWCEfz04wOcAk4OpfBWIIoi6Gw+heAI7oP4CFlagxT579oFmwFNEKbtViGJHu5sQIbhD+mE7wlSYYQZ9+vOCJoATBKm6lUjiRnybEKH4Rbkh+YKTGaFHvbqwguZAEoWp+dUJYgR9GpGiOAa4IrdC0VqhiP17LUOmP9IG6jlUyWHBvZmS4jgG92N1wo8b4gm9PCpDpj9Rx2n5FEhhf/4YFOH4hjdjtYFMnWIKPPyoA6Y/EcepuNQGoT8+VtYheYT4I3VACl4iCfy9ZkMmPpHHaXjTxSD/fpbWITpDeKN0/4peIgn8PiWC5f6Rx2k5E4SggH4XlSD6wrgjtL+L3aJKe36lgqY+kccpOZOFIMH9WJPg+oH3o7U/jZziyvq+5oJl/pGGqLoThiEDPBlTIPoBduO1v87cIwu5/ygCZf7Rxmi7E4dhQ3rZUqE5ALZjdn/QG6NL+T8qAiX/EYXoO9PIIYL5mNKheH/2o3b/kNsjS3h/bMGlv5GFqH0UCKGCuJhTYbf/N2L3vxFao0q3/6+BZYARhWg91AjhgffXk+G3vjiiOH3RWqLJd3/ygSWAUUTn/lPIoYF3l1Qht716Ybk8UVqih7b/9MDlQJEEp37TiGGBt1dT4be8/GE5+pFaIoY2f/Z"]};
// cada quadro: quadril(4) peito(4) braço/antebraço/dobra esquerdo(9) e direito(9), avanço e altura do quadril
const MC = {}; for (const k in MOV) { const [n, z, f, s] = MOV[k], b = atob(s), d = new Float32Array(b.length); for (let i = 0; i < b.length; i++) d[i] = ((b.charCodeAt(i) << 24) >> 24) / 127; MC[k] = { n, z, f, d }; if (k === 'guarda') { const m = new Float32Array(28); for (let i = 0; i < n; i++) for (let j = 0; j < 28; j++) m[j] += d[i * 28 + j] / n; MC[k].m = m; } }
function quadro(k, t, s, loop) { // amostra em t segundos (0 = impacto); s < 0 espelha pro canhoto
  const c = MC[k]; let x = t * c.f + c.z; if (loop) x = ((x % c.n) + c.n) % c.n; else x = clamp(x, 0, c.n - 1); const i = x | 0, j = loop ? (i + 1) % c.n : Math.min(i + 1, c.n - 1), u = x - i, v = new Float32Array(28); for (let e = 0; e < 28; e++) v[e] = lerp(c.d[i * 28 + e], c.d[j * 28 + e], u); return abre(v, s); }
function abre(v, s) { const q = (o) => new T.Quaternion(s < 0 ? -v[o] : v[o], s < 0 ? -v[o + 1] : v[o + 1], v[o + 2], v[o + 3]).normalize(), d = (o) => V(v[o], v[o + 1], s < 0 ? -v[o + 2] : v[o + 2]).normalize(), ax = (o) => s < 0 ? V(-v[o], -v[o + 1], v[o + 2]).normalize() : V(v[o], v[o + 1], v[o + 2]).normalize(), L = { u: d(8), l: d(11), a: ax(14) }, Rr = { u: d(17), l: d(20), a: ax(23) }; return { P: q(0), C: q(4), L: s < 0 ? Rr : L, R: s < 0 ? L : Rr, px: v[26] * 157, py: v[27] * 78.5 }; }
const qualMov = (a) => { if (!a || a.kind !== 'p' || a.special) return null; const f = a.limb === 'fa'; if (a.name === 'UPPERCUT') return f ? 'upF' : 'upB'; if (a.name === 'SOCO NO CORPO') return f ? 'corpoF' : 'corpoB'; if (a.name) return null; return a.strong ? (f ? 'gancho' : 'pesado') : (f ? 'jab' : 'cruz'); };
const parcial = (q, k) => Q().slerp(q, k);

class Fighter3 {
  constructor() { this.key = ''; this.rig = null; this.tail = swing(); this.hem = swing(); this.chain = swing(); this.ex = { bt: 0, by: 0, e: 1, m: .2, w: 1 }; this.px0 = null; this.vx = 0; this.blink = 2; this.used = 0; this.S = null; this.ft = null; this.sc = 0; this.sid = 0; this.kw = 0; this.com = swing(); this.seedN = Math.random() * 99; this.sfxI = 0; this.sfxK = ''; }
  prepare(f) {
    const PM = { cabeca: 120, tronco: 150, bracoE: 70, bracoD: 70, pernaE: 80, pernaD: 80 }, lv = {};
    for (const k in PM) { const h = f.parts ? f.parts[k] / PM[k] : 1; lv[k] = h <= 0 ? 3 : h < .35 ? 2 : h < .65 ? 1 : 0; }
    this.lv = lv; if (f.parts && Object.keys(PM).every((e) => f.parts[e] >= PM[e]) && this.fer && this.fer.length) this.limpa(); const key = JSON.stringify(f.outfit); if (key === this.key) return; this.key = key;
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
      const s = (w, p) => Math.sin(now * w + n + p), tired = f.parts && f.stam < 30 ? 1 : 0, sl = Math.max(0, Math.sin(now * .37 + n) - .72) * 3.5; o.px += s(1.15, 0) * 4; o.sq += 3.5 + s(2.3, 1) * 3; o.y += s(1.15, .7) * 6; o.r += s(1.15, .2) * 3 + sl * 7 * Math.sin(n * 7); o.t += s(2.05, 0) * 1.6 + sl * 5; o.hd -= s(2.05, .5) * 1.4; o.hy += s(.63, 2) * 5;
      o.fa0 += s(1.9, 0) * 3; o.fa1 -= s(1.9, .8) * 5 + 4; o.ba0 += s(1.6, 2) * 2; o.ba1 += s(2.4, 1) * 2; if (tired) { o.fa1 -= 26; o.ba1 -= 22; o.t += 7 + s(4.2, 0) * 4; o.hd += 8; } }
    return [o, W, Z];
  }
  limpa() { this.fer = []; if (this.rig) this.pinta(); }
  // marca a pele no ponto em que o golpe encostou
  ferir(k, part, side, up, at, strong) {
    if (!this.rig || part === 'guarda') return; this.fer = this.fer || []; const C = KIT.corpo, face = part === 'cabeca', pn = { cabeca: 0, tronco: 1, bracoE: 2, bracoD: 3, pernaE: 4, pernaD: 5 }[part]; if (pn === undefined) return;
    const bn = this.rig.bones, base = face ? 'hea' : part === 'tronco' ? 'che' : part === 'bracoE' ? 'uaL' : part === 'bracoD' ? 'uaR' : part === 'pernaE' ? 'thL' : 'thR'; let q = null; const am = at && pool.get(at);
    if (am && am.rig && at.atk) { const kick = at.atk.kind === 'k', sd = ((at.atk.limb === 'fa' || at.atk.limb === 'fl') === (at.lead !== 'R')) ? 'L' : 'R', b = am.rig.bones[B[(kick ? 'foo' : 'han') + sd]]; am.rig.root.updateMatrixWorld(true); this.rig.root.updateMatrixWorld(true); q = V(kick ? 8 : 0, kick ? -4 : -15, 0).applyMatrix4(b.matrixWorld).applyMatrix4(bn[B[base]].matrixWorld.clone().invert()).add(V(...REST[base])); }
    const cn = face ? [26, HY + 14, 0] : part === 'tronco' ? [24, 52, 0] : REST[base].map((v, i) => v + [14, -40, 0][i]); if (!q || q.distanceTo(V(...cn)) > (face ? 34 : 60)) q = V(...cn); q.add(V(0, (Math.random() - .5) * (face ? 17 : 22), (Math.random() - .5) * (face ? 15 : 24) + (face ? side * 5 : 0))); if (face) { q.x = Math.max(q.x, 18); q.y = clamp(q.y, HY - 5, HY + 28); q.z = clamp(q.z, -12, 12); }
    let bd = 1e9, bi = 0; for (let i = 0; i < C.n; i++) { if (C.a[i * 3] !== pn || C.a[i * 3 + 1] > 5) continue; const x = C.p[i * 3], y = C.p[i * 3 + 1], z = C.p[i * 3 + 2]; if (face && (y < HY - 9 || C.N[i * 3] < 15)) continue; const d = (x - q.x) * (x - q.x) + (y - q.y) * (y - q.y) + (z - q.z) * (z - q.z); if (d < bd) { bd = d; bi = i; } }
    const p = [C.p[bi * 3], C.p[bi * 3 + 1], C.p[bi * 3 + 2]], r = face ? 3.1 + k * 1.1 : 5.5 + k * 2.6; let w = this.fer.find((e) => e.pn === pn && Math.hypot(e.p[0] - p[0], e.p[1] - p[1], e.p[2] - p[2]) < e.r * 1.1);
    if (!w) { w = { pn, p, r, v: 0, x: 0, c: 0, i: 0, ax: 0, ac: 0, ai: 0 }; if (this.fer.length >= 8) { this.fer.sort((a, b) => a.v + a.x + a.c * 2 - b.v - b.x - b.c * 2); this.fer.shift(); } this.fer.push(w); }
    w.r = Math.min(w.r * 1.06, face ? 5.4 : 11); w.v = Math.min(1.15, w.v + .45 + k * .4); w.ax = Math.min(1.1, w.ax + (face ? .22 : .16) + k * (strong ? .3 : .12)); if (face) { w.ai = Math.min(1.5, w.ai + .12 + k * .34); if ((strong && Math.random() < .6) || w.ax > .62) w.ac = Math.min(1.5, w.ac + .3 + k * .45); } else if (strong && w.ax > .8) w.ac = Math.min(.5, w.ac + .15);
  }
  passaFer(dt) { if (!this.fer) return; for (const w of this.fer) { w.v += ((.28 + w.ax * .2) - w.v) * dt * .16; w.x += (w.ax - w.x) * dt * .45; w.i += (w.ai - w.i) * dt * 1.3; w.c += (w.ac - w.c) * Math.min(1, dt * 1.8); } this.pinta(); }
  pinta() { const u = this.rig.m.own; for (let i = 0; i < 8; i++) { const w = this.fer && this.fer[i]; if (w) { u.uWd.value[i].set(w.p[0], w.p[1], w.p[2], w.r); u.uWk.value[i].set(w.v, w.x, w.c, w.i); } else { u.uWd.value[i].set(0, 0, 0, .01); u.uWk.value[i].set(0, 0, 0, 0); } } }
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
    const root = R.root, FIS = (n, alvo, gr, lim) => { const c = this.fis || (this.fis = {}), q = c[n] || (c[n] = { p: alvo.clone(), v: V(0, 0, 0) }); if (dt > 0) { const N = Math.ceil(dt / .006), h = dt / N, kk = this.solto; for (let i = 0; i < N; i++) { q.v.x += ((alvo.x - q.p.x) * kk - q.v.x * 9) * h; q.v.y += ((alvo.y - q.p.y) * kk - q.v.y * 9 - gr) * h; q.v.z += ((alvo.z - q.p.z) * kk - q.v.z * 9) * h; q.p.addScaledVector(q.v, h); if (q.p.y < lim) { q.p.y = lim; q.v.y = Math.abs(q.v.y) * .3; q.v.x *= .8; q.v.z *= .8; } } } return q.p; }, spin = f.st === 'attack' && f.atk && f.atk.spin && f.t < f.atk.st ? 360 * ss(0, 1, f.t / f.atk.st) : 0;
    let sc = 0, K = null, kt = 0; if (f.st === 'down' || f.st === 'ko') { kt = f.t; K = KF[f.fallK || 'tras']; sc = ss(0, .13, kt); this.sn = f.fallK || 'tras'; } else if (f.st === 'getup') { kt = clamp(f.t / G.GET, 0, 1); this.sn = f.fallK === 'frente' ? 'deFrente' : 'deTras'; K = KF[this.sn]; sc = 1 - ss(.84, 1, kt); } else this.sn = '';
    if (this.sn !== this.sfxK) { this.sfxK = this.sn; this.sfxI = 0; } if (this.sn && dt > 0) { const L = KF_SOM[this.sn]; while (this.sfxI < L.length && kt >= L[this.sfxI][0]) { if (!(f.st === 'ko' && kt > 1.6)) G.ev('som', L[this.sfxI][1], x, L[this.sfxI][2]); this.sfxI++; } }
    if (!K) this.fis = null; else if (!this.fis && dt > 0) { this.fis = {}; this.jit = [Math.random() - .5, Math.random() - .5, Math.random() - .5, Math.random() - .5]; } this.solto = f.st === 'getup' ? lerp(140, 420, ss(0, .25, kt)) : lerp(260, 95, ss(.1, .5, kt)) + 160 * ss(1.1, 1.7, kt); const ks = K ? key(K, kt) : null, fy = (f.fallY || 0) * (f.st === 'getup' ? 1 - ss(.2, .8, kt) : ss(.05, .7, kt)) * (K ? 1 : 0);
    root.position.set(x, 0, 0); root.scale.setScalar(scale || 1); root.quaternion.copy(qy((f.face > 0 ? -cheat : 180 + cheat) - spin * s + (extraYaw || 0) + fy)); root.updateMatrix(); const inv = root.matrix.clone().invert();
    // ---- quadril, tronco ----
    const fk = {}; let low = 1e9; for (const [k, sd, ab] of [['fl', fs, g('la')], ['bl', bs, g('lb')]]) { const z = zs[sd], a1 = g(k + 0), a2 = g(k + 1), qT = qx(-z * ab).multiply(qz(a1)), qS = qx(-z * ab * .5).multiply(qz(a1 + a2)); const kn = V(0, -LEN.th, 0).applyQuaternion(qT), an = V(0, -LEN.sh, 0).applyQuaternion(qS).add(kn); fk[sd] = { kn, an, a: a1 + a2, lead: k === 'fl', k }; low = Math.min(low, an.y, kn.y - 3); }
    const air = clamp(-g('dy') / 34, 0, 1); let hh = clamp(-low + LEN.foot + 4 - g('dy') - g('sq'), 40, 330), px = g('px') + (this.com.a || 0), pt = t * .35;
    if (sc) { hh = lerp(hh, ks.p[1], sc); px = lerp(px, ks.p[0], sc); pt = lerp(pt, ks.pt, sc); } const tc = sc ? lerp(t, ks.t, sc) : t, hY = lerp(hipY, -s * 8, sc), cY = lerp(cheY, -s * 14, sc), rl = roll * (1 - sc);
    let mv = null, mw = 0, gd = null; const mk0 = f.st === 'attack' ? qualMov(f.atk) : null;
    if (mk0 && !raw) { const a = f.atk, tt = f.t, Tt = a.st + a.ac + a.rc, pre = Math.min(MC[mk0].z / 60, a.st * 1.3 + .06); mv = quadro(mk0, tt < a.st ? -pre * (1 - tt / a.st) : (tt - a.st) * 1.15, s); mw = ss(0, Math.min(.06, a.st * .5), tt) * (1 - ss(Tt - .16, Tt - .01, tt)) * (1 - sc); }
    this.gw = lerp(this.gw || 0, !raw && (f.st === 'idle' || f.st === 'walk' || f.st === 'block') ? (f.st === 'block' ? .35 : .85) : 0, dt > 0 ? 1 - Math.exp(-dt * 7) : 0); if (dt > 0) this.gt = (this.gt || this.seedN) + dt * (f.parts && f.stam < 30 ? .7 : 1);
    if (this.gw > .02 && !raw) { const c = quadro('guarda', this.gt, s, true), m = abre(MC.guarda.m, s), k = this.gw; gd = { P: parcial(c.P.multiply(m.P.conjugate()), k), C: parcial(c.C.multiply(m.C.conjugate()), k), k }; for (const sd of 'LR') { gd[sd] = {}; for (const e of 'ul') gd[sd][e] = parcial(Q().setFromUnitVectors(m[sd][e], c[sd][e]), k * .8); } px += clamp(c.px - m.px, -16, 16) * k * .7; hh += clamp(c.py - m.py, -12, 8) * k * .6; }
    if (mv) { px = lerp(px, mv.px * .8 + 6, mw * .7); hh = lerp(hh, clamp(157 + mv.py * 1.1, 112, 150), mw * .6); }
    let qP = qz(-pt).multiply(qy(hY)), qA = qz(-lerp(pt, tc, .6)).multiply(qy(lerp(hY, cY, .5))).multiply(qx(rl * .5)), qC = qz(-tc).multiply(qy(cY)).multiply(qx(rl)), pp = V(px, hh, 0);
    if (gd) { qP.premultiply(gd.P); qC.premultiply(gd.C); qA.premultiply(gd.P.clone().slerp(gd.C, .5)); } if (mv) { qP.slerp(mv.P, mw * .8); qC.slerp(mv.C, mw); qA.slerp(mv.P.clone().slerp(mv.C, .55), mw); }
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
      if (sc) { const e = ks[q.lead ? 'F' : 'B'], jt = (this.jit || [0, 0])[q.lead ? 0 : 1] * (f.st === 'getup' ? 1 - ss(0, .3, kt) : ss(.3, .7, kt)); an.lerp(FIS('p' + sd, V(e[0] + jt * 26, e[1], z * e[2] + z * Math.abs(jt) * 22), 420, 11), sc); fp = lerp(fp, e[3] || 0, sc); const up = V(0, 1, 0).applyQuaternion(qz(-pt)), fr = V(1, 0, 0).applyQuaternion(qz(-pt)); pole = hip.clone().addScaledVector(fr, 90).addScaledVector(up, -40).add(V(0, 0, z * 16)); }
      else { const ex = an.distanceTo(hip) - (LEN.th + LEN.sh - 3); if (ex > 0 && w < .5) { const l = Math.min(26, ex * 2.1); an.y += l * .86; an.x += l * .55 * Math.sign(hip.x - an.x); fp -= l * 1.9; } }
      const r = ik2(hip, an, LEN.th, LEN.sh, pole, -1), qF = qy(-z * (q.lead ? 7 : 32) * (1 - w) * (1 - sc) + (q.lead ? 0 : -s * tw * .32 * (1 - w) * (1 - sc))).multiply(qz(fp));
      P('hip' + sd).position.copy(hip); P('hip' + sd).quaternion.copy(qP).slerp(r.q1, .5); P('th' + sd).position.copy(hip); P('th' + sd).quaternion.copy(r.q1); P('kne' + sd).position.copy(r.m); P('kne' + sd).quaternion.copy(r.q1).slerp(r.q2, .5); P('sh' + sd).position.copy(r.m); P('sh' + sd).quaternion.copy(r.q2); P('foo' + sd).position.copy(r.e); P('foo' + sd).quaternion.copy(qF);
      P('cuf' + sd).position.set(0, -LEN.th * .55, 0).applyQuaternion(r.q1).add(hip); P('cuf' + sd).quaternion.copy(qz(this.hem.a * .4)).multiply(r.q1); }
    // ---- braços ----
    const atL = f.st === 'attack' && f.atk && f.atk.kind === 'p' ? (f.atk.limb === 'fa' ? fs : bs) : null;
    for (const [k, sd, ab, yw, fb, fyw] of [['fa', fs, 'fab', 'fyw', 'ffb', 'ffy'], ['ba', bs, 'bab', 'byw', 'bfb', 'bfy']]) {
      const z = zs[sd], a1 = g(k + 0), a2 = g(k + 1), sh = V(0, SY - 58, z * SW).applyQuaternion(qC).add(che); let qU = qy(-z * g(yw)).multiply(qx(-z * g(ab))).multiply(qz(a1)), qL = qy(-z * g(fyw)).multiply(qx(-z * g(fb))).multiply(qz(a1 + a2)); if (gd) { qU.premultiply(gd[sd].u); qL.premultiply(gd[sd].l); } if (mv) { const m = mv[sd]; qU.slerp(qDir(m.u, m.a), mw); qL.slerp(qDir(m.l, m.a), mw); }
      let el = V(0, -LEN.ua, 0).applyQuaternion(qU).add(sh), wr = V(0, -LEN.fa, 0).applyQuaternion(qL).add(el);
      let w = 0, to = wr, pole = el; if (atL === sd && tgtP && tgtP.w > 0) { const c = tgtP.p.clone().sub(sh), L = c.length(); if (L < 158) { c.setLength(clamp(L - 20, 40, LEN.ua + LEN.fa - 1)); to = wr.clone().lerp(c.add(sh), tgtP.w); w = tgtP.w; } }
      if (sc) { const e = ks[k === 'fa' ? 'X' : 'Y'], jt = (this.jit || [0, 0, 0, 0])[k === 'fa' ? 2 : 3] * (f.st === 'getup' ? 1 - ss(0, .3, kt) : ss(.3, .7, kt)); to = to.clone().lerp(FIS('m' + sd, V(e[0] + jt * 44, e[1], z * e[2] + z * jt * 30), 620, 7), sc); const bk = V(-1, 0, 0).applyQuaternion(qC); pole = el.clone().lerp(sh.clone().addScaledVector(bk, 50).add(V(0, tc > 40 ? 30 : -12, z * 46)), sc); w = Math.max(w, sc); }
      if (w > .001) { const r = ik2(sh, to, LEN.ua, LEN.fa, pole, 1), m = ss(0, .5, w); el = r.m; wr = r.e; qU = qU.slerp(r.q1, m); qL = qL.slerp(r.q2, m); if (m > .99) { qU = r.q1; qL = r.q2; } }
      P('sho' + sd).position.copy(sh); P('sho' + sd).quaternion.copy(qC).slerp(qU, .5); P('ua' + sd).position.copy(sh); P('ua' + sd).quaternion.copy(qU); P('elb' + sd).position.copy(el); P('elb' + sd).quaternion.copy(qU).slerp(qL, .5); { const eb = Math.acos(clamp(V(0, -1, 0).applyQuaternion(qU).dot(V(0, -1, 0).applyQuaternion(qL)), -1, 1)) / D, up = f.st === 'attack' && f.atk && f.atk.name === 'UPPERCUT' && atL === sd; const wt = up ? -78 : sc ? 30 : lerp(82, 22, ss(12, 85, eb)); const T0 = this.tw || (this.tw = { L: 20, R: 20 }); T0[sd] = raw ? wt : lerp(T0[sd], wt, 1 - Math.exp(-(dt || 0) * 26));
        P('fa' + sd).position.copy(el); P('fa' + sd).quaternion.copy(qL); P('pul' + sd).position.copy(el); P('pul' + sd).quaternion.copy(qL).multiply(qy(z * T0[sd] * .8)); P('han' + sd).position.copy(wr); P('han' + sd).quaternion.copy(qL).multiply(qy(z * T0[sd])); }
    }
    // ---- cabeça: estabiliza o olhar no oponente e atrasa no golpe ----
    const nec = V(0, 46, 0).applyQuaternion(qC).add(che), hdA = lerp(t * .34 + g('hd') * .8, sc ? tc * .92 + ks.hd : 0, sc), look = lerp(-s * g('hy') + (open ? -6 : 0) * f.face, sc ? ks.hy * s : 0, sc), qH = qz(-hdA).multiply(qy(look)).multiply(qx(g('hr') * s * (1 - sc))), qN = qC.clone().slerp(qH, .5), hea = V(2, HY - 104, 0).applyQuaternion(qN).add(nec);
    P('nec').position.copy(nec); P('nec').quaternion.copy(qN); P('hea').position.copy(hea); P('hea').quaternion.copy(qH); P('hea').scale.setScalar(HS);
    const onHead = (n, q) => { const r = REST[n], b = P(n); b.position.set(r[0] - 2, r[1] - HY, r[2]).multiplyScalar(HS).applyQuaternion(qH).add(hea); b.quaternion.copy(qH); if (q) b.quaternion.multiply(q); b.scale.setScalar(HS); return b; };
    if (dt > 0) { const nx = x * f.face; if (this.px0 === null || Math.abs(nx - this.px0) > 150) this.px0 = nx; const v = (nx - this.px0) / dt; this.px0 = nx; this.vx = lerp(this.vx, v, .35); const wv = this.vx * .09 + (tc - (this.pt || 0)) / dt * .03 + (hdA - (this.ph || 0)) / dt * .03 + (hh - (this.pv || hh)) / dt * .05; this.pt = tc; this.ph = hdA; this.pv = hh; spr(this.tail, -wv + Math.sin(now * 2) * 3, 90, 7, dt); spr(this.hem, -wv * .6 + Math.sin(now * 2.4) * 2, 110, 9, dt); spr(this.chain, -wv * .5, 130, 8, dt); }
    onHead('tail', qz(this.tail.a)); onHead('band', qz(this.tail.a * 1.25).multiply(qx(Math.sin(now * 5) * 5)));
    P('hem').position.set(0, 12, 0).applyQuaternion(qP).add(pp); P('hem').quaternion.copy(qz(clamp(this.hem.a * .55, -22, 22))).multiply(qP); P('chain').position.set(2, 42, 0).applyQuaternion(qC).add(che); P('chain').quaternion.copy(qC).multiply(qz(clamp(this.chain.a * .5 + clamp(tc, 0, 50) * .5, -6, 40)));
    // ---- expressão ----
    const E = this.express(f, now), ex = this.ex, kk = dt > 0 ? Math.min(1, dt * 22) : 1; for (const k in E) ex[k] = lerp(ex[k], E[k], kk);
    if (dt > 0) { this.blink -= dt; if (this.blink < -.12) this.blink = 1.5 + Math.random() * 3; } const ey = this.blink < 0 ? .1 : ex.e;
    for (const [sd, z] of [['L', -1], ['R', 1]]) { const bw = onHead('brow' + sd, qx(-z * ex.bt * .62)); bw.position.add(V(0, ex.by * .42, 0).applyQuaternion(qH)); onHead('eye' + sd, qz(-(1 - clamp(ey, 0, 1)) * 34)); } onHead('jaw', qz(-Math.max(0, ex.m - .12) * 10));
    const u = R.m.own; u.uGlowK.value = 0; u.uFlash.value = f.squash > .17 ? .1 : 0; const lv = this.lv; u.uLvA.value.set(lv.cabeca, lv.tronco, lv.bracoE); u.uLvB.value.set(lv.bracoD, lv.pernaE, lv.pernaD); u.uWet.value = f.parts ? clamp(1 - f.stam / 100, 0, 1) : .25;
    if (dt > 0) this.passaFer(dt); R.sync(); R.show(true); this.sid = 1;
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
G.load = function (v, prog) { // baixa o corpo e as texturas; o jogo espera isso na tela de carregamento
  const img = (u) => new Promise((ok, no) => { const m = new Image(); m.onload = () => ok(m); m.onerror = no; m.src = u; }), q = '?v=' + v; let n = 0; const st = (p) => p.then((r) => { prog && prog(++n / 3); return r; });
  return Promise.all([st(fetch('corpo/corpo.bin' + q).then((r) => { if (!r.ok) throw new Error('corpo ' + r.status); return r.arrayBuffer(); })), st(img('corpo/pele.webp' + q)), st(img('corpo/pecas.webp' + q))]).then(([b, p, c]) => { KIT = readKit(b);
    const tx = (m) => { const t = new T.Texture(m); t.flipY = false; t.colorSpace = T.NoColorSpace; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.anisotropy = 4; t.needsUpdate = true; return t; }; U.uPele.value = tx(p); U.uPeca.value = tx(c); G.pronto = true; });
};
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
G.push = (f, x, scale, cheat, yaw) => { if (!KIT) return; G.queue.push([f, x, scale, cheat, yaw]); };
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
  if (window.__nd) return; U.uSOn.value = G.low ? 0 : 1; if (!G.low) { ren.setRenderTarget(shR); ren.setClearColor(0xffffff, 1); ren.clear(); ren.render(G.cast, shC); ren.setRenderTarget(null); ren.setClearColor(0, 1); }
  ren.clear(); ren.render(bgS, cam); ren.render(G.back, cam); ren.clearDepth(); ren.render(G.front, cam);
};
// fotos: desenha um lutador num canto da tela 3D e copia pra uma imagem pequena (retrato do placar e miniaturas das peças)
let snapF = null;
const SHOT = { cara: ['hea', 5, 13, 0, 62, 38], cabelo: ['hea', 2, 18, 0, 72, 42], rosto: ['hea', 8, 7, 0, 44, 50], busto: ['che', 0, 28, 0, 150, 40], cima: ['che', 0, 0, 0, 158, 34], pescoco: ['che', 6, 26, 0, 84, 58], baixo: ['pel', 0, -62, 0, 176, 38], pes: ['fooL', 8, 2, 14, 74, 44], acao: ['che', 34, 20, 0, 268, 30], maosE: ['hanL', 0, -6, 0, 58, 30], maos: ['hanR', 0, -6, 0, 58, 30], tattoo: ['che', 0, -4, 0, 150, 52] };
G.impact = (f, k, part, side, up, at, real, strong) => { const m = pool.get(f); if (m) { m.impact(k, part, side, up); if (real) m.ferir(k, real, side, up, at, strong); } };
G.snap = function (f, shot, px, bg, lv, gir) {
  const c = document.createElement('canvas'); c.width = c.height = px; if (!G.on || !KIT) return c;
  if (!snapF) snapF = new Fighter3(); const m = snapF, S0 = SHOT[shot]; m.prepare(lv ? f : { ...f, parts: null }); { const o = pool.get(f); m.fer = lv && o && o.fer ? o.fer.map((e) => ({ ...e })) : []; m.pinta(); }
  const hid = []; for (const q of G.front.children) if (q !== m.rig.root && q.visible) { hid.push(q); q.visible = false; }
  let pose = G.poseGuard(); pose.fa = shot === 'maos' ? [40, 70] : [6, 14]; pose.ba = shot === 'maos' ? [52, 78] : [-4, 18]; pose.fl = [9, -8]; pose.bl = [-9, -4]; pose.t = 0; pose.hd = 0; pose.fab = pose.bab = 18; if (shot === 'acao') pose = { ...G.POSE.crossA, y: -62, px: 18 };
  m.pose({ face: f.face || 1, lead: 'L', outfit: f.outfit, st: lv && lv > 1 ? 'stun' : 'idle', t: 0, glow: 0, squash: 0 }, pose, NaN, 0, 1, gir === undefined ? S0[5] : gir, 0); m.rig.root.updateMatrixWorld(true);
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
G.dbg = () => snapF; G.mem = (f) => pool.get(f);
window.G3 = G;
})();
