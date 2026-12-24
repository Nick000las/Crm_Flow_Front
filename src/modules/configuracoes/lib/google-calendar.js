/**
 * @file Regras puras do cartão "Google Calendar" (S2-B04): estado da tela, aviso do retorno do
 * Google, quais recursos a pessoa pode vincular e a lista recurso → calendário.
 */

export const AGENDA_MODULO = 'agenda';
export const AGENDA_FEATURE = 'agenda.base';

export const ESTADOS_DA_TELA = Object.freeze({
  NAO_CONFIGURADO: 'nao_configurado',
  DESCONECTADO: 'desconectado',
  CONECTADO: 'conectado',
  REAUTORIZAR: 'reautorizar',
});

const PAPEIS_QUE_VINCULAM_TODOS = ['DONO', 'MASTER'];

/**
 * Estado da tela a partir do `GET /agenda/google/estado`.
 *
 * @param {{ configurado?: boolean, conexao?: { estado?: string } | null } | null | undefined} estado
 */
export function estadoDaTela(estado) {
  if (!estado || estado.configurado === false) {
    return ESTADOS_DA_TELA.NAO_CONFIGURADO;
  }

  if (!estado.conexao) {
    return ESTADOS_DA_TELA.DESCONECTADO;
  }

  return estado.conexao.estado === 'reautorizar'
    ? ESTADOS_DA_TELA.REAUTORIZAR
    : ESTADOS_DA_TELA.CONECTADO;
}

const AVISOS_DE_RETORNO = Object.freeze({
  negado:
    'Você não autorizou o acesso ao Google. Nada foi conectado. Para tentar de novo, clique em Conectar e aceite o pedido de acesso ao calendário.',
  estado_invalido:
    'A conexão não pôde ser confirmada (o link de retorno não é válido). Clique em Conectar e tente outra vez, sem reaproveitar um link antigo.',
  estado_expirado:
    'O pedido de conexão expirou porque demorou demais. Clique em Conectar e conclua a autorização em poucos minutos.',
  falha_google:
    'O Google não concluiu a conexão. Aguarde um instante e tente de novo; se persistir, fale com o administrador.',
  nao_configurado:
    'A integração com o Google ainda não foi configurada neste ambiente. Um administrador da plataforma precisa cadastrar as credenciais do Google.',
});

const AVISO_ERRO_GENERICO =
  'Não foi possível conectar o Google Calendar. Tente de novo em instantes.';

/**
 * Aviso do retorno do Google (`?google=conectado|erro&motivo=…`). Devolve `null` quando o
 * parâmetro não existe ou não é conhecido.
 *
 * @param {URLSearchParams | null | undefined} params
 * @returns {{ tipo: 'sucesso' | 'erro', texto: string } | null}
 */
export function avisoDoRetorno(params) {
  const resultado = params?.get('google');

  if (resultado === 'conectado') {
    return {
      tipo: 'sucesso',
      texto: 'Google Calendar conectado. Agora escolha abaixo o calendário de cada um.',
    };
  }

  if (resultado === 'erro') {
    return { tipo: 'erro', texto: AVISOS_DE_RETORNO[params.get('motivo')] ?? AVISO_ERRO_GENERICO };
  }

  return null;
}

/** Mesmos parâmetros sem `google` e `motivo` (para limpar a URL após mostrar o aviso). */
export function semParametrosDeRetorno(params) {
  const proximos = new URLSearchParams(params);

  proximos.delete('google');
  proximos.delete('motivo');

  return proximos;
}

/**
 * Recursos que a pessoa pode vincular: DONO e MASTER qualquer um; OPERADOR só o recurso
 * profissional que é dele (`usuarioId`). É só UX: o back decide (403).
 *
 * @param {{ id: string, tipo: string, usuarioId?: string | null }[]} recursos
 * @param {{ role?: string, id?: string } | null | undefined} user
 */
export function recursosVinculaveis(recursos, user) {
  const lista = Array.isArray(recursos) ? recursos : [];

  if (!user) {
    return [];
  }

  if (PAPEIS_QUE_VINCULAM_TODOS.includes(user.role)) {
    return lista;
  }

  return lista.filter(
    (recurso) =>
      recurso.tipo === 'profissional' &&
      Boolean(recurso.usuarioId) &&
      recurso.usuarioId === user.id,
  );
}

/**
 * Uma linha por recurso vinculável, com o calendário atual (ou `null`) e o resumo da
 * sincronização.
 *
 * @param {{ id: string, nome: string, tipo: string, usuarioId?: string | null }[]} recursos
 * @param {{ recursoId: string, calendarioId: string, calendarioNome?: string | null,
 *   sincronizacao?: { pendentes?: number, falhas?: number } }[]} vinculos
 * @param {{ role?: string, id?: string } | null | undefined} user
 */
export function linhasDeRecursos(recursos, vinculos, user) {
  const porRecurso = new Map((vinculos ?? []).map((vinculo) => [vinculo.recursoId, vinculo]));

  return recursosVinculaveis(recursos, user).map((recurso) => {
    const vinculo = porRecurso.get(recurso.id) ?? null;

    return {
      recursoId: recurso.id,
      nome: recurso.nome,
      tipo: recurso.tipo,
      calendarioId: vinculo?.calendarioId ?? '',
      calendarioNome: vinculo?.calendarioNome ?? null,
      vinculado: Boolean(vinculo),
      pendentes: vinculo?.sincronizacao?.pendentes ?? 0,
      falhas: vinculo?.sincronizacao?.falhas ?? 0,
    };
  });
}

/** Totais de pendentes e falhas de todos os vínculos. */
export function totaisDeSincronizacao(vinculos) {
  return (vinculos ?? []).reduce(
    (total, vinculo) => ({
      pendentes: total.pendentes + (vinculo.sincronizacao?.pendentes ?? 0),
      falhas: total.falhas + (vinculo.sincronizacao?.falhas ?? 0),
    }),
    { pendentes: 0, falhas: 0 },
  );
}

/** Texto do resumo de sincronização (vazio quando não há nada a dizer). */
export function textoDeSincronizacao({ pendentes, falhas }) {
  const partes = [];

  if (pendentes > 0) {
    partes.push(
      `${pendentes} ${pendentes === 1 ? 'agendamento aguardando' : 'agendamentos aguardando'} envio ao Google`,
    );
  }

  if (falhas > 0) {
    partes.push(`${falhas} ${falhas === 1 ? 'falha' : 'falhas'} ao sincronizar`);
  }

  return partes.join(' · ');
}

/** `reautorizar` (409) e `nao_configurado` (503) chegam em `details.motivo`. */
export function motivoDoErro(erro) {
  const motivo = erro?.details?.motivo;

  return typeof motivo === 'string' ? motivo : null;
}

export function precisaReautorizar(erro) {
  return motivoDoErro(erro) === 'reautorizar';
}

export function naoConfigurado(erro) {
  return motivoDoErro(erro) === 'nao_configurado';
}

/** Opções `{ valor, rotulo }` do select de calendários (o principal vem marcado). */
export function opcoesDeCalendario(calendarios) {
  return (calendarios ?? []).map((calendario) => ({
    valor: calendario.id,
    rotulo: calendario.principal ? `${calendario.nome} (principal)` : calendario.nome,
  }));
}

/** Data de conexão em pt-BR (`ISO` inválido vira vazio). */
export function dataDaConexao(iso) {
  const data = iso ? new Date(iso) : null;

  return data && !Number.isNaN(data.getTime())
    ? data.toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' })
    : '';
}

/**
 * A leitura mais recente do Google entre os vínculos (`vinculos[].lidoEm` do
 * `GET /agenda/google/estado`), em ISO; `null` quando nenhum vínculo foi lido ainda.
 *
 * @param {{ lidoEm?: string | null }[] | null | undefined} vinculos
 * @returns {string | null}
 */
export function ultimaLeituraDoGoogle(vinculos) {
  let maisRecente = null;

  for (const vinculo of vinculos ?? []) {
    const tempo = vinculo?.lidoEm ? new Date(vinculo.lidoEm).getTime() : Number.NaN;

    if (!Number.isNaN(tempo) && (maisRecente === null || tempo > maisRecente)) {
      maisRecente = tempo;
    }
  }

  return maisRecente === null ? null : new Date(maisRecente).toISOString();
}

/** Algum vínculo teve a última leitura de ocupado falhando (`leitura: 'google_indisponivel'`). */
export function leituraIndisponivel(vinculos) {
  return (vinculos ?? []).some((vinculo) => vinculo?.leitura === 'google_indisponivel');
}

/**
 * "Última sincronização em 01/12/2026 às 12:00" (fuso de São Paulo). Ausente, `null` ou
 * inválido vira o texto de "ainda não sincronizou".
 *
 * @param {string | null | undefined} iso
 */
export function textoDaUltimaSincronizacao(iso) {
  const data = iso ? new Date(iso) : null;

  if (!data || Number.isNaN(data.getTime())) {
    return 'Ainda não houve sincronização com o Google.';
  }

  const fuso = { timeZone: 'America/Sao_Paulo' };
  const dia = data.toLocaleDateString('pt-BR', fuso);
  const hora = data.toLocaleTimeString('pt-BR', { ...fuso, hour: '2-digit', minute: '2-digit' });

  return `Última sincronização em ${dia} às ${hora}.`;
}
