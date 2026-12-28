# Bom de Briga — protótipo 1

Luta de rua 2D, visão de lado, contra a IA. Feito pra celular deitado.

## Controles
**Joystick (canto inferior esquerdo da tela; o PROVOCAR fica logo acima)**
- Empurrar pro lado: andar. Segurar empurrado: correr (gasta fôlego).
- Dois toques rápidos na direção do oponente: avanço. Dois toques pra trás: esquiva (invulnerável por um instante).
- Soltar e ficar parado: **defende** sozinho. Parar bem na hora do golpe: **parry** (o outro fica tonto).

**Botões (direita)**
- SOCO ESQ / SOCO DIR e CHUTE ESQ / CHUTE DIR.
- Toque rápido: golpe rápido. **Segure o botão**: golpe forte (o botão acende e o golpe sai sozinho).
- **Golpe forte + direção do joystick** (sem direção continua o golpe forte normal):

  | Direção | Soco | Chute |
  |---|---|---|
  | Frente (pro oponente) | Superman (pula pra frente, cabeça) | Voadora (pula pra frente, tronco) |
  | Costas | Cotovelada (curta e rápida, cabeça) | Chute giratório (gira, tronco) |
  | Cima | Uppercut (cabeça) | Chute alto (cabeça) |
  | Baixo | Soco no corpo (tronco, tira fôlego) | Rasteira (pernas, não dá pra defender) |

- ESPECIAL: o próprio botão vai enchendo; quando completa, pulsa.
- PROVOCAR: o lutador solta uma frase ("Vem pra cima!", "Tu não falou que tu era o bonzão?"...), enche um pouco o especial, mas fica aberto pra levar golpe por um instante.

## Regras
- **Fôlego:** golpes, avanço e esquiva gastam (correr não). Volta sozinho quando você para de atacar. Tronco machucado diminui o fôlego máximo.
- **Defesa:** ficar parado defende cabeça e tronco, mas não as pernas (chute baixo sempre entra, a não ser com esquiva). Os braços sobem sozinhos pra cobrir a cabeça ou descem pra cobrir o corpo, conforme o golpe que vem. Golpe defendido gasta o fôlego de quem defende. Se zerar, a guarda quebra e o lutador fica tonto.
- **Vida por partes:** cabeça, tronco, braço esq, braço dir, perna esq e perna dir, mostradas no bonequinho colorido embaixo do fôlego.
  - Braço ou perna zerados: o botão daquele golpe trava.
  - De frente um pro outro: golpe com o lado esquerdo acerta o lado direito do oponente (e vice-versa). Chute baixo machuca a perna desse lado; soco defendido machuca o braço desse lado. Com esse braço zerado, o soco passa pela defesa.
  - No bonequinho, membro inutilizado fica preto com um X vermelho.
  - Soco (rápido ou forte) → cabeça. Chute rápido → pernas. Chute forte → tronco.
  - Cabeça ou tronco zerados: nocaute. Pernas zeradas: fica lento e não corre, avança nem esquiva.
  - Tronco machucado diminui o fôlego máximo.
- **Destro ou canhoto** (no vestiário): golpes do lado forte dão 10% a mais de dano.
- Luta de 99 segundos. Se o tempo acabar, ganha quem tiver mais vida somando as partes.

## Nocaute e levantar
- Cabeça ou tronco zerados derrubam o lutador.
- Knockdown: golpe forte que não foi defendido tem 10% de chance de derrubar, +10% para cada perna quebrada de quem apanha (vale pros dois lados). No knockdown o lutador levanta sozinho depois de 2 segundos, sem barra.
- Quando um membro zera aparece na tela "BRAÇO/PERNA ESQUERDO(A)/DIREITO(A) QUEBRADO(A)!".
- Aparece uma barra com uma faixa verde: toque LEVANTA! quando a marca passar na faixa.
- São 3 tentativas e 10 segundos. Levantando, recupera 30% do que perdeu (membro quebrado continua quebrado).
- Cada vez que cai de novo, a faixa fica menor e a marca mais rápida.

## Visual
- Membro inutilizado aparece quebrado (braço pendurado, rachadura) e fica preto com X no bonequinho.
- Hematomas, olho inchado e corte aparecem conforme apanha. Câmera que aproxima nos golpes fortes e no nocaute, partículas, 4 cenários sorteados, entrada dos lutadores e tela de vitória.

## No PC
A/D anda, W/S cima/baixo pros golpes de direção (dois toques: avanço/esquiva, segurar ou Shift: correr) · J soco esq · K soco dir · N chute esq · M chute dir (segure pra forte) · U especial · T provoca · Espaço levanta · Esc pausa

## Visual 3D

- Lutadores em 3D com corpo humano de verdade (pasta `corpo`): malha, pele, cabelos, roupas e tênis do MakeHuman/MPFB, pelo pacote HumanForge, licença CC0. O `lutador3d.js` veste, ilumina e anima (usa a biblioteca livre three.js, em `three.min.js`).
- Socos e guarda usam captura de movimento de boxe da Carnegie Mellon University (mocap.cs.cmu.edu), de uso livre. Os chutes também partem de movimentos gravados da CMU. Superman e cotovelada são animados por código.
- 15 cabelos e 10 barbas: o contorno (testa, costeleta, orelha, bochecha e pescoço) é desenhado por pixel e o volume é feito de mechas. As peças de baixo: short, bermuda, calça, vale-tudo e rash guard são feitos em cima do próprio corpo.
- Tatuagens (`corpo/tatu.webp`): leão, águia, asas e oriental, desenhos gerados no Canva.
- Feridas aparecem no ponto em que o golpe encostou: vermelho, roxo, inchaço, corte e sangue. Somem quando começa outra luta.
- Os cenários continuam sendo as imagens `fundo*.jpg`. O código põe por cima a luz, a profundidade, a chuva, a fumaça e os reflexos no chão.
- Cada cenário tem objetos que quebram quando alguém cai perto ou leva golpe pesado perto.
- No vestiário dá pra girar o lutador arrastando o dedo nele. Peças: Pescoço > Corrente e Tatuagem (um braço, dois braços, peito e costas, fechado).
- Se o celular ficar lento, a resolução do 3D baixa sozinha e, se precisar, o reflexo e a sombra projetada saem. Se não tiver WebGL, o jogo volta pro desenho antigo.
- Pra funcionar precisam estar juntos na pasta: `index.html`, `lutador3d.js`, `three.min.js`, `version.json`, `som.js`, a pasta `som`, a pasta `corpo` e os arquivos `.woff2` (letras Anton e Barlow Condensed, de uso livre) e as imagens.

## Som, movimento e telas

- `som/golpes.mp3` tem todos os efeitos numa faixa só; `som.js` sabe onde cada um começa. Ambientes (rua, bar, laje, quadra) e músicas (menu e luta) são arquivos separados. Ambientes e músicas foram criados por código. Os golpes misturam sons criados por código com gravações livres (CC0): Impact Sounds, da Kenney (kenney.nl), e o pacote de 150 efeitos do OpenGameArt.
- Opções > volumes separados de golpes, música e ambiente, vibração e tela cheia.
- Os lutadores usam molas em cada junta e pés plantados no chão. A queda pode ser de costas ou de frente, e cada uma tem o seu jeito de levantar (1,5 segundo, sem levar dano).
- 9 em cada 10 adversários são destros.
- Menu: Luta rápida (local, dificuldade e adversário), Lutador, Golpes, Opções e cartel de vitórias, derrotas e nocautes.
- Golpes: o dano só sai quando o punho, cotovelo, pé ou canela encosta no corpo (ou na guarda) do oponente, medido no esqueleto 3D (`G.folga`).
- Troca de movimentos sem tranco: ideia da "inertialization" do projeto Motion-Matching, de orangeduck (MIT); o código é próprio.
- Cenários Praia, Feira, Metrô, Academia, Posto e Ferro-velho: imagens geradas no Canva.
