/**
 * @file Catálogo de textos da área "Páginas do site" da Base de conhecimento (S2-C02): importar
 * uma página por URL, acompanhar o processamento e reimportar. Os erros dizem o que fazer.
 */
export const TEXTOS_PAGINAS = Object.freeze({
  titulo: 'Páginas do site',
  descricao: 'Importe páginas públicas do seu site para o bot responder com o que está nelas.',
  contador: (usadas, maximo) => `${usadas}/${maximo}`,
  carregando: 'Carregando as páginas importadas…',
  erroCarregarTitulo: 'Não foi possível carregar as páginas importadas',

  avisoTitulo: 'Só conteúdo público',
  avisoPublico:
    'Importamos apenas páginas abertas na internet, sem login. Páginas internas, de rede privada ou protegidas por senha são recusadas.',
  avisoVira:
    'O texto da página vira conhecimento do bot: ele pode citar o que estiver escrito ali. Confira se a página não tem nada que o bot não deva dizer.',

  campoRotulo: 'Endereço da página',
  campoAjuda: 'Cole o endereço completo, por exemplo https://seusite.com.br/servicos.',
  campoPlaceholder: 'https://seusite.com.br/servicos',
  importar: 'Importar página',
  importando: 'Lendo a página…',
  progresso: 'Lendo a página do seu site e preparando o texto. Isso leva alguns segundos.',

  vazioTitulo: 'Nenhuma página importada',
  vazioDescricao:
    'Cole o endereço de uma página do seu site, como serviços, preços ou perguntas frequentes, e o bot passa a usar o texto dela.',

  importadaEm: (data) => `Importada em ${data}`,
  abrirPagina: 'Abrir a página',
  reimportar: 'Reimportar',
  reimportando: 'Reimportando…',
  reimportarDe: (titulo) => `Reimportar a página ${titulo}`,
  reimportarAjuda: 'Lê a página de novo e troca o texto antigo pelo novo, sem duplicar.',
  excluir: 'Excluir',
  excluindo: 'Excluindo…',
  excluirDe: (titulo) => `Excluir a página ${titulo}`,
  confirmarExclusaoTitulo: 'Excluir página?',
  confirmarExclusaoDescricao: (titulo) =>
    `O texto de "${titulo}" sai da base e o bot deixa de usá-lo. Você pode importar a página de novo depois.`,
  confirmarExclusaoAcao: 'Excluir página',
  cancelar: 'Cancelar',
  limiteDePaginas: (maximo) =>
    `Você chegou ao limite de ${maximo} páginas. Exclua uma página para importar outra.`,

  estado: Object.freeze({
    lendo: 'Processando',
    pronta: 'Pronta',
    erro: 'Com erro',
  }),
  estadoAjuda: Object.freeze({
    lendo: 'O texto está sendo preparado. O bot passa a usar assim que terminar.',
    pronta: 'O bot já usa o texto desta página.',
  }),
  trechos: (total) => (total === 1 ? '1 trecho' : `${total} trechos`),

  // Avisos depois da importação.
  importadaOk: 'Página importada. O bot passa a usar o texto assim que o processamento terminar.',
  semMudanca: 'A página não mudou desde a última importação. Nada foi alterado.',
  reimportadaOk: 'Página reimportada. O texto novo substitui o anterior.',
  cortada: ' O texto passou de 100 mil caracteres e foi cortado.',
  excluida: 'Página excluída.',

  // Erros de digitação (antes de enviar).
  erroVazio: 'Cole o endereço da página.',
  erroInvalido:
    'Esse endereço não parece uma URL válida. Use o endereço completo, como https://seusite.com.br/servicos.',
  erroProtocolo: 'Só aceitamos endereços que começam com http:// ou https://.',
  erroCredenciais: 'Tire o usuário e a senha do endereço: só importamos páginas públicas.',
  erroPorta: 'Só aceitamos endereços sem porta (a porta padrão do site).',
  erroTamanho: (maximo) => `O endereço aceita até ${maximo} caracteres.`,

  // Erros do back, por categoria.
  tituloDoErro: Object.freeze({
    endereco: 'Esse endereço não pode ser importado',
    limite: 'Limite atingido',
    pagina: 'Não foi possível ler a página',
    padrao: 'Não foi possível importar a página',
  }),
  erroDeProcessamento: Object.freeze({
    sem_texto: 'A página não tem texto que dê para usar. Importe outra ou envie o texto.',
    muito_grande: 'A página tem texto demais. Importe uma página menor.',
    ia_nao_configurada: 'A leitura por IA ainda não está configurada. Fale com o suporte.',
    ia_bloqueada:
      'O uso de IA está bloqueado (teto do mês ou recurso desligado). Reimporte depois.',
    falha_na_ia: 'A IA falhou ao preparar o texto. Clique em Reimportar para tentar de novo.',
    fila_indisponivel: 'Não foi possível iniciar o processamento. Clique em Reimportar.',
    padrao: 'O texto não pôde ser preparado. Clique em Reimportar para tentar de novo.',
  }),
});
