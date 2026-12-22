/**
 * @file Catálogo de textos da seção Autonomia das Configurações do Atendimento (S2-A08/S2-A10):
 * linguagem do dono, sem termos técnicos, com mensagens de erro que dizem o que fazer.
 */
export const TEXTOS_AUTONOMIA = Object.freeze({
  titulo: 'Autonomia do bot',
  descricao:
    'Escolha, ação por ação, o que o bot pode fazer sozinho, o que ele só faz depois da sua aprovação, o que passa para a equipe e o que ele nunca faz.',
  // S3-A07: o que cada nível faz, em uma linha, com a diferença entre "Bloqueado" e "Nunca faz".
  niveisTitulo: 'O que cada nível faz',
  niveisExplicados: Object.freeze([
    Object.freeze({
      nivel: 'autonomo',
      texto: 'o bot faz sem perguntar (só nas conversas com o bot no modo automático).',
    }),
    Object.freeze({
      nivel: 'sombra',
      texto: 'o bot prepara e espera alguém da equipe aprovar antes de fazer.',
    }),
    Object.freeze({
      nivel: 'bloqueado',
      texto:
        'quando o cliente pede isso, o bot não faz e não responde: passa a conversa para a equipe na hora. O motivo fica registrado na auditoria.',
    }),
    Object.freeze({
      nivel: 'desligado',
      texto: 'o bot não usa essa ação e continua a conversa normalmente.',
    }),
  ]),
  regraSombra:
    '"Faz sozinho" só vale em conversas com o bot no modo automático. Enquanto o bot estiver no modo sombra, como no piloto, tudo pede a sua aprovação.',
  carregando: 'Carregando a autonomia do bot…',
  soDono: 'Só o proprietário da conta altera a autonomia do bot.',
  erroCarregarTitulo: 'Não foi possível carregar a autonomia do bot',
  erroSalvar: 'Não foi possível salvar. A escolha voltou ao que estava antes.',

  vazioTitulo: 'Nenhuma ação disponível ainda',
  vazioDescricao:
    'O bot ainda não tem ações disponíveis. Quando o seu plano liberar ações como mover etapa ou criar tarefa, elas aparecem aqui para você escolher o nível.',

  acoesTitulo: 'Ações do bot',
  nivelRotulo: (titulo) => `Nível de autonomia: ${titulo}`,
  niveis: Object.freeze({
    autonomo: 'Faz sozinho',
    sombra: 'Pede minha aprovação',
    bloqueado: 'Bloqueado',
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

  assuntosTitulo: 'Preço e desconto',
  assuntosDescricao:
    'O que o bot faz quando o assunto é preço ou desconto, na conversa e no orçamento. Enquanto você não escolher, vale o que já acontece hoje.',
  assuntoPadrao: 'Você ainda não escolheu: vale o que já acontece hoje.',
  irParaTeto: 'Ir para o teto de desconto',
  desfazivel: 'Pode ser desfeita',
  naoDesfazivel: 'Não pode ser desfeita',
  naoHaTeto: 'Sem teto definido',

  observacaoTitulo: 'Modo observação',
  observacaoAjuda:
    'Ligado: o bot não responde e não faz nada nas conversas; só registra na auditoria o que faria. Nenhuma mensagem é enviada ao cliente. A IA continua sendo usada para pensar a resposta, então consome créditos de IA.',
  observacaoSelo: 'Modo observação ligado',
  observacaoSeloDescricao:
    'O bot não está respondendo nem fazendo nada nas conversas. Ele só registra na auditoria o que faria.',

  tetoTitulo: 'Teto de desconto',
  tetoDescricao:
    'O maior desconto, em porcentagem, que o bot pode oferecer. Sem teto, o bot nunca oferece desconto.',
  tetoRotulo: 'Desconto máximo (%)',
  tetoAjuda: 'De 0 a 100, com até 2 casas decimais. Em branco, o bot nunca oferece desconto.',
  tetoPorProduto: (total) =>
    total === 1
      ? '1 produto tem um teto próprio, que continua valendo.'
      : `${total} produtos têm um teto próprio, que continua valendo.`,
  tetoSalvar: 'Salvar teto',
  tetoSalvando: 'Salvando…',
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
