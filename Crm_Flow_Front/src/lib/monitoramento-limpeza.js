/**
 * @file Tira dados pessoais do que vai para o monitoramento de erros. Monta um evento novo só com o
 * que ajuda a achar o defeito, em vez de apagar campos do original: campo novo do SDK não vaza.
 */
const ID = '[id]';
const TEXTO_MAXIMO = 300;
const TELA_PUBLICA = /^\/(f|agendar)\/.*/;
// Segmento com dígito ou longo é id, token ou nome de alguém: nas rotas do app, nenhum é assim.
const SEGMENTO_VARIAVEL = /^(?=.*\d).+$|^.{33,}$/;

const TROCAS = [
  [/https?:\/\/[^\s"')]+/gi, (url) => limparEndereco(url)],
  [/[^\s"'<>@]+@[^\s"'<>@]+/g, '[email]'],
  [/\beyJ[\w-]+(?:\.[\w-]+)*/g, '[token]'],
  [/\b[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}\b/gi, ID],
  // O que a pessoa digitou costuma vir entre aspas. `reading 'x'` é nome de propriedade: fica.
  [
    /(reading )?(?:"[^"]*"|“[^”]*”|'[^']*')/g,
    (trecho, propriedade) => (propriedade ? trecho : '"[texto]"'),
  ],
  // Telefone, CPF, CNPJ, valores e datas.
  [/\+?\d[\d\s()./-]{4,}\d/g, '[número]'],
];

/** Endereço sem busca, âncora, ids nem tokens. O arquivo de código (`/assets/`) fica inteiro. */
export function limparEndereco(endereco) {
  let url;

  try {
    url = new URL(endereco, 'https://app.invalid');
  } catch {
    return '[endereço]';
  }

  const origem = url.hostname === 'app.invalid' ? '' : url.origin;

  if (url.pathname.startsWith('/assets/')) {
    return `${origem}${url.pathname}`;
  }

  const caminho = url.pathname
    .replace(TELA_PUBLICA, `/$1/${ID}`)
    .split('/')
    .map((parte) => (SEGMENTO_VARIAVEL.test(parte) ? ID : parte))
    .join('/');

  return `${origem}${caminho}`;
}

/** @param {unknown} texto */
export function limparTexto(texto) {
  return TROCAS.reduce(
    (atual, [padrao, troca]) => atual.replace(padrao, troca),
    String(texto ?? ''),
  ).slice(0, TEXTO_MAXIMO);
}

const limparQuadro = ({ filename, function: funcao, lineno, colno, in_app: doApp }) => ({
  filename: filename && limparEndereco(filename),
  function: funcao,
  lineno,
  colno,
  in_app: doApp,
});

/**
 * @param {object} evento evento de erro do SDK
 * @returns {object} só tipo, mensagem limpa, pilha, versão e a tela sem ids
 */
export function limparEvento(evento) {
  return {
    event_id: evento.event_id,
    timestamp: evento.timestamp,
    platform: evento.platform,
    level: evento.level,
    environment: evento.environment,
    release: evento.release,
    sdk: evento.sdk && { name: evento.sdk.name, version: evento.sdk.version },
    // Ligam a pilha ao sourcemap; não identificam ninguém.
    debug_meta: evento.debug_meta,
    // Sem isto o serviço deduz o IP pela conexão.
    user: { ip_address: null },
    message: evento.message && limparTexto(evento.message),
    request: evento.request?.url && { url: limparEndereco(evento.request.url) },
    exception: evento.exception && {
      values: (evento.exception.values ?? []).map(({ type, value, stacktrace, mechanism }) => ({
        type,
        value: limparTexto(value),
        mechanism: mechanism && { type: mechanism.type, handled: mechanism.handled },
        stacktrace: stacktrace && { frames: (stacktrace.frames ?? []).map(limparQuadro) },
      })),
    },
  };
}
