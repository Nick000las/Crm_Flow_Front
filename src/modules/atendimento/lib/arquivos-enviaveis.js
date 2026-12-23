/**
 * @file Regras puras da seção Arquivos (S2-D01): tipo do arquivo escolhido (pela extensão e MIME,
 * só para dar resposta rápida; o back confere os bytes), limites, validação do formulário, uso do
 * espaço, filtro da lista e leitura dos erros do back.
 */
import { ApiError } from '../../../services/api-error.js';
import { formatarTamanho } from '../inbox/lib/anexo.js';
import { TEXTOS_ARQUIVOS as T } from './arquivos-enviaveis-textos.js';

const MB = 1024 * 1024;

/** Limites do projeto, usados até a resposta do back chegar (ela traz os valores vigentes). */
export const LIMITES_PADRAO = Object.freeze({
  arquivos: 50,
  espacoBytes: 200 * MB,
  tamanhoPorTipoBytes: Object.freeze({ documento: 10 * MB, imagem: 5 * MB, audio: 10 * MB }),
  quandoMaximo: 300,
  tagsMaximas: 10,
});

/** Quantos arquivos o bot enxerga (os ativos mais antigos): o mesmo número do prompt no back. */
export const ARQUIVOS_NO_PROMPT_DO_BOT = 20;

/** Extensão → tipo. Só a resposta rápida: o conteúdo é conferido pelo back. */
const TIPO_POR_EXTENSAO = Object.freeze({
  pdf: 'documento',
  jpg: 'imagem',
  jpeg: 'imagem',
  png: 'imagem',
  mp3: 'audio',
  ogg: 'audio',
  opus: 'audio',
  m4a: 'audio',
  aac: 'audio',
  amr: 'audio',
});

const EXTENSOES_PROIBIDAS = Object.freeze(
  new Set([
    'exe',
    'dll',
    'bat',
    'cmd',
    'com',
    'msi',
    'scr',
    'sh',
    'js',
    'vbs',
    'jar',
    'apk',
    'ps1',
  ]),
);

export const FILTROS = Object.freeze({
  TODOS: 'todos',
  ATIVOS: 'ativos',
  ARQUIVADOS: 'arquivados',
});

/** @param {string} nome */
export function extensaoDoNome(nome) {
  const base =
    String(nome ?? '')
      .split(/[/\\]/)
      .pop() ?? '';
  const ponto = base.lastIndexOf('.');

  return ponto > 0
    ? base
        .slice(ponto + 1)
        .trim()
        .toLowerCase()
    : '';
}

/** O nome do arquivo sem caminho e sem extensão: sugestão para o nome de exibição. @param {string} nome */
export function nomeSugerido(nome) {
  const base =
    String(nome ?? '')
      .split(/[/\\]/)
      .pop() ?? '';
  const ponto = base.lastIndexOf('.');

  return (ponto > 0 ? base.slice(0, ponto) : base).replace(/\s+/g, ' ').trim();
}

/** @param {Partial<typeof LIMITES_PADRAO> | undefined} limites */
export function limitesEfetivos(limites) {
  return {
    ...LIMITES_PADRAO,
    ...limites,
    tamanhoPorTipoBytes: { ...LIMITES_PADRAO.tamanhoPorTipoBytes, ...limites?.tamanhoPorTipoBytes },
  };
}

/** Os tetos por tipo em texto ("10 MB"), para a dica da área de soltar. @param {Partial<typeof LIMITES_PADRAO> | undefined} limites */
export function limitesEmTexto(limites) {
  const { tamanhoPorTipoBytes } = limitesEfetivos(limites);

  return {
    documento: formatarTamanho(tamanhoPorTipoBytes.documento),
    imagem: formatarTamanho(tamanhoPorTipoBytes.imagem),
    audio: formatarTamanho(tamanhoPorTipoBytes.audio),
  };
}

/**
 * Resposta rápida ao escolher o arquivo (o back confere os bytes e recusa o que o nome esconde).
 *
 * @param {{ name: string, size: number }} arquivo
 * @param {Partial<typeof LIMITES_PADRAO> | undefined} limites
 * @returns {{ ok: true, tipo: string } | { ok: false, motivo: string }}
 */
export function validarArquivoEscolhido(arquivo, limites) {
  const extensao = extensaoDoNome(arquivo?.name);

  if (EXTENSOES_PROIBIDAS.has(extensao)) {
    return { ok: false, motivo: T.erros.executavel };
  }

  const tipo = TIPO_POR_EXTENSAO[extensao];

  if (!tipo) {
    return { ok: false, motivo: T.erros.tipoNaoAceito };
  }

  if (!(arquivo.size > 0)) {
    return { ok: false, motivo: T.erros.vazio };
  }

  const teto = limitesEfetivos(limites).tamanhoPorTipoBytes[tipo];

  if (arquivo.size > teto) {
    return { ok: false, motivo: T.erros.grande(T.tipos[tipo], formatarTamanho(teto)) };
  }

  return { ok: true, tipo };
}

/** Texto separado por vírgula em lista: minúsculas, sem repetição e sem vazios. @param {string} texto */
export function tagsDoTexto(texto) {
  return [
    ...new Set(
      String(texto ?? '')
        .split(',')
        .map((tag) => tag.trim().toLowerCase())
        .filter(Boolean),
    ),
  ];
}

/** @param {string[]} tags */
export const textoDasTags = (tags) => (tags ?? []).join(', ');

/**
 * @param {{ nome: string, quandoEnviar: string, tags: string }} valores
 * @param {Partial<typeof LIMITES_PADRAO> | undefined} limites
 * @returns {{ nome?: string, quandoEnviar?: string, tags?: string }}
 */
export function validarFormulario(valores, limites) {
  const { quandoMaximo, tagsMaximas } = limitesEfetivos(limites);
  const erros = {};

  if (!valores.nome.trim()) {
    erros.nome = T.erros.nomeObrigatorio;
  }

  if (!valores.quandoEnviar.trim()) {
    erros.quandoEnviar = T.erros.quandoObrigatorio;
  } else if (valores.quandoEnviar.length > quandoMaximo) {
    erros.quandoEnviar = T.erros.quandoLimite(quandoMaximo);
  }

  if (tagsDoTexto(valores.tags).length > tagsMaximas) {
    erros.tags = T.erros.tagsDemais(tagsMaximas);
  }

  return erros;
}

/** Valores iniciais do formulário: do arquivo escolhido (novo) ou do item (editar). @param {{ arquivo?: File | null, item?: import('../api/arquivos-enviaveis.api.js').ArquivoEnviavel | null }} origem */
export function valoresIniciais({ arquivo = null, item = null }) {
  return {
    nome: item?.nome ?? nomeSugerido(arquivo?.name ?? ''),
    quandoEnviar: item?.quandoEnviar ?? '',
    tags: textoDasTags(item?.tags ?? []),
  };
}

/** @param {{ nome: string, quandoEnviar: string, tags: string }} valores */
export const corpoDaEdicao = (valores) => ({
  nome: valores.nome.trim(),
  quandoEnviar: valores.quandoEnviar.trim(),
  tags: tagsDoTexto(valores.tags),
});

/**
 * Uso do espaço: texto e porcentagem (0 a 100), sem passar de 100.
 *
 * @param {{ arquivos: number, espacoBytes: number } | undefined} uso
 * @param {Partial<typeof LIMITES_PADRAO> | undefined} limites
 */
export function usoDaBiblioteca(uso, limites) {
  const { arquivos: maxArquivos, espacoBytes: maxEspaco } = limitesEfetivos(limites);
  const arquivos = uso?.arquivos ?? 0;
  const espaco = uso?.espacoBytes ?? 0;

  return {
    arquivos,
    maxArquivos,
    espaco,
    maxEspaco,
    percentual: Math.min(100, Math.round((espaco / maxEspaco) * 100)),
    noLimiteDeArquivos: arquivos >= maxArquivos,
    noLimiteDeEspaco: espaco >= maxEspaco,
    texto: T.uso(arquivos, maxArquivos, formatarTamanho(espaco), formatarTamanho(maxEspaco)),
  };
}

/** @param {import('../api/arquivos-enviaveis.api.js').ArquivoEnviavel[]} itens @param {string} filtro */
export function filtrarArquivos(itens, filtro) {
  if (filtro === FILTROS.ATIVOS) {
    return itens.filter((item) => item.estado === 'ativo');
  }

  if (filtro === FILTROS.ARQUIVADOS) {
    return itens.filter((item) => item.estado === 'arquivado');
  }

  return itens;
}

/** Mais ativos do que o bot enxerga: o aviso aparece. @param {number} ativos */
export const botNaoEnxergaTodos = (ativos) => ativos > ARQUIVOS_NO_PROMPT_DO_BOT;

/**
 * Erro do back no envio: `details.motivo` vira texto próprio; o resto, a mensagem do back.
 *
 * @param {unknown} erro
 * @returns {string | null}
 */
export function mensagemDoErroDoEnvio(erro) {
  if (!erro) {
    return null;
  }

  const motivo = erro instanceof ApiError ? /** @type {any} */ (erro.details)?.motivo : null;
  const porMotivo = {
    executavel_recusado: T.erros.executavel,
    tipo_nao_aceito: T.erros.tipoNaoAceito,
    extensao_nao_bate: T.erros.extensaoNaoBate,
    duplicado: T.erros.duplicado,
    limite_de_arquivos: T.limiteDeArquivos(LIMITES_PADRAO.arquivos),
    limite_de_espaco: T.limiteDeEspaco,
    sem_conteudo: T.erros.vazio,
  };

  if (motivo && porMotivo[motivo]) {
    return porMotivo[motivo];
  }

  return erro instanceof ApiError && erro.message ? erro.message : T.erros.geral;
}

/** O arquivo arrastado: só o primeiro, e avisa se vieram vários. @param {FileList | File[] | null | undefined} lista */
export function primeiroArquivo(lista) {
  const arquivos = Array.from(lista ?? []);

  return { arquivo: arquivos[0] ?? null, varios: arquivos.length > 1 };
}

/** Sem rolagem horizontal: o ícone do tipo. @param {string} tipo */
export const rotuloDoTipo = (tipo) => T.tipos[tipo] ?? tipo;
