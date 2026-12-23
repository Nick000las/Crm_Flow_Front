/** @file Textos do expurgo das conversas antigas (S3-F03, aba "Limpeza de conversas"). */
const numero = (valor) => valor.toLocaleString('pt-BR');
const plural = (total, um, varios) => `${numero(total)} ${total === 1 ? um : varios}`;

/** @param {{ conversas: number, mensagens: number, midias: number, contatos: number }} c */
const contagens = (c) =>
  [
    plural(c.conversas, 'conversa', 'conversas'),
    plural(c.mensagens, 'mensagem', 'mensagens'),
    plural(c.midias, 'arquivo', 'arquivos'),
    plural(c.contatos, 'contato', 'contatos'),
  ].join(', ');

export const TEXTOS_EXPURGO = Object.freeze({
  carregando: 'Carregando a limpeza de conversas antigas…',
  semAcesso: 'Só o proprietário da conta vê a limpeza de conversas antigas.',
  lgpd: 'Para apagar ou exportar os dados de uma pessoa específica (LGPD):',
  lgpdLink: 'CRM › Privacidade',
  titulo: 'Limpeza de conversas antigas',
  descricao:
    'Uma vez por dia, remove o conteúdo das conversas paradas há mais tempo que o prazo. O prazo conta da última mensagem: conversa em uso não é tocada.',
  oQueSai:
    'Sai: o texto das mensagens, áudios, fotos e documentos, as notas internas e o que o bot escreveu. O nome e o número do contato saem quando todas as conversas dele passaram do prazo.',
  oQueFica: 'Fica: a conversa vazia, as datas, os números dos relatórios e a pessoa no CRM.',
  irreversivel: 'O que é removido não pode ser recuperado.',
  estadoLigado: 'Ligada',
  estadoDesligado: 'Desligada',
  resumoLigado: ({ mesesConversa, mesesMidia }) =>
    `Conversas paradas há mais de ${plural(mesesConversa, 'mês', 'meses')} e arquivos das paradas há mais de ${plural(mesesMidia, 'mês', 'meses')} são removidos.`,
  resumoDesligado: 'Nada é removido automaticamente.',
  conversaRotulo: 'Conversas: remover depois de (meses sem mensagem)',
  midiaRotulo: 'Fotos, áudios e documentos: remover depois de (meses sem mensagem)',
  midiaAjuda: 'Igual ou menor que o prazo das conversas.',
  prazoInvalido: ({ minimo, maximo }) => `Use um número de ${minimo} a ${maximo}.`,
  midiaMaior: 'Não pode ser maior que o prazo das conversas.',
  simular: 'Simular',
  simulando: 'Simulando…',
  erroSimular: 'Não foi possível simular',
  simulacaoTitulo: 'Com estes prazos, a próxima limpeza removeria:',
  simulacaoNada: 'Com estes prazos, não há nada para remover hoje.',
  maisAntiga: (data) => `A mais antiga está parada desde ${data}.`,
  simuleAntes: 'Simule com estes prazos para liberar o botão.',
  ligar: 'Ligar limpeza',
  salvar: 'Salvar prazos',
  salvando: 'Salvando…',
  desligar: 'Desligar limpeza',
  erroSalvar: 'Não foi possível salvar',
  salvo: 'Limpeza de conversas salva.',
  desligada: 'Limpeza de conversas desligada.',
  confirmarLigar: 'Ligar a limpeza de conversas antigas?',
  confirmarEncurtar: 'Encurtar os prazos da limpeza?',
  confirmarDescricao: (c) =>
    `A próxima limpeza remove o conteúdo de ${contagens(c)}. Isso se repete todo dia com o que passar do prazo e não pode ser desfeito.`,
  confirmar: 'Ligar e remover',
  confirmarPrazos: 'Encurtar e remover',
  historicoTitulo: 'Últimas limpezas',
  historicoVazio: 'Nenhuma limpeza foi feita ainda.',
  historicoErro: 'Não foi possível carregar as últimas limpezas',
  historicoNada: 'Nada a remover.',
  historicoFalha: 'Parou no meio e será retomada na próxima.',
  contagens,
});
