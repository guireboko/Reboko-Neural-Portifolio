import { LINKS } from './cosmos'

const G = LINKS.github
export const textos = {
  pt: {
    chamada: 'Protejo acessos de dia. Construo sistemas no resto do tempo.',
    apoio: 'Analista de Segurança da Informação e desenvolvedor em São Paulo.',
    entrar: 'Entrar na minha mente', falar: 'Falar comigo',
    voltarInicio: 'Voltar ao início', voltarMapa: 'Ver todos os planetas', mapa: 'Planetas do portfólio de Guilherme Rebouças', outros: 'Outros planetas',
    carregando: 'Montando o Guilherme…', sem3d: 'Seu navegador não abriu a versão 3D, então aqui está tudo em texto.', idioma: 'Idioma',
    areas: {
      sobre: { nome: 'Sobre', titulo: 'Eu sou o Guilherme', texto: [
        'Tenho 21 anos, moro em São Paulo e sou formado em Análise e Desenvolvimento de Sistemas pela SPTech.',
        'Trabalho com gestão de identidades e acessos: quem pode entrar em quê, e por quê. Isso me ensinou a entender a regra antes de mexer no sistema, e levo esse cuidado para o código.',
        'Falo português e inglês.'] },
      experiencia: { nome: 'Experiência', titulo: 'De estagiário a analista', itens: [
        { nome: 'Analista de Segurança da Informação Jr.', nota: 'Stefanini, desde 2026', texto: 'Gestão de identidades e acessos em ambiente corporativo, com Active Directory, Microsoft 365 e SAP.' },
        { nome: 'Estagiário', nota: 'Stefanini, 2025 a 2026', texto: 'Atendimento de chamados com prazo acordado, ServiceNow e documentação de processos. Fui efetivado depois de um ano e meio.' },
        { nome: 'Análise e Desenvolvimento de Sistemas', nota: 'SPTech, concluído em 2026', texto: 'Projeto final em grupo para uma floricultura de verdade.' }] },
      projetos: { nome: 'Projetos', titulo: 'O que eu já construí', itens: [
        { nome: 'Rosa & Cia Digital', texto: 'Loja, gestão, pagamentos, painéis, aplicativo e IA para uma floricultura real. Feito em grupo.' },
        { nome: 'thIAgo', texto: 'Assistente que responde dúvidas de gestão de acessos consultando documentos e mostrando as fontes. FastAPI e React.' },
        { nome: 'Oito ferramentas de código aberto', texto: 'Acessibilidade, testes, revisão de código e PostgreSQL, publicadas com testes automáticos no Linux e no Windows.', link: G },
        { nome: 'Reboko Yupoo API', texto: 'Catálogo ligado aos álbuns de fornecedores, entregue como freelancer.' },
        { nome: 'Quintal', texto: 'Um passeio interativo onde cada ferramenta vira uma brincadeira.', link: 'https://guireboko.github.io/quintal/' }] },
      sae: { nome: 'SAE', titulo: 'SAE', texto: [
        'Faço parte da equipe que desenvolve a SAE, uma plataforma formada por vários serviços que trabalham juntos.',
        'Minha parte passa pelos serviços de IA para texto, imagem e áudio, pela busca de respostas em documentos e pela integração entre os sistemas.',
        'O código é privado, mas conto mais em uma conversa.'] },
      habilidades: { nome: 'Habilidades', titulo: 'Com o que eu trabalho', itens: [
        { nome: 'Segurança e acessos', texto: 'IAM, Active Directory, Microsoft 365, SAP e ServiceNow.' },
        { nome: 'Servidor e dados', texto: 'Python, FastAPI, Java, Node.js, SQL e APIs REST.' },
        { nome: 'Interface', texto: 'JavaScript, TypeScript, React e Three.js, a base deste site.' },
        { nome: 'IA aplicada', texto: 'Modelos de linguagem, busca em documentos (RAG) e automação de tarefas.' }] },
      contato: { nome: 'Contato', titulo: 'Vamos conversar?', texto: ['Procura alguém que entende de segurança e também constrói? Me chame.'], links: [{ nome: 'LinkedIn', href: LINKS.linkedin }, { nome: 'E-mail', href: LINKS.email }, { nome: 'GitHub', href: G }] },
    },
  },
  en: {
    chamada: 'I protect access by day. I build systems the rest of the time.',
    apoio: 'Information security analyst and developer in São Paulo, Brazil.',
    entrar: 'Step into my mind', falar: 'Get in touch',
    voltarInicio: 'Back to start', voltarMapa: 'See all planets', mapa: "Planets of Guilherme Rebouças's portfolio", outros: 'Other planets',
    carregando: 'Putting Guilherme together…', sem3d: "Your browser couldn't open the 3D version, so here is everything as text.", idioma: 'Language',
    areas: {
      sobre: { nome: 'About', titulo: "I'm Guilherme", texto: [
        "I'm 21, live in São Paulo and have a degree in Systems Analysis and Development from SPTech.",
        'I work in identity and access management: who can get into what, and why. It taught me to understand the rule before touching the system, and I bring that care to code.',
        'I speak Portuguese and English.'] },
      experiencia: { nome: 'Experience', titulo: 'From intern to analyst', itens: [
        { nome: 'Junior Information Security Analyst', nota: 'Stefanini, since 2026', texto: 'Identity and access management in a corporate environment, with Active Directory, Microsoft 365 and SAP.' },
        { nome: 'Intern', nota: 'Stefanini, 2025 to 2026', texto: 'Ticket support with agreed deadlines, ServiceNow and process documentation. Hired full time after a year and a half.' },
        { nome: 'Systems Analysis and Development', nota: 'SPTech, completed in 2026', texto: 'Group capstone project for a real flower shop.' }] },
      projetos: { nome: 'Projects', titulo: "What I've built", itens: [
        { nome: 'Rosa & Cia Digital', texto: 'Store, management, payments, dashboards, mobile app and AI for a real flower shop. Built as a group.' },
        { nome: 'thIAgo', texto: 'An assistant that answers access management questions by searching documents and showing its sources. FastAPI and React.' },
        { nome: 'Eight open source tools', texto: 'Accessibility, testing, code review and PostgreSQL, published with automated tests on Linux and Windows.', link: G },
        { nome: 'Reboko Yupoo API', texto: "A catalog connected to suppliers' albums, delivered as a freelancer." },
        { nome: 'Quintal', texto: 'An interactive stroll where each tool becomes something to play with.', link: 'https://guireboko.github.io/quintal/' }] },
      sae: { nome: 'SAE', titulo: 'SAE', texto: [
        "I'm part of the team developing SAE, a platform made of several services that work together.",
        'My part covers the AI services for text, image and audio, finding answers in documents, and integration between the systems.',
        'The code is private, but I can tell you more in a conversation.'] },
      habilidades: { nome: 'Skills', titulo: 'What I work with', itens: [
        { nome: 'Security and access', texto: 'IAM, Active Directory, Microsoft 365, SAP and ServiceNow.' },
        { nome: 'Back end and data', texto: 'Python, FastAPI, Java, Node.js, SQL and REST APIs.' },
        { nome: 'Front end', texto: 'JavaScript, TypeScript, React and Three.js, which this site is built on.' },
        { nome: 'Applied AI', texto: 'Language models, document search (RAG) and task automation.' }] },
      contato: { nome: 'Contact', titulo: "Let's talk?", texto: ['Looking for someone who understands security and also builds? Reach out.'], links: [{ nome: 'LinkedIn', href: LINKS.linkedin }, { nome: 'Email', href: LINKS.email }, { nome: 'GitHub', href: G }] },
    },
  },
}
