# Forno do retrato

Gera `public/models/eu-malha.bin`, `eu-pele.webp`, `eu-cabelo.webp`, `eu-frente.bin`, `eu-frente.webp` e `src/eu/medidas.json`. As fotos e o ajuste da cabeça ficam fora do repositório.

```sh
export ROSTO=<pasta com perfil-li.png, b_faces.json e foto3d/> TEMPO=<pasta temporária> SITE=<raiz do site> SHARP=<package.json de um projeto com sharp>
node recorte.mjs && node pele.mjs && node cabelo.mjs && node textura.mjs && node frente.mjs
```

1. `recorte`: separa a pessoa do fundo.
2. `pele`: encaixa a cabeça no contorno da foto.
3. `cabelo`: casca de volume próprio, com os fios da foto.
4. `textura`: pinta pele, olhos e camisa e grava as malhas.
5. `frente`: a foto em relevo fino, na mesma profundidade da cabeça. É ela que aparece de frente e some entre os ângulos de `FOTO_ATE`, em `src/eu/retrato.js`.
6. `piscada`: roda à parte. Recorta as pálpebras de uma versão da foto com os olhos fechados, feita em um gerador de imagens, e grava `eu-piscada.webp`.
7. `vistas`: roda à parte, por último. Pega o modelo virado 13° para cada lado, refeito em um gerador de imagens, prende cada pixel ao ponto do modelo naquela pose e pinta com ele as texturas `eu-pele` e `eu-cabelo`: orelhas, têmporas, borda do maxilar e pescoço, com a cor igualada à da foto. Olhos, nariz, boca e queixo continuam sendo os da foto de frente. Parte sempre das texturas do passo anterior, guardadas em `$ROSTO/vistas/base-pele.webp` e `base-cabelo.webp`, nunca do próprio resultado. A cabeça é uma só em todos os ângulos: nenhuma imagem troca de lugar com outra no contorno.
