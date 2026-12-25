/**
 * @file Regras puras da equipe da empresa (U1): quem vê e quem mexe, o que cada situação permite, os
 * formulários e os textos dos resultados, dos erros e do histórico.
 */
import { validateEmail } from '../../../lib/form-validation.js';
import { rotuloDoRole } from '../../../lib/roles.js';
import { formatarMomento } from '../../../lib/status-plataforma.js';
import { lerPaginaDaUrl } from '../../assinaturas/lib/assinaturas.js';

export const PAPEIS_EQUIPE = Object.freeze(['DONO']);
export const NOME_MAX = 120;
export const CONVITES_MAX = 20;

const PAPEL_PADRAO = 'OPERADOR';

/** O que cada papel pode, para quem convida escolher. */
export const OPCOES_DE_PAPEL = Object.freeze(
  ['OPERADOR', 'DONO'].map((valor) => ({ valor, rotulo: rotuloDoRole(valor) })),
);

/** @type {Readonly<Record<string, { rotulo: string, filtro: string, variante: string }>>} */
export const SITUACOES = Object.freeze({
  ativo: { rotulo: 'Ativo', filtro: 'Ativos', variante: 'success' },
  convidado: { rotulo: 'Convidado', filtro: 'Convidados', variante: 'secondary' },
  vencido: { rotulo: 'Convite vencido', filtro: 'Convites vencidos', variante: 'warning' },
  desativado: { rotulo: 'Desativado', filtro: 'Desativados', variante: 'outline' },
});

/** A sessão de suporte também vê, só leitura. */
export const podeVerEquipe = (user) => PAPEIS_EQUIPE.includes(user?.role);

export const podeEditarEquipe = (user) => podeVerEquipe(user) && !user.impersonacao;

/** @param {string} situacao */
export const descreverSituacao = (situacao) =>
  Object.hasOwn(SITUACOES, situacao)
    ? SITUACOES[situacao]
    : { rotulo: String(situacao ?? '—'), filtro: '', variante: 'outline' };

const ACOES = Object.freeze({
  ativo: ['editar', 'desativar'],
  convidado: ['editar', 'reenviar', 'cancelar'],
  vencido: ['editar', 'reenviar', 'cancelar'],
  desativado: ['editar', 'reativar'],
});

/** @param {{ id: string, situacao: string }} pessoa @param {{ id?: string } | null} user @returns {string[]} */
export function acoesDaPessoa(pessoa, user) {
  if (!podeEditarEquipe(user) || !Object.hasOwn(ACOES, pessoa.situacao)) {
    return [];
  }

  // Ninguém desativa a si mesmo.
  return ACOES[pessoa.situacao].filter((acao) => acao !== 'desativar' || pessoa.id !== user.id);
}

/** @param {URLSearchParams} params */
export function lerFiltroDaEquipe(params) {
  const situacao = params.get('situacao') ?? '';

  return {
    busca: params.get('busca') ?? '',
    situacao: Object.hasOwn(SITUACOES, situacao) ? situacao : '',
    ...lerPaginaDaUrl(params),
  };
}

/** As opções do filtro com a contagem da empresa inteira. @param {Record<string, number> | undefined} contagem */
export function opcoesComContagem(contagem) {
  const total = (valor) => contagem?.[valor] ?? 0;
  const situacoes = Object.keys(SITUACOES);

  return [
    {
      valor: '',
      rotulo: 'Todos',
      total: situacoes.reduce((soma, valor) => soma + total(valor), 0),
    },
    ...situacoes.map((valor) => ({ valor, rotulo: SITUACOES[valor].filtro, total: total(valor) })),
  ];
}

/**
 * O que dizer do convite na lista. `null` para quem não tem convite em aberto.
 *
 * @param {import('../api/equipe.api').Pessoa} pessoa
 * @returns {{ texto: string, falhou: boolean } | null}
 */
export function descreverConvite({ situacao, convite }) {
  if (situacao !== 'convidado' && situacao !== 'vencido') {
    return null;
  }

  // Usuário antigo, criado sem link: não vence.
  if (!convite) {
    return { texto: 'Ainda não entrou. Reenvie o convite para mandar um link.', falhou: false };
  }

  if (convite.envio === 'falhou') {
    return {
      texto: 'O e-mail não chegou. Cancele o convite e convide de novo com o endereço certo.',
      falhou: true,
    };
  }

  const prazo = `${situacao === 'vencido' ? 'Venceu' : 'Vale até'} ${
    situacao === 'vencido' ? 'em ' : ''
  }${formatarMomento(convite.expiraEm)}`;

  return {
    texto:
      convite.envio === 'pendente'
        ? `O e-mail sai em até um minuto. ${prazo}.`
        : `Enviado em ${formatarMomento(convite.enviadoEm)}. ${prazo}.`,
    falhou: false,
  };
}

export const linhaEmBranco = () => ({ email: '', nome: '', role: PAPEL_PADRAO });

function erroDoNome(nome) {
  return nome.length > NOME_MAX ? `Use até ${NOME_MAX} caracteres.` : null;
}

/**
 * As linhas do formulário → corpo do pedido. As chaves dos erros são as que a API usa.
 *
 * @param {{ email: string, nome: string, role: string }[]} linhas
 * @returns {{ corpo: import('../api/equipe.api').Convite[] } | { erros: Record<string, string> }}
 */
export function lerConvites(linhas) {
  const erros = {};
  const vistos = new Set();

  const corpo = linhas.map((linha, indice) => {
    const email = linha.email.trim().toLowerCase();
    const nome = linha.nome.trim();
    const erroDoEmail = validateEmail(email)
      ? 'Informe um e-mail válido.'
      : vistos.has(email)
        ? 'Este e-mail já está na lista.'
        : null;

    vistos.add(email);

    if (erroDoEmail) {
      erros[`convites.${indice}.email`] = erroDoEmail;
    }

    if (erroDoNome(nome)) {
      erros[`convites.${indice}.nome`] = erroDoNome(nome);
    }

    return { email, ...(nome && { nome }), role: linha.role };
  });

  return Object.keys(erros).length > 0 ? { erros } : { corpo };
}

/** Só o que mudou. @param {{ nome: string, role: string }} pessoa @param {{ nome: string, role: string }} valores */
export function lerEdicao(pessoa, valores) {
  const nome = valores.nome.trim();
  const erro = nome ? erroDoNome(nome) : 'Informe o nome.';

  if (erro) {
    return { erros: { nome: erro } };
  }

  return {
    corpo: {
      ...(nome !== pessoa.nome && { nome }),
      ...(valores.role !== pessoa.role && { role: valores.role }),
    },
  };
}

/** @type {Readonly<Record<string, { texto: string, acao?: 'reenviar' | 'reativar' }>>} */
const RESULTADOS = Object.freeze({
  convidado: { texto: 'Convite enviado' },
  ja_convidado: { texto: 'Já tem um convite em aberto', acao: 'reenviar' },
  ja_na_equipe: { texto: 'Já está na equipe' },
  desativado: { texto: 'Está desativado', acao: 'reativar' },
  email_indisponivel: { texto: 'Este e-mail não pode ser usado. Peça outro' },
  limite_diario: { texto: 'Limite de convites do dia atingido. Tente amanhã' },
});

/**
 * @param {{ resultado: string, usuarioId: string | null }} item
 * @returns {{ texto: string, deuCerto: boolean, acao: 'reenviar' | 'reativar' | null }}
 */
export function descreverResultado({ resultado, usuarioId }) {
  const conhecido = Object.hasOwn(RESULTADOS, resultado) ? RESULTADOS[resultado] : null;

  return {
    texto: conhecido?.texto ?? `Não convidado (${resultado})`,
    deuCerto: resultado === 'convidado',
    acao: (usuarioId && conhecido?.acao) || null,
  };
}

/** @param {{ resultado: string }[]} resultados */
export function resumoDosResultados(resultados) {
  const enviados = resultados.filter(({ resultado }) => resultado === 'convidado').length;

  if (enviados === resultados.length) {
    return enviados === 1 ? 'Convite enviado.' : `${enviados} convites enviados.`;
  }

  return enviados === 0
    ? 'Nenhum convite foi enviado.'
    : `${enviados} de ${resultados.length} convites enviados.`;
}

/** Troca a mensagem do último dono, que vem com o nome interno do papel. @param {any} erro */
export function comMensagemDaEquipe(erro) {
  if (erro?.code === 'ULTIMO_DONO') {
    erro.message =
      'A empresa precisa de pelo menos um proprietário ativo. Torne outra pessoa proprietária antes. Quem foi convidado e ainda não entrou não conta.';
  }

  return erro;
}

/** A pessoa mudou ou saiu desde que a lista chegou. @param {any} erro */
export const listaDesatualizada = (erro) =>
  erro?.code === 'RESOURCE_CONFLICT' ||
  erro?.code === 'ULTIMO_DONO' ||
  erro?.status === 404 ||
  // Quem ia assumir não está mais ativo.
  Boolean(erro?.fields?.paraUsuarioId);

const TITULOS_DO_HISTORICO = Object.freeze({
  'usuario.convidado': 'Convite enviado',
  'usuario.convite_reenviado': 'Convite reenviado',
  'usuario.convite_cancelado': 'Convite cancelado',
  'usuario.convite_vencido_liberado': 'Convite vencido liberado',
  'usuario.convite_aceito': 'Convite aceito',
  'usuario.alterado': 'Dados alterados',
  'usuario.desativado': 'Acesso desativado',
  'usuario.transferido': 'Transferência do que ficou',
  'usuario.reativado': 'Acesso reativado',
});

/** Quem assumiu (U2). O registro anterior a isso não traz a chave. */
function quemAssumiu(paraUsuarioId, nomes) {
  if (paraUsuarioId === undefined) {
    return [];
  }

  return paraUsuarioId === null
    ? ['Sem responsável']
    : [`Quem assume: ${nomes?.get(paraUsuarioId) ?? 'outra pessoa da equipe'}`];
}

/** Só o id vem no histórico: é preciso buscar os nomes. @param {{ detalhes: Record<string, any> | null }[]} itens */
export const historicoPedeNomes = (itens) =>
  itens.some(({ detalhes }) => typeof detalhes?.paraUsuarioId === 'string');

function detalheDoHistorico({ acao, detalhes }, nomes) {
  if (acao === 'usuario.convite_vencido_liberado') {
    return 'O e-mail foi usado em outro lugar depois do prazo.';
  }

  const partes = [];
  const papel = detalhes?.role;

  if (papel && typeof papel === 'object') {
    partes.push(`Papel: de ${rotuloDoRole(papel.de)} para ${rotuloDoRole(papel.para)}`);
  } else if (typeof papel === 'string') {
    partes.push(rotuloDoRole(papel));
  }

  if (detalhes?.nome === true) {
    partes.push('Nome alterado');
  }

  partes.push(...quemAssumiu(detalhes?.paraUsuarioId, nomes));

  return partes.join(' · ');
}

/**
 * @param {{ acao: string, por: { nome: string | null } | null, usuario: { nome: string | null },
 *   detalhes: Record<string, any> | null }} item
 * @param {Map<string, string>} [nomes] por id, de quem assumiu
 */
export function descreverHistorico(item, nomes) {
  return {
    titulo: Object.hasOwn(TITULOS_DO_HISTORICO, item.acao)
      ? TITULOS_DO_HISTORICO[item.acao]
      : item.acao,
    // Sem nome: o convite foi cancelado ou venceu, e a pessoa nunca entrou.
    pessoa: item.usuario?.nome ?? 'Pessoa que não chegou a entrar',
    detalhe: detalheDoHistorico(item, nomes),
    autor: item.por ? (item.por.nome ?? 'Autor sem nome') : null,
  };
}
