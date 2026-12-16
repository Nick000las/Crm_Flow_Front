/**
 * @file Regras puras da seção Catálogo (S2-AJ02): máscara e conversão de R$ para centavos inteiros
 * (sem ponto flutuante), validação do item espelhando o contrato do back, corpo do PUT/POST,
 * vigência do preço especial, filtro local, resumo da composição e leitura dos erros do back.
 */
import { ROLES } from '../../../lib/roles.js';
import { TEXTOS_CATALOGO as T } from './catalogo-textos.js';

/** Quem altera o catálogo (o back confere: 403 para o OPERADOR). Todos os papéis leem. */
export const PAPEIS_ESCRITA_CATALOGO = Object.freeze([ROLES.DONO, ROLES.MASTER]);

/** Limites vigentes até a resposta do back chegar (ela traz os valores reais). */
export const LIMITES_PADRAO_DO_CATALOGO = Object.freeze({
  itensPorEmpresa: 500,
  componentesPorItem: 30,
  linhasDaImportacao: 500,
});

export const PRECO_MAXIMO_CENTAVOS = 2147483647;
export const TEXTO_MAXIMO_DA_IMPORTACAO = 500000;

const MAXIMOS = Object.freeze({
  nome: 120,
  codigo: 60,
  categoria: 60,
  descricaoCurta: 200,
  descricao: 2000,
  unidade: 30,
  componente: 80,
  prazoTexto: 120,
});

/** Política de preço do item para o bot (S2-AJ02). */
export const POLITICAS_DE_PRECO = Object.freeze(['mostrar', 'apos_diagnostico', 'ocultar']);
/** Mídias por item (o back recusa mais que isso). */
export const MIDIAS_POR_ITEM_MAXIMO = 5;

export const INCLUSOES = Object.freeze(['incluso', 'opcional', 'nao_incluso']);
export const ESTADOS = Object.freeze(['atuais', 'ativos', 'inativos', 'arquivados', 'todos']);

/** @param {object} limites */
export const limitesEfetivos = (limites) => ({ ...LIMITES_PADRAO_DO_CATALOGO, ...limites });

// ---------------------------------------------------------------------------------------------
// Dinheiro: sempre inteiros (centavos). O campo guarda o texto já mascarado ("1.200,00").
// ---------------------------------------------------------------------------------------------

/**
 * Máscara de reais que cresce da direita para a esquerda: só os dígitos contam, os dois últimos
 * são os centavos. Vazio continua vazio (= sob consulta). Passa do teto do back: mantém `anterior`.
 *
 * @param {string} texto
 * @param {string} [anterior]
 */
export function aplicarMascaraDeReais(texto, anterior = '') {
  const digitos = String(texto ?? '').replace(/\D/g, '');

  if (!digitos) {
    return '';
  }

  const limpo = digitos.replace(/^0+(?=\d)/, '');

  if (limpo.length > 10 || Number.parseInt(limpo, 10) > PRECO_MAXIMO_CENTAVOS) {
    return anterior;
  }

  const base = limpo.padStart(3, '0');
  const inteiros = base.slice(0, -2).replace(/\B(?=(\d{3})+(?!\d))/g, '.');

  return `${inteiros},${base.slice(-2)}`;
}

/** @param {string} campo texto mascarado (ou qualquer um: só os dígitos contam) @returns {number | null} */
export function campoParaCentavos(campo) {
  const digitos = String(campo ?? '').replace(/\D/g, '');

  return digitos ? Number.parseInt(digitos, 10) : null;
}

/** @param {number | null | undefined} centavos */
export function centavosParaCampo(centavos) {
  return Number.isInteger(centavos) && centavos >= 0 ? aplicarMascaraDeReais(String(centavos)) : '';
}

/** @param {number | null | undefined} centavos @returns {string} "R$ 1.200,00" */
export function formatarReais(centavos) {
  return Number.isInteger(centavos) ? `R$ ${centavosParaCampo(centavos)}` : '';
}

// ---------------------------------------------------------------------------------------------
// Datas do preço especial: o campo é "AAAA-MM-DD" (data local); o back guarda ISO.
// ---------------------------------------------------------------------------------------------

const DATA_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Início vale desde 00:00 do dia; fim, até 23:59 (data local). @param {string} data @param {'inicio'|'fim'} ponta */
export function dataParaIso(data, ponta) {
  const partes = DATA_RE.exec(data ?? '');

  if (!partes) {
    return null;
  }

  const [, ano, mes, dia] = partes.map(Number);
  const dataLocal =
    ponta === 'fim'
      ? new Date(ano, mes - 1, dia, 23, 59, 0, 0)
      : new Date(ano, mes - 1, dia, 0, 0, 0, 0);

  return Number.isNaN(dataLocal.getTime()) ? null : dataLocal.toISOString();
}

/** @param {string | null | undefined} iso @returns {string} "AAAA-MM-DD" local */
export function isoParaData(iso) {
  const data = iso ? new Date(iso) : null;

  if (!data || Number.isNaN(data.getTime())) {
    return '';
  }

  const dois = (n) => String(n).padStart(2, '0');

  return `${data.getFullYear()}-${dois(data.getMonth() + 1)}-${dois(data.getDate())}`;
}

/** @param {string | null | undefined} iso @returns {string} "31/12/2026" */
export function dataEmTexto(iso) {
  const data = isoParaData(iso);

  return data ? `${data.slice(8)}/${data.slice(5, 7)}/${data.slice(0, 4)}` : '';
}

/**
 * Situação do preço especial agora: `vigente`, `agendado` (começa depois), `encerrado` (já
 * acabou) ou `null` (não há preço especial). Mesma regra do back: vigente = sem início ou
 * início <= agora, e sem fim ou fim > agora.
 *
 * @param {{ centavos: number, inicio: string | null, fim: string | null } | null | undefined} especial
 * @param {Date} [agora]
 */
export function situacaoDoPrecoEspecial(especial, agora = new Date()) {
  if (!especial) {
    return null;
  }

  const t = agora.getTime();

  if (especial.inicio && new Date(especial.inicio).getTime() > t) {
    return 'agendado';
  }

  if (especial.fim && new Date(especial.fim).getTime() <= t) {
    return 'encerrado';
  }

  return 'vigente';
}

// ---------------------------------------------------------------------------------------------
// Formulário
// ---------------------------------------------------------------------------------------------

let contadorDeChaves = 0;

/** Chave estável para a linha do componente (a posição muda ao remover). */
export const novaChaveDeComponente = () => `c${(contadorDeChaves += 1)}`;

/** @returns {object} componente vazio do formulário */
export function componenteVazio() {
  return {
    chave: novaChaveDeComponente(),
    nome: '',
    inclusao: 'incluso',
    preco: '',
    quantidade: '',
  };
}

/** @param {object | null} [item] item do back (edição) ou nulo (novo) */
export function valoresIniciais(item = null) {
  return {
    nome: item?.nome ?? '',
    tipo: item?.tipo ?? 'produto',
    codigo: item?.codigo ?? '',
    categoria: item?.categoria ?? '',
    descricaoCurta: item?.descricaoCurta ?? '',
    descricao: item?.descricao ?? '',
    preco: centavosParaCampo(item?.preco?.centavos),
    aPartirDe: Boolean(item?.preco?.aPartirDe),
    unidade: item?.unidade ?? '',
    precoEspecial: centavosParaCampo(item?.precoEspecial?.centavos),
    especialInicio: isoParaData(item?.precoEspecial?.inicio),
    especialFim: isoParaData(item?.precoEspecial?.fim),
    composicao: (item?.composicao ?? []).map((c) => ({
      chave: novaChaveDeComponente(),
      nome: c.nome,
      inclusao: c.inclusao,
      preco: centavosParaCampo(c.precoAdicionalCentavos),
      quantidade: c.quantidade ? String(c.quantidade) : '',
    })),
    prazoTexto: item?.prazo?.texto ?? '',
    prazoValor: item?.prazo?.valor ? String(item.prazo.valor) : '',
    prazoUnidade: item?.prazo?.unidade ?? '',
    politicaPreco: item?.politicaPreco ?? 'mostrar',
    midias: [...(item?.midias ?? [])],
    ativo: item?.ativo ?? true,
    ordem: String(item?.ordem ?? 0),
  };
}

const semAcento = (texto) =>
  String(texto ?? '')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim();

const inteiroNoIntervalo = (texto, minimo, maximo) =>
  /^\d+$/.test(String(texto).trim()) &&
  Number.parseInt(texto, 10) >= minimo &&
  Number.parseInt(texto, 10) <= maximo;

/**
 * Valida o formulário no mesmo contrato do back. Devolve `{ chave: mensagem }`; vazio = válido.
 * Chaves: campos simples pelo nome do campo, componentes por `composicao.<i>.<campo>`.
 *
 * @param {ReturnType<typeof valoresIniciais>} v
 * @param {object} [limites]
 * @returns {Record<string, string>}
 */
export function validarItem(v, limites) {
  const { componentesPorItem } = limitesEfetivos(limites);
  const erros = {};
  const tamanho = (chave, valor, max, rotulo) => {
    if (String(valor).length > max) {
      erros[chave] = `${rotulo} aceita até ${max} letras (agora ${String(valor).length}).`;
    }
  };

  if (!v.nome.trim()) {
    erros.nome = 'Dê um nome ao item. É assim que o cliente e o bot o chamam.';
  }

  tamanho('nome', v.nome.trim(), MAXIMOS.nome, 'O nome');
  tamanho('codigo', v.codigo.trim(), MAXIMOS.codigo, 'O código');
  tamanho('categoria', v.categoria.trim(), MAXIMOS.categoria, 'A categoria');
  tamanho('descricaoCurta', v.descricaoCurta.trim(), MAXIMOS.descricaoCurta, 'A descrição curta');
  tamanho('descricao', v.descricao.trim(), MAXIMOS.descricao, 'A descrição');
  tamanho('unidade', v.unidade.trim(), MAXIMOS.unidade, 'A unidade');

  const preco = campoParaCentavos(v.preco);
  const especial = campoParaCentavos(v.precoEspecial);

  if (v.aPartirDe && preco === null) {
    erros.preco =
      'Para mostrar “a partir de”, informe o preço. Sem preço o item fica sob consulta.';
  }

  if (especial !== null && preco === null) {
    erros.precoEspecial =
      'Informe o preço normal antes do preço especial: ele precisa ser menor que o normal.';
  } else if (especial !== null && especial >= preco) {
    erros.precoEspecial = `O preço especial precisa ser menor que o preço normal (${formatarReais(preco)}).`;
  }

  if (especial === null && (v.especialInicio || v.especialFim)) {
    erros.precoEspecial = 'Informe o preço especial ou limpe as datas.';
  }

  if (v.especialInicio && v.especialFim && v.especialFim < v.especialInicio) {
    erros.especialFim = 'O fim precisa ser depois do início.';
  }

  if (v.composicao.length > componentesPorItem) {
    erros.composicao = `Use no máximo ${componentesPorItem} componentes por item (agora ${v.composicao.length}).`;
  }

  const vistos = new Map();

  v.composicao.forEach((c, i) => {
    const nome = c.nome.trim();

    if (!nome) {
      erros[`composicao.${i}.nome`] = 'Dê um nome ao componente ou remova a linha.';
    } else if (nome.length > MAXIMOS.componente) {
      erros[`composicao.${i}.nome`] =
        `O nome do componente aceita até ${MAXIMOS.componente} letras.`;
    } else if (vistos.has(semAcento(nome))) {
      erros[`composicao.${i}.nome`] =
        `“${nome}” já está na lista (componente ${vistos.get(semAcento(nome)) + 1}). O mesmo componente não pode ser incluso e opcional ao mesmo tempo.`;
    } else {
      vistos.set(semAcento(nome), i);
    }

    if (c.inclusao === 'opcional' && campoParaCentavos(c.preco) === null) {
      erros[`composicao.${i}.preco`] =
        'Componente opcional precisa do preço adicional (use 0,00 se não custa nada a mais).';
    }

    if (String(c.quantidade).trim() && !inteiroNoIntervalo(c.quantidade, 1, 9999)) {
      erros[`composicao.${i}.quantidade`] = 'A quantidade é um número inteiro de 1 a 9999.';
    }
  });

  const temPrazo = v.prazoTexto.trim() || v.prazoValor.trim() || v.prazoUnidade;

  if (temPrazo) {
    if (!v.prazoTexto.trim()) {
      erros.prazoTexto =
        'Escreva o prazo em texto, como o bot vai falar (ex.: “até 5 dias úteis”).';
    }

    tamanho('prazoTexto', v.prazoTexto.trim(), MAXIMOS.prazoTexto, 'O prazo');

    if (Boolean(v.prazoValor.trim()) !== Boolean(v.prazoUnidade)) {
      erros[v.prazoValor.trim() ? 'prazoUnidade' : 'prazoValor'] =
        'Quantidade e unidade andam juntas: preencha as duas ou nenhuma.';
    } else if (v.prazoValor.trim() && !inteiroNoIntervalo(v.prazoValor, 1, 9999)) {
      erros.prazoValor = 'A quantidade do prazo é um número inteiro de 1 a 9999.';
    }
  }

  if (String(v.ordem).trim() && !inteiroNoIntervalo(v.ordem, 0, 9999)) {
    erros.ordem = 'A ordem é um número inteiro de 0 a 9999.';
  }

  if ((v.midias ?? []).length > MIDIAS_POR_ITEM_MAXIMO) {
    erros.midias = `Escolha no máximo ${MIDIAS_POR_ITEM_MAXIMO} arquivos.`;
  }

  return erros;
}

const textoOuNulo = (texto) => texto.trim() || null;

/** Corpo do POST/PUT (o PUT acrescenta `versao`). Só com o formulário já validado. */
export function corpoDoItem(v) {
  const preco = campoParaCentavos(v.preco);
  const especial = campoParaCentavos(v.precoEspecial);
  const temPrazo = v.prazoTexto.trim();

  return {
    nome: v.nome.trim(),
    tipo: v.tipo,
    codigo: textoOuNulo(v.codigo),
    categoria: textoOuNulo(v.categoria),
    descricaoCurta: textoOuNulo(v.descricaoCurta),
    descricao: textoOuNulo(v.descricao),
    preco: preco === null ? null : { centavos: preco, aPartirDe: v.aPartirDe },
    unidade: textoOuNulo(v.unidade),
    precoEspecial:
      especial === null
        ? null
        : {
            centavos: especial,
            inicio: dataParaIso(v.especialInicio, 'inicio'),
            fim: dataParaIso(v.especialFim, 'fim'),
          },
    composicao: v.composicao.map((c) => ({
      nome: c.nome.trim(),
      inclusao: c.inclusao,
      precoAdicionalCentavos: c.inclusao === 'opcional' ? campoParaCentavos(c.preco) : null,
      quantidade: String(c.quantidade).trim() ? Number.parseInt(c.quantidade, 10) : null,
    })),
    prazo: temPrazo
      ? {
          texto: v.prazoTexto.trim(),
          valor: v.prazoValor.trim() ? Number.parseInt(v.prazoValor, 10) : null,
          unidade: v.prazoUnidade || null,
        }
      : null,
    politicaPreco: v.politicaPreco,
    midias: v.midias,
    ativo: v.ativo,
    ordem: String(v.ordem).trim() ? Number.parseInt(v.ordem, 10) : 0,
  };
}

// ---------------------------------------------------------------------------------------------
// Exibição
// ---------------------------------------------------------------------------------------------

/** "R$ 1.200,00 / hora", "a partir de R$ 50,00" ou "Sob consulta". @param {{ preco: object | null, unidade?: string | null }} item */
export function textoDoPreco(item) {
  if (!item.preco) {
    return T.sobConsulta;
  }

  const base = `${item.preco.aPartirDe ? `${T.aPartirDe} ` : ''}${formatarReais(item.preco.centavos)}`;

  return item.unidade ? `${base} / ${item.unidade}` : base;
}

/**
 * Linha-resumo da composição: "inclui: A, B; opcional: C (+R$ 50,00); não inclui: D". Quantidade
 * antes do nome ("2x Nome"). Vazio quando não há componentes.
 *
 * @param {Array<{ nome: string, inclusao: string, precoAdicionalCentavos: number | null, quantidade: number | null }>} composicao
 */
export function resumoDaComposicao(composicao) {
  const nome = (c) => (c.quantidade && c.quantidade > 1 ? `${c.quantidade}x ${c.nome}` : c.nome);
  const grupo = (inclusao, rotulo, extra = () => '') => {
    const itens = (composicao ?? []).filter((c) => c.inclusao === inclusao);

    return itens.length > 0
      ? `${rotulo}: ${itens.map((c) => nome(c) + extra(c)).join(', ')}`
      : null;
  };

  return [
    grupo('incluso', 'inclui'),
    grupo('opcional', 'opcional', (c) => ` (+${formatarReais(c.precoAdicionalCentavos ?? 0)})`),
    grupo('nao_incluso', 'não inclui'),
  ]
    .filter(Boolean)
    .join('; ');
}

/** Texto do prazo, com o valor numérico quando houver: "até 5 dias úteis (5 dias)". */
export function textoDoPrazo(prazo) {
  if (!prazo) {
    return '';
  }

  if (prazo.valor && prazo.unidade) {
    const singular = prazo.unidade === 'horas' ? 'hora' : 'dia';
    const unidade = prazo.valor === 1 ? singular : `${singular}s`;

    return `${prazo.texto} (${prazo.valor} ${unidade})`;
  }

  return prazo.texto;
}

/** "12 de 500 itens". */
export function contadorDeItens(total, limites) {
  return T.contador(total ?? 0, limitesEfetivos(limites).itensPorEmpresa);
}

/** @param {number} total @param {object} [limites] */
export const catalogoCheio = (total, limites) => total >= limitesEfetivos(limites).itensPorEmpresa;

// ---------------------------------------------------------------------------------------------
// Filtro local (a lista inteira vem de uma vez, até 500 itens)
// ---------------------------------------------------------------------------------------------

export const FILTROS_PADRAO = Object.freeze({
  busca: '',
  tipo: '',
  categoria: '',
  estado: 'atuais',
});

function noEstado(item, estado) {
  switch (estado) {
    case 'ativos':
      return item.ativo && !item.arquivado;
    case 'inativos':
      return !item.ativo && !item.arquivado;
    case 'arquivados':
      return Boolean(item.arquivado);
    case 'todos':
      return true;
    default:
      return !item.arquivado;
  }
}

/** @param {object[]} itens @param {Partial<typeof FILTROS_PADRAO>} [filtros] */
export function filtrarItens(itens, filtros = {}) {
  const { busca, tipo, categoria, estado } = { ...FILTROS_PADRAO, ...filtros };
  const termo = semAcento(busca);

  return (itens ?? []).filter((item) => {
    if (!noEstado(item, estado) || (tipo && item.tipo !== tipo)) {
      return false;
    }

    if (categoria && item.categoria !== categoria) {
      return false;
    }

    return (
      !termo ||
      [item.nome, item.codigo, item.categoria, item.descricaoCurta].some((campo) =>
        semAcento(campo).includes(termo),
      )
    );
  });
}

/** @param {typeof FILTROS_PADRAO} filtros */
export const temFiltroAplicado = (filtros) =>
  Boolean(filtros.busca.trim() || filtros.tipo || filtros.categoria || filtros.estado !== 'atuais');

// ---------------------------------------------------------------------------------------------
// Erros do back
// ---------------------------------------------------------------------------------------------

const CHAVE_DO_CAMPO = [
  [/^composicao\.(\d+)\.precoAdicionalCentavos$/, (_, i) => `composicao.${i}.preco`],
  [/^composicao\.(\d+)\.(nome|quantidade)$/, (_, i, c) => `composicao.${i}.${c}`],
  [/^precoEspecial\.centavos$/, () => 'precoEspecial'],
  [/^precoEspecial\.inicio$/, () => 'especialInicio'],
  [/^precoEspecial\.fim$/, () => 'especialFim'],
  [/^preco\.(centavos|aPartirDe)$/, () => 'preco'],
  [/^prazo\.texto$/, () => 'prazoTexto'],
  [/^prazo\.valor$/, () => 'prazoValor'],
  [/^prazo\.unidade$/, () => 'prazoUnidade'],
];

/** `composicao.2.precoAdicionalCentavos` (back) → `composicao.2.preco` (formulário). */
export function chaveDoFormulario(campoDoBack) {
  for (const [regra, converter] of CHAVE_DO_CAMPO) {
    const achou = regra.exec(campoDoBack);

    if (achou) {
      return converter(...achou);
    }
  }

  return campoDoBack;
}

/**
 * Lê o erro do back: `versaoDesatualizada` (409 com `fields.versao`), `campos` por chave do
 * formulário (nome, código, composição...) e `mensagem` geral quando nenhum campo explica.
 *
 * @param {{ status?: number | null, message?: string, fields?: Record<string, string[] | string> } | null | undefined} erro
 */
export function lerErroDoCatalogo(erro) {
  const fields = erro?.fields ?? {};
  const campos = {};

  for (const [chave, valor] of Object.entries(fields)) {
    const mensagem = Array.isArray(valor) ? valor[0] : valor;

    if (chave !== 'versao' && mensagem) {
      campos[chaveDoFormulario(chave)] = mensagem;
    }
  }

  const versaoDesatualizada = erro?.status === 409 && Object.hasOwn(fields, 'versao');

  return {
    versaoDesatualizada,
    campos,
    mensagem: Object.keys(campos).length > 0 || versaoDesatualizada ? '' : (erro?.message ?? ''),
  };
}

// ---------------------------------------------------------------------------------------------
// Importação
// ---------------------------------------------------------------------------------------------

export const COLUNAS_DA_IMPORTACAO = Object.freeze([
  'nome',
  'tipo',
  'codigo',
  'categoria',
  'descricao_curta',
  'descricao',
  'preco',
  'a_partir_de',
  'unidade',
  'preco_especial',
  'especial_inicio',
  'especial_fim',
  'inclusos',
  'opcionais',
  'nao_inclusos',
  'prazo',
  'prazo_valor',
  'prazo_unidade',
  'ativo',
  'ordem',
]);

/** Cabeçalho + uma linha de exemplo, com `;` (o Excel em português abre direto). */
export const MODELO_DA_IMPORTACAO = [
  COLUNAS_DA_IMPORTACAO.join(';'),
  [
    'Corte masculino',
    'servico',
    'COR-01',
    'Cabelo',
    'Corte com lavagem',
    '',
    '50,00',
    'nao',
    'unidade',
    '',
    '',
    '',
    'Lavagem | Finalização',
    'Hidratação (+20,00)',
    'Barba',
    'até 1 hora',
    '1',
    'horas',
    'sim',
    '0',
  ].join(';'),
].join('\n');

/** Tira o BOM e as quebras de linha do Windows de um arquivo lido como texto. */
export function limparTextoImportado(texto) {
  const limpo = String(texto ?? '');
  const semBom = limpo.charCodeAt(0) === 0xfeff ? limpo.slice(1) : limpo;

  return semBom.replace(/\r\n?/g, '\n');
}

/** @param {{ name?: string, size?: number } | null} arquivo @returns {string | null} motivo do bloqueio */
export function validarArquivoDeImportacao(arquivo) {
  if (!arquivo || !/\.(csv|txt)$/i.test(arquivo.name ?? '')) {
    return T.importacao.arquivoErro;
  }

  return null;
}

/** @param {string} texto @returns {string | null} */
export function validarTextoDaImportacao(texto) {
  if (!String(texto ?? '').trim()) {
    return T.importacao.vazio;
  }

  return texto.length > TEXTO_MAXIMO_DA_IMPORTACAO ? T.importacao.arquivoGrande : null;
}

export const ROTULO_DA_ACAO = Object.freeze({
  criar: T.importacao.acaoCriar,
  atualizar: T.importacao.acaoAtualizar,
  erro: T.importacao.acaoErro,
});

/** @param {{ erros: Array<{ coluna: string, mensagem: string }> }} linha @returns {string[]} */
export const errosDaLinha = (linha) =>
  (linha.erros ?? []).map((e) => T.importacao.erroDaColuna(e.coluna, e.mensagem));
