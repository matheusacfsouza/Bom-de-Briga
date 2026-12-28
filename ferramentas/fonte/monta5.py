# junta pelos.js + body4.js com as roupas novas -> body5.js
import subprocess
b=open('body4.js').read();P=open('pelos.js').read();b=P+b[b.index('const lumi = '):]
def R(a,c):
    global b
    assert a in b,a[:90]; b=b.replace(a,c,1)
def T(a,z,c): # troca do começo de a até antes de z
    global b
    i=b.index(a);j=b.index(z,i);b=b[:i]+c+b[j:]
R("big = o.cima === 'moletom'","big = ['moletom', 'agasalho', 'couro', 'college', 'xadrez'].includes(o.cima)")
T("  let hb = 0;","  const hem =","""  const REG = ['regata', 'regatah', 'regatav', 'cavada', 'basquete'].includes(o.cima), CUR = ['camiseta', 'listrah', 'listrav', 'time', 'polo', 'oversized', 'havaiana'].includes(o.cima), BLJ = ['jeans', 'rasgada', 'moletom', 'cargo'].includes(o.baixo), BMD = ['bermuda', 'basquete', 'jeanscurto'].includes(o.baixo), FECH = !['descalco', 'chinelo', 'slide'].includes(o.pes);
  let hb = 0; if (CUR) hb |= 1; if (o.cima === 'rash' || o.cima === 'longa') hb |= 2; if (big || o.cima === 'longa') hb |= 3; if (REG) hb |= 64; hb |= BLJ ? 4 : BMD ? 8 : 16; if (FECH) hb |= 32;
  const furo = (i) => { if (o.baixo !== 'rasgada') return false; const Y = C.p[i * 3 + 1], x = C.p[i * 3], z = Math.abs(C.p[i * 3 + 2]); return x > -2 && z < 31 && Y < -30 && Y > -108; }, colo = (i) => (o.cima === 'polo' || o.cima === 'havaiana' || o.cima === 'longa') && C.p[i * 3] > 2 && y(i) > (o.cima === 'havaiana' ? 60 : 76) && Math.abs(C.p[i * 3 + 2]) < 17;
""")
R("o.baixo === 'bermuda' ? () => -78 : () => -130;","BMD ? () => -72 : o.baixo === 'muaythai' ? () => -30 : () => -130;")
R("return Y < 10.5 && z < 29 && Y >","return !furo(i) && Y < 10.5 && z < 29 && Y >")
R("hide: (i) => A(i, 2) & hb && !(o.cima === 'rash' && G9y(i)) ||","hide: (i) => A(i, 2) & hb && !(o.cima === 'rash' && G9y(i)) && !furo(i) && !colo(i) ||")
R("const z = Math.abs(q[2]); if (z < 29","const z = Math.abs(q[2]); if (furo(i)) { const s = Math.sign(q[2]), k = 1 + .075 * ss(-44, -54, q[1]) * ss(-104, -94, q[1]); q[0] = 1 + (q[0] - 1) * k; q[2] = s * (17 + (z - 17) * k); return; } if (z < 29")
R("if (o.pes === 'descalco' && A(i, 1) === 7","if (!FECH && o.pes !== 'chinelo' && A(i, 1) === 7")
# ---- peças de cima ----
T("  if (o.cima === 'regata') b.kit(","  const surf =","""  const semBraco = (i) => { let w = 0; for (let e = 0; e < 4; e++) if (/^(ua|elb|fa)/.test(BN[KIT.camisa.i[i * 4 + e]])) w += KIT.camisa.w[i * 4 + e]; return w < 150; }, CM = o.cima, punho = (q) => ss(-9, -15, q[1]) * (Math.abs(q[2]) > 30 ? 1 : 0), gg = (solto, cint) => (q) => { const br = Math.abs(q[2]) > 31 && q[1] < 60; return br ? solto * lerp(1, cint ? -.35 : .8, punho(q)) : solto * lerp(1, cint ? .1 : 1.25, ss(10, -8, q[1])); }, pesoG = wm([['che', .78], ['nec', .22]]);
  const gola = (alt, abre, esp, cor, mt, frente = 158) => b.sweep(Array.from({ length: 23 }, (_, i) => { const a = lerp(-frente, frente, i / 22) * D, c = Math.cos(a), at = (1 + c) / 2; return [1 - Math.cos(a) * 13.8, 101.5 - (1 - at) * abre + alt * .5, Math.sin(a) * 16.2]; }), Array.from({ length: 23 }, () => esp), 8, pesoG, cor, { mat: mt, fl: alt / esp / 2, up: [0, 1, 0] });
  const botoes = (ys, cor, z0 = 0, g = 1.6) => { for (const yy of ys) { const s = surf(0, yy, g); b.blob(B.che, [s[0], yy, z0], [.45, .95, .95], cor, { mat: 3, nu: 8, nv: 5 }); } };
  const zipe = (y0, y1, z0, z1, g) => b.sweep(Array.from({ length: 12 }, (_, i) => { const t = i / 11, yy = lerp(y0, y1, t), s = surf(0, yy, g); return [s[0], yy, lerp(z0, z1, t)]; }), .5, 6, (p) => { const k = ss(28, 8, p[1]); return [[B.che, 1 - k], [B.pel, k]]; }, [.62, .62, .64], { mat: 2 });
  const lapela = (cor, mt, g, yb, larg) => { for (const s of [-1, 1]) { const P = [[-9, 104.5, s * 11.5], [-1, 106, s * 15], [7, 103, s * 14.6]].concat([.25, .6, 1].map((t) => { const yy = lerp(99, yb, t), q = surf(Math.atan2(s * lerp(11, 4.5, t), 20), yy, g); return [q[0], yy, s * lerp(11.5, 5, t)]; })); b.sweep(P, [larg * .7, larg, larg * 1.15, larg * 1.2, larg, larg * .3], 8, pesoG, cor, { mat: mt, fl: .26, up: [.55, .8, 0] }); } };
  if (CM === 'regata') b.kit('camisa', top, { mat: 8, uv: UVQ.roupa, g: .15, sel: semBraco });
  else if (CM === 'cavada') b.kit('camisa', top, { mat: 39, uv: UVQ.roupa, g: .1, sel: semBraco });
  else if (CM === 'basquete') b.kit('camisa', top, { mat: 38, uv: UVQ.roupa, g: (q) => .9 + 1.1 * ss(40, 0, q[1]), sel: semBraco });
  else if (CM === 'listrah' || CM === 'listrav') b.kit('camisa', top, { mat: CM === 'listrah' ? 59 : 60, uv: UVQ.roupa });
  else if (CM === 'regatah' || CM === 'regatav') b.kit('camisa', top, { mat: CM === 'regatah' ? 61 : 62, uv: UVQ.roupa, g: .15, sel: semBraco });
  else if (CM === 'camiseta') b.kit('camisa', top, { mat: 9, uv: UVQ.roupa });
  else if (CM === 'time') b.kit('camisa', top, { mat: 10, uv: UVQ.roupa });
  else if (CM === 'polo') { b.kit('camisa', top, { mat: 37, uv: UVQ.roupa, g: .15 }); lapela(mul(top, .92), 0, 1.9, 87, 3.6); botoes([80, 74], WHITE, 0, 1.5); }
  else if (CM === 'oversized') b.kit('longa', top, { mat: 30, uv: UVQ.longa, g: (q) => (Math.abs(q[2]) > 31 && q[1] < 66 ? 2.4 + 1.6 * ss(60, 34, q[1]) : 1.2 + 1.8 * ss(50, -6, q[1])), mv: (q) => { if (Math.abs(q[2]) < 30 && q[1] < 20) q[1] -= 7 * ss(20, -9, q[1]); } });
  else if (CM === 'havaiana') { b.kit('longa', top, { mat: 31, uv: UVQ.longa, g: (q) => (Math.abs(q[2]) > 31 && q[1] < 66 ? .9 + 1.4 * ss(60, 34, q[1]) : .5 + 1.7 * ss(50, -6, q[1])) }); lapela(mul(top, .95), 0, 3.4, 70, 4.6); botoes([60, 44, 28, 12], WHITE, 0, 3); }
  else if (CM === 'longa') { b.kit('longa', top, { mat: 36, uv: UVQ.longa, g: gg(-.75, 0) }); botoes([92, 86, 80], WHITE, 0, .9); }
  else if (CM === 'rash') b.kit('rash', top, { mat: 25, nopart: 1 });
  else if (CM === 'xadrez') { b.kit('camisa', WHITE, { mat: 0, uv: UVQ.roupa, g: (q) => -.3 - 1.4 * ss(68, 50, q[1]), sel: semBraco }); b.kit('longa', top, { mat: 32, uv: UVQ.longa, g: (q) => gg(1.5, 0)(q) + .3, mv: (q) => { if (Math.abs(q[2]) < 30 && q[1] < 20) q[1] -= 6 * ss(20, -9, q[1]); } }); lapela(top, 32, 4.6, 74, 4.6); }
  else if (CM === 'agasalho') { b.kit('longa', top, { mat: 33, uv: UVQ.longa, g: gg(1.7, 1) }); gola(8, 5, 1.1, top, 33, 172); zipe(99, -6, 0, 0, 4.7); }
  else if (CM === 'couro') { b.kit('camisa', WHITE, { mat: 0, uv: UVQ.roupa, g: (q) => -.3 - 1.4 * ss(68, 50, q[1]), sel: semBraco }); b.kit('longa', top, { mat: 34, uv: UVQ.longa, g: gg(1.3, 1) }); lapela(top, 34, 4.4, 60, 6.4); zipe(58, -6, 4.5, 8.5, 4.4); for (const s of [-1, 1]) b.sweep([[-3, 98, s * 20], [0, 95.5, s * 29], [0, 91, s * 35]], 1.8, 6, [[B.che, .6], [B[s < 0 ? 'shoL' : 'shoR'], .4]], mul(top, .85), { mat: 34, fl: .3, up: [0, 1, 0] }); }
  else if (CM === 'college') { b.kit('camisa', WHITE, { mat: 0, uv: UVQ.roupa, g: (q) => -.3 - 1.4 * ss(68, 50, q[1]), sel: semBraco }); b.kit('longa', top, { mat: 35, uv: UVQ.longa, g: gg(1.7, 1) }); gola(4.4, 9, 1.2, mul(top, .8), 14, 128); }
  else if (CM === 'moletom') { b.kit('longa', top, { mat: 57, uv: UVQ.longa, g: (q) => gg(.7, 1)(q) + (q[0] > 0 && q[1] > 0 && q[1] < 27 && Math.abs(q[2]) < 17 ? 1.1 : 0) });
    b.sweep(Array.from({ length: 27 }, (_, i) => { const a = lerp(-180, 180, i / 26) * D, c = Math.cos(a), at = (1 - c) / 2; return [1 + c * 14.8 - at * 1.6, 100.5 - c * 6.2, Math.sin(a) * 17]; }), Array.from({ length: 27 }, (_, i) => 2.6 + 2.6 * Math.pow(Math.abs(i / 13 - 1), 1.3)), 10, wm([['che', .85], ['nec', .15]]), mul(top, .95), { mat: 57 });
    b.blob(B.che, [-15.5, 93, 0], [7.4, 13.5, 17], mul(top, .95), { mat: 57, nu: 22, nv: 14 }); for (const z of [-5.4, 5.4]) { const P = [92, 84, 75, 66].map((yy, k) => { const s = surf(Math.atan2(z, 22), yy, 4.4); return [s[0], yy, z * (1 + .05 * k)]; }); b.sweep(P, .62, 6, [[B.chain, .7], [B.che, .3]], WHITE, { mat: 0 }); b.blob(B.chain, [P[3][0], 65, P[3][2]], [.8, 1.3, .8], [.7, .7, .7], { mat: 2, nu: 7, nv: 5 }); } }
""")
# surf é usado antes de ser declarado: sobe a função
i=b.index("  const surf = (a, yy, g) =>");j=b.index("\n",i);sf=b[i:j+1];b=b[:i]+b[j+1:]
R("  const semBraco =",sf+"  const semBraco =")
# ---- peças de baixo ----
T("  if (o.baixo === 'jeans') b.kit(","  if (!dress && (o.baixo","""  const BX = o.baixo, sob = dress && o.cima !== 'rash' ? (q) => -(q[0] < 2 ? 2.2 : 1.6) * ss(-4, 3, q[1]) : () => 0, bolso = (q) => { const zc = Math.abs(q[2]) - 16.5, an = Math.abs(Math.atan2(q[0] - 1, zc)); return zc > 0 ? ss(.8, .62, an) * ss(-50, -52, q[1]) * ss(-80, -78, q[1]) : 0; };
  if (BX === 'jeans' || BX === 'rasgada' || BX === 'jeanscurto') b.kit('jeans', bot, { mat: BX === 'jeans' ? 4 : BX === 'rasgada' ? 43 : 42, uv: UVQ.roupa, g: (q) => sob(q) + (BX === 'jeanscurto' ? 1.6 * ss(-10, -60, q[1]) : BX === 'rasgada' ? .5 * ss(4, -4, q[1]) : 0) });
  else if (BX === 'moletom') b.kit('calca', bot, { mat: 21, g: sob });
  else if (BX === 'cargo') b.kit('calca', bot, { mat: 44, g: (q) => sob(q) + .3 + 1.9 * bolso(q) + 1.2 * ss(-112, -128, q[1]) * ss(-149, -138, q[1]) });
  else if (BX === 'bermuda') b.kit('bermuda', bot, { mat: 12, g: sob });
  else if (BX === 'basquete') b.kit('bermuda', bot, { mat: 41, g: (q) => sob(q) + 1.1 * ss(5, -40, q[1]) });
  else if (BX === 'valetudo') b.kit('sunga', bot, { mat: 24, g: sob });
  else if (BX === 'muaythai') b.kit('short', bot, { mat: 40, g: (q) => sob(q) + .3 + 1.7 * ss(4, -30, q[1]) });
  else b.kit('short', bot, { mat: 16, g: sob });
""")
R("(o.baixo === 'moletom' || o.baixo === 'bermuda')) for","['moletom', 'bermuda', 'basquete', 'cargo'].includes(BX)) for")
# ---- mãos: o que é usado no pulso ----
R("  // ---- pés ----","""  const MA = o.maos, corM = lumi(bot) > .06 && lumi(bot) < .8 ? bot : hex('#c8432b'), pulso = (s, y0) => { const Q = []; for (let i = 0; i < C.p.length; i += 3) { const z = C.p[i + 2] * s; if (Math.abs(C.p[i + 1] - y0) < 3 && z > 28 && (C.a[i + 1] === 8 || C.a[i + 1] === 6)) Q.push([C.p[i], z]); } const md = (k) => { const v = Q.map((q) => q[k]).sort((a, b) => a - b); return (v[Math.floor(v.length * .06)] + v[Math.floor(v.length * .94)]) / 2; }, x = md(0), z = md(1), raw = Array.from({ length: 24 }, (_, k) => { const a = k / 24 * Math.PI * 2; let r = 0; for (const q of Q) { const dx = q[0] - x, dz = q[1] - z, l = Math.hypot(dx, dz), t = dx * Math.cos(a) + dz * Math.sin(a); if (l < 8.5 && t > l * .82) r = Math.max(r, t); } return r || 5; }), rr = raw.map((v, k) => (raw[(k + 23) % 24] + v * 2 + raw[(k + 1) % 24]) / 4); return { x, z, r: (a) => { const f = ((a / Math.PI / 2 + 2) % 1) * 24, i = Math.floor(f) % 24; return lerp(rr[i], rr[(i + 1) % 24], f - Math.floor(f)); }, fora: z + rr[6] }; };
  const banda = (cor, mt, g, lado) => b.kit('corpo', cor, { mat: mt, nopart: 1, sel: (i) => (A(i, 1) === 6 || A(i, 1) === 8) && y(i) < (mt === 46 ? -2 : -12) && y(i) > -30 && (!lado || C.p[i * 3 + 2] * lado > 0), g });
  const anel = (s, y0, g, n, f) => { const q = pulso(s, y0); for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2; const rd = q.r(a) + g * .75; f([q.x + Math.cos(a) * rd, y0, s * (q.z + Math.sin(a) * rd)], a, k); } }, wp = (s) => [[B[s < 0 ? 'pulL' : 'pulR'], 1]];
  if (MA === 'cortada') { b.kit('corpo', BLK, { mat: 47, nopart: 1, sel: (i) => (A(i, 1) === 6 || A(i, 1) === 8) && y(i) < -15, g: .62 }); for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { const n = C.p.length; let bz = 0, bx = 0; const x0 = lerp(-3.4, 6.2, k / 3); for (let i = 0; i < n; i += 3) if (Math.abs(C.p[i + 1] + 39.5) < 2.2 && Math.abs(C.p[i] - x0) < 1.6 && C.p[i + 2] * s > bz) { bz = C.p[i + 2] * s; bx = C.p[i]; } if (bz > 28) b.blob(B[s < 0 ? 'hanL' : 'hanR'], [bx, -39.2, s * (bz + .7)], [1.05, 1.05, .8], [.3, .3, .31], { mat: 2, nu: 8, nv: 6 }); } }
  if (MA === 'munhequeira') banda(corM, 46, 1.25);
  if (MA === 'relogio' || MA === 'ouro') { const s = -1, oz = MA === 'ouro', y0 = -18.4, q = pulso(s, y0), OR = [.83, .6, .2], PR = [.045, .045, .05]; banda(oz ? OR : PR, oz ? 48 : 45, .55, s); const zf0 = q.fora, w1 = wp(s), disco = (r, z0, z1, cor, mt, sq) => b.loft([z0, z0 + .01, z1 - .25, z1].map((zz, e) => ({ pts: Array.from({ length: 24 }, (_, k) => { const a = (k + .5) / 24 * Math.PI * 2, rr = r * (e === 3 || e === 0 ? .93 : 1) * (sq ? 1 + .16 * Math.pow(Math.abs(Math.sin(2 * a)), 2) : 1); return [q.x + Math.cos(a) * rr, y0 + Math.sin(a) * rr, s * zz]; }), w: w1 })), cor, { mat: mt });
    disco(oz ? 3.5 : 3.7, zf0 - .8, zf0 + 1.5, oz ? OR : PR, oz ? 2 : 6, !oz); disco(oz ? 2.85 : 2.7, zf0 + 1.3, zf0 + 1.62, oz ? [.03, .07, .05] : [.33, .42, .36], 3, !oz); const zt = s * (zf0 + 1.74);
    if (oz) { for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; b.blob(w1[0][0], [q.x + Math.cos(a) * 2.35, y0 + Math.sin(a) * 2.35, zt], [.2, .2, .1], OR, { mat: 2, nu: 6, nv: 4 }); } b.sweep([[q.x, y0, zt], [q.x + 1.1, y0 + 1.1, zt]], .16, 5, w1, [.95, .9, .75], { mat: 2 }); b.sweep([[q.x, y0, zt], [q.x - 1.7, y0 + .7, zt]], .12, 5, w1, [.95, .9, .75], { mat: 2 }); }
    else for (const [dx, seg] of [[-1.35, [1, 1, 0, 1, 1, 0, 1]], [.35, [1, 0, 1, 1, 0, 1, 1]]]) { const S = [[0, .95, 1.1, .95], [0, .95, 0, 0], [1.1, .95, 1.1, 0], [0, 0, 1.1, 0], [0, 0, 0, -.95], [1.1, 0, 1.1, -.95], [0, -.95, 1.1, -.95]]; S.forEach((g, i) => { if (seg[i]) b.sweep([[q.x - g[1], y0 + dx + g[0], zt], [q.x - g[3], y0 + dx + g[2], zt]], .13, 4, w1, [.03, .04, .03], { mat: 3 }); }); }
    if (oz) anel(1, -17.6, .55, 30, (p, a, k) => b.blob(wp(1)[0][0], p, [.62, k % 2 ? .75 : .45, .62], OR, { mat: 2, nu: 7, nv: 5 })); }
  if (MA === 'ouro2') for (const s of [-1, 1]) for (const [y0, r] of s < 0 ? [[-17.6, 1]] : [[-16.6, .8], [-19.2, 1.1]]) anel(s, y0, .7 + r * .2, 26, (p, a, k) => { const t = [-Math.sin(a), 0, s * Math.cos(a)]; b.blob(wp(s)[0][0], p, k % 2 ? [.5 * r + Math.abs(t[0]) * .55, 1.05 * r, .5 * r + Math.abs(t[2]) * .55] : [.75 * r, .5 * r, .75 * r], [.85, .62, .2], { mat: 2, nu: 7, nv: 5 }); });
  if (MA === 'micanga') for (const s of [-1, 1]) { const F = s < 0 ? [[-15.6, [mao]], [-17.6, [[.36, .17, .06], [.55, .3, .1], [.2, .09, .04]]], [-19.6, [[.05, .05, .055], [.05, .05, .055], [.05, .05, .055], [.8, .6, .22]]]] : [[-16.6, [corM, corM, [.86, .84, .8]]], [-18.7, [[.07, .3, .32], [.05, .2, .24]]]]; for (const [y0, cs] of F) anel(s, y0, .85, 20, (p, a, k) => b.blob(wp(s)[0][0], p, [1, 1.02, 1], cs[k % cs.length], { mat: 3, nu: 9, nv: 6 })); }
  // ---- pés ----""")
# ---- calçados ----
T("  const pc = hex(o.corPes); if (o.pes === 'tenis')","  if (o.pes === 'chinelo')","""  const pc = hex(o.corPes), PE = o.pes, claro = lumi(pc) > .45 ? BLK : WHITE, perna = (cor, mt, y0, y1, g, dr) => b.kit('corpo', cor, { mat: mt, nopart: 1, sel: (i) => A(i, 0) > 3 && y(i) < y1, hide: (i) => y(i) < y0, g, mv: dr }), meia = !BLJ, inv = (q) => (Math.abs(q[2]) > 17.5 ? 1 : -1);
  const frentePe = (yy) => { let mx = -99; for (let i = 0; i < C.p.length; i += 3) if (Math.abs(C.p[i + 1] - yy) < 2.8 && Math.abs(Math.abs(C.p[i + 2]) - 17.5) < 3.6 && C.p[i] > mx && C.p[i] < 22) mx = C.p[i]; return mx; };
  const cadarco = (Y, X, larg, cor) => { for (const z of [-1, 1]) Y.forEach((yy, k) => X[k] > -50 && b.sweep([-1, -.5, .5, 1].map((t) => [X[k] - Math.abs(t) * 1.1, yy - Math.abs(t) * .5, z * 17.5 + t * larg]), .42, 5, [[B[(yy > -139 ? 'sh' : 'foo') + (z < 0 ? 'L' : 'R')], 1]], cor, { mat: 0 })); };
  if (PE === 'tenis') b.kit('corrida', pc, { mat: 58, uv: [.5, 0, .25] });
  if (PE === 'chuteira') { b.kit('corrida', pc, { mat: 49, uv: [.75, 0, .25], g: -.12 }); for (const z of [-1, 1]) for (const [x, dz] of [[28, -3.4], [28, 3.4], [20, -4.6], [20, 4.6], [33, 0], [-4, -3.2], [-4, 3.2], [-8, 0]]) b.blob(B['foo' + (z < 0 ? 'L' : 'R')], [x, -155.6, z * 17.5 + z * (x > 0 ? x * .16 : 0) + dz], [1.15, 2.6, 1.15], claro, { mat: 6, nu: 7, nv: 5 }); }
  if (PE === 'skate' || PE === 'canoalto') { b.kit('corrida', pc, { mat: PE === 'skate' ? 50 : 51, uv: [.25, .5, .25], g: PE === 'skate' ? 0 : .25 }); if (PE === 'canoalto') { perna(pc, 52, -144.5, -127, (q) => 1.5 + .7 * ss(-134, -129, q[1])); const Y4 = [-140.5, -137.4, -134.3, -131.2]; cadarco(Y4, Y4.map((v) => frentePe(v) + 2.1), 2.7, claro); } }
  if (PE === 'bota' || PE === 'luta') { const bt = PE === 'bota'; b.kit(bt ? 'sapato' : 'corrida', pc, { mat: bt ? 53 : 54, uv: bt ? [.5, .25, .25] : [.75, 0, .25], g: bt ? .15 : -.1 }); if (meia || bt) { perna(pc, bt ? 53 : 54, -145, meia ? (bt ? -112 : -106) : -138, (q) => bt ? 1.5 + .5 * ss(-122, -114, q[1]) : .95 + .4 * ss(-114, -108, q[1])); const Y = [], X = []; for (let yy = -141; yy < (meia ? (bt ? -115 : -110) : -138); yy += 3.7) { Y.push(yy); X.push(frentePe(yy) + (bt ? 2.7 : 2)); } cadarco(Y, X, 2.8, bt ? [.09, .08, .07] : claro); } }
  if (FECH && meia && PE !== 'bota' && PE !== 'luta') perna(PE === 'chuteira' ? pc : WHITE, PE === 'chuteira' ? 55 : 19, -146, PE === 'chuteira' ? -84 : PE === 'canoalto' ? -112 : PE === 'skate' ? -128 : -118, (q) => lerp(.05, PE === 'chuteira' ? .9 : .8, ss(-142.5, -137, q[1])));
  if (PE === 'slide') { for (const [s, z] of [['L', -1], ['R', 1]]) { const fb = [[B['foo' + s], 1]], g0 = -157, Z = z * 17.5, rx = (x, a, c, h) => ringX(x, a, c, h, 20, fb, Z + z * (x > 0 ? x * .16 : 0)); b.loft(sub([rx(-15, g0, g0 + 5.2, 6), rx(-10, g0, g0 + 4.6, 8.6), rx(2, g0, g0 + 3.8, 9.2), rx(18, g0, g0 + 4, 11), rx(30, g0, g0 + 4.2, 9.6), rx(37, g0, g0 + 4.6, 5)], 2), mul(pc, .8), { mat: 6 }); } b.kit('corpo', pc, { mat: 56, nopart: 1, sel: (i) => A(i, 1) === 7 && C.p[i * 3] > 0 && C.p[i * 3] < 36, g: 1.5, mv: (q) => { if (q[1] < -138) q[1] = -138 + (q[1] + 138) * 1.1; } }); }
""")
b=b.replace("tt === 'oriental'","tt === 'oriental'")
R("if (o.maos === 'faixa') b.kit('corpo', WHITE,","const mao = hex(o.corMaos || (o.maos === 'faixa' ? '#f4f1ea' : '#17171a')), lmao = lumi(mao); if (o.maos === 'faixa') b.kit('corpo', mao,")
R("cl = o.corBaixo && lumi(bot) > .1 && lumi(bot) < .75 ? bot : hex('#c8432b');\n    b.kit('corpo', BLK,","cl = lmao < .12 ? WHITE : mul(mao, .5);\n    b.kit('corpo', mao,")
R("corM = lumi(bot) > .06 && lumi(bot) < .8 ? bot : hex('#c8432b')","corM = mao")
R("if (MA === 'cortada') { b.kit('corpo', BLK,","if (MA === 'cortada') { b.kit('corpo', mao,")
R("PR = [.045, .045, .05]","PR = mao")
# ==== colares: um fio de verdade cai em volta do pescoço e para em cima do que o lutador estiver vestindo ====
R('const b = new Builder(),','const b = new Builder(), kr = [], kit0 = b.kit.bind(b), _kk = (b.kit = (...a) => { const i0 = b.p.length / 3; kit0(...a); kr.push([i0, b.p.length / 3]); }),')
i=b.index("  if (o.pescoco === 'corrente') {");j=b.index("\n",b.index("mat: 2 }); const F = P2[N / 2];"))
FIM=b[i:j]
b=b[:i]+"  /*COLAR*/"+b[j:]
COLAR="""  if (o.pescoco && o.pescoco !== 'nada') { const tp = o.pescoco, cc = hex(tp === 'contas' ? o.corContas || '#17171a' : o.corPescoco || '#ffcf3a'), [L, N, rr] = { corrente: [124, 72, 1.5], crucifixo: [146, 76, .8], placa: [150, 80, .8], contas: [94, 40, 1.75] }[tp], S = [];
    for (const [k0, k1] of kr) for (let i = k0; i < k1; i++) { const x = b.p[i * 3], yy = b.p[i * 3 + 1], z = b.p[i * 3 + 2], M = b.m[i * 2]; if (yy < 44 || yy > 113 || Math.abs(z) > 25 || (M > 19 && M < 24) || M === 29 || (M === 57 && x < -9 && yy > 80)) continue; S.push([x, yy, z, b.n[i * 3], b.n[i * 3 + 1], b.n[i * 3 + 2]]); }
    const seg = L / N, X = [], ant = [], gd = rr + (['couro', 'polo', 'havaiana'].includes(o.cima) ? 2.6 : .8); for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2, f = (1 + Math.cos(a)) / 2; X.push([6 + Math.cos(a) * 13 + f * 3, 104 - (L - 88) * .5 * f * f, Math.sin(a) * 14]); ant.push([...X[i]]); }
    const fora = (p) => { let W0 = 0, f = 0, a = 0, c = 0, e = 0; for (const v of S) { const dx = p[0] - v[0], dy = p[1] - v[1], dz = p[2] - v[2]; if (dx > 8 || dx < -8 || dy > 8 || dy < -8 || dz > 8 || dz < -8) continue; const w = Math.exp(-(dx * dx + dy * dy + dz * dz) / 7); W0 += w; f += w * (dx * v[3] + dy * v[4] + dz * v[5]); a += w * v[3]; c += w * v[4]; e += w * v[5]; }
      if (W0 < 1e-4) return; const g = gd - f / W0, l = Math.hypot(a, c, e) || 1; if (g > 0) { const k = Math.min(g, 6) / l; p[0] += a * k; p[1] += c * k; p[2] += e * k; } };
    for (let it = 0; it < 90; it++) { for (let i = 0; i < N; i++) { const p = X[i], q = ant[i], fr = i === 0 && (tp === 'crucifixo' || tp === 'placa') ? 3 : 1; for (let k = 0; k < 3; k++) { const v = (p[k] - q[k]) * .86; q[k] = p[k]; p[k] += v; } p[1] -= .09 * fr; }
      for (let r = 0; r < 6; r++) for (let i = 0; i < N; i++) { const p = X[i], q = X[(i + 1) % N], dx = q[0] - p[0], dy = q[1] - p[1], dz = q[2] - p[2], l = Math.hypot(dx, dy, dz) || 1, k = (l - seg) / l * .5; p[0] += dx * k; p[1] += dy * k; p[2] += dz * k; q[0] -= dx * k; q[1] -= dy * k; q[2] -= dz * k; }
      if (it % 2 || it > 80) for (let i = 0; i < N; i++) { fora(X[i]); } for (let i = 1; i < N / 2; i++) { const p = X[i], q = X[N - i], x = (p[0] + q[0]) / 2, yy = (p[1] + q[1]) / 2, z = (p[2] - q[2]) / 2; p[0] = q[0] = x; p[1] = q[1] = yy; p[2] = z; q[2] = -z; } X[0][2] = 0; X[N / 2][0] = -5.5 - gd * .6; X[N / 2][1] = 101; X[N / 2][2] = 0; }
    const solto = tp === 'contas' ? 0 : 1, peso = (p) => { const k = solto * ss(94, 80, p[1]) * ss(0, 8, p[0]); return k > .99 ? [[B.chain, 1]] : [[B.chain, k], [B.che, (1 - k) * .8], [B.nec, (1 - k) * .2]]; }, F = X[0];
    if (tp === 'contas') X.forEach((p, i) => b.blob(0, p, [1.75, 1.7, 1.75], i % 8 === 0 ? [.85, .82, .74] : cc, { mat: 3, nu: 9, nv: 6 })); else { const P3 = []; for (let i = 0; i <= N; i++) { const p = X[i % N], q = X[(i + 1) % N]; P3.push(p); if (i < N) P3.push([0, 1, 2].map((k) => (p[k] + q[k]) / 2)); } b.sweep(P3, P3.map((_, i) => (tp === 'placa' ? [.8, .3] : tp === 'corrente' ? [1.65, .95] : [.72, .42])[i % 2]), tp === 'corrente' ? 7 : 5, peso, cc, { mat: 2, fl: tp === 'corrente' ? .72 : 1 }); }
    const frente = (a, c, l) => { let x = F[0] - gd; for (const v of S) if (Math.abs(v[2]) < l && v[1] < a && v[1] > c && v[0] > x) x = v[0]; return x; }, W = [[B.chain, 1]], caixa = (c, s, cor) => b.box(B.chain, c, s, cor, { mat: 2 });
    if (tp === 'corrente') { const x = frente(F[1], F[1] - 9, 4) + 1.4; b.blob(B.chain, [x, F[1] - 4.4, 0], [.9, 3.5, 3.5], cc, { mat: 2, nu: 18, nv: 10 }); b.blob(B.chain, [x + .55, F[1] - 4.4, 0], [.7, 2.5, 2.5], mul(cc, .5), { mat: 2, nu: 14, nv: 8 }); }
    if (tp === 'crucifixo') { const x = frente(F[1], F[1] - 15, 5) + 1.2; b.blob(B.chain, [x, F[1] - 1, 0], [.7, 1.1, .7], cc, { mat: 2 }); caixa([x, F[1] - 7.6, 0], [.75, 5.8, 1.05], cc); caixa([x, F[1] - 5.6, 0], [.78, 1.05, 3.7], cc); }
    if (tp === 'placa') for (const [dz, dx, dy] of [[-1.3, 0, 0], [1.2, .95, -1.6]]) { const x = frente(F[1], F[1] - 14, 5) + 1 + dx, c = [x, F[1] - 6 + dy, dz], pl = (e, k) => ({ pts: Array.from({ length: 20 }, (_, i) => { const a = (i + .5) / 20 * Math.PI * 2, u = Math.cos(a), v = Math.sin(a); return [c[0] + e, c[1] + Math.sign(v) * Math.pow(Math.abs(v), .55) * 4.6 * k, c[2] + Math.sign(u) * Math.pow(Math.abs(u), .7) * 2.7 * k]; }), w: W }); b.loft([pl(-.35, .94), pl(-.3, 1), pl(.3, 1), pl(.35, .94)], cc, { mat: 2 }); for (const yy of [1.6, .2, -1.2]) b.sweep([[x + .42, c[1] + yy, dz - 1.6], [x + .42, c[1] + yy, dz + (yy < 0 ? .6 : 1.6)]], .16, 4, W, mul(cc, .45), { mat: 0 }); } }
"""
b=b.replace("  /*COLAR*/",COLAR.rstrip('\n'),1)
# bermuda de tactel: lisa, elástico na cintura, cordão e brilho leve
R("BMD = ['bermuda',","BMD = ['tactel', 'bermuda',")
R("  else if (BX === 'bermuda') b.kit(","  else if (BX === 'tactel') b.kit('bermuda', bot, { mat: 63, g: (q) => sob(q) + .3 + 1.5 * ss(-5, -62, q[1]) });\n  else if (BX === 'bermuda') b.kit(")
R("['moletom', 'bermuda', 'basquete', 'cargo'].includes(BX)","['moletom', 'bermuda', 'basquete', 'cargo', 'tactel'].includes(BX)")
open('body5.js','w').write(b)
subprocess.run(['python3','p7.py'],check=True)
