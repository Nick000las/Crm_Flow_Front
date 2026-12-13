/**
 * @file Exportação de dados (Negócio M5): tipos, corpo dos filtros de oportunidades e tarefas
 * (datas no dia de Brasília), itens de coluna vindos de `/crm/export/colunas`, leitura dos erros
 * e resumo do filtro registrado. Puro.
 */

export const TIPOS_EXPORTACAO = Object.freeze({
  pessoas: Object.freeze({ rotulo: 'Pessoas', arquivo: 'leads', rota: '/crm/export' }),
  oportunidades: Object.freeze({
    rotulo: 'Oportunidades',
    arquivo: 'oportunidades',
    rota: '/crm/export/oportunidades',
  }),
  tarefas: Object.freeze({ rotulo: 'Tarefas', arquivo: 'tarefas', rota: '/crm/export/tarefas' }),
});

export const SITUACOES_OPORTUNIDADE = Object.freeze([
  { valor: 'aberto', rotulo: 'Abertas' },
  { valor: 'ganho', rotulo: 'Ganhas' },
  { valor: 'perdido', rotulo: 'Perdidas' },
]);

export const SITUACOES_TAREFA = Object.freeze([
  { valor: 'pendente', rotulo: 'Pendentes' },
  { valor: 'concluida', rotulo: 'Concluídas' },
]);

/** Limite por arquivo, espelho do back. */
export const MAX_LINHAS_EXPORTACAO = 10_000;

export const TAMANHO_REGISTRO = 100;

const DATA_ISO = /^\d{4}-\d{2}-\d{2}$/;

/** `AAAA-MM-DD` → início do dia em Brasília; inválida → `undefined`. */
export function inicioDoDia(dia) {
  return DATA_ISO.test(dia ?? '') ? `${dia}T00:00:00.000-03:00` : undefined;
}

/** `AAAA-MM-DD` → fim do dia em Brasília; inválida → `undefined`. */
export function fimDoDia(dia) {
  return DATA_ISO.test(dia ?? '') ? `${dia}T23:59:59.999-03:00` : undefined;
}

function semVazios(objeto) {
  return Object.fromEntries(
    Object.entries(objeto).filter(
      ([, valor]) => valor !== undefined && valor !== null && valor !== '',
    ),
  );
}

/** Colunas de `/crm/export/colunas` → checklist, todas marcadas, na ordem padrão. */
export function itensDeColunas(colunas) {
  return (Array.isArray(colunas) ? colunas : []).map(({ chave, label }) => ({
    chave,
    label,
    marcada: true,
  }));
}

/**
 * @param {{ pipelineId?: string, status?: string, situacao?: string, responsavelId?: string,
 *   criadoDe?: string, criadoAte?: string }} valores datas em `AAAA-MM-DD`
 */
export function corpoDoFiltroDeOportunidades(valores = {}) {
  return semVazios({
    pipelineId: valores.pipelineId,
    // A chave de etapa só faz sentido dentro de um pipeline (pode repetir entre eles).
    status: valores.pipelineId ? valores.status : undefined,
    situacao: valores.situacao,
    responsavelId: valores.responsavelId,
    criadoDe: inicioDoDia(valores.criadoDe),
    criadoAte: fimDoDia(valores.criadoAte),
  });
}

/**
 * @param {{ tipo?: string, situacao?: string, autorId?: string, agendadaDe?: string,
 *   agendadaAte?: string }} valores datas em `AAAA-MM-DD`
 */
export function corpoDoFiltroDeTarefas(valores = {}) {
  return semVazios({
    tipo: valores.tipo,
    situacao: valores.situacao,
    autorId: valores.autorId,
    agendadaDe: inicioDoDia(valores.agendadaDe),
    agendadaAte: fimDoDia(valores.agendadaAte),
  });
}

/**
 * Sem CSV (`crm.massa`) o formato não vai: o back só gera xlsx. Filtro vazio não vai.
 *
 * @param {{ colunas: string[], formato?: string, filtro?: object, comCsv?: boolean }} pedido
 */
export function corpoDaExportacao({ colunas, formato, filtro, comCsv = false }) {
  const temFiltro = filtro && Object.keys(filtro).length > 0;

  return {
    colunas,
    ...(comCsv && formato && { formato }),
    ...(temFiltro && { filtro }),
  };
}

/**
 * Mensagem própria para os erros do export; `null` deixa o texto do back.
 *
 * @param {unknown} erro
 * @param {{ chave: string, label: string }[]} [colunas] para dar nome às indisponíveis
 */
export function mensagemDoErroDeExportacao(erro, colunas = []) {
  if (!erro || typeof erro !== 'object') {
    return null;
  }

  if (erro.code === 'EXPORTACAO_NAO_PERMITIDA') {
    return 'Peça ao dono da conta para liberar a exportação para você.';
  }

  const indisponiveis = erro.code === 'VALIDATION_ERROR' ? erro.fields?.colunas : null;

  if (Array.isArray(indisponiveis) && indisponiveis.length > 0) {
    const rotulos = new Map(colunas.map((coluna) => [coluna.chave, coluna.label]));
    const nomes = indisponiveis.map((chave) => rotulos.get(chave) ?? chave);

    return `Estas colunas não estão disponíveis para você: ${nomes.join(', ')}.`;
  }

  return null;
}

const ROTULOS_DO_FILTRO = Object.freeze({
  busca: 'busca',
  situacao: 'situação',
  pipelineId: 'pipeline',
  status: 'etapa',
  responsavelId: 'responsável',
  criadoDe: 'criada de',
  criadoAte: 'criada até',
  tipo: 'tipo',
  autorId: 'autor',
  agendadaDe: 'agendada de',
  agendadaAte: 'agendada até',
});

const OMITIDO = '[omitido]';
const CHAVES_COM_VALOR = new Set(['situacao', 'tipo']);

/**
 * Filtro registrado → texto curto. Os ids e datas não dizem nada na tabela: mostra só a chave;
 * situação e tipo vão com o valor. `[omitido]` (busca e filtros de campo) vira "(omitido)".
 *
 * @param {Record<string, unknown> | null | undefined} filtro
 */
export function resumirFiltroRegistrado(filtro) {
  if (!filtro || typeof filtro !== 'object') {
    return 'Sem filtro';
  }

  const partes = Object.entries(filtro)
    .filter(([, valor]) => valor !== undefined && valor !== null && valor !== '')
    .map(([chave, valor]) => {
      const rotulo = ROTULOS_DO_FILTRO[chave] ?? chave;

      if (valor === OMITIDO) {
        return `${rotulo} (omitido)`;
      }

      return CHAVES_COM_VALOR.has(chave) && typeof valor === 'string'
        ? `${rotulo}: ${valor}`
        : rotulo;
    });

  return partes.length > 0 ? partes.join(' · ') : 'Sem filtro';
}

/** Rótulo do tipo registrado. */
export function rotuloDoTipoDeExportacao(tipo) {
  return TIPOS_EXPORTACAO[tipo]?.rotulo ?? String(tipo ?? '—');
}

/** Fim da janela de exportação depois do cancelamento (M5), ou `null`. */
export function janelaDeExportacao(user) {
  const ate = user?.janelaExportacao?.ate;

  return typeof ate === 'string' && ate ? ate : null;
}
