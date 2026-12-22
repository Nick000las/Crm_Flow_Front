/**
 * @file Regras puras dos lembretes de tarefa (Negócio M6.2 e M6.3): agrupar regras por tipo, o
 * limite de 3 por tipo (os dois canais juntos), inserir variável no cursor, o formulário da regra
 * de e-mail ou de WhatsApp (template + mapeamento das variáveis) e o texto de cada envio.
 */
import { formatarInstante } from './formatadores.js';

/** Até 3 regras por tipo de tarefa, somando os canais: a 4ª dá 400 em `tipoAtividade`. */
export const MAX_REGRAS_POR_TIPO = 3;

export const CANAIS_LEMBRETE = Object.freeze({ EMAIL: 'email', WHATSAPP: 'whatsapp' });

const ROTULO_DO_CANAL = Object.freeze({ email: 'E-mail', whatsapp: 'WhatsApp' });

/** O que a regra de WhatsApp pode colocar em cada variável do template. */
export const ROTULO_DO_VALOR = Object.freeze({
  nome: 'Primeiro nome',
  data: 'Data da tarefa',
  hora: 'Hora da tarefa',
  empresa_tenant: 'Nome da sua empresa',
});

export const LIMITES_LEMBRETE = Object.freeze({ ASSUNTO: 200, TEXTO: 5000, EMAIL: 255 });

export const MENSAGENS_LEMBRETE = Object.freeze({
  SEM_EMAIL_RESPOSTA: 'Configure o e-mail para respostas antes de ativar',
  LIMITE_DO_TIPO: `Este tipo já tem ${MAX_REGRAS_POR_TIPO} regras, o máximo permitido.`,
  TIPO: 'Escolha o tipo de tarefa.',
  ANTECEDENCIA: 'Escolha a antecedência.',
  ASSUNTO: 'Informe o assunto do e-mail.',
  TEXTO: 'Informe o texto do e-mail.',
  EMAIL_INVALIDO: 'Informe um e-mail válido.',
  TEMPLATE: 'Escolha o template.',
  VARIAVEL: 'Escolha o valor desta variável.',
  TEMPLATE_INDISPONIVEL: 'O template desta regra não está mais disponível. Escolha outro.',
  SEM_TEMPLATES:
    'Nenhum template de WhatsApp aprovado, de um canal ativo, está disponível. Aprove um template no Atendimento para usar este canal.',
  TEMPLATE_NAO_SERVE:
    'O template desta regra não serve mais ou falta um valor. Edite a regra antes de ativar.',
});

/**
 * @param {{ key: string, label: string }[] | undefined} canais `opcoes.canais`
 * @param {string} canal
 */
export const rotuloDoCanal = (canais, canal) =>
  (canais ?? []).find((opcao) => opcao.key === canal)?.label ?? ROTULO_DO_CANAL[canal] ?? canal;

/** @param {{ canal?: string } | null | undefined} item regra, valores do form ou envio */
export const ehWhatsapp = (item) => item?.canal === CANAIS_LEMBRETE.WHATSAPP;

/**
 * Regras agrupadas pelo tipo, na ordem da lista de tipos; tipo que sumiu da lista vai no fim.
 * Dentro do grupo, da maior antecedência para a menor (a ordem em que saem).
 *
 * @param {import('../api/lembretes.api.js').RegraLembrete[]} regras
 * @param {{ key: string }[] | undefined} tipos
 * @returns {{ tipo: string, regras: import('../api/lembretes.api.js').RegraLembrete[] }[]}
 */
export function agruparRegrasPorTipo(regras, tipos) {
  const ordem = new Map((tipos ?? []).map((tipo, indice) => [tipo.key, indice]));
  const porTipo = new Map();

  for (const regra of regras ?? []) {
    porTipo.set(regra.tipoAtividade, [...(porTipo.get(regra.tipoAtividade) ?? []), regra]);
  }

  const posicao = (tipo) => ordem.get(tipo) ?? Number.MAX_SAFE_INTEGER;

  return [...porTipo.entries()]
    .sort(([a], [b]) => posicao(a) - posicao(b) || a.localeCompare(b))
    .map(([tipo, lista]) => ({
      tipo,
      regras: [...lista].sort((a, b) => b.antecedenciaMinutos - a.antecedenciaMinutos),
    }));
}

/**
 * @param {import('../api/lembretes.api.js').RegraLembrete[]} regras
 * @param {string} tipo
 * @param {string} [ignorarId] a regra em edição não conta contra o próprio tipo
 */
export function podeCriarNoTipo(regras, tipo, ignorarId) {
  const doTipo = (regras ?? []).filter(
    (regra) => regra.tipoAtividade === tipo && regra.id !== ignorarId,
  );

  return doTipo.length < MAX_REGRAS_POR_TIPO;
}

/**
 * @param {import('../api/lembretes.api.js').RegraLembrete[] | undefined} regras
 * @param {string} [canal] só as regras deste canal
 */
export const temRegraAtiva = (regras, canal) =>
  (regras ?? []).some(
    (regra) => regra.ativo && (!canal || (regra.canal ?? CANAIS_LEMBRETE.EMAIL) === canal),
  );

/**
 * @param {import('../api/lembretes.api.js').OpcaoAntecedencia[] | undefined} opcoes
 * @param {number} minutos
 */
export function rotuloDaAntecedencia(opcoes, minutos) {
  return (opcoes ?? []).find((opcao) => opcao.minutos === minutos)?.label ?? `${minutos} minutos`;
}

/**
 * Troca a seleção `[inicio, fim)` pela variável; o cursor vai para logo depois dela.
 *
 * @param {string} texto
 * @param {number | null | undefined} inicio
 * @param {number | null | undefined} fim
 * @param {string} variavel
 * @returns {{ texto: string, cursor: number }}
 */
export function inserirVariavel(texto, inicio, fim, variavel) {
  const atual = texto ?? '';
  const de = Number.isInteger(inicio) ? Math.min(Math.max(inicio, 0), atual.length) : atual.length;
  const ate = Number.isInteger(fim) ? Math.min(Math.max(fim, de), atual.length) : de;

  return {
    texto: `${atual.slice(0, de)}${variavel}${atual.slice(ate)}`,
    cursor: de + variavel.length,
  };
}

/** O assunto não aceita quebra de linha (colar um texto com Enter, por exemplo). */
export const semQuebraDeLinha = (texto) => String(texto ?? '').replace(/[\r\n]+/g, ' ');

/**
 * Valores do formulário de uma regra (nova ou existente).
 *
 * @param {import('../api/lembretes.api.js').RegraLembrete | null | undefined} regra
 * @param {{ tipo?: string, antecedencia?: number }} [padroes]
 */
export function valoresDaRegra(regra, { tipo = '', antecedencia = null } = {}) {
  return {
    canal: regra?.canal ?? CANAIS_LEMBRETE.EMAIL,
    tipoAtividade: regra?.tipoAtividade ?? tipo,
    antecedenciaMinutos: regra?.antecedenciaMinutos ?? antecedencia,
    assunto: regra?.assunto ?? '',
    texto: regra?.texto ?? '',
    templateId: regra?.templateId ?? '',
    variaveis: { ...regra?.variaveis },
    ativo: regra?.ativo ?? true,
  };
}

/**
 * Valores ao abrir o formulário. Com `sugestao` (o "Ajustar" do assistente, M8.2), os dados
 * propostos entram por cima da regra; a regra original segue sendo a base do diff ao salvar.
 *
 * @param {import('../api/lembretes.api.js').RegraLembrete | null | undefined} regra
 * @param {{ dados: Record<string, any> } | null | undefined} sugestao
 * @param {{
 *   tipo?: string,
 *   antecedencia?: number | null,
 *   templates?: import('../api/lembretes.api.js').TemplateDeLembrete[],
 *   temEmailResposta?: boolean,
 * }} [contexto]
 */
export function valoresIniciais(
  regra,
  sugestao,
  { tipo, antecedencia, templates, temEmailResposta = false } = {},
) {
  const valores = valoresDaRegra(sugestao ? { ...regra, ...sugestao.dados } : regra, {
    tipo,
    antecedencia,
  });

  return {
    ...valores,
    ...(!regra && !sugestao && { ativo: ativoPadrao(valores.canal, temEmailResposta) }),
    // Template que não serve mais: o select começa vazio, para escolher outro.
    ...(ehWhatsapp(valores) && !templateDaRegra(valores, templates) && { templateId: '' }),
  };
}

/** Regra nova: WhatsApp nasce ligada; e-mail só se já houver o e-mail para respostas (senão 400). */
export const ativoPadrao = (canal, temEmailResposta) =>
  canal === CANAIS_LEMBRETE.WHATSAPP || temEmailResposta;

/**
 * O template da regra entre os que servem agora; `null` se sumiu (ou se a lista não veio, como
 * para quem não é gestão).
 *
 * @param {{ templateId?: string | null } | null | undefined} regra
 * @param {import('../api/lembretes.api.js').TemplateDeLembrete[] | undefined} templates
 */
export const templateDaRegra = (regra, templates) =>
  (regra?.templateId && (templates ?? []).find((item) => item.id === regra.templateId)) || null;

/** Chave do erro de uma posição do template, para o select dela. @param {number} posicao */
export const chaveDaVariavel = (posicao) => `variaveis.${posicao}`;

/**
 * Só as posições que o template tem, sem valor vazio (ao trocar de template, o mapeamento do
 * anterior não vale).
 *
 * @param {Record<string, string> | undefined} variaveis
 * @param {import('../api/lembretes.api.js').TemplateDeLembrete | null | undefined} template
 * @returns {Record<string, string>}
 */
export function variaveisDoTemplate(variaveis, template) {
  const posicoes = new Set((template?.posicoes ?? []).map(String));

  return Object.fromEntries(
    Object.entries(variaveis ?? {}).filter(([posicao, valor]) => posicoes.has(posicao) && valor),
  );
}

/**
 * @param {Record<string, string> | undefined} a
 * @param {Record<string, string> | undefined} b
 */
export function mesmasVariaveis(a, b) {
  const chaves = Object.keys(a ?? {});

  return (
    chaves.length === Object.keys(b ?? {}).length &&
    chaves.every((chave) => a?.[chave] === b?.[chave])
  );
}

/**
 * Validação só de UX; quem valida é o back.
 *
 * @param {ReturnType<typeof valoresDaRegra>} valores
 * @param {import('../api/lembretes.api.js').TemplateDeLembrete | null} [template] o escolhido
 */
export function validarRegra(valores, template = null) {
  const erros = {};

  if (!valores.tipoAtividade) {
    erros.tipoAtividade = MENSAGENS_LEMBRETE.TIPO;
  }

  if (!Number.isInteger(valores.antecedenciaMinutos)) {
    erros.antecedenciaMinutos = MENSAGENS_LEMBRETE.ANTECEDENCIA;
  }

  if (ehWhatsapp(valores)) {
    if (!valores.templateId || !template) {
      erros.templateId = MENSAGENS_LEMBRETE.TEMPLATE;

      return erros;
    }

    const comCampo = new Set(template.posicoesComCampo ?? []);

    for (const posicao of template.posicoes ?? []) {
      if (!comCampo.has(posicao) && !valores.variaveis?.[String(posicao)]) {
        erros[chaveDaVariavel(posicao)] = MENSAGENS_LEMBRETE.VARIAVEL;
      }
    }

    return erros;
  }

  if (!valores.assunto.trim()) {
    erros.assunto = MENSAGENS_LEMBRETE.ASSUNTO;
  }

  if (!valores.texto.trim()) {
    erros.texto = MENSAGENS_LEMBRETE.TEXTO;
  }

  return erros;
}

/**
 * Corpo do POST (nova) ou o diff do PUT (edição); `null` = nada mudou.
 *
 * @param {ReturnType<typeof valoresDaRegra>} valores
 * @param {import('../api/lembretes.api.js').RegraLembrete | null | undefined} original
 */
export function payloadDaRegra(valores, original) {
  // O canal não muda na edição; cada canal só leva os próprios campos (os do outro dão 400).
  const canal = original?.canal ?? valores.canal ?? CANAIS_LEMBRETE.EMAIL;
  const corpo = {
    tipoAtividade: valores.tipoAtividade,
    antecedenciaMinutos: valores.antecedenciaMinutos,
    ...(canal === CANAIS_LEMBRETE.WHATSAPP
      ? { templateId: valores.templateId, variaveis: { ...valores.variaveis } }
      : { assunto: semQuebraDeLinha(valores.assunto).trim(), texto: valores.texto.trim() }),
    ativo: valores.ativo,
  };

  if (!original) {
    return { ...corpo, canal };
  }

  const mudou = (chave, valor) =>
    chave === 'variaveis' ? !mesmasVariaveis(original.variaveis, valor) : original[chave] !== valor;
  const diff = Object.fromEntries(
    Object.entries(corpo).filter(([chave, valor]) => mudou(chave, valor)),
  );

  return Object.keys(diff).length > 0 ? diff : null;
}

/**
 * Título da regra na lista: o assunto do e-mail ou o nome do template.
 *
 * @param {import('../api/lembretes.api.js').RegraLembrete} regra
 * @param {import('../api/lembretes.api.js').TemplateDeLembrete[] | undefined} templates
 */
export function tituloDaRegra(regra, templates) {
  if (!ehWhatsapp(regra)) {
    return regra.assunto ?? '';
  }

  return templateDaRegra(regra, templates)?.nome ?? 'Template do WhatsApp';
}

/**
 * O corpo do template com cada `{{n}}` trocado pelo que a regra coloca nele.
 *
 * @param {import('../api/lembretes.api.js').TemplateDeLembrete} template
 * @param {Record<string, string>} variaveis
 */
export function previaDoTemplate(template, variaveis) {
  const comCampo = new Set(template?.posicoesComCampo ?? []);

  return String(template?.corpo ?? '').replace(/\{\{\s*(\d+)\s*\}\}/g, (_trecho, numero) => {
    const valor = variaveis?.[numero];

    if (valor) {
      return `[${ROTULO_DO_VALOR[valor] ?? valor}]`;
    }

    return comCampo.has(Number(numero)) ? '[campo da pessoa]' : `[{{${numero}}}?]`;
  });
}

/** E-mail para respostas: `''` vira `null` (apaga). @param {string} texto */
export const emailRespostaParaEnvio = (texto) => texto.trim().toLowerCase() || null;

/** Checagem só de UX, como a do back (`z.email`). @param {string} texto */
export const emailValido = (texto) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(texto.trim());

/**
 * Apagar o e-mail com regra ativa: os envios passam a falhar (`sem_email_resposta`).
 *
 * @param {string} texto o que está no campo
 * @param {import('../api/lembretes.api.js').RegraLembrete[] | undefined} regras
 */
export const avisoSemEmailResposta = (texto, regras) =>
  !texto.trim() && temRegraAtiva(regras, CANAIS_LEMBRETE.EMAIL);

/** Texto de cada `estado`/`motivo` do histórico de envios (tabela do handoff). */
const TEXTO_DO_MOTIVO = Object.freeze({
  opt_out_email: 'Não enviado: o contato pediu para não receber e-mails',
  superada: 'Não enviado: há outro lembrete mais próximo da data',
  sem_email: 'Não enviado: o contato não tem e-mail',
  sem_email_resposta: 'Não enviado: configure o e-mail para respostas',
  erro_smtp: 'Não foi possível entregar o e-mail',
  opt_out_marketing: 'Não enviado: o contato pediu para não receber mensagens de marketing',
  sem_telefone: 'Não enviado: o contato não tem um telefone válido',
  template_indisponivel: 'Não enviado: o template não está mais disponível',
  canal_indisponivel: 'Não enviado: o canal de WhatsApp não está ativo',
  sem_valor: 'Não enviado: faltou um valor para preencher o template',
  contato_de_outra_pessoa: 'Não enviado: o número já está ligado a outra pessoa no WhatsApp',
  erro_whatsapp: 'Não foi possível entregar o lembrete pelo WhatsApp',
});

/** Tom do envio na lista: sucesso, em andamento, neutro (ignorado) ou falha. */
export const TOM_DO_ENVIO = Object.freeze({
  enviado: 'sucesso',
  enviando: 'andamento',
  ignorado: 'neutro',
  falhou: 'falha',
});

/**
 * @param {import('../api/lembretes.api.js').EnvioLembrete} envio
 * @returns {string}
 */
export function textoDoEnvio(envio) {
  if (envio.estado === 'enviado') {
    const quando = formatarInstante(envio.enviadoEm);
    const para = envio.destinatario ? ` para ${envio.destinatario}` : '';

    const pelo = ehWhatsapp(envio) ? ' pelo WhatsApp' : '';

    return `Lembrete enviado${pelo}${para}${quando ? ` em ${quando}` : ''}`;
  }

  if (envio.estado === 'enviando') {
    return 'Enviando…';
  }

  if (envio.motivo && Object.hasOwn(TEXTO_DO_MOTIVO, envio.motivo)) {
    return TEXTO_DO_MOTIVO[envio.motivo];
  }

  return envio.estado === 'ignorado' ? 'Não enviado' : 'Não foi possível enviar o lembrete';
}
