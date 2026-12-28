s=open('base7.js').read()
def R(a,b,n=1):
    global s
    assert a in s,a[:100]; s=s.replace(a,b) if n==0 else s.replace(a,b,n)
i=s.index('function buildBody(o) {');j=s.index('// ---- figuras: estampa');s=s[:i]+open('body5.js').read()+s[j:]
i=s.index('const MOV = ');j=s.index('\n',i);s=s[:i]+open('mov.js').read().rstrip()+s[j:]
# ---- leitura dos movimentos: agora com pernas ----
i=s.index('const MC = {};');j=s.index('const parcial =')
s=s[:i]+r"""const MC = {}; for (const k in MOV) { const [n, z, f, s, w, kk] = MOV[k], b = atob(s), d = new Float32Array(b.length); for (let i = 0; i < b.length; i++) d[i] = ((b.charCodeAt(i) << 24) >> 24) / 127; MC[k] = { n, z, f, d, w, k: kk }; if (k === 'guarda') { const m = new Float32Array(w); for (let i = 0; i < n; i++) for (let j = 0; j < w; j++) m[j] += d[i * w + j] / n; MC[k].m = m; } }
function quadro(k, t, s, loop) { // amostra em t segundos (0 = impacto); s < 0 espelha
  const c = MC[k], w = c.w; let x = t * c.f + c.z; if (loop) x = ((x % c.n) + c.n) % c.n; else x = clamp(x, 0, c.n - 1); const i = x | 0, j = loop ? (i + 1) % c.n : Math.min(i + 1, c.n - 1), u = x - i, v = new Float32Array(w); for (let e = 0; e < w; e++) v[e] = lerp(c.d[i * w + e], c.d[j * w + e], u); return abre(v, s); }
function abre(v, s) { const q = (o) => new T.Quaternion(s < 0 ? -v[o] : v[o], s < 0 ? -v[o + 1] : v[o + 1], v[o + 2], v[o + 3]).normalize(), d = (o) => V(v[o], v[o + 1], s < 0 ? -v[o + 2] : v[o + 2]).normalize(), ax = (o) => s < 0 ? V(-v[o], -v[o + 1], v[o + 2]).normalize() : V(v[o], v[o + 1], v[o + 2]).normalize(), L = { u: d(8), l: d(11), a: ax(14) }, Rr = { u: d(17), l: d(20), a: ax(23) }; const r = { P: q(0), C: q(4), L: s < 0 ? Rr : L, R: s < 0 ? L : Rr, px: v[26] * 157, py: v[27] * 78.5 };
  if (v.length > 28) { r.K = { t: d(28), s: d(31), f: d(34) }; r.S = { t: d(37), s: d(40), f: d(43) }; r.sx = v[46] * 157; r.sz = (s < 0 ? -1 : 1) * v[47] * 157; } return r; }
// pé a partir da canela e da direção dos dedos
const qPe = (sh, f) => { const x = f.clone(), y = sh.clone().multiplyScalar(-1); y.addScaledVector(x, -y.dot(x)).normalize(); const z = x.clone().cross(y); return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, z)); };
const ESP = [[.3, 'jab', 0], [.52, 'cruz', 0], [.76, 'circB', 1], [1.02, 'gancho', 0]]; // sequência do especial
const qualMov = (a) => { if (!a) return null; if (a.special) return null; const f = a.limb === 'fa' || a.limb === 'fl';
  if (a.kind === 'k') { if (a.name === 'RASTEIRA') return null; if (a.name === 'VOADORA') return 'voa'; if (a.name === 'CHUTE GIRATÓRIO') return 'lat'; if (a.name === 'CHUTE ALTO') return f ? 'altoF' : 'altoB'; return a.strong ? (f ? 'circF' : 'circB') : 'baixo'; }
  if (a.name === 'UPPERCUT') return f ? 'upF' : 'upB'; if (a.name === 'SOCO NO CORPO') return f ? 'corpoF' : 'corpoB'; if (a.name === 'COTOVELADA') return 'gancho'; if (a.name === 'SUPERMAN') return f ? 'jab' : 'pesado'; return a.strong ? (f ? 'gancho' : 'pesado') : (f ? 'jab' : 'cruz'); };
"""+s[j:]
# ---- escolha do quadro, inclusive no especial ----
i=s.index("let mv = null, mw = 0, gd = null;");j=s.index("this.gw = lerp(this.gw || 0",i)
s=s[:i]+r"""let mv = null, mw = 0, gd = null, pz = 0, mk0 = f.st === 'attack' ? qualMov(f.atk) : null, mt = 0, ml = null; const atk = f.st === 'attack' ? f.atk : null, chute = atk && atk.kind === 'k';
    if (mk0 && !raw) { const a = atk, tt = f.t, Tt = a.st + a.ac + a.rc, c = MC[mk0], pre = Math.min(c.z / 60, a.st * 1.3 + .06); mt = tt < a.st ? -pre * (1 - tt / a.st) : tt < a.st + .03 ? 0 : (tt - a.st - .03) * (chute ? 1.05 : 1.15); mw = ss(0, Math.min(chute ? .1 : .06, a.st * .5), tt) * (1 - ss(Tt - (chute ? .2 : .16), Tt - .01, tt)) * (1 - sc); ml = a.limb === 'fa' || a.limb === 'fl' ? fs : bs; }
    else if (atk && atk.special && !raw) { let e = ESP[0]; for (const q of ESP) if (f.t > q[0] - .2) e = q; mk0 = e[1]; mt = Math.max(-MC[mk0].z / 60, (f.t - e[0]) * 1.1); ml = e[1] === 'jab' || e[1] === 'gancho' ? fs : bs; mw = ss(e[0] - .24, e[0] - .13, f.t) * (1 - ss(1.2, 1.35, f.t)); }
    if (mk0 && mw > 0) { const c = MC[mk0]; let sg = s; if (c.k) sg = c.k === ml ? 1 : -1; else if (atk.name === 'COTOVELADA' && ml !== fs) sg = -s; mv = quadro(mk0, mt, sg);
      if (atk.name === 'COTOVELADA') { const m = mv[ml], k = ss(-.16, -.03, mt), fo = m.u.clone().multiplyScalar(-1).add(V(0, .34, 0)).normalize(); const u = m.u.clone(); u.y = lerp(u.y, Math.max(u.y, .08), k); m.u.copy(u.normalize()); m.l.lerp(fo, k).normalize(); m.a.lerp(V(0, 0, 0).crossVectors(m.u, m.l).normalize(), k).normalize(); }
      this.mk = mk0; }
    """+s[j:]
R("if (mv) { px = lerp(px, mv.px * .8 + 6, mw * .7); hh = lerp(hh, clamp(157 + mv.py * 1.1, 112, 150), mw * .6); }",
"""const todo = mk0 === 'voa'; if (mv && mv.K) { const o = ml === 'L' ? 'R' : 'L', sp = this.ft ? this.ft[o].p.clone().applyMatrix4(inv) : V(0, 0, 0); if (!todo) { px = lerp(px, sp.x + mv.sx, mw); pz = lerp(0, sp.z + mv.sz, mw * .85); hh = lerp(hh, clamp(159 + mv.py, 118, 150), mw); } else { px = lerp(px, mv.px * .3, mw); hh = lerp(hh, 157 + mv.py * .8, mw); } }
    else if (mv && atk.name !== 'SUPERMAN') { px = lerp(px, mv.px * .8 + 6, mw * .7); hh = lerp(hh, clamp(157 + mv.py * 1.1, 112, 150), mw * .6); }""")
R("pp = V(px, hh, 0);","pp = V(px, hh, pz);")
R("if (mv) { qP.slerp(mv.P, mw * .8); qC.slerp(mv.C, mw); qA.slerp(mv.P.clone().slerp(mv.C, .55), mw); }","if (mv) { const kp = mv.K ? mw : mw * .8; qP.slerp(mv.P, kp); qC.slerp(mv.C, mw); qA.slerp(mv.P.clone().slerp(mv.C, .55), mw); }")
R("if (mv) { const m = mv[sd]; qU.slerp(qDir(m.u, m.a), mw); qL.slerp(qDir(m.l, m.a), mw); }","if (mv) { const m = mv[sd], ka = mw * (mk0 === 'baixo' ? .3 : mv.K ? .8 : 1); qU.slerp(qDir(m.u, m.a), ka); qL.slerp(qDir(m.l, m.a), ka); }")
# ---- pernas ----
R("const kickL = f.st === 'attack' && f.atk && f.atk.kind === 'k' ? (f.atk.limb === 'fl' ? fs : bs) : null;","const kickL = mv && mv.K ? ml : chute ? (f.atk.limb === 'fl' ? fs : bs) : null;")
R("kickL && f.t < f.atk.st + f.atk.ac + f.atk.rc * .42 ? 1 : 0","kickL && (mv && mv.K ? mw > .35 : f.t < f.atk.st + f.atk.ac + f.atk.rc * .42) ? 1 : 0")
R("clamp(q.an.x * .92, -62, 62)","clamp(q.an.x * .92, -70, 62)")
R("const e = ss(0, 1, q.s), to","const e = q.s * q.s * (3 - 2 * q.s), to")
# passo de lutador: vai primeiro o pé do lado pra onde anda, o outro acompanha
R("for (const sd of er.L > er.R ? 'LR' : 'RL') { const q = this.ft[sd]","const vf = spd > 40 && !run ? 1 : spd < -40 && !run ? -1 : 0, dian = fk.L.lead ? 'L' : 'R', tras = dian === 'L' ? 'R' : 'L', ord = vf > 0 ? [dian, tras] : vf < 0 ? [tras, dian] : er.L > er.R ? ['L', 'R'] : ['R', 'L']; for (const sd of ord) { const q = this.ft[sd]")
R("else if (er[sd] > (run ? 20 : sp > 60 ? 13 : 17)","else if (er[sd] > (run ? 20 : vf ? (sd === ord[0] ? 9 : 21) : 17)")
R("fp = 0; an.y = LEN.foot + F0.h; if (F0.h) fp = -F0.h * .9;","fp = 0; an.y = LEN.foot + F0.h; if (F0.h) fp = -F0.h * .9; const base = !q.lead && !sc && f.st !== 'calmo' && f.st !== 'win' ? 1 - ss(0, 6, F0.h) * .5 : 0; if (base) { const em = mv && !mv.K ? mw * ss(-.2, 0, mt) * (ml === sd ? 1 : .2) : 0; fp -= 20 + em * 22; an.y += 5 + em * 6; }")
R("const c = tgtP.p.clone().sub(hip); if (c.length() < 176)","if (mv && mv.K) { fK.copy(hip).addScaledVector(mv.K.t, LEN.th); fA.copy(fK).addScaledVector(mv.K.s, LEN.sh); } const c = tgtP.p.clone().sub(hip); if (c.length() < 176)")
R("if (w > .001) { an.lerp(fA, w); pole.lerp(fK, w);","const kv = mv && mv.K ? (this.kl === sd ? mv.K : todo ? mv.S : null) : null; let wl = w; if (kv) { wl = this.kl === sd ? Math.max(mw, air) : mw; if (!(tgtP && tgtP.w > 0 && this.kl === sd)) { fK.copy(hip).addScaledVector(kv.t, LEN.th); fA.copy(fK).addScaledVector(kv.s, LEN.sh); } } else if (mv && mv.K) wl = 0;\n      if (wl > .001) { an.lerp(fA, wl); pole.lerp(fK, wl);")
R("-18, w); }","-18, wl); }") if "-18, w); }" in s else R("* .5 - 18, w); }","* .5 - 18, wl); }")
R("if (ex > 0 && w < .5)","if (ex > 0 && wl < .5)")
R("multiply(qz(fp));\n","multiply(qz(fp)); if (mv && mv.K) { const e = kv || mv.S; if (kv) qF.slerp(qPe(r.e.clone().sub(r.m).normalize(), e.f), wl); else { const yw2 = Math.atan2(-e.f.z, e.f.x) / D; qF.slerp(qy(yw2).multiply(qz(-6 - 16 * ss(-.2, 0, mt) * mw)), mw); } }\n")
R("(1 - w) * (1 - sc) + (q.lead","(1 - wl) * (1 - sc) + (q.lead");R("tw * .32 * (1 - w)","tw * .32 * (1 - wl)")
# giro começa já com a perna subindo
R("? 360 * ss(0, 1, f.t / f.atk.st) : 0","? 360 * ss(0, 1, f.t / f.atk.st) : 0")
# cotovelo: quem acerta é o cotovelo
R("let w = 0, to = wr, pole = el; if (atL === sd && tgtP && tgtP.w > 0) {","let w = 0, to = wr, pole = el; if (atL === sd && tgtP && tgtP.w > 0 && atk.name === 'COTOVELADA') { const c = tgtP.p.clone().sub(sh).normalize(), u0 = V(0, -1, 0).applyQuaternion(qU), rot = parcial(Q().setFromUnitVectors(u0, c), tgtP.w); qU.premultiply(rot); qL.premultiply(rot); el = V(0, -LEN.ua, 0).applyQuaternion(qU).add(sh); wr = V(0, -LEN.fa, 0).applyQuaternion(qL).add(el); to = wr; pole = el; }\n      else if (atL === sd && tgtP && tgtP.w > 0) {")
# defesa: antebraços fecham na frente do rosto quando o golpe bate na guarda
R("else if (f.st === 'blockstun') { W = [24, 24, 18, 34]; Z = .7; }","else if (f.st === 'blockstun') { W = [30, 28, 24, 44]; Z = .72; o.fa0 = 46; o.fa1 = 128; o.ba0 = 40; o.ba1 = 134; o.t += 8; o.hd += 12; o.sq += 8; o.fab = -6; o.bab = -6; }")
# corpo mais inclinado e queixo escondido na base
R("o.sq += 3.5 + s(2.3, 1) * 3;","o.sq += 8 + s(2.3, 1) * 3; if (f.st !== 'run' && f.parts) { const v2 = this.vx; o.t += clamp(v2 * .018, -4, 5); o.sq += Math.min(6, Math.abs(v2) * .03); }")
exec(open('p7b.py').read()) if __import__('os').path.exists('p7b.py') else None
open('/home/claude/bdb/lutador3d.js','w').write(s)
h=open('base7.html').read()
def H(a,b):
    global h
    assert a in h,a[:80];h=h.replace(a,b,1)
H("fa: [44, 108], ba: [16, 142], fl: [34, -40], bl: [-26, -34], la: 8, lb: 13, y: 0","fa: [52, 68], ba: [34, 132], fl: [36, -42], bl: [-34, -28], la: 8, lb: 15, y: 3")
H("t: 11, hd: 0","t: 15, hd: 4");H("{ t: 12, hd: -2, fa: [48, 98], ba: [18, 136], fl: [34, -36], bl: [-26, -30] }","{ t: 16, hd: 2, fa: [50, 72], ba: [32, 134], fl: [36, -40], bl: [-34, -26] }")
if __import__('os').path.exists('p7h.py'): exec(open('p7h.py').read())
open('/home/claude/bdb/index.html','w').write(h)
