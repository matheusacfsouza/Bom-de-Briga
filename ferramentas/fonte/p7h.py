H("cabelo: [['careca', 'Careca'], ['curto', 'Curto'], ['black', 'Black'], ['moicano', 'Moicano'], ['rabo', 'Rabo'], ['tranca', 'Nagô']]","cabelo: [['careca', 'Careca'], ['raspado', 'Máquina 1'], ['curto', 'Degradê'], ['social', 'Social de lado'], ['topete', 'Topete'], ['pompadour', 'Pompadour'], ['franja', 'Franja curta'], ['tras', 'Pra trás'], ['moicano', 'Moicano'], ['mullet', 'Mullet'], ['cortina', 'Franja no meio'], ['cacheado', 'Cacheado'], ['black', 'Black'], ['tranca', 'Nagô'], ['dread', 'Dread'], ['rabo', 'Coque']]")
H("'#d6b25e', '#b8b8b8', '#c8432b']","'#d6b25e', '#ece0c2', '#b8b8b8', '#c8432b']")
H("rosto: [['nada', 'Nada'], ['barba', 'Barba'], ['bigode', 'Bigode'], ['cavanhaque', 'Cavanhaque']]","rosto: [['nada', 'Sem barba'], ['porfazer', 'Por fazer'], ['curta', 'Barba curta'], ['barba', 'Barba cheia'], ['barbona', 'Lenhador'], ['cavanhaque', 'Cavanhaque'], ['ancora', 'Âncora'], ['contorno', 'Contorno'], ['bigode', 'Bigode'], ['ferradura', 'Ferradura'], ['costeleta', 'Costeletas']]")
H("cima: [['sem', 'Sem camisa'], ['regata', 'Regata'], ['camiseta', 'Camiseta'], ['time', 'Camisa listrada'], ['moletom', 'Moletom']]","cima: [['sem', 'Sem camisa'], ['regata', 'Regata'], ['cavada', 'Regata cavada'], ['basquete', 'Basquete'], ['camiseta', 'Camiseta'], ['oversized', 'Oversized'], ['time', 'Camisa de time'], ['polo', 'Polo'], ['havaiana', 'Florida'], ['longa', 'Manga longa'], ['rash', 'Rash guard'], ['xadrez', 'Xadrez aberta'], ['moletom', 'Moletom'], ['agasalho', 'Agasalho'], ['couro', 'Jaqueta de couro'], ['college', 'College']]")
H("baixo: [['bermuda', 'Bermuda'], ['jeans', 'Calça jeans'], ['shortluta', 'Short de luta'], ['moletom', 'Calça moletom']]","baixo: [['shortluta', 'Short de luta'], ['muaythai', 'Muay thai'], ['valetudo', 'Vale-tudo'], ['bermuda', 'Bermuda'], ['basquete', 'Basquete'], ['jeanscurto', 'Bermuda jeans'], ['jeans', 'Calça jeans'], ['rasgada', 'Jeans rasgado'], ['cargo', 'Cargo'], ['moletom', 'Moletom']]")
H("tattoo: [['nada', 'Nada'], ['braco', 'Um braço'], ['bracos', 'Dois braços'], ['peito', 'Peito e costas'], ['tudo', 'Fechado']]","tattoo: [['nada', 'Nada'], ['braco', 'Leão no braço'], ['oriental', 'Oriental no braço'], ['bracos', 'Dois braços'], ['peito', 'Águia no peito'], ['costas', 'Asas nas costas'], ['perna', 'Oriental na perna'], ['tudo', 'Corpo fechado'], ['maori', 'Maori'], ['oldschool', 'Old school'], ['blackwork', 'Blackwork'], ['cyber', 'Cybersigilism'], ['aquarela', 'Aquarela'], ['vermelha', 'Tinta vermelha']]")
H("maos: [['nada', 'Nada'], ['faixa', 'Faixa'], ['luva', 'Luva sem dedo']]","maos: [['nada', 'Nada'], ['faixa', 'Faixa'], ['luva', 'Luva de MMA'], ['cortada', 'Luva cortada'], ['munhequeira', 'Munhequeira'], ['relogio', 'Relógio digital'], ['ouro', 'Relógio de ouro'], ['ouro2', 'Pulseira de ouro'], ['micanga', 'Miçangas']]")
H("pes: [['descalco', 'Descalço'], ['chinelo', 'Chinelo'], ['tenis', 'Tênis']]","pes: [['descalco', 'Descalço'], ['chinelo', 'Chinelo'], ['slide', 'Slide'], ['tenis', 'Corrida'], ['skate', 'Skate'], ['canoalto', 'Cano alto'], ['chuteira', 'Chuteira'], ['bota', 'Bota'], ['luta', 'Bota de luta']]")
H("noColor: ['nada'] },\n","noColor: ['nada'] },\n") if "noColor: ['nada'] },\n" in h else None
H("if (cat.opt === 'tattoo') to.cima = 'sem'; const b = card(my.outfit[cat.opt] === v, t, to, cat.opt === 'cabeca' ? 'cabelo' : cat.opt)","if (cat.opt === 'tattoo') to.cima = 'sem'; if (cat.opt === 'tattoo' && v === 'perna') to.baixo = 'shortluta'; const b = card(my.outfit[cat.opt] === v, t, to, cat.opt === 'cabeca' ? 'cabelo' : cat.opt === 'tattoo' && (v === 'costas' || v === 'perna') ? v : cat.opt)")
H("(v === 'costas' || v === 'perna') ? v : cat.opt)","(v === 'costas' || v === 'perna') ? v : cat.opt === 'tattoo' && ['maori', 'oldschool', 'blackwork', 'aquarela', 'vermelha'].includes(v) ? 'tatb' : cat.opt === 'maos' && ['munhequeira', 'relogio', 'ouro', 'ouro2', 'micanga'].includes(v) ? 'pulso' : cat.opt)");H("if (cat.opt === 'tattoo') to.cima = 'sem';","if (cat.opt === 'tattoo') to.cima = 'sem'; if (cat.opt === 'maos') to.cima = 'regata';")
# uppercut e cotovelada entram na curta distância: o braço sobe dobrado em vez de esticar
H("  if (d < MIND) { const push = (MIND - d) / 2;","  let mn = MIND; for (const f of [P, E]) if (f.st === 'attack' && f.atk && (f.atk.name === 'UPPERCUT' || f.atk.name === 'COTOVELADA')) { const a = f.atk, k = f.t < a.st ? f.t / a.st : f.t < a.st + a.ac ? 1 : Math.max(0, 1 - (f.t - a.st - a.ac) / a.rc); mn = Math.min(mn, MIND - 38 * k); }\n  if (d < mn) { const push = (mn - d) / 2;")
H("(a.name === 'COTOVELADA' ? 150 : a.kind","(a.name === 'COTOVELADA' ? 138 : a.name === 'UPPERCUT' ? 136 : a.kind")
H("upA: { t: -14, hd: -8, fa: [86, 70]","upA: { t: -8, hd: -10, fa: [78, 84]")
# defesa: quem está parado levanta os braços pra onde o golpe vem (cabeça ou corpo); perna não tem defesa
H("  const o = foe(f);\n  f.t += dt;","""  const o = foe(f);
  { const a = o.st === 'attack' && o.atk; let p = null, l = 'E';
    if (a && blocking(f) && Math.abs(o.x - f.x) < (a.reach || 265) + 70) { const vivo = a.special ? o.hitDone < a.hits.length : o.t < a.st + a.ac, h = a.special ? a.hits[Math.min(o.hitDone, a.hits.length - 1)] : a; if (vivo && (h.part === 'cabeca' || h.part === 'tronco')) { p = h.part; l = a.side ? (a.side === 'L' ? 'D' : 'E') : f.parts.bracoE > 0 ? 'E' : 'D'; } }
    if (f.st === 'hit' && f.t > .09 && f.hitPart !== 'pernas') { p = f.hitPart; l = f.hitOpp || 'E'; }
    if (p) f.cobre = { p, l, t: .32 }; else if (f.cobre && ((f.cobre.t -= dt) <= 0 || !(f.st === 'idle' || f.st === 'blockstun' || f.st === 'hit'))) f.cobre = null; }
  f.t += dt;""")

# adversários: nomes escolhidos pelo dono do jogo; saem embaralhados e só repetem depois que todos apareceram
H("const RIVALS = ['Marreta', 'Tubarão', 'Bigode', 'Trovão', 'Cascudo', 'Dentinho', 'Furacão', 'Tijolo'];","const RIVALS = ['Décio Braço', 'Décio Sarrafo', 'Décio Cacete', 'Armando Briga', 'Armando Barraco', 'Armando Treta', 'Simão Pesada', 'Valter Volta', 'Valter Briga', 'Tomás Porrada', 'Tomás Nacara', 'Tomás Cuidado', 'Kaká Cetada', 'Nô Caute', 'Jacinto Dores', 'Jacinto Medo', 'Jacinto Cansaço', 'Caio Duro', 'Caio Sozinho', 'Caio Nalona', 'Levi Tapa', 'Jair Embora', 'Jair Apanhando', 'Jair Rezando', 'Ben Feito', 'Ben Marrento', 'Ben Gala', 'Valdemar Apior', 'Eli Minado', 'Thor Cido', 'Thor Mento', 'Thor Tura', 'Thor Cicolo', 'Mauro Caráter', 'Mauro Humor', 'Rui Nacerta', 'Edi Fícil', 'Edi Namite', 'Leo Pardo', 'Omar Telo', 'Omar Reta', 'Omar Rento', 'Omar Ginal', 'Beto Neira', 'Zé Ruela', 'Hélio Cóptero', 'Vito Rioso', 'Caco Devidro', 'Kiko Ragem', 'Takakara Nomuro', 'Tomamuro Nakara', 'Fujiro Nakombi', 'Kaiu Dikara', 'Kebro Akara', 'Tomô Nakuka', 'Chutaro Akanela', 'Lee Ma Mei']; let fila = [];")
H("const n = pick(RIVALS.filter((r) => !nextE || r !== nextE.name));","if (!fila.length) { fila = RIVALS.filter((r) => !nextE || r !== nextE.name); for (let i = fila.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [fila[i], fila[j]] = [fila[j], fila[i]]; } } const n = fila.pop();")
H("'TOQUE NA FAIXA VERDE', x, y - 17)","'TOQUE NA FAIXA VERDE', x, y - 17, bw - 44)")


# ==== cores do dono do jogo: as mesmas 13 pra todas as roupas ====
H("['oversized', 'Oversized']","['listrah', 'Listrada horizontal'], ['listrav', 'Listrada vertical'], ['oversized', 'Oversized']")
H("['cavada', 'Regata cavada']","['regatah', 'Regata listrada horizontal'], ['regatav', 'Regata listrada vertical'], ['cavada', 'Regata cavada']")
H("const OPT = {","""const CORES = [['#d3202a', 'Vermelho'], ['#1f5fe0', 'Azul'], ['#f4f1ea', 'Branco'], ['#17171a', 'Preto'], ['#ffc91f', 'Amarelo'], ['#2f9e3f', 'Verde'], ['#f26fae', 'Rosa'], ['#7434b8', 'Roxo'], ['#97cdf2', 'Azul bebê'], ['#12492b', 'Verde escuro'], ['#15275a', 'Azul escuro'], ['#6e1023', 'Grená'], ['#f57a16', 'Laranja']], PALETA = CORES.map((c) => c[0]), nomeCor = (h) => (CORES.find((c) => c[0] === h) || [0, ''])[1];
// roupa salva com uma cor antiga passa pra mais parecida da paleta nova
function corNova(h) { if (PALETA.includes(h)) return h; const n = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16)), a = n(h); if (Math.max(...a) - Math.min(...a) < 24 && Math.max(...a) < 200) return '#17171a'; let m = PALETA[0], d = 1e9; for (const c of PALETA) { const b = n(c), e = (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2; if (e < d) { d = e; m = c; } } return m; }
const LISTRA = ['listrah', 'listrav', 'regatah', 'regatav'], SEMCOR = ['ouro', 'ouro2'];
const OPT = {""")
import re
for k in ('corCabeca','corCima','corBaixo','corPes'):
    h,n=re.subn(r"  "+k+r": \[[^\]]*\],", "  "+k+": PALETA,"+(" corCima2: PALETA, corMaos: PALETA," if k=='corCima' else ''), h, count=1); assert n==1,k
H("['corCima', 'Cor', 'color'],","['corCima', 'Cor', 'color'], ['corCima2', 'Cor secundária', 'color'], ['corMaos', 'Cor', 'color'],")
H("  return o;\n}\nconst DEF_OUTFIT","  while (o.corCima2 === o.corCima) o.corCima2 = pick(PALETA);\n  return o;\n}\nconst DEF_OUTFIT")
i=h.index("const DEF_OUTFIT = {");j=h.index("\n",i);L=h[i:j]
for a,c in (("'#c8432b', cima","'#d3202a', cima"),("corCima: '#f3ead7'","corCima: '#f4f1ea', corCima2: '#d3202a'"),("corBaixo: '#2c4a7a'","corBaixo: '#15275a'"),("corPes: '#2f6bd1'","corPes: '#1f5fe0'"),("maos: 'faixa'","maos: 'faixa', corMaos: '#f4f1ea'")):
    assert a in L,a; L=L.replace(a,c)
h=h[:i]+L+h[j:]
H("outfit: { ...DEF_OUTFIT, ...s.outfit } }; }","outfit: { ...DEF_OUTFIT, ...s.outfit } }; const o = my.outfit; if (!s.outfit.corMaos && o.maos !== 'faixa') o.corMaos = '#17171a'; for (const k of ['corCabeca', 'corCima', 'corCima2', 'corBaixo', 'corPes', 'corMaos']) o[k] = corNova(o[k]); if (!s.outfit.corCima2 && o.corCima2 === o.corCima) o.corCima2 = '#f4f1ea'; }")
H("{ id: 'maos', name: 'Mãos', opt: 'maos' }","{ id: 'maos', name: 'Mãos', opt: 'maos', color: 'corMaos', colorName: 'Cor', noColor: ['nada', ...SEMCOR] }")
H("b.setAttribute('aria-label', title + ' ' + c);","b.setAttribute('aria-label', title + ' ' + (nomeCor(c) || c));")
H("cols.appendChild(el('span', 'vnote', title));","cols.appendChild(el('span', 'vnote', title + (nomeCor(my.outfit[key]) ? ' (' + nomeCor(my.outfit[key]).toLowerCase() + ')' : '')));")
H("!(cat.noColor || []).includes(vPicked)) cores(","!(cat.noColor || []).includes(vPicked)) if (cat.opt === 'cima' && LISTRA.includes(vPicked)) { cores('corCima', 'Cor principal'); cores('corCima2', 'Cor secundária'); } else cores(")
H("sleeveHalf = o.cima === 'camiseta'","sleeveHalf = o.cima === 'camiseta' || o.cima === 'listrah' || o.cima === 'listrav'")

# dano só quando o golpe encosta de verdade no corpo que está na tela
H("function resolveHit(att, def, h, special) {","""// o punho, cotovelo ou pé encostou? null = ainda não
function encosta(f, o, h, kind) {
  const d = Math.abs(f.x - o.x); if (d > (f.atk.reach || 265) + 60) return null;
  const g = G3.on && G3.folga ? G3.folga(f, o, h.part, kind, h.side || 'L', h.name) : null; if (!g) return d <= (f.atk.reach || 265) ? {} : null;
  return g.f <= 3 ? g.p : null;
}
function resolveHit(att, def, h, special, cp) {""")
H("  const d = Math.abs(att.x - def.x);\n  const reach = special ? SPECIAL.reach : att.atk.reach;\n  if (d > reach) return;\n","")
H("const sx = (att.x + def.x) / 2 + att.face * 20, sy = h.part","const sx = cp && cp.y ? cp.x : (att.x + def.x) / 2 + att.face * 20, sy = cp && cp.y ? -cp.y : h.part")
H("while (f.hitDone < a.hits.length && f.t >= a.hits[f.hitDone].t) { resolveHit(f, o, a.hits[f.hitDone], true); f.hitDone++; if (f.st !== 'attack') break; }","while (f.hitDone < a.hits.length && f.t >= a.hits[f.hitDone].t) { const h = a.hits[f.hitDone], c = encosta(f, o, h, h.p === 'kickA' ? 'k' : 'p'); if (!c && f.t < h.t + .09) break; f.hitDone++; if (c) resolveHit(f, o, h, true, c); if (f.st !== 'attack') break; }")
H("        if (!f.hitDone) { f.hitDone = 1; f.x += f.face * 3; f.glow = 0; resolveHit(f, o, a, false); }\n","")
H("      const pw = a.strong ? .3 : .12;\n","""      const pw = a.strong ? .3 : .12;
      if (f.t >= a.st && !f.hitDone) {
        if (!a.foi) { a.foi = 1; f.x += f.face * 3; f.glow = 0; if (o.st === 'dodge' && o.t < .24 && Math.abs(f.x - o.x) <= a.reach) { f.hitDone = 1; resolveHit(f, o, a, false); } }
        if (!f.hitDone) { const c = encosta(f, o, a, a.kind); if (c) { f.hitDone = 1; resolveHit(f, o, a, false, c); } else if (f.t > a.st + a.ac + .06) f.hitDone = 1; }
        if (f.st !== 'attack') break;
      }
""")
H("a.name === 'COTOVELADA' ? 138 :","a.name === 'COTOVELADA' ? 124 :")
H("mn = Math.min(mn, MIND - 38 * k); }","mn = Math.min(mn, MIND - (a.name === 'COTOVELADA' ? 50 : 38) * k); }")
H("(a.strong ? 330 : 420) * dt)","(a.name === 'COTOVELADA' ? 520 : a.name === 'UPPERCUT' ? 420 : a.strong ? 330 : 420) * dt)")
H("f.t > a.st + a.ac + .06) f.hitDone = 1;","f.t > a.st + a.ac + (a.name === 'RASTEIRA' ? .2 : .06)) f.hitDone = 1;")
H("return g.f <= 3 ? g.p : null;","return g.f <= (f.atk.special ? 10 : 3) ? g.p : null;")
H("strong: true, dir: Math.random() < .6 ? pick(['F', 'B', 'U', 'D']) : 0 }","strong: true, dir: Math.random() < .6 ? pick(k === 'p' && Math.abs(f.x - foe(f).x) > 215 ? ['F', 'D'] : ['F', 'B', 'U', 'D']) : 0 }")
H("(f.atk.special ? 10 : 3) ? g.p","(f.atk.special ? 10 : f.atk.lunge ? 9 : 5) ? g.p")
H("(a.name === 'RASTEIRA' ? .2 : .06)","(a.name === 'RASTEIRA' ? .2 : a.lunge ? .1 : .06)")
H("['bermuda', 'Bermuda'], ","['tactel', 'Bermuda de tactel'], ['bermuda', 'Bermuda'], ")
H("['corrente', 'Corrente']]","['corrente', 'Corrente grossa'], ['crucifixo', 'Corrente com crucifixo'], ['placa', 'Placa militar'], ['contas', 'Colar de contas']]")
H("corPescoco: ['#ffcf3a', '#cfd6de', '#c98a5a'],","corPescoco: ['#ffcf3a', '#cfd6de', '#c98a5a'], corContas: PALETA,")
H("['corPescoco', 'Cor', 'color']","['corPescoco', 'Cor', 'color'], ['corContas', 'Cor', 'color']")
H("cores('corCima2', 'Cor secundária'); } else cores(cat.color,","cores('corCima2', 'Cor secundária'); } else cores(cat.opt === 'pescoco' && vPicked === 'contas' ? 'corContas' : cat.color,")
H("corPescoco: '#ffcf3a', tattoo","corPescoco: '#ffcf3a', corContas: '#17171a', tattoo")

# ==== avisos: tarja em cima do relógio (nocaute, knockdown, levantar) e embaixo no centro (membro quebrado) ====
H("function pop(x, y, txt, col, dur, size, replace) {","""// lug: 'topo' = tarja por cima do relógio; 'base' = tarja centralizada embaixo
function aviso(lug, txt, col, dur) { for (let i = pops.length - 1; i >= 0; i--) if (pops[i].lug === lug && lug === 'topo') pops.splice(i, 1); pops.push({ x: W / 2, y: 0, txt, col, t: dur, d: dur, size: 30, lug }); }
function drawAviso(p, n) {
  const age = p.d - p.t, a = Math.min(1, p.t / .25), e = 1 - Math.pow(1 - clamp(age / .2, 0, 1), 3), t = p.txt.replace(/!$/, ''), topo = p.lug === 'topo', h = topo ? 41 : 34, mx = topo ? W * .5 : W * .34; let sz = topo ? 31 : 22; ctx.save(); ctx.globalAlpha = a; ctx.font = sz + 'px ' + FB; let w = ctx.measureText(t).width; if (w > mx) { sz *= mx / w; w = mx; } const bw = (w + (topo ? 56 : 40)) * e, y = topo ? 7 : H - 12 - h - n * (h + 5), c = PCOL[p.col] || '#e5252a';
  ctx.fillStyle = topo ? c : 'rgba(12,14,17,.92)'; ctx.fillRect(W / 2 - bw / 2, y, bw, h); if (topo) { ctx.fillStyle = 'rgba(12,14,17,.95)'; ctx.fillRect(W / 2 - bw / 2 + 5 * e, y, bw - 10 * e, h - 4); } else { ctx.fillStyle = c; ctx.fillRect(W / 2 - bw / 2, y, 5, h); }
  ctx.beginPath(); ctx.rect(W / 2 - bw / 2, y, bw, h); ctx.clip(); ctx.font = sz + 'px ' + FB; ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.fillText(t, W / 2 + (topo ? 0 : 2), y + (topo ? h - 4 : h) / 2 + sz * .37); ctx.restore(); }
function pop(x, y, txt, col, dur, size, replace) {""")
H("  for (const p of pops) {\n    if (p.rep && / GOLPES!$/","  let nb = 0; for (const p of pops) {\n    if (p.lug) { drawAviso(p, p.lug === 'base' ? nb++ : 0); continue; }\n    if (p.rep && / GOLPES!$/")
H("pop(W / 2, H * .5, BROKE[part], '#ff5a3a', 2, 40);","aviso('base', BROKE[part], '#ff5a3a', 2.2);")
H(" pop(popAt(def), H * .62, 'PERNAS BAMBAS!', '#ff8a6a', 1.4, 28);","")
H("pop(W / 2, H * .36, 'FIM DE PAPO!', '#ff6a3a', 2.4, 72);","aviso('topo', 'FIM DE PAPO!', '#ff6a3a', 2.4);")
H("pop(W / 2, H * .36, 'KNOCKDOWN!', '#ff6a3a', 1.6, 64);","aviso('topo', 'KNOCKDOWN!', '#ff6a3a', 1.8);")
H("pop(W / 2, H * .36, def.parts.tronco <= 0 ? 'SEM AR!' : 'NOCAUTE!', '#ff6a3a', 1.6, 64);","aviso('topo', def.parts.tronco <= 0 ? 'SEM AR!' : 'NOCAUTE!', '#ff6a3a', 2);")
H("pop(W / 2, H * .36, 'LEVANTOU!', '#3fd16a', 1.3, 56);","aviso('topo', 'LEVANTOU!', '#3fd16a', 1.4);")
H("pop(W / 2, H * .3, 'ERROU!', '#ff6a3a', .7, 34, true);","aviso('topo', 'ERROU!', '#ff6a3a', .8);")
# o tremor da queda ficava preso enquanto a barra de levantar estava na tela
H("  if (GU) { let g2 = dt;","  if (GU) { shake = GU.wait > 0 ? Math.max(0, shake - dt * 40) : 0; let g2 = dt;")
# ==== provocar: botão vermelho reto, como os dos menus ====
H("#bTa{--rc:#ffffff80;width:60px;height:60px;left:calc(16px + env(safe-area-inset-left));bottom:calc(46vh + 10px)}#bTa .ic{width:25px;height:25px}#bTa .lb{font-size:12px}","#bTa{width:122px;height:40px;left:calc(14px + env(safe-area-inset-left));bottom:calc(46vh + 14px);border-radius:0;flex-direction:row;gap:8px;background:#d9202a;box-shadow:inset 0 -4px 0 #8f1014}#bTa .ic{width:19px;height:19px}#bTa .lb{font-size:18px;margin:0;text-transform:uppercase;letter-spacing:.2px}#bTa:active{background:#ff4a45;transform:scale(.97)}#bTa.locked{background:#3a1518;box-shadow:inset 0 -4px 0 #24090b;color:#ffffff66}")
H("#bTa{left:calc(72px + env(safe-area-inset-left));width:54px;height:54px;bottom:calc(46vh + 4px)}","#bTa{width:108px;height:34px;bottom:calc(46vh + 3px)}#bTa .lb{font-size:16px}")
# ==== contra-ataque: acertar enquanto o golpe do outro ainda está saindo ====
H("  hurtPart(def, h.part, h.dmg);\n","""  const da = def.st === 'attack' && def.atk, contra = !!da && (da.special ? def.t < da.hits[da.hits.length - 1].t : def.t < da.st + da.ac && !(def.hitDone && da.pegou));
  if (contra) { h = { ...h, dmg: Math.round(h.dmg * 1.4 * 10) / 10, hs: h.hs * 1.3, kb: h.kb * 1.15 }; att.stats.contras = (att.stats.contras || 0) + 1; att.sp = Math.min(100, att.sp + 6); }
  if (att.atk) att.atk.pegou = 1;
  hurtPart(def, h.part, h.dmg);
""")
H("  if (big) { stars(sx, sy); zoomKick = .09; }","  if (contra) { pop(popAt(att), H * .36, 'CONTRA-ATAQUE!', '#ffcf3a', 1.1, 32); hitstop = Math.max(hitstop, .14); slowmo = Math.max(slowmo, .16); zoomKick = .09; spark(sx, sy, '#ff9a3a', 1.9); snd('parry', sx, { vol: .5, rev: .3 }); }\n  if (big) { stars(sx, sy); zoomKick = .09; }")
H("row(PT, 'Provocar', 'enche o especial')","row(PT, 'Provocar', 'enche o especial') + row(PT, 'Contra-ataque', 'no golpe dele: +40%')")

# ==== forma física ====
H("  cabelo: [['careca'","  forma: [['magrelo', 'Magrelo'], ['medio', 'Peso Médio'], ['pancetta', 'Pancetta'], ['maromba', 'Maromba']],\n  cabelo: [['careca'")
H("const ROWS = [\n  ['pele', 'Pele', 'color'],","const ROWS = [\n  ['forma', 'Forma física', 'opt'], ['pele', 'Pele', 'color'],")
H("const DEF_OUTFIT = { pele:","const DEF_OUTFIT = { forma: 'medio', pele:")
H("if (cat.special) { const pb","if (cat.special) { for (const [v, t] of OPT.forma) { const b = card(my.outfit.forma === v, t, { ...my.outfit, forma: v, cima: 'sem', pescoco: 'nada' }, 'forma'); b.onclick = () => { my.outfit.forma = v; vPicked = null; saveMe(); buildVest(); }; grid.appendChild(b); } const pb")

# ==== 10 cenários: carrega só o necessário na abertura e o resto em segundo plano ====
H("const BGS = ['fundo.jpg', 'fundo_bar.jpg', 'fundo_laje.jpg', 'fundo_quadra.jpg'].map((src) => { const im = new Image(); im.ok = false; im.onload = () => { im.ok = true; }; im.src = src + '?v=' + APP_VER; return im; });","""const BGS = ['fundo.jpg', 'fundo_bar.jpg', 'fundo_laje.jpg', 'fundo_quadra.jpg', 'fundo_praia.webp', 'fundo_feira.webp', 'fundo_metro.webp', 'fundo_academia.webp', 'fundo_posto.webp', 'fundo_ferro.webp'].map((src) => { const im = new Image(); im.ok = false; im.arq = src + '?v=' + APP_VER; return im; });
function carregaBG(i) { const im = BGS[i]; if (!im || im.p) return im && im.p; return im.p = new Promise((fim) => { const ok = im.onload; im.onload = () => { im.ok = true; if (ok) ok(); if (stage === i && mode === 'fight' && introT > 0) { BGIMG = im; if (G3.on) G3.scene(i); SOM.amb(AMB[i]); } fim(); }; im.onerror = () => { im.p = null; fim(); }; im.src = im.arq; }); }
async function carregaResto() { for (let i = 0; i < BGS.length; i++) await carregaBG(i); }""")
H("if (!bgOk) { BGIMG = BGS[0]; bgOk = true; } };","if (!bgOk) { BGIMG = BGS[0]; bgOk = true; } }; setTimeout(() => carregaBG(0), 0);")
H("function pickBG() {","function pickBG() { if (stage >= 0) carregaBG(stage);")
H("const STG = ['Rua', 'Bar', 'Laje', 'Quadra'], AMB = ['amb_rua', 'amb_bar', 'amb_laje', 'amb_quadra'];","const STG = ['Rua', 'Bar', 'Laje', 'Quadra', 'Praia', 'Feira', 'Metrô', 'Academia', 'Posto', 'Ferro-velho'], AMB = ['rua', 'bar', 'laje', 'quadra', 'praia', 'feira', 'metro', 'academia', 'posto', 'ferro'].map((n) => 'amb_' + n);")
H("const wet = BGS.indexOf(BGIMG) !== 1;","const wet = [0, 2, 3].includes(BGS.indexOf(BGIMG));")
H("b.style.backgroundImage = 'url(' + BGS[i - 1].src + ')';","b.style.backgroundImage = 'url(mini_' + (i - 1) + '.webp?v=' + APP_VER + ')';")
H("stage = i - 1; saveCfg();","stage = i - 1; if (stage >= 0) carregaBG(stage).then(() => { if (mode === 'prep' && stage === i - 1 && G3.on && BGS[stage].ok) G3.scene(stage); }); saveCfg();")
H("'url(' + BGS[Math.max(0, stage)].src + ')'","'url(' + (stage > 0 && !BGS[stage].ok ? 'mini_' + stage + '.webp?v=' + APP_VER : BGS[Math.max(0, stage)].arq) + ')'")
H("mode = 'boot'; show(null);","mode = 'boot'; setTimeout(carregaResto, 2500); show(null);")
H(".loc{display:grid;grid-template-columns:repeat(5,1fr);gap:6px}",".loc{display:grid;grid-template-columns:repeat(6,1fr);gap:5px}")
H("height:min(19vh,76px);background:#1a1e25 center 55%/cover;text-align:left;padding:0 8px 6px;display:flex;align-items:flex-end;font-size:17px;","height:min(9.4vh,42px);background:#1a1e25 center 55%/cover;text-align:left;padding:0 6px 4px;display:flex;align-items:flex-end;font-size:14px;line-height:1;white-space:nowrap;")
H(".loc button{height:44px}",".loc button{height:30px;font-size:12.5px}")

# ==== socos: aproximação mais firme e tolerância justa quando o golpe passa raspando ====
H("a.kind === 'k' ? 200 : 180)","a.kind === 'k' ? 196 : 172)")
H("(a.name === 'COTOVELADA' ? 520 : a.name === 'UPPERCUT' ? 420 : a.strong ? 330 : 420) * dt)","(a.name === 'COTOVELADA' ? 680 : a.name === 'UPPERCUT' ? 560 : a.strong ? 480 : 560) * dt)")
H("return g.f <= (f.atk.special ? 10 : f.atk.lunge ? 9 : 5) ? g.p : null;","f.atk.perto = !f.atk.perto || g.f < f.atk.perto.f ? g : f.atk.perto; return g.f <= (f.atk.special ? 12 : 9) ? g.p : null;")
H("else if (f.t > a.st + a.ac + (a.name === 'RASTEIRA' ? .2 : a.lunge ? .1 : .06)) f.hitDone = 1; }","else if (f.t > a.st + a.ac + (a.name === 'RASTEIRA' ? .2 : .1)) { f.hitDone = 1; if (a.perto && a.perto.f <= 18) resolveHit(f, o, a, false, a.perto.p); } }")
H("if (d > (f.atk.reach || 265) + 60) return null;","if (d > (f.atk.reach || 265) + 140) return null;")

# ==== tempos dos golpes redesenhados ====
H("name: 'SUPERMAN', st: .28, ac: .1, rc: .35","name: 'SUPERMAN', st: .34, ac: .1, rc: .38")
H("name: 'COTOVELADA', st: .14, ac: .07, rc: .22","name: 'COTOVELADA', st: .2, ac: .08, rc: .28")
H("name: 'UPPERCUT', st: .2, ac: .09, rc: .32","name: 'UPPERCUT', st: .24, ac: .09, rc: .34")
H("name: 'SOCO NO CORPO', st: .18, ac: .08, rc: .28","name: 'SOCO NO CORPO', st: .22, ac: .08, rc: .3")
H("name: 'CHUTE ALTO', st: .3, ac: .09, rc: .36","name: 'CHUTE ALTO', st: .32, ac: .09, rc: .42")
H("name: 'RASTEIRA', st: .2, ac: .1, rc: .4","name: 'RASTEIRA', st: .28, ac: .1, rc: .44")
# as duas pernas quebradas: a cada 3 chutes que encostam, vai pro chão
H("function resolveHit(att, def, h, special, cp) {","""function resolveHit(att, def, h, special, cp) {
  const chute = special ? h.p === 'kickA' : h.kind === 'k', antes = def.st; golpeia(att, def, h, special, cp);
  if (def.parts.pernaE > 0 || def.parts.pernaD > 0) def.chutes = 0;
  else if (chute && (def.st === 'hit' || def.st === 'blockstun' || def.st === 'stun') && antes !== 'dodge') { def.chutes = (def.chutes || 0) + 1; if (def.chutes >= 3) { def.chutes = 0; knock(def, att, true); } }
}
function golpeia(att, def, h, special, cp) {""")

H("a.name === 'COTOVELADA' ? 124 :","a.name === 'COTOVELADA' ? 142 :")
H("(a.name === 'COTOVELADA' ? 50 : 38) * k","(a.name === 'COTOVELADA' ? 32 : 38) * k")
