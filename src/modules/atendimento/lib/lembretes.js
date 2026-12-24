/**
 * @file Regras puras da seção "Lembretes e anamnese" (S2-B06 e S2-B07): valores do formulário a
 * partir da configuração do back, corpo da gravação, validação e a leitura da situação dos
 * lembretes de uma reserva. A regra de verdade (limites, nomes) é a da API.
 */
import { TEXTOS_LEMBRETES as T, TEXTOS_SITUACAO_DOS_LEMBRETES as S } from './lembretes-textos.js';

export const TIPOS_DE_TEMPLATE = Object.freeze(['confirmacao', 'lembrete', 'anamnese']);

const IDIOMA_PADRAO = 'pt_BR';
const NOME_DO_TEMPLATE = /^[a-z0-9_]+$/u;
const IDIOMA_DO_TEMPLATE = /^[a-z]{2}(_[A-Z]{2})?$/u;
const MAXIMO_DE_VARIAVEIS = 8;
const TAMANHO_DO_NOME = 512;
const HORAS_PADRAO_DA_ANAMNESE = '48';

const AS_DUAS = '24h_2h';
const DESLIGADO = 'desligado';

/**
 * A antecedência (`24h` ou `2h`) está ligada no valor do back?
 *
 * @param {string} lembrete
 * @param {'24h' | '2h'} antecedencia
 */
export const antecedenciaMarcada = (lembrete, antecedencia) =>
  lembrete === antecedencia || lembrete === AS_DUAS;

/**
 * O valor do back depois de marcar ou desmarcar uma antecedência.
 *
 * @param {string} lembrete
 * @param {'24h' | '2h'} antecedencia
 * @param {boolean} marcada
 */
export function alternarAntecedencia(lembrete, antecedencia, marcada) {
  const [umDia, duasHoras] = ['24h', '2h'].map((valor) =>
    valor === antecedencia ? marcada : antecedenciaMarcada(lembrete, valor),
  );

  if (umDia && duasHoras) {
    return AS_DUAS;
  }

  if (umDia) {
    return '24h';
  }

  return duasHoras ? '2h' : DESLIGADO;
}

/** Rascunho do template de um tipo; `usar: false` = sem template (nada vai no corpo). */
const rascunhoDoTemplate = (template, tipo) =>
  template
    ? {
        usar: true,
        nome: template.nome,
        idioma: template.idioma,
        variaveis: [...template.variaveis],
        comBotoes: Boolean(template.comBotoes),
      }
    : {
        usar: false,
        nome: '',
        idioma: IDIOMA_PADRAO,
        variaveis: [],
        comBotoes: tipo === 'lembrete',
      };

/**
 * O formulário nasce da configuração devolvida pelo back.
 *
 * @param {{
 *   lembrete: string, confirmacaoAtiva: boolean,
 *   templates: Record<string, object | null>,
 *   anamnese: {
 *     padrao: { formularioId: string, antecedenciaHoras: number } | null,
 *     servicos: { servicoId: string, formularioId: string, antecedenciaHoras: number, ativo: boolean }[],
 *   },
 * }} configuracao
 */
export function valoresDosLembretes(configuracao) {
  const { padrao, servicos } = configuracao.anamnese;

  return {
    lembrete: configuracao.lembrete,
    confirmacaoAtiva: configuracao.confirmacaoAtiva,
    templates: Object.fromEntries(
      TIPOS_DE_TEMPLATE.map((tipo) => [
        tipo,
        rascunhoDoTemplate(configuracao.templates[tipo], tipo),
      ]),
    ),
    anamnesePadrao: padrao
      ? { ativo: true, formularioId: padrao.formularioId, horas: String(padrao.antecedenciaHoras) }
      : { ativo: false, formularioId: '', horas: HORAS_PADRAO_DA_ANAMNESE },
    servicos: servicos.map((item) => ({
      servicoId: item.servicoId,
      formularioId: item.formularioId,
      horas: String(item.antecedenciaHoras),
      ativo: item.ativo,
    })),
  };
}

const horasEmNumero = (texto) => (texto.trim() === '' ? Number.NaN : Number(texto));

/**
 * Corpo do PUT: o que está desligado vira `null`.
 *
 * @param {ReturnType<typeof valoresDosLembretes>} valores
 */
export function corpoDosLembretes(valores) {
  return {
    lembrete: valores.lembrete,
    confirmacaoAtiva: valores.confirmacaoAtiva,
    templates: Object.fromEntries(
      TIPOS_DE_TEMPLATE.map((tipo) => {
        const { usar, nome, idioma, variaveis, comBotoes } = valores.templates[tipo];

        return [
          tipo,
          usar ? { nome: nome.trim(), idioma: idioma.trim(), variaveis, comBotoes } : null,
        ];
      }),
    ),
    anamnese: {
      padrao: valores.anamnesePadrao.ativo
        ? {
            formularioId: valores.anamnesePadrao.formularioId,
            antecedenciaHoras: horasEmNumero(valores.anamnesePadrao.horas),
          }
        : null,
      servicos: valores.servicos.map((item) => ({
        servicoId: item.servicoId,
        formularioId: item.formularioId,
        antecedenciaHoras: horasEmNumero(item.horas),
        ativo: item.ativo,
      })),
    },
  };
}

/** @param {unknown} a @param {unknown} b */
export const mudou = (a, b) => JSON.stringify(a) !== JSON.stringify(b);

const LACUNA = /\{\{(\d+)\}\}/gu;

/**
 * O texto da mensagem em pedaços, para a tela desenhar um seletor em cada lacuna. A segunda vez da
 * mesma lacuna vem com `repetida`: ela só repete a escolha.
 *
 * @param {string} corpo
 * @returns {({ texto: string } | { lacuna: number, repetida: boolean })[]} `lacuna` a partir de 1
 */
export function pedacosDaMensagem(corpo) {
  const pedacos = [];
  const vistas = new Set();
  let fim = 0;

  for (const achado of corpo.matchAll(LACUNA)) {
    const lacuna = Number(achado[1]);

    if (achado.index > fim) {
      pedacos.push({ texto: corpo.slice(fim, achado.index) });
    }

    pedacos.push({ lacuna, repetida: vistas.has(lacuna) });
    vistas.add(lacuna);
    fim = achado.index + achado[0].length;
  }

  if (fim < corpo.length) {
    pedacos.push({ texto: corpo.slice(fim) });
  }

  return pedacos;
}

/** Quantas lacunas a mensagem tem (a maior: a Meta numera de 1 em diante, sem pular). */
export const totalDeLacunas = (corpo) =>
  Math.max(0, ...[...corpo.matchAll(LACUNA)].map(([, n]) => Number(n)));

/** As variáveis com um lugar por lacuna; `''` = ainda não escolhida. */
export const variaveisPorLacuna = (variaveis, total) =>
  Array.from({ length: total }, (_, indice) => variaveis[indice] ?? '');

/**
 * Escolhe o que entra numa lacuna. Cada variável vale uma vez: se ela já estava em outra, as duas
 * trocam de lugar.
 *
 * @param {string[]} variaveis uma por lacuna
 * @param {number} indice
 * @param {string} nome
 */
export function escolherNaLacuna(variaveis, indice, nome) {
  const anterior = variaveis[indice];

  return variaveis.map((atual, posicao) => {
    if (posicao === indice) {
      return nome;
    }

    return nome && atual === nome ? anterior : atual;
  });
}

const mesmaMensagem = (a, b) => a?.nome === b?.nome && a?.idioma === b?.idioma;

/**
 * O rascunho depois de escolher uma mensagem aprovada. A sugerida pelo sistema já vem com as
 * variáveis; nas demais, aproveita o campo do CRM quando ele tem o mesmo nome e deixa o resto a
 * escolher.
 *
 * @param {ReturnType<typeof rascunhoDoTemplate>} atual
 * @param {{ nome: string, idioma: string, corpo?: string, botoes?: { tipo: string }[],
 *   variaveis?: { posicao: number, campo?: string | null }[] }} mensagem
 * @param {{ sugerido?: Parameters<typeof aplicarModeloSugerido>[1], aceitas: readonly string[] }} opcoes
 */
export function aplicarMensagemAprovada(atual, mensagem, { sugerido, aceitas }) {
  const { nome, idioma, corpo } = mensagem;

  // O nome pode ser o mesmo com outro texto: só vale se as lacunas batem.
  if (
    sugerido &&
    mesmaMensagem(mensagem, sugerido) &&
    (corpo === undefined || totalDeLacunas(corpo) === sugerido.variaveis.length)
  ) {
    return aplicarModeloSugerido(atual, sugerido);
  }

  if (typeof corpo !== 'string') {
    return { ...atual, nome, idioma };
  }

  const usadas = new Set();
  const variaveis = variaveisPorLacuna([], totalDeLacunas(corpo)).map((_, indice) => {
    const campo = mensagem.variaveis?.find((item) => item.posicao === indice + 1)?.campo;

    if (!campo || !aceitas.includes(campo) || usadas.has(campo)) {
      return '';
    }

    usadas.add(campo);

    return campo;
  });

  return {
    ...atual,
    nome,
    idioma,
    variaveis,
    comBotoes: (mensagem.botoes ?? []).some((botao) => botao.tipo === 'resposta_rapida'),
  };
}

/** A mensagem da lista que o rascunho usa, ou `undefined`. */
export const mensagemEscolhida = (valor, mensagens) =>
  valor.nome ? mensagens.find((mensagem) => mesmaMensagem(mensagem, valor)) : undefined;

const horasInvalidas = (texto, { minimo, maximo }) => {
  const horas = horasEmNumero(texto);

  return !Number.isInteger(horas) || horas < minimo || horas > maximo
    ? `Use um número inteiro de ${minimo} a ${maximo} horas.`
    : null;
};

/**
 * Erros por campo (chave = caminho do campo), ou `{}` se está tudo certo.
 *
 * @param {ReturnType<typeof valoresDosLembretes>} valores
 * @param {{ horasDaAnamnese: { minimo: number, maximo: number } }} opcoes
 * @param {{ nome: string, idioma: string, corpo?: string }[]} [aprovados] com o texto, confere se toda
 *   lacuna foi preenchida
 * @returns {Record<string, string>}
 */
export function validarLembretes(valores, opcoes, aprovados = []) {
  /** @type {Record<string, string>} */
  const erros = {};
  const limites = opcoes.horasDaAnamnese;

  for (const tipo of TIPOS_DE_TEMPLATE) {
    const modelo = valores.templates[tipo];

    if (!modelo.usar) {
      continue;
    }

    if (modelo.nome.trim() === '') {
      erros[`template.${tipo}.nome`] =
        'Escolha uma mensagem aprovada ou crie uma com o texto sugerido.';
    } else if (!NOME_DO_TEMPLATE.test(modelo.nome.trim()) || modelo.nome.length > TAMANHO_DO_NOME) {
      erros[`template.${tipo}.nome`] =
        'Use só letras minúsculas, números e _ no nome da mensagem aprovada.';
    }

    if (!IDIOMA_DO_TEMPLATE.test(modelo.idioma.trim())) {
      erros[`template.${tipo}.idioma`] = 'Use o código do idioma, como pt_BR.';
    }

    const corpo = mensagemEscolhida(modelo, aprovados)?.corpo;
    const lacunas = corpo
      ? variaveisPorLacuna(modelo.variaveis, totalDeLacunas(corpo))
      : modelo.variaveis;

    if (lacunas.includes('')) {
      erros[`template.${tipo}.variaveis`] = 'Escolha o que entra em cada lacuna da mensagem.';
    } else if (tipo === 'anamnese' && !modelo.variaveis.includes('link')) {
      erros[`template.${tipo}.variaveis`] =
        'A mensagem da anamnese precisa da variável “Link do formulário”.';
    }
  }

  if (valores.anamnesePadrao.ativo) {
    if (!valores.anamnesePadrao.formularioId) {
      erros['anamnese.padrao.formulario'] = 'Escolha o formulário.';
    }

    const horas = horasInvalidas(valores.anamnesePadrao.horas, limites);

    if (horas) {
      erros['anamnese.padrao.horas'] = horas;
    }
  }

  valores.servicos.forEach((item, indice) => {
    if (!item.servicoId) {
      erros[`anamnese.servico.${indice}.servico`] = 'Escolha o serviço.';
    }

    if (!item.formularioId) {
      erros[`anamnese.servico.${indice}.formulario`] = 'Escolha o formulário.';
    }

    const horas = horasInvalidas(item.horas, limites);

    if (horas) {
      erros[`anamnese.servico.${indice}.horas`] = horas;
    }
  });

  const ids = valores.servicos.map((item) => item.servicoId).filter(Boolean);

  if (new Set(ids).size !== ids.length) {
    erros['anamnese.servicos'] = 'Cada serviço aparece uma vez só.';
  }

  return erros;
}

/**
 * Número de variáveis que o back aceita no máximo (também o limite do botão de adicionar).
 *
 * @param {string[]} variaveis
 */
export const podeAdicionarVariavel = (variaveis) => variaveis.length < MAXIMO_DE_VARIAVEIS;

/**
 * Variáveis que ainda podem ser adicionadas (cada uma vale uma vez no template).
 *
 * @param {readonly string[]} aceitas
 * @param {string[]} usadas
 */
export const variaveisLivres = (aceitas, usadas) =>
  aceitas.filter((nome) => !usadas.includes(nome));

/**
 * Move a variável de lugar (a ordem é a de {{1}}, {{2}}…).
 *
 * @param {string[]} variaveis
 * @param {number} indice
 * @param {-1 | 1} sentido
 */
export function moverVariavel(variaveis, indice, sentido) {
  const destino = indice + sentido;

  if (destino < 0 || destino >= variaveis.length) {
    return variaveis;
  }

  const copia = [...variaveis];

  [copia[indice], copia[destino]] = [copia[destino], copia[indice]];

  return copia;
}

/**
 * Serviços da agenda que ainda não têm regra própria (mais o do próprio item, se já escolhido).
 *
 * @param {{ id: string, nome: string }[]} servicos
 * @param {{ servicoId: string }[]} regras
 * @param {string} [doItem]
 */
export const servicosLivres = (servicos, regras, doItem = '') =>
  servicos.filter(
    (servico) => servico.id === doItem || !regras.some((regra) => regra.servicoId === servico.id),
  );

/**
 * Aplica o modelo sugerido pela API no rascunho do tipo.
 *
 * @param {ReturnType<typeof rascunhoDoTemplate>} atual
 * @param {{ nome: string, idioma: string, variaveis: string[], botoes: string[] }} sugerido
 */
export const aplicarModeloSugerido = (atual, sugerido) => ({
  ...atual,
  usar: true,
  nome: sugerido.nome,
  idioma: sugerido.idioma,
  variaveis: [...sugerido.variaveis],
  comBotoes: sugerido.botoes.length > 0,
});

/** O corpo sugerido com o nome do dado no lugar de cada {{n}}, para a pessoa ler como frase. */
export const corpoSugeridoLegivel = (sugerido) =>
  sugerido.corpo.replace(LACUNA, (marcador, n) => {
    const nome = sugerido.variaveis[Number(n) - 1];

    return nome ? `[${T.template.variavelRotulo[nome] ?? nome}]` : marcador;
  });

/**
 * Situação de um lembrete para o selo: rótulo e tom.
 *
 * @param {{ estado: string, motivo: string | null, resposta?: string | null } | null | undefined} item
 */
export function situacaoDoEnvio(item) {
  if (!item) {
    return null;
  }

  const base = S.estados[item.estado] ?? item.estado;
  const motivo = item.motivo ? (S.motivos[item.motivo] ?? item.motivo) : null;
  const tom = item.estado === 'enviado' ? 'sucesso' : item.estado === 'falhou' ? 'erro' : 'neutro';

  return { texto: motivo ? `${base}: ${motivo}` : base, tom };
}

/**
 * A linha "Presença": o que o cliente respondeu a um dos lembretes ou se confirmou pelo botão.
 *
 * @param {{
 *   confirmadaPeloClienteEm: string | null,
 *   lembrete: { estado?: string, resposta?: string | null } | null,
 *   lembreteDuasHoras?: { estado?: string, resposta?: string | null } | null,
 * }} estado
 */
export function situacaoDaPresenca(estado) {
  if (estado.confirmadaPeloClienteEm) {
    return { texto: S.presencaConfirmada, tom: 'sucesso' };
  }

  const lembretes = [estado.lembrete, estado.lembreteDuasHoras];

  if (lembretes.some((item) => item?.resposta === 'quer_remarcar')) {
    return { texto: S.presencaPediuRemarcar, tom: 'aviso' };
  }

  return lembretes.some((item) => item?.estado === 'enviado')
    ? { texto: S.presencaSemResposta, tom: 'neutro' }
    : null;
}

/**
 * A anamnese da reserva: `null` quando não há anamnese configurada para o serviço.
 *
 * @param {{ situacao: string | null, motivo?: string | null }} anamnese
 */
export function situacaoDaAnamnese(anamnese) {
  if (!anamnese?.situacao) {
    return null;
  }

  const texto = S.anamneseSituacao[anamnese.situacao] ?? anamnese.situacao;
  const motivo = anamnese.motivo ? (S.motivos[anamnese.motivo] ?? anamnese.motivo) : null;
  const tom =
    anamnese.situacao === 'preenchida'
      ? 'sucesso'
      : anamnese.situacao === 'enviada'
        ? 'neutro'
        : 'aviso';

  return { texto: motivo ? `${texto} (${motivo})` : texto, tom };
}

/**
 * As linhas da situação de uma reserva que têm o que dizer; vazia = nada a mostrar.
 *
 * @param {import('../api/lembretes.api').EstadoDosLembretesDaReserva | undefined} estado
 */
export function linhasDosLembretes(estado) {
  if (!estado) {
    return [];
  }

  return [
    [S.presenca, situacaoDaPresenca(estado)],
    [S.confirmacao, situacaoDoEnvio(estado.confirmacao)],
    [S.lembrete, situacaoDoEnvio(estado.lembrete)],
    [S.lembreteDuasHoras, situacaoDoEnvio(estado.lembreteDuasHoras)],
    [S.anamnese, situacaoDaAnamnese(estado.anamnese)],
  ].filter(([, situacao]) => situacao);
}

/**
 * Ids de reservas em blocos de até 50, o máximo da consulta do back.
 *
 * @param {string[]} ids
 * @param {number} [tamanho]
 */
export function emBlocos(ids, tamanho = 50) {
  const blocos = [];

  for (let i = 0; i < ids.length; i += tamanho) {
    blocos.push(ids.slice(i, i + tamanho));
  }

  return blocos;
}
