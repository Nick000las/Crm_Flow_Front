/**
 * @file Regras puras do grafo v1 das rotinas: saídas, ligações, edição de passos, conversão para o
 * formato do xyflow e leitura dos erros da API.
 */
import { TEXTOS_FLUXO as T } from './fluxo-da-rotina-textos.js';

export const LIMITES_DO_FLUXO = Object.freeze({ nos: 40, arestas: 80, ramos: 5, opcoes: 10 });

export const TIPOS_DE_PASSO = Object.freeze([
  'question',
  'condition',
  'crm_action',
  'schedule_action',
  'ai_handoff_block',
  'human_handoff',
]);

const PADRAO = 'padrao';

/** Primeiro id livre no formato `prefixo_n`. */
export function idLivre(prefixo, usados) {
  const ocupados = new Set(usados);
  let n = 1;

  while (ocupados.has(`${prefixo}_${n}`)) {
    n += 1;
  }

  return `${prefixo}_${n}`;
}

/** @returns {{ id: string, rotulo: string }[]} saídas do passo, na ordem de exibição. */
export function saidasDoNo(no) {
  const dados = no.dados ?? {};

  if (no.tipo === 'human_handoff') {
    return [];
  }

  if (no.tipo === 'condition') {
    return [
      ...(dados.ramos ?? []).map((ramo, i) => ({
        id: ramo.id,
        rotulo: ramo.quando?.trim() || T.saidaSemNome(i + 1),
      })),
      { id: 'senao', rotulo: T.saidaSenao },
    ];
  }

  if (no.tipo === 'question' && dados.resposta?.tipo !== 'livre') {
    return [
      ...(dados.resposta?.opcoes ?? []).map((opcao, i) => ({
        id: opcao.id,
        rotulo: opcao.titulo?.trim() || T.saidaSemNome(i + 1),
      })),
      { id: PADRAO, rotulo: T.saidaOutra },
    ];
  }

  return [{ id: PADRAO, rotulo: T.saidaPadrao }];
}

export const destinoDaSaida = (grafo, de, saida) =>
  grafo.arestas.find((a) => a.de === de && a.saida === saida)?.para ?? '';

/** Uma aresta por (de, saída): ligar de novo troca o destino; `para` vazio desliga. */
export function conectar(grafo, de, saida, para) {
  const outras = grafo.arestas.filter((a) => !(a.de === de && a.saida === saida));

  if (!para || para === de) {
    return { ...grafo, arestas: outras };
  }

  const atual = grafo.arestas.find((a) => a.de === de && a.saida === saida);

  if (!atual && outras.length >= LIMITES_DO_FLUXO.arestas) {
    return grafo;
  }

  const id =
    atual?.id ??
    idLivre(
      'a',
      grafo.arestas.map((a) => a.id),
    );

  return { ...grafo, arestas: [...outras, { id, de, saida, para }] };
}

function dadosIniciais(tipo, ferramentas) {
  if (tipo === 'question') {
    return {
      texto: '',
      campo: null,
      resposta: { tipo: 'livre', rotuloDoBotao: null, opcoes: [] },
    };
  }

  if (tipo === 'condition') {
    return { texto: '', ramos: [{ id: 'ramo_1', quando: '' }] };
  }

  if (tipo === 'crm_action' || tipo === 'schedule_action') {
    const primeira = ferramentas.find((f) => f.tipoDeNo === tipo);

    return { ferramenta: primeira?.nome ?? '', autonomia: 'sombra', instrucao: '', parametros: {} };
  }

  if (tipo === 'ai_handoff_block') {
    return { objetivo: '', ferramentas: [] };
  }

  return { instrucao: '', filaId: null };
}

/** Passo novo abaixo do último. Devolve `{ grafo, id }`; no limite, `id` é `null`. */
export function adicionarNo(grafo, tipo, ferramentas = []) {
  if (grafo.nos.length >= LIMITES_DO_FLUXO.nos) {
    return { grafo, id: null };
  }

  const id = idLivre(
    'passo',
    grafo.nos.map((n) => n.id),
  );
  const y = Math.max(0, ...grafo.nos.map((n) => n.posicao?.y ?? 0)) + 160;
  const x = grafo.nos.at(-1)?.posicao?.x ?? 0;
  const no = { id, tipo, posicao: { x, y }, dados: dadosIniciais(tipo, ferramentas) };

  return { grafo: { ...grafo, nos: [...grafo.nos, no] }, id };
}

/** O início (`trigger`) não sai. */
export function removerNo(grafo, id) {
  if (grafo.nos.find((n) => n.id === id)?.tipo === 'trigger') {
    return grafo;
  }

  return {
    ...grafo,
    nos: grafo.nos.filter((n) => n.id !== id),
    arestas: grafo.arestas.filter((a) => a.de !== id && a.para !== id),
  };
}

/** Troca os dados de um passo e apaga as ligações de saídas que deixaram de existir. */
export function atualizarDados(grafo, id, dados) {
  const nos = grafo.nos.map((n) => (n.id === id ? { ...n, dados: { ...n.dados, ...dados } } : n));
  const no = nos.find((n) => n.id === id);
  const validas = new Set(no ? saidasDoNo(no).map((s) => s.id) : []);

  return {
    ...grafo,
    nos,
    arestas: grafo.arestas.filter((a) => a.de !== id || validas.has(a.saida)),
  };
}

export function moverNo(grafo, id, posicao) {
  const x = Math.round(posicao.x);
  const y = Math.round(posicao.y);

  return { ...grafo, nos: grafo.nos.map((n) => (n.id === id ? { ...n, posicao: { x, y } } : n)) };
}

/** Resumo de uma linha do passo (texto principal). */
export function resumoDoNo(no, ferramentas = []) {
  const d = no.dados ?? {};
  const acao = ferramentas.find((f) => f.nome === d.ferramenta);
  const texto =
    d.texto || d.quandoUsar || d.objetivo || d.instrucao || acao?.titulo || d.ferramenta;

  return texto?.trim() || T.semTexto;
}

/** `Pergunta 2`: tipo e posição na lista, para nomes únicos e legíveis. */
export function nomeDoNo(grafo, id) {
  const indice = grafo.nos.findIndex((n) => n.id === id);
  const no = grafo.nos[indice];

  return no ? `${indice + 1}. ${T.tipos[no.tipo] ?? no.tipo}` : id;
}

/** Agrupa itens da API por passo; item só com `arestaId` cai no passo de origem. */
export function itensPorNo(grafo, itens = []) {
  const porNo = {};
  const gerais = [];

  // A prévia e o erro da gravação podem repetir o mesmo item.
  const unicos = new Map(
    itens.map((item) => [`${item.noId}|${item.arestaId}|${item.campo}|${item.mensagem}`, item]),
  );

  for (const item of unicos.values()) {
    const id = item.noId ?? grafo?.arestas.find((a) => a.id === item.arestaId)?.de;

    if (id && grafo?.nos.some((n) => n.id === id)) {
      (porNo[id] ??= []).push(item);
    } else {
      gerais.push(item);
    }
  }

  return { porNo, gerais };
}

/** Nós e arestas no formato do xyflow. */
export function paraXyflow(grafo, { erros = {}, selecionado = null, ferramentas = [] } = {}) {
  const nodes = grafo.nos.map((no, i) => ({
    id: no.id,
    type: 'passo',
    position: no.posicao ?? { x: 0, y: i * 160 },
    selected: no.id === selecionado,
    ariaLabel: `${nomeDoNo(grafo, no.id)}: ${resumoDoNo(no, ferramentas)}`,
    data: {
      titulo: nomeDoNo(grafo, no.id),
      resumo: resumoDoNo(no, ferramentas),
      saidas: saidasDoNo(no),
      entrada: no.tipo !== 'trigger',
      erros: erros[no.id]?.length ?? 0,
    },
  }));
  const edges = grafo.arestas.map((a) => ({
    id: a.id,
    source: a.de,
    sourceHandle: a.saida,
    target: a.para,
  }));

  return { nodes, edges };
}

/** O desenho para abrir: o do rascunho (nenhum, se ele é só texto); sem rascunho, o publicado. */
export const grafoSalvo = (dados) =>
  (dados?.rascunho ? dados.rascunho.grafo : dados?.publicado?.grafo) ?? null;

/** Campos que a ação do passo usa, conforme o catálogo do back. */
export const parametrosDaAcao = (ferramentas, nome) =>
  ferramentas.find((f) => f.nome === nome)?.parametros ?? [];

/** Troca o tipo de resposta: botões não têm descrição e texto livre não tem opções. */
export function trocarTipoDaResposta(resposta, tipo) {
  const atuais = resposta.opcoes ?? [];

  if (tipo === 'livre') {
    return { ...resposta, tipo, opcoes: [] };
  }

  const opcoes = atuais.length > 0 ? atuais : [{ id: 'op_1', titulo: '', descricao: null }];

  return {
    ...resposta,
    tipo,
    opcoes: tipo === 'botoes' ? opcoes.map((o) => ({ ...o, descricao: null })) : opcoes,
  };
}

/**
 * Lê o erro de salvar ou publicar (`400 FLUXO_INVALIDO`, `400` com `fields` e os `409`). Na
 * conferência, `details.avisos` é a contagem; o texto vem de `details.inconsistencias`.
 */
export function lerErroDoFluxo(error) {
  const detalhes = error?.details ?? {};
  const codigo = detalhes.codigo ?? null;
  const inconsistencias = detalhes.inconsistencias ?? [];
  const comMensagem = (severidade) =>
    inconsistencias
      .filter((item) => item.severidade === severidade)
      .map((item) => ({ codigo: item.regra, mensagem: item.oQue }));
  const itens = detalhes.erros ?? detalhes.pendencias ?? [];
  const porCodigo = {
    FLUXO_INVALIDO: T.fluxoInvalido,
    FLUXO_INCOMPLETO: T.incompleto,
    RASCUNHO_DESATUALIZADO: T.conflitoRascunho,
    versao_desatualizada: T.conflitoVersao,
    CONFERENCIA_BLOQUEIA: T.bloqueio,
  };

  const mensagem = porCodigo[codigo] ?? error?.message ?? T.erroGeral;
  const doCampo = new Set(Object.values(error?.fields ?? {}).flat());

  doCampo.delete(mensagem);

  return {
    codigo,
    itens,
    avisos: comMensagem('avisa'),
    bloqueios: comMensagem('bloqueia'),
    campos: [...doCampo],
    mensagem,
    recarregar: codigo === 'RASCUNHO_DESATUALIZADO' || codigo === 'versao_desatualizada',
  };
}
