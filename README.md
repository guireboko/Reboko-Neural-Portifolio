# Portfólio 3D de Guilherme Rebouças

**No ar: <https://reboko-neural-portifolio.vercel.app>**

[![Abertura do site: o nome Guilherme Rebouças ao lado do retrato dele em 3D, sobre um céu de estrelas](public/previa.jpg)](https://reboko-neural-portifolio.vercel.app)

A pessoa entra na minha mente: o retrato se desfaz em pontos, os pontos formam um cérebro e em volta dele aparecem seis planetas, cada um com uma parte do portfólio. Dá para escolher um planeta ou fazer a viagem guiada por todos.

## O que tem aqui

- Retrato em relevo 3D, feito a partir de uma foto.
- Planetas, nebulosa e anéis desenhados por shaders, sem imagens prontas.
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
| `src/cosmos/` | Cena 3D: câmera, planetas, estrelas e shaders |
| `src/eu/` | Retrato e cérebro em pontos |
| `src/data/textos.js` | Todos os textos, em português e inglês |
| `src/data/cosmos.js` | Planetas: cores, tamanhos e posições |
| `src/styles/cosmos.css` | Estilos |

## Licença

Este projeto é uma base pessoal de portfólio. Adapte livremente para fins educacionais e profissionais. Os materiais de terceiros estão em [CREDITOS.md](CREDITOS.md).
