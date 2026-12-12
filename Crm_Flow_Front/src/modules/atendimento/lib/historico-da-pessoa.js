/**
 * @file Regras puras da linha do tempo da pessoa (S2-E04): quem vê a aba, os filtros por tipo, os
 * rótulos e a junção das páginas. Só títulos e datas chegam aqui (sem texto de mensagem nem respostas
 * de formulário). Sem React e sem rede.
 */
import { podeVer } from '../../../lib/acesso.js';
import { ROLES } from '../../../lib/roles.js';
import { ATENDIMENTO_FEATURES } from '../constants.js';

export const TEXTOS_HISTORICO_DA_PESSOA = Object.freeze({
  aba: 'Linha do tempo',
  titulo: 'Linha do tempo da pessoa',
  descricao:
    'Conversas, atividades, agendamentos, orçamentos e formulários, do mais recente ao mais antigo.',
  filtro: 'Tipo de evento',
  tudo: 'Tudo',
  carregando: 'Carregando a linha do tempo…',
  erroTitulo: 'Não foi possível carregar a linha do tempo',
  vazioTitulo: 'Nada registrado ainda',
  vazioDescricao:
    'Quando houver conversas, atividades ou agendamentos desta pessoa, eles aparecem aqui.',
  vazioDoFiltro: 'Nenhum evento deste tipo.',
  carregarMais: 'Carregar mais',
  carregandoMais: 'Carregando…',
  fimDaLista: 'Fim da linha do tempo.',
});

/** Tipos do back (`TIPOS_DO_HISTORICO`), com o rótulo da tela. */
export const FILTROS_DO_HISTORICO = Object.freeze([
  { valor: '', rotulo: TEXTOS_HISTORICO_DA_PESSOA.tudo },
  { valor: 'conversa', rotulo: 'Conversas' },
  { valor: 'transbordo', rotulo: 'Transbordos' },
  { valor: 'atividade', rotulo: 'Atividades' },
  { valor: 'agendamento', rotulo: 'Agendamentos' },
  { valor: 'orcamento', rotulo: 'Orçamentos' },
  { valor: 'formulario', rotulo: 'Formulários' },
]);

const ROTULO_DO_TIPO = Object.freeze(
  Object.fromEntries(FILTROS_DO_HISTORICO.filter((f) => f.valor).map((f) => [f.valor, f.rotulo])),
);

/** @param {string} tipo */
export function rotuloDoTipo(tipo) {
  return ROTULO_DO_TIPO[tipo] ?? 'Evento';
}

/**
 * A aba aparece para quem usa a caixa de entrada: DONO e OPERADOR (mesma regra do back).
 *
 * @param {object | null | undefined} user
 */
export function podeVerLinhaDoTempo(user) {
  return podeVer(
    { roles: [ROLES.DONO, ROLES.OPERADOR], feature: ATENDIMENTO_FEATURES.INBOX },
    user,
  );
}

/**
 * Data e hora de um evento no fuso do produto, para a lista.
 *
 * @param {string | null | undefined} iso
 */
export function dataDoEvento(iso) {
  if (!iso) {
    return '';
  }

  const data = new Date(iso);

  if (Number.isNaN(data.getTime())) {
    return '';
  }

  return new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
    timeZone: 'America/Sao_Paulo',
  }).format(data);
}

/**
 * Todos os itens das páginas carregadas, na ordem em que chegaram, e se ainda há mais.
 *
 * @param {{ itens: object[], proximoCursor: string | null }[] | undefined} paginas
 */
export function itensDaLinhaDoTempo(paginas) {
  return (paginas ?? []).flatMap((pagina) => pagina.itens ?? []);
}
