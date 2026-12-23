/**
 * @file Regras puras da caixa de entrada: ordem e agrupamento das mensagens por dia, tiques de
 * entrega, janela de 24 h, horários e nomes exibidos na lista.
 */
import { podeVer } from '../../../../lib/acesso.js';
import { ROLES } from '../../../../lib/roles.js';
import { ROTAS_ATENDIMENTO } from '../../constants.js';
import {
  AUTORES,
  DIRECOES,
  ERRO_JANELA_FECHADA,
  ESTADOS_DO_ENVIO,
  GATILHOS_DE_TRANSBORDO,
  MODULO_CRM,
  PAPEIS_DO_INBOX,
  PAPEIS_QUE_ATRIBUEM,
  STATUS_DE_ENTREGA,
  TIPOS_DE_EVENTO,
  TIQUES,
} from '../constants.js';
import { TEXTOS_INBOX as T } from './inbox-textos.js';

const LOCALE = 'pt-BR';
const MS_POR_DIA = 86_400_000;

const formatoHora = new Intl.DateTimeFormat(LOCALE, { hour: '2-digit', minute: '2-digit' });
const formatoDiaMes = new Intl.DateTimeFormat(LOCALE, { day: '2-digit', month: '2-digit' });
const formatoDiaMesAno = new Intl.DateTimeFormat(LOCALE, {
  day: '2-digit',
  month: '2-digit',
  year: '2-digit',
});
const formatoDiaLongo = new Intl.DateTimeFormat(LOCALE, { day: 'numeric', month: 'long' });
const formatoDiaLongoAno = new Intl.DateTimeFormat(LOCALE, {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});

/** @param {Date} data meia-noite local do dia */
const inicioDoDia = (data) => new Date(data.getFullYear(), data.getMonth(), data.getDate());

/** Quantos dias locais separam `data` de `agora` (0 = hoje, 1 = ontem). */
function diasAtras(data, agora) {
  return Math.round((inicioDoDia(agora).getTime() - inicioDoDia(data).getTime()) / MS_POR_DIA);
}

/** @param {Date} data */
const chaveDoDia = (data) =>
  `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, '0')}-${String(data.getDate()).padStart(2, '0')}`;

/** @param {string | null | undefined} iso */
function paraData(iso) {
  if (!iso) {
    return null;
  }

  const data = new Date(iso);

  return Number.isNaN(data.getTime()) ? null : data;
}

/**
 * Rótulo do separador de dia: "Hoje", "Ontem", "6 de dezembro" ou, de outro ano,
 * "6 de dezembro de 2025".
 *
 * @param {Date} data
 * @param {Date} agora
 */
export function rotuloDoDia(data, agora) {
  const dias = diasAtras(data, agora);

  if (dias === 0) {
    return 'Hoje';
  }

  if (dias === 1) {
    return 'Ontem';
  }

  return data.getFullYear() === agora.getFullYear()
    ? formatoDiaLongo.format(data)
    : formatoDiaLongoAno.format(data);
}

/**
 * Desempate de duas mensagens do mesmo instante: a ordem de gravação (`seq`, BIGINT em texto,
 * R-28), que é a ordem de chegada; sem `seq` (back anterior), o id.
 *
 * @param {{ id: string, seq?: string | null }} a
 * @param {{ id: string, seq?: string | null }} b
 */
function desempateDasMensagens(a, b) {
  if (a.seq && b.seq) {
    return a.seq.length - b.seq.length || a.seq.localeCompare(b.seq);
  }

  return a.id.localeCompare(b.id);
}

/**
 * As páginas da API (da mais nova para a mais antiga) numa lista só, da mais antiga para a
 * mais nova, sem repetir id (uma mensagem nova empurra a borda das páginas). No mesmo instante
 * (a Meta manda a hora em segundos), quem chegou antes vem antes.
 *
 * @param {{ itens: import('../api/inbox.api').Mensagem[] }[] | undefined} paginas
 */
export function mensagensEmOrdem(paginas) {
  const porId = new Map();

  for (const pagina of paginas ?? []) {
    for (const mensagem of pagina.itens ?? []) {
      if (!porId.has(mensagem.id)) {
        porId.set(mensagem.id, mensagem);
      }
    }
  }

  return [...porId.values()].sort((a, b) => {
    const diferenca = Date.parse(a.criadaEm) - Date.parse(b.criadaEm);

    return diferenca !== 0 ? diferenca : desempateDasMensagens(a, b);
  });
}

/**
 * As conversas das páginas carregadas, na ordem da API, sem repetir id.
 *
 * @param {{ itens: import('../api/inbox.api').Conversa[] }[] | undefined} paginas
 */
export function conversasEmOrdem(paginas) {
  const vistas = new Set();
  const lista = [];

  for (const pagina of paginas ?? []) {
    for (const conversa of pagina.itens ?? []) {
      if (!vistas.has(conversa.id)) {
        vistas.add(conversa.id);
        lista.push(conversa);
      }
    }
  }

  return lista;
}

/**
 * Agrupa mensagens já em ordem crescente por dia local, com o rótulo do separador.
 *
 * @template {{ criadaEm: string }} M
 * @param {M[]} mensagens
 * @param {Date} [agora]
 * @returns {{ chave: string, rotulo: string, mensagens: M[] }[]}
 */
export function agruparPorDia(mensagens, agora = new Date()) {
  const grupos = [];

  for (const mensagem of mensagens) {
    const data = paraData(mensagem.criadaEm);

    if (!data) {
      continue;
    }

    const chave = chaveDoDia(data);
    const ultimo = grupos[grupos.length - 1];

    if (ultimo?.chave === chave) {
      ultimo.mensagens.push(mensagem);
    } else {
      grupos.push({ chave, rotulo: rotuloDoDia(data, agora), mensagens: [mensagem] });
    }
  }

  return grupos;
}

/**
 * O tique de uma mensagem de saída; `null` na de entrada. A falha (do envio ou da entrega)
 * vence; depois o status mais alto que a Meta confirmou; sem confirmação, o estado do envio.
 * `statusEntrega: 'enviado'` é o padrão do banco, então só vale com o envio concluído.
 *
 * @param {{ direcao: string, statusEntrega?: string | null, envioEstado?: string | null }} mensagem
 * @returns {string | null} um valor de `TIQUES`
 */
export function tiqueDaMensagem(mensagem) {
  if (mensagem.direcao !== DIRECOES.SAIDA) {
    return null;
  }

  const { statusEntrega, envioEstado } = mensagem;

  if (statusEntrega === STATUS_DE_ENTREGA.FALHOU || envioEstado === ESTADOS_DO_ENVIO.FALHOU) {
    return TIQUES.FALHOU;
  }

  if (statusEntrega === STATUS_DE_ENTREGA.LIDO) {
    return TIQUES.LIDO;
  }

  if (statusEntrega === STATUS_DE_ENTREGA.ENTREGUE) {
    return TIQUES.ENTREGUE;
  }

  if (envioEstado === ESTADOS_DO_ENVIO.PENDENTE || envioEstado === ESTADOS_DO_ENVIO.ENVIANDO) {
    return TIQUES.PENDENTE;
  }

  return TIQUES.ENVIADO;
}

/** @param {string | null} tique */
export const rotuloDoTique = (tique) => (tique ? (T.tiques[tique] ?? '') : '');

/**
 * Estado da janela de 24 h. `ate: null` = o cliente nunca escreveu (a janela nunca abriu).
 *
 * @param {string | null | undefined} janelaAbertaAte
 * @param {Date} [agora]
 * @returns {{ aberta: boolean, nuncaAbriu: boolean, ate: Date | null, fechaEmMs: number | null }}
 *   `fechaEmMs`: quanto falta para fechar (só com a janela aberta), para a tela se atualizar.
 */
export function estadoDaJanela(janelaAbertaAte, agora = new Date()) {
  const ate = paraData(janelaAbertaAte);

  if (!ate) {
    return { aberta: false, nuncaAbriu: true, ate: null, fechaEmMs: null };
  }

  const fechaEmMs = ate.getTime() - agora.getTime();

  return fechaEmMs > 0
    ? { aberta: true, nuncaAbriu: false, ate, fechaEmMs }
    : { aberta: false, nuncaAbriu: false, ate, fechaEmMs: null };
}

/**
 * O 422 `JANELA_FECHADA` do envio: devolve o `janelaAbertaAte` que o back mandou (pode ser
 * `null`), ou `undefined` se o erro é outro.
 *
 * @param {unknown} erro
 * @returns {string | null | undefined}
 */
export function janelaDoErro(erro) {
  const apiError = /** @type {{ code?: string, details?: { janelaAbertaAte?: string | null } }} */ (
    erro
  );

  if (apiError?.code !== ERRO_JANELA_FECHADA) {
    return undefined;
  }

  return apiError.details?.janelaAbertaAte ?? null;
}

/**
 * Até quando a resposta livre vale, para a dica do campo: "Resposta livre até 14:05" ou, se
 * fecha amanhã, "Resposta livre até amanhã, 09:30".
 *
 * @param {Date} ate
 * @param {Date} [agora]
 */
export function rotuloDaJanela(ate, agora = new Date()) {
  const hora = formatoHora.format(ate);

  return T.janelaAbertaAte(diasAtras(ate, agora) < 0 ? `amanhã, ${hora}` : hora);
}

/** "14:05". @param {string | null | undefined} iso */
export function horaDaMensagem(iso) {
  const data = paraData(iso);

  return data ? formatoHora.format(data) : '';
}

/**
 * Hora da última atividade na lista: hoje "14:05", ontem "Ontem", este ano "05/12", antes
 * "05/12/25".
 *
 * @param {string | null | undefined} iso
 * @param {Date} [agora]
 */
export function quandoNaLista(iso, agora = new Date()) {
  const data = paraData(iso);

  if (!data) {
    return '';
  }

  const dias = diasAtras(data, agora);

  if (dias <= 0) {
    return formatoHora.format(data);
  }

  if (dias === 1) {
    return 'Ontem';
  }

  return data.getFullYear() === agora.getFullYear()
    ? formatoDiaMes.format(data)
    : formatoDiaMesAno.format(data);
}

/**
 * Nome exibido da conversa: a pessoa do CRM, o nome do perfil no WhatsApp, o telefone ou,
 * sem nada disso (contato anonimizado), um texto fixo.
 *
 * @param {Pick<import('../api/inbox.api').Conversa, 'pessoa' | 'contato'>} conversa
 */
export function nomeDaConversa(conversa) {
  return (
    conversa.pessoa?.nome?.trim() ||
    conversa.contato?.nomePerfil?.trim() ||
    conversa.contato?.telefone ||
    T.contatoSemNome
  );
}

/**
 * Prévia da última mensagem na lista: o resumo do back ou, sem texto (mídia), o tipo.
 *
 * @param {import('../api/inbox.api').UltimaMensagem | null} ultima
 */
export function resumoDaUltima(ultima) {
  if (!ultima) {
    return T.semMensagemAinda;
  }

  return ultima.resumo?.trim() || T.tipos[ultima.tipo] || T.tipos.outro;
}

/**
 * Quem escreveu, para o rótulo acessível e a linha acima da bolha de saída.
 *
 * @param {import('../api/inbox.api').Mensagem['autor']} autor
 * @param {string | undefined} usuarioLogadoId
 */
export function nomeDoAutor(autor, usuarioLogadoId) {
  switch (autor?.tipo) {
    case AUTORES.ATENDENTE:
      return autor.usuarioId && autor.usuarioId === usuarioLogadoId
        ? T.voce
        : autor.nome || T.atendente;
    case AUTORES.BOT:
      // O nome do assistente na conversa (S1-G04); sem nome, o rótulo genérico.
      return autor.nome || T.bot;
    case AUTORES.SISTEMA:
      return T.sistema;
    default:
      return null;
  }
}

/**
 * A linha do tempo da conversa: as mensagens e os eventos (atribuição, transferência) juntos,
 * em ordem crescente. Cada item tem `criadaEm` (para agrupar por dia) e `tipoDoItem`.
 *
 * @param {import('../api/inbox.api').Mensagem[]} mensagens  já em ordem
 * @param {import('../api/inbox.api').EventoDaConversa[] | undefined} eventos
 * @param {import('../api/notas.api').NotaInterna[] | undefined} [notas]
 */
export function linhaDoTempo(mensagens, eventos, notas) {
  const itens = [
    ...mensagens.map((mensagem) => ({ ...mensagem, tipoDoItem: 'mensagem' })),
    ...(eventos ?? []).map((evento) => ({
      ...evento,
      criadaEm: evento.criadoEm,
      tipoDoItem: 'evento',
    })),
    // S2-G03: nota interna (só da equipe), no instante em que foi escrita.
    ...(notas ?? []).map((nota) => ({ ...nota, tipoDoItem: 'nota' })),
  ];

  // `sort` é estável: no mesmo instante a mensagem fica antes do evento.
  return itens.sort((a, b) => Date.parse(a.criadaEm) - Date.parse(b.criadaEm));
}

/**
 * O texto do evento: "Ana transferiu para Beto". A nota vai à parte (`evento.nota`). O
 * transbordo (S1-D04) não tem autor: o texto sai do gatilho.
 *
 * @param {import('../api/inbox.api').EventoDaConversa} evento
 */
export function textoDoEvento(evento) {
  if (evento.tipo === TIPOS_DE_EVENTO.TRANSBORDO) {
    const gatilho = evento.transbordo?.gatilho;

    return Object.hasOwn(T.eventoTransbordo, gatilho ?? '')
      ? T.eventoTransbordo[gatilho]
      : T.eventoTransbordo[GATILHOS_DE_TRANSBORDO.REGRA];
  }

  const autor = evento.autor?.nome ?? T.alguem;
  const para = evento.para?.nome ?? T.usuarioRemovido;

  if (evento.tipo === TIPOS_DE_EVENTO.TRANSFERENCIA) {
    return T.eventoTransferiu(autor, para);
  }

  if (evento.tipo === TIPOS_DE_EVENTO.REENCAMINHAMENTO) {
    return T.eventoDevolveuAFila(evento.de?.nome ?? T.usuarioRemovido);
  }

  if (evento.tipo === TIPOS_DE_EVENTO.ROTEAMENTO) {
    return T.eventoRoteou(para);
  }

  return evento.autor?.id && evento.autor.id === evento.para?.id
    ? T.eventoPegou(autor)
    : T.eventoAtribuiu(autor, para);
}

/**
 * O detalhe depois do texto do evento: a nota da transferência ou o termo que disparou o
 * transbordo (S1-D04). `null` sem nenhum.
 *
 * @param {import('../api/inbox.api').EventoDaConversa} evento
 * @returns {string | null}
 */
export function detalheDoEvento(evento) {
  if (evento.tipo === TIPOS_DE_EVENTO.TRANSBORDO) {
    return evento.transbordo?.termo || null;
  }

  return evento.nota || null;
}

/**
 * Pode atribuir ("Atribuir a mim"): conversa sem dono e papel que atribui.
 *
 * @param {{ responsavel: unknown } | null | undefined} conversa
 * @param {string | undefined} papel
 */
export function podeAtribuirAMim(conversa, papel) {
  return Boolean(conversa) && !conversa.responsavel && PAPEIS_QUE_ATRIBUEM.includes(papel);
}

/**
 * Pode transferir: o DONO, qualquer conversa; o OPERADOR, as suas.
 *
 * @param {{ responsavel: { id: string } | null } | null | undefined} conversa
 * @param {{ id?: string, role?: string } | null | undefined} usuario
 */
export function podeTransferir(conversa, usuario) {
  if (!conversa || !usuario) {
    return false;
  }

  if (usuario.role === ROLES.DONO) {
    return true;
  }

  return usuario.role === ROLES.OPERADOR && conversa.responsavel?.id === usuario.id;
}

/**
 * Caminho da ficha do lead (`LeadSheet`) como rota filha da caixa: a conversa continua montada
 * atrás do Sheet, e fechar a ficha volta para a mesma URL (com `?conversa=`).
 *
 * @param {string} pessoaId
 */
export const caminhoDaFicha = (pessoaId) =>
  `${ROTAS_ATENDIMENTO.INBOX}/leads/${encodeURIComponent(pessoaId)}`;

/**
 * O atalho "Abrir ficha" aparece só com a pessoa ligada à conversa e o CRM liberado para quem
 * usa o inbox (MASTER, DONO e OPERADOR). É UX: o back do CRM continua valendo.
 *
 * @param {Pick<import('../api/inbox.api').Conversa, 'pessoa'> | null | undefined} conversa
 * @param {Parameters<typeof podeVer>[1]} user
 */
export function podeAbrirFicha(conversa, user) {
  return (
    Boolean(conversa?.pessoa?.id) &&
    podeVer({ moduleKey: MODULO_CRM, roles: PAPEIS_DO_INBOX }, user)
  );
}
