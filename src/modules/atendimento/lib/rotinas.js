/**
 * @file Regras puras das rotinas do bot (S2-A02): valores do formulário, validação por passo
 * espelhando os limites do back, corpo do POST/PUT, ordem da lista, autonomia efetiva e leitura
 * dos erros da API (campo certo e códigos 409).
 */
import { ApiError } from '../../../services/api-error.js';
import { ROTAS_ATENDIMENTO } from '../constants.js';
import { ehConsulta } from './autonomia.js';
import { corpoDasInterativas, validarInterativas, valoresDasInterativas } from './interativas.js';
import { TEXTOS_ROTINAS as T } from './rotinas-textos.js';

/** O desenho da rotina. @param {string} id */
export const caminhoDoFluxo = (id) =>
  `${ROTAS_ATENDIMENTO.CONFIGURACOES}/rotinas/${encodeURIComponent(id)}/fluxo`;

/** Limites do contrato, usados até a lista chegar (ela traz os valores vigentes em `limites`). */
export const LIMITES_PADRAO_DAS_ROTINAS = Object.freeze({
  rotinas: 30,
  ativas: 10,
  titulo: 80,
  quandoUsar: 300,
  passos: 4000,
  quandoTermina: 300,
  ferramentas: 10,
  tituloMinimo: 3,
  quandoUsarMinimo: 10,
  passosMinimo: 20,
});

export const AO_TERMINAR = Object.freeze({
  VOLTAR_AO_FLUXO: 'voltar_ao_fluxo',
  TRANSBORDAR: 'transbordar',
});

/** Autonomias do tenant e da rotina, da mais restrita para a mais livre. */
export const AUTONOMIAS = Object.freeze({
  DESLIGADO: 'desligado',
  SOMBRA: 'sombra',
  AUTONOMO: 'autonomo',
});

/** Autonomias que a rotina pode escolher: ela só restringe, nunca libera "Nunca faz". */
export const AUTONOMIAS_DA_ROTINA = Object.freeze([AUTONOMIAS.SOMBRA, AUTONOMIAS.AUTONOMO]);

const NIVEL = Object.freeze({
  [AUTONOMIAS.DESLIGADO]: 0,
  [AUTONOMIAS.SOMBRA]: 1,
  [AUTONOMIAS.AUTONOMO]: 2,
});

/** Passos do assistente e os campos de cada um (a ordem define o foco no primeiro inválido). */
export const PASSOS_DO_ASSISTENTE = Object.freeze([
  Object.freeze({ indice: 0, campos: Object.freeze(['titulo', 'quandoUsar']) }),
  Object.freeze({
    indice: 1,
    campos: Object.freeze(['passos', 'interativas', 'quandoTermina', 'aoTerminar']),
  }),
  Object.freeze({ indice: 2, campos: Object.freeze(['ferramentas']) }),
  Object.freeze({ indice: 3, campos: Object.freeze([]) }),
]);

/** @param {Partial<typeof LIMITES_PADRAO_DAS_ROTINAS> | undefined | null} limites */
export const limitesDasRotinas = (limites) => ({ ...LIMITES_PADRAO_DAS_ROTINAS, ...limites });

/**
 * O texto do dono. Com a ferramenta, `autonomo` só é "Faz sozinho" nas consultas.
 *
 * @param {string} autonomia
 * @param {string} [nome]
 */
export const rotuloDaAutonomia = (autonomia, nome) => {
  const valor =
    autonomia === AUTONOMIAS.AUTONOMO && !ehConsulta(nome) ? AUTONOMIAS.SOMBRA : autonomia;

  return T.autonomias[valor] ?? T.autonomias.desligado;
};

/** O que a tela deixa escolher na rotina ou no passo do fluxo, por ferramenta. */
export const autonomiasParaEscolher = (nome) =>
  ehConsulta(nome) ? AUTONOMIAS_DA_ROTINA : Object.freeze([AUTONOMIAS.SOMBRA]);

/** O valor selecionado na tela; o salvo não muda. */
export const autonomiaNaTela = (nome, autonomia) =>
  autonomia === AUTONOMIAS.AUTONOMO && !ehConsulta(nome) ? AUTONOMIAS.SOMBRA : autonomia;

/**
 * O que vale de fato: o menor entre a autonomia da rotina e a do tenant. Sem uma delas,
 * a mais restrita ("Nunca faz") vale.
 *
 * @param {string | undefined | null} daRotina
 * @param {string | undefined | null} doTenant
 * @returns {string}
 */
export function autonomiaEfetiva(daRotina, doTenant) {
  const nivelRotina = NIVEL[daRotina] ?? 0;
  const nivelTenant = NIVEL[doTenant] ?? 0;
  const menor = Math.min(nivelRotina, nivelTenant);

  return Object.keys(NIVEL).find((chave) => NIVEL[chave] === menor) ?? AUTONOMIAS.DESLIGADO;
}

/**
 * @typedef {{ nome: string, autonomia: string }} FerramentaDaRotina
 * @typedef {{
 *   titulo: string, quandoUsar: string, passos: string, quandoTermina: string,
 *   aoTerminar: string, ferramentas: FerramentaDaRotina[],
 *   interativas: import('./interativas').InterativaDoFormulario[],
 * }} ValoresDaRotina
 */

/** @returns {ValoresDaRotina} */
export const valoresVazios = () => ({
  titulo: '',
  quandoUsar: '',
  passos: '',
  quandoTermina: '',
  aoTerminar: AO_TERMINAR.VOLTAR_AO_FLUXO,
  ferramentas: [],
  interativas: [],
});

/**
 * Valores do formulário a partir da rotina do back (edição) ou vazios (nova).
 *
 * @param {object | null | undefined} rotina
 * @returns {ValoresDaRotina}
 */
export function valoresDaRotina(rotina) {
  if (!rotina) {
    return valoresVazios();
  }

  return {
    titulo: rotina.titulo ?? '',
    quandoUsar: rotina.quandoUsar ?? '',
    passos: rotina.passos ?? '',
    quandoTermina: rotina.quandoTermina ?? '',
    aoTerminar: rotina.aoTerminar ?? AO_TERMINAR.VOLTAR_AO_FLUXO,
    ferramentas: (rotina.ferramentas ?? []).map(({ nome, autonomia }) => ({ nome, autonomia })),
    interativas: valoresDasInterativas(rotina.interativas),
  };
}

/**
 * Valores do formulário a partir de um modelo pronto do back (S2-A11): só preenche o assistente;
 * a rotina nasce desativada e nada é gravado até o dono salvar.
 *
 * @param {{ titulo: string, quandoUsar: string, passos: string, quandoTermina?: string | null,
 *   aoTerminar?: string, ferramentas?: FerramentaDaRotina[], interativas?: unknown[] }} modelo
 * @returns {ValoresDaRotina}
 */
export const valoresDoModelo = (modelo) =>
  valoresDaRotina({ ...modelo, ferramentas: modelo.ferramentas ?? [] });

/**
 * Erros dos campos de um passo (`{ campo: mensagem }`); vazio quando vale. Espelha o back só
 * para dar retorno antes do envio: a regra de verdade é a da API.
 *
 * @param {number} indice passo 0 a 3
 * @param {ValoresDaRotina} valores
 * @param {Partial<typeof LIMITES_PADRAO_DAS_ROTINAS>} [limitesDaApi]
 * @returns {Record<string, string>}
 */
export function validarPasso(indice, valores, limitesDaApi) {
  const l = limitesDasRotinas(limitesDaApi);
  const erros = {};

  if (indice === 0) {
    const titulo = valores.titulo.trim();
    const quandoUsar = valores.quandoUsar.trim();

    if (titulo.length < l.tituloMinimo) {
      erros.titulo = T.erroTituloObrigatorio(l.tituloMinimo);
    } else if (titulo.length > l.titulo) {
      erros.titulo = T.erroTituloLongo(l.titulo);
    }

    if (quandoUsar.length < l.quandoUsarMinimo) {
      erros.quandoUsar = T.erroQuandoUsarCurto(l.quandoUsarMinimo);
    } else if (quandoUsar.length > l.quandoUsar) {
      erros.quandoUsar = T.erroQuandoUsarLongo(l.quandoUsar);
    }
  }

  if (indice === 1) {
    const passos = valores.passos.trim();

    if (passos.length < l.passosMinimo) {
      erros.passos = T.erroPassosCurto(l.passosMinimo);
    } else if (passos.length > l.passos) {
      erros.passos = T.erroPassosLongo(l.passos);
    }

    if (valores.quandoTermina.trim().length > l.quandoTermina) {
      erros.quandoTermina = T.erroQuandoTerminaLongo(l.quandoTermina);
    }

    if (!Object.values(AO_TERMINAR).includes(valores.aoTerminar)) {
      erros.aoTerminar = T.erroAoTerminar;
    }

    Object.assign(erros, validarInterativas(valores.interativas, l.interativas));
  }

  if (indice === 2 && valores.ferramentas.length > l.ferramentas) {
    erros.ferramentas = T.erroFerramentasMuitas(l.ferramentas);
  }

  return erros;
}

/** Erros de todos os passos juntos. */
export function validarTudo(valores, limitesDaApi) {
  return PASSOS_DO_ASSISTENTE.reduce(
    (erros, passo) => ({ ...erros, ...validarPasso(passo.indice, valores, limitesDaApi) }),
    {},
  );
}

/** Passo (0 a 3) onde mora o campo, ou `null` se o campo não pertence a nenhum. */
export function passoDoCampo(campo) {
  return PASSOS_DO_ASSISTENTE.find((passo) => passo.campos.includes(campo))?.indice ?? null;
}

/** Primeiro campo com erro, na ordem do assistente. */
export function primeiroCampoComErro(erros) {
  return (
    PASSOS_DO_ASSISTENTE.flatMap((passo) => passo.campos).find((campo) => erros[campo]) ?? null
  );
}

/**
 * Corpo do POST, do PUT e da prévia (o PUT leva `versao`, a prévia leva `id` se editando).
 *
 * @param {ValoresDaRotina} valores
 * @param {{ versao?: number, id?: string }} [extras]
 */
export function corpoDaRotina(valores, extras = {}) {
  const corpo = {
    titulo: valores.titulo.trim(),
    quandoUsar: valores.quandoUsar.trim(),
    passos: valores.passos.trim(),
    quandoTermina: valores.quandoTermina.trim() || null,
    aoTerminar: valores.aoTerminar,
    ferramentas: valores.ferramentas.map(({ nome, autonomia }) => ({ nome, autonomia })),
    interativas: corpoDasInterativas(valores.interativas),
  };

  if (extras.versao !== undefined) {
    corpo.versao = extras.versao;
  }

  if (extras.id !== undefined) {
    corpo.id = extras.id;
  }

  return corpo;
}

/**
 * Ativas primeiro, depois por título (pt-BR, sem diferenciar maiúsculas). Mesma ordem do back,
 * para a lista não pular depois de ativar ou desativar.
 *
 * @template {{ ativa: boolean, titulo: string }} R
 * @param {R[]} rotinas
 * @returns {R[]}
 */
export function ordenarRotinas(rotinas) {
  return [...rotinas].sort(
    (a, b) =>
      Number(b.ativa) - Number(a.ativa) ||
      a.titulo.localeCompare(b.titulo, 'pt-BR', { sensitivity: 'base' }),
  );
}

/** @param {{ ativa: boolean }[]} rotinas */
export const contarAtivas = (rotinas) => rotinas.filter((rotina) => rotina.ativa).length;

/**
 * Ferramentas para o passo 3: o catálogo do tenant mais as que a rotina já usa e que sumiram
 * do catálogo (marcadas `sumiu`, para o dono tirá-las).
 *
 * @param {{ nome: string, descricao?: string, autonomia?: string }[]} catalogo
 * @param {FerramentaDaRotina[]} selecionadas
 */
export function ferramentasParaEscolher(catalogo, selecionadas) {
  const doCatalogo = catalogo.map((item) => ({ ...item, sumiu: false }));
  const nomes = new Set(catalogo.map((item) => item.nome));
  const orfas = selecionadas
    .filter((item) => !nomes.has(item.nome))
    .map((item) => ({
      nome: item.nome,
      descricao: '',
      autonomia: AUTONOMIAS.DESLIGADO,
      sumiu: true,
    }));

  return [...doCatalogo, ...orfas];
}

/** Liga ou desliga uma ferramenta na rotina; ao ligar, começa em "Pede minha aprovação". */
export function alternarFerramenta(ferramentas, nome, ligada) {
  if (!ligada) {
    return ferramentas.filter((item) => item.nome !== nome);
  }

  if (ferramentas.some((item) => item.nome === nome)) {
    return ferramentas;
  }

  return [...ferramentas, { nome, autonomia: AUTONOMIAS.SOMBRA }];
}

/** Muda a autonomia da rotina numa ferramenta (só valores que a rotina pode escolher). */
export function definirAutonomia(ferramentas, nome, autonomia) {
  if (!AUTONOMIAS_DA_ROTINA.includes(autonomia)) {
    return ferramentas;
  }

  return ferramentas.map((item) => (item.nome === nome ? { ...item, autonomia } : item));
}

/** `fields.<campo>` do back pode vir como lista ou texto: a primeira mensagem. */
function primeiraMensagem(valor) {
  return Array.isArray(valor) ? (valor[0] ?? null) : (valor ?? null);
}

/** Campos do contrato que viram erro de campo. */
const CAMPOS_DO_CONTRATO = Object.freeze([
  'titulo',
  'quandoUsar',
  'passos',
  'quandoTermina',
  'aoTerminar',
  'ferramentas',
  'interativas',
]);

/**
 * Lê o erro do back: mensagens por campo (`porCampo`), o passo a mostrar, e uma mensagem geral
 * quando não é de campo. Códigos 409 de `error.details.codigo` viram texto que diz o que fazer.
 *
 * @param {unknown} error
 * @param {Partial<typeof LIMITES_PADRAO_DAS_ROTINAS>} [limitesDaApi]
 * @returns {{
 *   porCampo: Record<string, string>,
 *   geral: string | null,
 *   codigo: string | null,
 *   passo: number | null,
 *   erro: ApiError | null,
 * }}
 */
export function lerErroDaRotina(error, limitesDaApi) {
  if (!error) {
    return { porCampo: {}, geral: null, codigo: null, passo: null, erro: null };
  }

  const l = limitesDasRotinas(limitesDaApi);
  const apiError = error instanceof ApiError ? error : null;
  const fields = apiError?.fields ?? {};
  const detalhes = /** @type {{ codigo?: string } | undefined} */ (apiError?.details);
  const codigo = typeof detalhes?.codigo === 'string' ? detalhes.codigo : null;
  const porCampo = {};

  for (const campo of CAMPOS_DO_CONTRATO) {
    // `interativas.0.opcoes.1.titulo` e afins entram no bloco "Botões ou lista".
    const chave = Object.keys(fields).find(
      (nome) => nome === campo || nome.startsWith(`${campo}.`),
    );
    const mensagem = primeiraMensagem(chave ? fields[chave] : undefined);

    if (mensagem) {
      porCampo[campo] = mensagem;
    }
  }

  let geral = null;

  if (codigo === 'titulo_repetido') {
    porCampo.titulo ??= T.tituloRepetido;
  } else if (codigo === 'limite_de_rotinas') {
    geral = T.limiteDeRotinas(l.rotinas);
  } else if (codigo === 'limite_de_ativas') {
    geral = T.limiteDeAtivas(l.ativas);
  } else if (codigo === 'versao_desatualizada') {
    geral = T.versaoDesatualizada;
  } else if (Object.keys(porCampo).length === 0) {
    geral = apiError?.message ?? T.erroSalvarGeral;
  }

  const primeiro = primeiroCampoComErro(porCampo);

  return {
    porCampo,
    geral,
    codigo,
    passo: primeiro ? passoDoCampo(primeiro) : null,
    erro: apiError,
  };
}
