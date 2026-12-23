# Forno do retrato

Gera `public/models/eu-malha.bin`, `eu-pele.webp`, `eu-cabelo.webp` e `src/eu/medidas.json`. As fotos e o ajuste da cabeça ficam fora do repositório.

```sh
export ROSTO=<pasta com perfil-li.png, b_faces.json e foto3d/> TEMPO=<pasta temporária> SITE=<raiz do site> SHARP=<package.json de um projeto com sharp>
node recorte.mjs && node pele.mjs && node cabelo.mjs && node textura.mjs
```

1. `recorte`: separa a pessoa do fundo.
2. `pele`: encaixa a cabeça no contorno da foto.
3. `cabelo`: casca de volume próprio, com os fios da foto.
4. `textura`: pinta pele, olhos e camisa e grava as malhas.
