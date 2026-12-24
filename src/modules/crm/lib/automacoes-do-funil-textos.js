/**
 * @file Textos da tela de automações do funil, na linguagem do dono. "Mensagem" é sempre uma
 * mensagem aprovada pelo WhatsApp (a tela Mensagens prontas); não escreva "gatilho" nem "template".
 */

export const TEXTOS_DAS_AUTOMACOES = Object.freeze({
  titulo: 'Tarefas e mensagens automáticas',
  explicacao: 'Escolha o que o CRM faz sozinho neste funil, como cobrar quem não respondeu.',
  soProprietario: 'Só o proprietário altera.',
  nova: 'Nova automação',
  salvar: 'Salvar automações',
  salvas: 'Automações salvas. Valem daqui para frente.',
  desligada: 'Desligada: preencha, ligue na chave acima e salve para começar a valer.',
  erroAoSalvar: 'Não foi possível salvar as automações',
  conflito: 'Outra pessoa salvou enquanto você editava. Recarregue e refaça a mudança.',
  recarregar: 'Recarregar',
  vazioTitulo: 'Nenhuma automação neste funil',
  vazioSemEtapas: 'Este funil não tem etapas abertas.',
  usarExemplo: 'Usar este exemplo',
  remover: 'Remover automação',
  removerAcao: 'Remover ação',
  maisOpcoes: 'Mais opções',
  avancado: 'Avançado',
  regras: 'Regras de segurança',
  limite: 'Mensagens automáticas por pessoa por dia',
  quemEnvia: 'Quem envia?',
  quemCria: 'Quem cria a tarefa?',
  tarefa: 'Criar tarefa',
  mensagemDoWhatsApp: 'Enviar mensagem do WhatsApp',
  mensagem: 'Mensagem',
  ajudaDaMensagem: 'Aparecem as mensagens já aprovadas pelo WhatsApp, da tela Mensagens prontas.',
  escolhaMensagem: 'Escolha a mensagem',
  semMensagem: 'Nenhuma mensagem aprovada',
  adicionarTarefa: 'Adicionar tarefa',
  adicionarMensagem: 'Adicionar mensagem',
  diasDepoisDaVenda: 'Dias depois da venda',
  noDia: '0 = no mesmo dia',
  historico: 'Últimas ações das automações',
  historicoVazio: 'Nenhuma ação ainda. Elas aparecem aqui quando uma automação roda.',
});

/** @param {string} etapa */
export function textoDoExemplo(etapa) {
  return `Exemplo: quando o negócio entrar em "${etapa}", criar uma tarefa de acompanhamento e enviar uma mensagem ao cliente.`;
}

/** @param {number} teto */
export function ajudaDoLimite(teto) {
  return `Vale para todas as automações. Máximo de ${teto}.`;
}

/**
 * O que sempre vale e o dono não desliga.
 *
 * @param {{ lacoMinutos: number, aprovacaoHoras: number }} travas
 * @returns {string[]}
 */
export function regrasDeSeguranca({ lacoMinutos, aprovacaoHoras }) {
  return [
    'Quem pediu para não receber mensagens não recebe.',
    'Se o cliente não escreve há mais de 24 horas, só sai mensagem aprovada pelo WhatsApp.',
    'Mensagem com tempo de espera só sai no horário de atendimento.',
    'Quando o cliente responde, o que ainda ia sair é cancelado. O que foi criado por mudança de etapa continua.',
    `A mesma automação não se repete no mesmo negócio em menos de ${lacoMinutos} minutos.`,
    `O que espera a sua aprovação vence em ${aprovacaoHoras} horas.`,
  ];
}
