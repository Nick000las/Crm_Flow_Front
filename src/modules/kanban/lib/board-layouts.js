/**
 * @file Modelos de um quadro novo: as colunas iniciais e a categoria (`boardType`) que o back exige e a
 * galeria mostra.
 */
const CATEGORIA_PADRAO = 'projetos';

/** @param {{ boardType?: string }} layout */
export const categoriaDoModelo = ({ boardType = CATEGORIA_PADRAO }) => boardType;

export const BOARD_LAYOUTS = [
  {
    id: 'basico',
    nome: 'Básico',
    descricao: 'Um fluxo simples para organizar o dia a dia.',
    colunas: ['A fazer', 'Em andamento', 'Concluído'],
  },
  {
    id: 'projetos',
    nome: 'Projetos',
    descricao: 'Da ideia à entrega, com uma coluna de revisão.',
    colunas: ['Backlog', 'A fazer', 'Em andamento', 'Em revisão', 'Concluído'],
  },
  {
    id: 'comercial',
    nome: 'Comercial',
    descricao: 'Acompanhe negócios até o fechamento.',
    colunas: ['Novos contatos', 'Qualificação', 'Proposta', 'Negociação', 'Fechado'],
  },
  {
    id: 'conteudo',
    nome: 'Conteúdo',
    boardType: 'postagens_agencia',
    descricao: 'Organize a produção e aprovação das publicações.',
    colunas: ['Ideias', 'Em produção', 'Em aprovação', 'Agendado', 'Publicado'],
  },
  {
    id: 'atendimento',
    nome: 'Atendimento',
    descricao: 'Organize solicitações e acompanhe cada resolução.',
    colunas: ['Recebido', 'Em triagem', 'Em atendimento', 'Aguardando retorno', 'Resolvido'],
  },
  {
    id: 'vazio',
    nome: 'Em branco',
    descricao: 'Comece sem colunas e monte seu próprio fluxo.',
    colunas: [],
  },
];
