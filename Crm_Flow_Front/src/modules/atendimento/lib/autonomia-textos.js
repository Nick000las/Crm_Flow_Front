/**
 * @file Catálogo de textos da aba "O que o bot pode fazer" das Configurações do Atendimento (S2-A08/S2-A10):
 * linguagem do dono, sem termos técnicos, com mensagens de erro que dizem o que fazer.
 */
export const TEXTOS_AUTONOMIA = Object.freeze({
  descricao:
    'Escolha o que o bot faz em cada situação. Por enquanto, o que ele escreve ao cliente ou muda no sistema passa pela aprovação da equipe; consultar horários e usar o preço do catálogo ele faz sozinho.',
  // S3-A07: o que cada nível faz, em uma linha, com a diferença entre "Passa para a equipe" e "Nunca faz".
  niveisTitulo: 'O que quer dizer cada opção',
  niveisExplicados: Object.freeze([
    Object.freeze({
      nivel: 'autonomo',
      texto:
        'vale hoje para consultas (como horários livres) e para o preço do catálogo. O resto ainda espera a aprovação da equipe.',
    }),
    Object.freeze({
      nivel: 'sombra',
      texto: 'o bot prepara e espera alguém da equipe aprovar.',
    }),
    Object.freeze({
      nivel: 'bloqueado',
      texto: 'quando o cliente pede isso, o bot não responde e passa a conversa para a equipe.',
    }),
    Object.freeze({
      nivel: 'desligado',
      texto: 'o bot não usa essa ação e continua a conversa normalmente.',
    }),
  ]),
  carregando: 'Carregando o que o bot pode fazer…',
  soDono: 'Só o proprietário da conta muda o que o bot pode fazer.',
  erroCarregarTitulo: 'Não foi possível carregar o que o bot pode fazer',
  erroSalvar: 'Não foi possível salvar. A escolha voltou ao que estava antes.',

  vazioTitulo: 'Nenhuma ação disponível ainda',
  vazioDescricao:
    'O bot ainda não tem ações disponíveis. Quando o seu plano liberar ações como mover etapa ou criar tarefa, elas aparecem aqui para você escolher o nível.',

  grupos: Object.freeze({
    conversa: 'Conversa',
    agenda: 'Agenda',
    orcamento: 'Orçamento e preço',
    crm: 'CRM',
  }),
  oQueFaz: 'O que faz',
  crmFaltaLiberar: 'Falta liberar esta ação no CRM: até lá, o bot não consegue fazer.',
  crmLiberar: 'Liberar agora',
  crmLiberando: 'Liberando…',
  crmLiberada: (titulo) => `${titulo}: liberado no CRM.`,
  crmIndisponivel: 'O bot não tem acesso ao CRM nesta conta. Fale com o suporte para ativar.',
  nivelRotulo: (titulo) => titulo,
  niveis: Object.freeze({
    autonomo: 'Faz sozinho',
    sombra: 'Pede minha aprovação',
    bloqueado: 'Passa para a equipe',
    desligado: 'Nunca faz',
    // S3-A07: no histórico, o assunto que ainda não tinha sido escolhido.
    padrao: 'Padrão',
  }),
  limiteSempreAprova:
    'Esta ação sempre pede sua aprovação porque mexe em algo importante. Por isso "Faz sozinho" não está disponível.',
  limiteIrreversivel:
    'Esta ação não pode ser desfeita, então sempre pede sua aprovação. Por isso "Faz sozinho" não está disponível.',
  limiteGenerico:
    'Esta ação sempre pede sua aprovação. Por isso "Faz sozinho" não está disponível.',
  semTetoAviso: 'Defina um teto de desconto para liberar esta ação.',
  semTetoAssunto: 'Defina um teto de desconto para o bot dar desconto sozinho.',

  assuntoPadrao: 'Você ainda não escolheu: vale o padrão que aparece aqui.',
  irParaTeto: 'Definir o teto',

  observacaoTitulo: 'Modo observação',
  observacaoAjuda:
    'Ligado: o bot não escreve nem faz nada nas conversas, só anota o que faria. Ainda assim gasta IA.',
  observacaoSelo: 'Modo observação ligado',
  observacaoSeloDescricao:
    'O bot não está escrevendo respostas nem fazendo nada. Ele só anota o que faria.',

  tetoTitulo: 'Teto de desconto',
  tetoDescricao: 'O maior desconto que o bot pode oferecer.',
  tetoRotulo: 'Desconto máximo (%)',
  tetoAjuda: 'De 0 a 100, com até 2 casas decimais. Em branco, o bot nunca oferece desconto.',
  tetoPorProduto: (total) =>
    total === 1
      ? '1 produto tem um teto próprio, que continua valendo.'
      : `${total} produtos têm um teto próprio, que continua valendo.`,
  tetoSalvo: 'Teto de desconto salvo.',
  tetoErroNumero: 'Informe um número, por exemplo 10 ou 12,5.',
  tetoErroFaixa: 'O teto deve ficar entre 0 e 100.',
  tetoErroCasas: 'Use no máximo 2 casas decimais, por exemplo 12,5.',

  observacaoSalva: (ligado) => (ligado ? 'Modo observação ligado.' : 'Modo observação desligado.'),
  nivelSalvo: (titulo, nivel) => `${titulo}: ${nivel}.`,

  historicoTitulo: 'Últimas mudanças',
  historicoCarregando: 'Carregando as últimas mudanças…',
  historicoVazio: 'Ainda não houve mudanças de nível.',
  historicoErro: 'Não foi possível carregar as últimas mudanças.',
  alguem: 'Alguém',
  mudanca: (quem, acao, de, para, quando) =>
    `${quem} mudou ${acao} de ${de} para ${para}${quando ? ` · ${quando}` : ''}`,
});
