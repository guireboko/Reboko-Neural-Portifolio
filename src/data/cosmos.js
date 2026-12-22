const LINKEDIN = 'https://www.linkedin.com/in/guilherme-rebou%C3%A7as-3ba519265'
const GITHUB = 'https://github.com/guireboko'

/** Cada área do portfólio é um planeta. `lugar`: [x, y, z] no computador; `celular`: idem, em pé. */
export const planetas = [
  {
    id: 'sobre', nome: 'Sobre', tipo: 0, raio: 0.52, cores: ['#0b3a8f', '#2f8f6b', '#e6f1ff'],
    lugar: [-3.5, 1.45, 0.4], celular: [-0.95, 2.35, 0],
    titulo: 'Eu sou o Guilherme',
    texto: ['Tenho 21 anos, moro em São Paulo e sou formado em Análise e Desenvolvimento de Sistemas pela SPTech.',
      'Trabalho com segurança da informação na Stefanini, onde entrei como estagiário e fui efetivado como analista. Fora do trabalho, crio: ferramentas abertas, sites e experimentos com IA.',
      'Também gosto de videogame, futebol e academia.'],
  },
  {
    id: 'projetos', nome: 'Projetos', tipo: 1, raio: 0.68, anel: true, cores: ['#7a2f12', '#f0a04b', '#ffe3b0'],
    lugar: [3.45, 1.4, 0.2], celular: [1.0, 1.85, 0],
    titulo: 'O que eu já construí',
    itens: [
      { nome: 'Seis ferramentas abertas', texto: 'Para quem cria sites: acessibilidade, testes e revisão de código. Os nomes vêm do folclore e dos ditados brasileiros.', link: GITHUB },
      { nome: 'Quintal', texto: 'Um quintal à noite onde dá para brincar com cada ferramenta.', link: 'https://guireboko.github.io/quintal/' },
      { nome: 'Rosa & Cia Digital', texto: 'Loja, gestão, pagamentos, painéis, aplicativo e IA para uma floricultura de verdade. Projeto em grupo na faculdade.' },
      { nome: 'thIAgo', texto: 'Assistente de IA que responde dúvidas de gestão de acessos com base em documentos.' },
      { nome: 'Reboko Yupoo API', texto: 'Catálogo web ligado aos álbuns de fornecedores, feito como freelancer.' },
    ],
  },
  {
    id: 'sae', nome: 'SAE', tipo: 2, raio: 0.6, cores: ['#0c0a26', '#3b2a86', '#ffc46b'],
    lugar: [-4.1, -0.2, 0.6], celular: [-0.98, 0.35, 0.9],
    titulo: 'SAE',
    texto: ['Faço parte da equipe que desenvolve a SAE, uma plataforma formada por vários serviços que trabalham juntos.',
      'Minha parte passa pelos serviços de IA para texto, imagem e áudio, pela busca de respostas em documentos e pela integração entre os sistemas.',
      'O código é privado, então aqui fica só a visão geral.'],
  },
  {
    id: 'skills', nome: 'Skills', tipo: 3, raio: 0.5, cores: ['#1a0f14', '#5a2230', '#ff7a2f'],
    lugar: [4.05, -0.25, 0.6], celular: [0.98, -0.75, 0.9],
    titulo: 'Com o que eu trabalho',
    itens: [
      { nome: 'Interface', texto: 'JavaScript, TypeScript, React, Three.js, HTML e CSS.' },
      { nome: 'Servidor e dados', texto: 'Python, FastAPI, Node.js, Java, SQL e APIs REST.' },
      { nome: 'Segurança e acessos', texto: 'IAM, Active Directory, SAP e ServiceNow.' },
      { nome: 'IA', texto: 'Modelos de linguagem, busca em documentos (RAG) e automação.' },
    ],
  },
  {
    id: 'ia', nome: 'IA', tipo: 4, raio: 0.56, cores: ['#1b0a55', '#8a2be2', '#4de3ff'],
    lugar: [-2.5, -1.7, 0.9], celular: [-0.95, -1.75, 0.6],
    titulo: 'Como eu uso IA',
    texto: ['Uso IA em tudo o que construo, e este portfólio é um exemplo.',
      'Ela acelera, mas a direção é minha: entender o problema, dividir em partes, testar, dizer o que está ruim e refazer até ficar bom.'],
  },
  {
    id: 'contato', nome: 'Contato', tipo: 5, raio: 0.46, cores: ['#1d5f8a', '#7cc4e0', '#e8fbff'],
    lugar: [2.6, -1.65, 0.9], celular: [0.95, -2.2, 0.6],
    titulo: 'Vamos conversar?',
    texto: ['Uma ideia, uma vaga, um projeto ou só um oi: pode me chamar.'],
    links: [
      { nome: 'LinkedIn', href: LINKEDIN },
      { nome: 'GitHub', href: GITHUB },
      { nome: 'E-mail', href: 'mailto:guilhermereboucas05@gmail.com' },
    ],
  },
]
