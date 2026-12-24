/**
 * @file Textos do Início: indicadores, painéis do dia e estados vazios.
 */
const plural = (quantidade, um, varios) => `${quantidade} ${quantidade === 1 ? um : varios}`;

export const TEXTOS_INICIO = Object.freeze({
  resumo: 'Resumo do dia',
  carregando: 'Carregando…',
  erro: 'Não foi possível carregar.',
  tentarDeNovo: 'Tentar de novo',
  semNome: 'Sem nome',
  conversas: {
    titulo: 'Conversas para atender',
    acao: 'Ver conversas',
    vazio: 'Nenhuma conversa esperando a equipe.',
    esperando: 'Esperando',
    indicador: {
      aguardando_humano: 'Esperando a equipe',
      aguardando_aprovacao: 'Respostas para aprovar',
      sem_dono: 'Sem responsável',
    },
    detalheSemDono: (quantidade) => `${quantidade} sem responsável`,
    detalheMinhas: (quantidade) => plural(quantidade, 'conversa sua', 'conversas suas'),
  },
  vencidos: {
    titulo: 'Negócios atrasados',
    tituloMeus: 'Seus negócios atrasados',
    acao: 'Ver todos',
    vazio: 'Nenhum negócio com a data prevista vencida.',
    detalhe: 'Data prevista já passou',
  },
  esfriando: {
    titulo: 'Leads esfriando',
    tituloMeus: 'Seus leads esfriando',
    acao: 'Ver todos',
    vazio: 'Nenhum lead parado há tempo demais.',
    detalhe: 'Sem contato há dias',
  },
  agenda: {
    titulo: 'Agenda de hoje',
    acao: 'Ver agenda',
    vazio: 'Nenhum horário marcado para hoje.',
    terminou: 'Os horários de hoje já terminaram.',
    emAndamento: 'Agora',
    aConfirmar: 'A confirmar',
    proximo: (hora) => `Próximo às ${hora}`,
    detalheEmAndamento: 'Atendimento em andamento',
  },
  funil: {
    titulo: (nome) => (nome ? `Funil ${nome}` : 'Funil'),
    indicador: 'Negócios em aberto',
    acao: 'Abrir funil',
    vazio: 'Nenhum negócio em aberto neste funil.',
    negocios: (quantidade) => (quantidade === 1 ? 'negócio' : 'negócios'),
  },
  quadros: {
    titulo: 'Quadros',
    acao: 'Ver todos',
    recente: 'Aberto por último',
    funil: 'Funil comercial',
    tarefas: 'Quadro de tarefas',
    somenteLeitura: 'Somente leitura',
    participantes: (quantidade) => plural(quantidade, 'participante', 'participantes'),
    vazioGestao: 'Nenhum quadro ainda. Crie o primeiro para organizar o trabalho da equipe.',
    vazio: 'Quando alguém incluir você em um quadro, ele aparece aqui.',
    criar: 'Criar quadro',
  },
});

/** "agora", "há 12 min", "há 3 h", "há 2 dias". @param {number} minutos */
export function textoHaQuanto(minutos) {
  if (minutos < 1) {
    return 'agora';
  }

  if (minutos < 60) {
    return `há ${minutos} min`;
  }

  const horas = Math.floor(minutos / 60);

  return horas < 24 ? `há ${horas} h` : `há ${plural(Math.floor(horas / 24), 'dia', 'dias')}`;
}

/** @param {number} dias dias corridos depois da data prevista */
export const textoDoAtraso = (dias) =>
  dias === 1 ? 'Venceu ontem' : `Venceu há ${plural(dias, 'dia', 'dias')}`;
