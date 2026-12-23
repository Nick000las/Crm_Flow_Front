/**
 * @file E-mail do lead (Negócio M6.4, `crm.email`): estados, anexos, endereço da empresa, regras
 * de quem envia e textos de erro. Puro.
 */
import { ROLES } from '../../../lib/roles.js';

export const DIRECAO_EMAIL = Object.freeze({ ENTRADA: 'entrada', SAIDA: 'saida' });

export const ESTADO_EMAIL = Object.freeze({
  RECEBIDO: 'recebido',
  ENVIANDO: 'enviando',
  ENVIADO: 'enviado',
  FALHOU: 'falhou',
});

export const LIMITES_EMAIL = Object.freeze({ ASSUNTO: 200, TEXTO: 20_000, ENDERECO: 30 });

export const TAMANHOS_EMAILS = Object.freeze([20, 50, 100]);
export const TAMANHO_EMAILS = TAMANHOS_EMAILS[0];

/** O back apaga o que ficar na triagem por mais tempo que isto. */
export const DIAS_NA_TRIAGEM = 30;

const MOTIVO_INTERROMPIDO = 'interrompido';
const EMAIL_INDISPONIVEL = 'EMAIL_UNAVAILABLE';

export const MENSAGENS_EMAIL = Object.freeze({
  ASSUNTO_OBRIGATORIO: 'Escreva o assunto.',
  ASSUNTO_LONGO: `Use até ${LIMITES_EMAIL.ASSUNTO} caracteres.`,
  TEXTO_OBRIGATORIO: 'Escreva a mensagem.',
  TEXTO_LONGO: `Use até ${LIMITES_EMAIL.TEXTO.toLocaleString('pt-BR')} caracteres.`,
  ENDERECO_INVALIDO:
    'Use de 3 a 30 letras sem acento, números ou hífen, sem começar nem terminar com hífen.',
  SEM_EMAIL: 'Este lead não tem e-mail. Preencha o campo E-mail para escrever.',
  ENVIO_INDISPONIVEL: 'O envio de e-mails está indisponível no momento.',
  RECEBIMENTO_INDISPONIVEL: 'E-mail indisponível no momento.',
  RESULTADO_INCERTO:
    'Não sabemos se o e-mail saiu. Tente de novo por aqui: se ele já saiu, o lead não recebe duas vezes.',
});

/** Escrever e responder: DONO e OPERADOR, nunca na sessão de suporte. */
export const podeEnviarEmail = (user) =>
  (user?.role === ROLES.DONO || user?.role === ROLES.OPERADOR) && !user.impersonacao;

/** Trocar o endereço da empresa: só o DONO, nunca na sessão de suporte. */
export const podeTrocarEndereco = (user) => user?.role === ROLES.DONO && !user.impersonacao;

export const ehRecebido = (email) => email.direcao === DIRECAO_EMAIL.ENTRADA;

/** O nome (ou o endereço) de quem mandou. */
export const nomeDoRemetente = (email) =>
  email.remetenteNome?.trim() || email.remetente || 'Remetente desconhecido';

export const assuntoDoEmail = (email) => email.assunto?.trim() || '(sem assunto)';

/** O que mostrar de início e, se houver mais (citações, assinatura), o e-mail inteiro. */
export function textosDoEmail({ resposta, texto }) {
  const principal = resposta?.trim() ? resposta : (texto ?? '');
  const inteiro = texto?.trim() && texto.trim() !== principal.trim() ? texto : null;

  return { principal, inteiro };
}

/**
 * Selo do e-mail enviado. `enviado` quer dizer que o provedor aceitou, não que chegou.
 *
 * @returns {{ rotulo: string, variante: string } | null}
 */
export function seloDoEstado({ estado }) {
  switch (estado) {
    case ESTADO_EMAIL.ENVIANDO:
      return { rotulo: 'Enviando…', variante: 'outline' };
    case ESTADO_EMAIL.ENVIADO:
      return { rotulo: 'Enviado', variante: 'success' };
    case ESTADO_EMAIL.FALHOU:
      return { rotulo: 'Falhou', variante: 'destructive' };
    default:
      return null;
  }
}

/** Por que o envio falhou, ou `null`. */
export function motivoDaFalha({ estado, motivo }) {
  if (estado !== ESTADO_EMAIL.FALHOU) {
    return null;
  }

  return motivo === MOTIVO_INTERROMPIDO
    ? 'O envio foi interrompido e pode ter saído; confira antes de reenviar.'
    : 'Não foi possível enviar.';
}

const TIPO_NAO_ACEITO = 'Tipo de arquivo não aceito';
const SEM_ESPACO = 'Sem espaço para guardar';

const MOTIVO_DO_ANEXO = Object.freeze({
  tipo_nao_aceito: TIPO_NAO_ACEITO,
  assinatura_nao_bate: TIPO_NAO_ACEITO,
  sem_conteudo: TIPO_NAO_ACEITO,
  acima_do_teto: 'Maior que 16 MB',
  limite_de_anexos: 'O e-mail passou de 10 anexos',
  falha_ao_baixar: 'Não foi possível baixar',
  falha_ao_listar: 'Pode haver anexos que não conseguimos ler',
  cota_estourada: SEM_ESPACO,
  sem_provedor: SEM_ESPACO,
});

/** Por que o anexo não abre, ou `null` quando abre. */
export function motivoDoAnexo({ disponivel, motivo }, { naTriagem = false } = {}) {
  if (disponivel) {
    return null;
  }

  if (!motivo) {
    return naTriagem ? 'Disponível depois de ligar a um lead' : 'Baixando…';
  }

  return Object.hasOwn(MOTIVO_DO_ANEXO, motivo) ? MOTIVO_DO_ANEXO[motivo] : 'Indisponível';
}

/** Há algo que ainda vai mudar sozinho: envio em curso ou anexo baixando. */
export const temPendencia = (itens = []) =>
  itens.some(
    (email) =>
      email.estado === ESTADO_EMAIL.ENVIANDO ||
      (email.anexos ?? []).some((anexo) => !anexo.disponivel && !anexo.motivo),
  );

const MOTIVO_DA_TRIAGEM = Object.freeze({
  remetente_desconhecido: { rotulo: 'Não é de nenhum lead', variante: 'outline', suspeito: false },
  mais_de_um_lead: {
    rotulo: 'Mais de um lead tem este e-mail',
    variante: 'warning',
    suspeito: false,
  },
  nao_autenticado: {
    rotulo: 'Não deu para confirmar o remetente',
    variante: 'destructive',
    suspeito: true,
  },
});

/** Por que o e-mail parou na triagem. `suspeito`: pode ser golpe. */
export const motivoDaTriagem = ({ motivo }) =>
  Object.hasOwn(MOTIVO_DA_TRIAGEM, motivo ?? '')
    ? MOTIVO_DA_TRIAGEM[motivo]
    : { rotulo: 'Precisa de conferência', variante: 'outline', suspeito: false };

/** "Re: …" sem repetir o prefixo, em uma linha e dentro do limite. */
export function assuntoDaResposta(assunto) {
  const limpo = (assunto ?? '').replace(/\s+/g, ' ').trim();

  if (!limpo) {
    return '';
  }

  return (/^re\s*:/i.test(limpo) ? limpo : `Re: ${limpo}`).slice(0, LIMITES_EMAIL.ASSUNTO);
}

/** O que a janela traz ao abrir: em branco, uma resposta ou um envio que falhou. */
export function rascunhoInicial({ responderA = null, reenviar = null } = {}) {
  if (reenviar) {
    return {
      assunto: reenviar.assunto ?? '',
      texto: reenviar.texto ?? reenviar.resposta ?? '',
      emRespostaA: reenviar.emRespostaA ?? null,
    };
  }

  return {
    assunto: responderA ? assuntoDaResposta(responderA.assunto) : '',
    texto: '',
    emRespostaA: responderA?.id ?? null,
  };
}

/** @returns {{ assunto?: string, texto?: string }} */
export function validarEmail({ assunto, texto }) {
  const erros = {};

  if (!assunto.trim()) {
    erros.assunto = MENSAGENS_EMAIL.ASSUNTO_OBRIGATORIO;
  } else if (assunto.trim().length > LIMITES_EMAIL.ASSUNTO) {
    erros.assunto = MENSAGENS_EMAIL.ASSUNTO_LONGO;
  }

  if (!texto.trim()) {
    erros.texto = MENSAGENS_EMAIL.TEXTO_OBRIGATORIO;
  } else if (texto.trim().length > LIMITES_EMAIL.TEXTO) {
    erros.texto = MENSAGENS_EMAIL.TEXTO_LONGO;
  }

  return erros;
}

/** Corpo do `POST /crm/leads/:id/emails`. */
export const corpoDoEnvio = (chave, { assunto, texto, emRespostaA }) => ({
  chave,
  assunto: assunto.trim(),
  texto: texto.trim(),
  ...(emRespostaA && { emRespostaA }),
});

/**
 * Sem resposta do back (queda de rede, 5xx): o e-mail pode ter saído. Repetir com a mesma chave
 * confirma sem mandar duas vezes, desde que o conteúdo não mude.
 *
 * @param {{ status?: number | null, code?: string }} erro
 */
export const resultadoIncerto = ({ status, code }) =>
  code !== EMAIL_INDISPONIVEL && (!status || status >= 500);

/** Por que não dá para escrever, ou `null`. `config` e `lista` já carregadas. */
export function motivoSemEnvio({ config, lista }) {
  if (config && !config.envioDisponivel) {
    return MENSAGENS_EMAIL.ENVIO_INDISPONIVEL;
  }

  return lista.destinatario ? null : MENSAGENS_EMAIL.SEM_EMAIL;
}

/** Uso do dia. `esgotado`: o próximo envio seria recusado (429). */
export function usoDoDia({ limiteDiario, enviadosHoje }) {
  if (limiteDiario === 0) {
    return { texto: 'O envio de e-mails está bloqueado para a sua empresa.', esgotado: true };
  }

  const numero = (valor) => valor.toLocaleString('pt-BR');

  const esgotado = enviadosHoje >= limiteDiario;
  const uso = `${numero(enviadosHoje)} de ${numero(limiteDiario)} e-mails enviados hoje pela empresa.`;

  return { texto: esgotado ? `Limite do dia atingido: ${uso}` : uso, esgotado };
}

const ENDERECO = /^[a-z0-9][a-z0-9-]{1,28}[a-z0-9]$/;

export const normalizarEndereco = (texto) => texto.trim().toLowerCase();

export const enderecoValido = (texto) => ENDERECO.test(normalizarEndereco(texto));

/** `sorriso@resposta.exemplo.com` → as duas partes. @param {string | null | undefined} endereco */
export function partesDoEndereco(endereco) {
  const [local = '', dominio = ''] = (endereco ?? '').split('@');

  return { local, dominio };
}
