/**
 * @file Regras puras da autonomia do bot (S2-A08/S2-A10, S3-A07): níveis e rótulos (com
 * "Passa para a equipe", o antigo "Bloqueado"), opções habilitadas por teto, bloqueio e pelos
 * níveis que cada item aceita, validação do teto de desconto, aplicação otimista e histórico.
 */
import { TEXTOS_AUTONOMIA as T } from './autonomia-textos.js';

/** Do mais livre ao mais restrito, na ordem em que aparecem na tela. */
export const NIVEIS_DE_AUTONOMIA = Object.freeze(['autonomo', 'sombra', 'bloqueado', 'desligado']);

/**
 * Consultas: as únicas em que `autonomo` roda hoje sem aprovação (laço de leitura do back). No resto,
 * enquanto não há modo automático, tudo espera a equipe: "Faz sozinho" não é oferecido.
 */
const CONSULTAS = Object.freeze(['consultar_disponibilidade', 'consultar_status_do_pedido']);

/** @param {string} nome */
export const ehConsulta = (nome) => CONSULTAS.includes(nome);

const niveisAceitos = (item) => (Array.isArray(item.niveis) ? item.niveis : NIVEIS_DE_AUTONOMIA);

/** `autonomo` fora das consultas, num item que tem "Pede minha aprovação" para mostrar no lugar. */
const escondeFazSozinho = (item) =>
  !ehConsulta(item.nome) && niveisAceitos(item).includes('sombra');

/** O nível selecionado na tela. Só mostra: o valor salvo não é regravado. */
export const nivelNaTela = (item) =>
  item.autonomia === 'autonomo' && escondeFazSozinho(item) ? 'sombra' : item.autonomia;

/** Níveis que não executam nada: valem mesmo sem teto de desconto. */
const NIVEIS_QUE_NAO_EXECUTAM = Object.freeze(['bloqueado', 'desligado']);

/** S3-A07: o item é um assunto (preço, desconto), não uma ação que o bot pede. */
export const ehAssunto = (item) => item?.tipo === 'assunto';

/** Os grupos da tela e as ações de cada um, na ordem em que aparecem. Ação nova cai em "Conversa". */
const ACOES_POR_GRUPO = Object.freeze({
  conversa: Object.freeze(['transferir_para_equipe', 'etiquetar', 'enviar_arquivo']),
  agenda: Object.freeze([
    'consultar_disponibilidade',
    'agendar_horario',
    'confirmar_agendamento',
    'remarcar_agendamento',
    'cancelar_agendamento',
    'entrar_na_lista_de_espera',
  ]),
  orcamento: Object.freeze([
    'informar_preco',
    'aplicar_desconto',
    'montar_orcamento',
    'enviar_orcamento',
    'registrar_aceite_do_orcamento',
  ]),
  crm: Object.freeze([
    'mover_etapa',
    'criar_tarefa',
    'atribuir_responsavel',
    'abrir_card_servico',
    'consultar_status_do_pedido',
  ]),
});

/**
 * As ações e os assuntos por grupo, sem os grupos vazios.
 *
 * @template {{ nome: string }} T
 * @param {T[]} itens
 * @returns {{ chave: string, itens: T[] }[]}
 */
export function agruparAcoes(itens) {
  const conhecidas = new Set(Object.values(ACOES_POR_GRUPO).flat());

  return Object.entries(ACOES_POR_GRUPO)
    .map(([chave, nomes]) => ({
      chave,
      itens: [
        ...nomes.flatMap((nome) => itens.filter((item) => item.nome === nome)),
        ...(chave === 'conversa' ? itens.filter((item) => !conhecidas.has(item.nome)) : []),
      ],
    }))
    .filter((grupo) => grupo.itens.length > 0);
}

/** A ação também depende de uma chave do CRM (`acaoC2`)? Com ela desligada, o back recusa. */
export const ACESSO_AO_CRM = Object.freeze({
  OK: 'ok',
  FALTA_LIBERAR: 'falta_liberar',
  INDISPONIVEL: 'indisponivel',
});

/**
 * Só avisa quando o dono quer que o bot faça (não em "Passa para a equipe" nem "Nunca faz").
 *
 * @param {{ acaoC2?: string | null, autonomia: string }} item
 * @param {{ temAcesso: boolean, acoes?: { acao: string, permitido: boolean }[] }} crm `acoes` ausente =
 *   ainda não leu: não afirma nada.
 */
export function acessoDaAcaoAoCrm(item, { temAcesso, acoes }) {
  if (!item.acaoC2 || NIVEIS_QUE_NAO_EXECUTAM.includes(item.autonomia)) {
    return ACESSO_AO_CRM.OK;
  }

  if (!temAcesso) {
    return ACESSO_AO_CRM.INDISPONIVEL;
  }

  const chave = acoes?.find((acao) => acao.acao === item.acaoC2);

  return chave && chave.permitido !== true ? ACESSO_AO_CRM.FALTA_LIBERAR : ACESSO_AO_CRM.OK;
}

/** @param {string} nivel */
export const rotuloDoNivel = (nivel) => T.niveis[nivel] ?? nivel;

/** O rótulo do nível numa ação: `autonomo` só é "Faz sozinho" nas consultas. */
export const rotuloDoNivelDaAcao = (nome, nivel) =>
  rotuloDoNivel(nivel === 'autonomo' && !ehConsulta(nome) ? 'sombra' : nivel);

/**
 * Motivo por extenso de "Faz sozinho" estar indisponível por causa do teto, ou `null`.
 *
 * @param {{ autonomiaMaxima?: string, limite?: string | null }} item
 * @returns {string | null}
 */
export function textoDoTeto(item) {
  if (item.autonomiaMaxima === 'autonomo') {
    return null;
  }

  if (item.limite === 'irreversivel') {
    return T.limiteIrreversivel;
  }

  if (item.limite === 'sempre_pede_aprovacao') {
    return T.limiteSempreAprova;
  }

  return T.limiteGenerico;
}

/** Ação de desconto sem teto definido: só "Nunca faz" e "Passa para a equipe" são permitidos. */
export const estaBloqueadaPorDesconto = (item) => item.bloqueio === 'sem_teto_de_desconto';

/** S3-A07: o desconto como assunto, sem teto: "Faz sozinho" fica indisponível. */
export const semTetoParaFazerSozinho = (item) => item?.semTetoParaFazerSozinho === true;

/**
 * As opções do item, cada uma com `habilitada` e, quando não, o `motivo`. O back diz os níveis que
 * o item aceita (`niveis`); sem a lista (resposta antiga), valem os quatro.
 *
 * @param {object} item  ferramenta ou assunto da API
 * @returns {{ valor: string, rotulo: string, habilitada: boolean, motivo: string | null }[]}
 */
export function opcoesDaAcao(item) {
  const bloqueada = estaBloqueadaPorDesconto(item);
  const limitada = item.autonomiaMaxima !== 'autonomo';
  const aceitos = niveisAceitos(item).filter(
    (valor) => valor !== 'autonomo' || !escondeFazSozinho(item),
  );

  return NIVEIS_DE_AUTONOMIA.filter((valor) => aceitos.includes(valor)).map((valor) => {
    let motivo = null;

    if (bloqueada && !NIVEIS_QUE_NAO_EXECUTAM.includes(valor)) {
      motivo = T.semTetoAviso;
    } else if (valor === 'autonomo' && semTetoParaFazerSozinho(item)) {
      motivo = T.semTetoAssunto;
    } else if (limitada && valor === 'autonomo') {
      motivo = textoDoTeto(item);
    }

    return {
      valor,
      rotulo: rotuloDoNivelDaAcao(item.nome, valor),
      habilitada: motivo === null,
      motivo,
    };
  });
}

/**
 * Troca o nível de uma ação sem mexer no resto.
 *
 * @param {any} atual  resposta do GET (ou `undefined`)
 * @param {string} nome
 * @param {string} autonomia
 */
export function aplicarAutonomia(atual, nome, autonomia) {
  if (!atual) {
    return atual;
  }

  return {
    ...atual,
    itens: atual.itens.map((item) => (item.nome === nome ? { ...item, autonomia } : item)),
  };
}

/** @param {any} atual @param {boolean} ligado */
export function aplicarObservacao(atual, ligado) {
  return atual ? { ...atual, observacao: { ...atual.observacao, ligado } } : atual;
}

/**
 * Valida o texto do teto. Em branco = sem teto (`valor: null`, válido). Aceita vírgula ou ponto.
 *
 * @param {string} texto
 * @returns {{ valor: number | null, erro: string | null }}
 */
export function validarPercentual(texto) {
  const limpo = String(texto ?? '')
    .trim()
    .replace(',', '.');

  if (limpo === '') {
    return { valor: null, erro: null };
  }

  if (!/^\d+(\.\d+)?$/.test(limpo)) {
    return { valor: null, erro: T.tetoErroNumero };
  }

  if (!/^\d+(\.\d{1,2})?$/.test(limpo)) {
    return { valor: null, erro: T.tetoErroCasas };
  }

  const valor = Number(limpo);

  return valor > 100 ? { valor: null, erro: T.tetoErroFaixa } : { valor, erro: null };
}

/** Texto do campo para o valor salvo (`null` vira em branco; decimal com vírgula). */
export const textoDoPercentual = (valor) =>
  valor === null || valor === undefined ? '' : String(valor).replace('.', ',');

/**
 * Corpo do PUT do teto. Preserva o teto por produto, que esta tela não edita.
 *
 * @param {number | null} percentualMaximo
 * @param {{ produtoId: string, percentualMaximo: number }[]} [porProduto]
 */
export const corpoDoTeto = (percentualMaximo, porProduto) => ({
  percentualMaximo,
  ...(porProduto ? { porProduto } : {}),
});

/** "11/12 14:30" no horário local; texto vazio se a data for inválida. */
export function formatarQuando(iso) {
  const data = new Date(iso);

  if (!iso || Number.isNaN(data.getTime())) {
    return '';
  }

  const dois = (n) => String(n).padStart(2, '0');

  return `${dois(data.getDate())}/${dois(data.getMonth() + 1)} ${dois(data.getHours())}:${dois(data.getMinutes())}`;
}

/**
 * Frase de uma mudança do histórico.
 *
 * @param {{ ferramenta: string, de: string, para: string, por: { nome: string } | null, em: string }} mudanca
 * @param {{ nome: string, titulo?: string }[]} itens  para trocar o nome técnico pelo título
 */
export function descreverMudanca(mudanca, itens = []) {
  const titulo = itens.find((item) => item.nome === mudanca.ferramenta)?.titulo;

  return T.mudanca(
    mudanca.por?.nome ?? T.alguem,
    titulo ?? mudanca.ferramenta,
    rotuloDoNivelDaAcao(mudanca.ferramenta, mudanca.de),
    rotuloDoNivelDaAcao(mudanca.ferramenta, mudanca.para),
    formatarQuando(mudanca.em),
  );
}
