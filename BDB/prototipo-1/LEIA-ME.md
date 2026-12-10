# Bom de Briga — protótipo 1

Luta de rua 2D, visão de lado, contra a IA. Feito pra celular deitado.

## Controles
**Joystick (metade esquerda da tela, toque em qualquer lugar)**
- Empurrar pro lado: andar. Segurar empurrado: correr (gasta fôlego).
- Dois toques rápidos na direção do oponente: avanço. Dois toques pra trás: esquiva (invulnerável por um instante).
- Soltar e ficar parado: **defende** sozinho. Parar bem na hora do golpe: **parry** (o outro fica tonto).

**Botões (direita)**
- SOCO ESQ / SOCO DIR e CHUTE ESQ / CHUTE DIR.
- Toque rápido: golpe rápido. **Segure o botão**: golpe forte (o botão acende e o golpe sai sozinho).
- ESPECIAL: o próprio botão vai enchendo; quando completa, pulsa.

## Regras
- **Fôlego:** todo golpe, avanço, esquiva e corrida gasta. Volta sozinho quando você para de atacar. Sem fôlego, não dá golpe.
- **Defesa:** ficar parado defende cabeça e tronco, mas não as pernas (chute baixo sempre entra, a não ser com esquiva). Golpe defendido gasta o fôlego de quem defende. Se zerar, a guarda quebra e o lutador fica tonto.
- **Vida por partes:** cabeça, tronco, perna esquerda e perna direita (chute baixo acerta a perna da frente). Fôlego em cima, uma barrinha por parte e um bonequinho colorido com o estado de cada parte.
  - Soco (rápido ou forte) → cabeça. Chute rápido → pernas. Chute forte → tronco.
  - Cabeça ou tronco zerados: nocaute. Pernas zeradas: fica lento e não corre, avança nem esquiva.
  - Tronco machucado diminui o fôlego máximo.
- **Destro ou canhoto** (no vestiário): golpes do lado forte dão 10% a mais de dano.
- Luta de 99 segundos. Se o tempo acabar, ganha quem tiver mais vida somando as partes.

## No PC
A/D anda (dois toques: avanço/esquiva, segurar ou Shift: correr) · J soco esq · K soco dir · N chute esq · M chute dir (segure pra forte) · U especial · Esc pausa
