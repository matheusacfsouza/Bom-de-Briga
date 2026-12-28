# Ferramentas

Scripts que montam os arquivos da pasta `corpo`, os movimentos e os sons. O jogo não precisa deles pra rodar e eles não vão pro site.

- `exp2.py`: monta `corpo.bin` a partir do HumanForge.
- `tex.py`: monta as texturas.
- `mocap.py`: tira os socos dos arquivos da CMU.
- `som.py`: monta `golpes.wav`.

- `tatu.py`: monta a folha de tatuagens (`corpo/tatu.webp`).
- `exp2.py`: também gera as roupas feitas em cima do corpo (short, bermuda, calça, vale-tudo e rash guard).

- `tatu2.py`: monta `tatu2.webp` (maori, blackwork, tinta vermelha, old school, aquarela e cybersigilism) a partir das artes geradas no Canva.
- `ambientes.py`: gera os sons de fundo dos cenários (sem chuva).
- `fonte/`: partes que geram `index.html` e `lutador3d.js` (rodar `monta5.py`; os caminhos apontam para a pasta de trabalho).
