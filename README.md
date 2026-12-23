# Portfólio 3D de Guilherme Rebouças

**No ar: <https://reboko-neural-portifolio.vercel.app>**

[![Abertura do site: o nome Guilherme Rebouças ao lado do retrato dele em 3D, em um estúdio de luz suave](public/previa.jpg)](https://reboko-neural-portifolio.vercel.app)

A pessoa entra na minha mente: a câmera entra pela testa do retrato, passa entre dobras, fibras e neurônios e sai de frente para um cérebro inteiro. Seis regiões dele guardam as partes do portfólio. Dá para escolher uma região ou fazer a viagem guiada, em que um sinal corre de uma para a outra.

## O que tem aqui

- Retrato em relevo 3D, feito a partir de uma foto.
- Cérebro esculpido por um script próprio, com dobras que se organizam sozinhas, sem modelo pronto.
- Estúdio, neurônios e fibras feitos em código, sem imagens prontas.
- Português e inglês.
- Navegação por teclado e respeito a quem prefere menos movimento.
- O 3D vem em um arquivo separado do texto. Em placa de vídeo fraca a nitidez diminui sozinha, e sem WebGL o conteúdo inteiro aparece em texto.

Feito com React, Vite, Three.js, React Three Fiber e Drei.

## Rodar no computador

Precisa do Node.js 22.12 ou mais novo.

```bash
npm ci
npm run dev
```

`npm run build` gera a versão final em `dist/`, e `npm run preview` abre essa versão.

## Onde fica cada coisa

| Caminho | O que é |
| --- | --- |
| `src/App.jsx` | Telas, navegação, viagem guiada e a versão em texto |
| `src/cosmos/` | Cena 3D: câmera, estúdio, travessia, cérebro, nomes das regiões e shaders |
| `src/eu/` | Retrato em relevo |
| `src/data/textos.js` | Todos os textos, em português e inglês |
| `src/data/cosmos.js` | Regiões do cérebro: cores e posições |
| `src/styles/cosmos.css` | Estilos |
| `scripts/esculpir-cerebro.mjs` | Gera `public/models/cortex.bin`, o cérebro do site |

## Licença

Este projeto é uma base pessoal de portfólio. Adapte livremente para fins educacionais e profissionais. Os materiais de terceiros estão em [CREDITOS.md](CREDITOS.md).
