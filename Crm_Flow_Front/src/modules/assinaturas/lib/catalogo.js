/**
 * @file Planos e add-ons (M9.1): textos de cada tipo, formulário ↔ API e o que cria versão. Preço e
 * condição criam; nome, descrição e arquivar, não. Puro.
 */
import { centavosDeReais, reaisDeCentavos, textoDeCentavos } from '../../../lib/dinheiro.js';
import { lerInteiro, NOME_MAX, soOQueMudou, textoOuNull } from './assinaturas.js';

export const PLANOS = 'planos';
export const ADDONS = 'addons';

export const TEXTOS_DO_TIPO = Object.freeze({
  [PLANOS]: {
    titulo: 'Planos',
    um: 'plano',
    descricao: 'O que a Matiz vende: preço e condições. Assinar um plano não liga os módulos.',
    vazio: 'Crie o primeiro plano com o preço mensal, o anual ou os dois.',
  },
  [ADDONS]: {
    titulo: 'Add-ons',
    um: 'add-on',
    descricao: 'Itens cobrados à parte do plano, por quantidade.',
    vazio: 'Crie o primeiro add-on com o preço mensal, o anual ou os dois.',
  },
});

const ROTULOS_DOS_LIMITES = Object.freeze({
  usuarios: 'Usuários',
  canais: 'Canais',
  contatos: 'Contatos',
});
const ROTULOS_DAS_FORMAS = Object.freeze({
  pix: 'Pix',
  boleto: 'Boleto',
  cartao: 'Cartão',
  transferencia: 'Transferência',
  outro: 'Outro',
});

export const rotuloDoLimite = (chave) => ROTULOS_DOS_LIMITES[chave] ?? chave;
export const rotuloDaForma = (chave) => ROTULOS_DAS_FORMAS[chave] ?? chave;

const TRIAL_MAX = 365;
const DIA_MAX = 28;

const textoDoNumero = (valor) => (typeof valor === 'number' ? String(valor) : '');

/**
 * Item da API (ou nada, ao criar) → valores do formulário.
 *
 * @param {string} tipo
 * @param {any} item
 * @param {{ limites: string[], formasPagamento: string[] }} opcoes
 */
export function valoresDoItem(tipo, item, opcoes) {
  const versao = item?.versao ?? {};
  const comuns = {
    nome: item?.nome ?? '',
    descricao: item?.descricao ?? '',
    mensalCentavos: reaisDeCentavos(versao.mensalCentavos),
    anualCentavos: reaisDeCentavos(versao.anualCentavos),
  };

  if (tipo === ADDONS) {
    return { ...comuns, quantidadeMaxima: textoDoNumero(versao.quantidadeMaxima) };
  }

  return {
    ...comuns,
    limites: Object.fromEntries(
      opcoes.limites.map((chave) => [chave, textoDoNumero(versao.limites?.[chave])]),
    ),
    modulos: versao.modulos ?? [],
    trialDias: textoDoNumero(versao.trialDias ?? 0),
    diaVencimento: textoDoNumero(versao.diaVencimento),
    formasPagamento: versao.formasPagamento ?? opcoes.formasPagamento,
  };
}

/** Preço opcional. Só o plano aceita zero (gratuito). */
function lerPreco(texto, aceitaZero) {
  if (!String(texto ?? '').trim()) {
    return { valor: null };
  }

  const lido = centavosDeReais(texto);

  if (!('valor' in lido)) {
    return { erro: 'Informe um valor como 199,00.' };
  }

  return lido.valor > 0 || aceitaZero ? lido : { erro: 'O preço precisa ser maior que zero.' };
}

/**
 * Formulário → corpo da API, com todos os campos no mesmo nível.
 *
 * @param {string} tipo
 * @param {ReturnType<typeof valoresDoItem>} valores
 * @returns {{ corpo: Record<string, any> } | { erros: Record<string, string> }}
 */
export function lerItem(tipo, valores) {
  const erros = {};
  const ler = (chave, lido) => {
    if ('erro' in lido) {
      erros[chave] = lido.erro;
    }

    return lido.valor ?? null;
  };
  const nome = valores.nome.trim();
  const ehPlano = tipo === PLANOS;
  const corpo = {
    nome,
    descricao: textoOuNull(valores.descricao),
    mensalCentavos: ler('mensalCentavos', lerPreco(valores.mensalCentavos, ehPlano)),
    anualCentavos: ler('anualCentavos', lerPreco(valores.anualCentavos, ehPlano)),
  };

  if (!nome || nome.length > NOME_MAX) {
    erros.nome = nome ? `No máximo ${NOME_MAX} caracteres.` : 'Informe o nome.';
  }

  if (!valores.mensalCentavos.trim() && !valores.anualCentavos.trim()) {
    erros.mensalCentavos = 'Informe o preço mensal, o anual ou os dois.';
  }

  if (ehPlano) {
    corpo.limites = Object.fromEntries(
      Object.entries(valores.limites).map(([chave, texto]) => [
        chave,
        ler(`limites.${chave}`, lerInteiro(texto)),
      ]),
    );

    // Em ordem, como o back guarda: marcar e desmarcar não conta como mudança.
    corpo.modulos = [...valores.modulos].sort();

    corpo.trialDias =
      ler('trialDias', lerInteiro(valores.trialDias, { min: 0, max: TRIAL_MAX })) ?? 0;

    corpo.diaVencimento = ler('diaVencimento', lerInteiro(valores.diaVencimento, { max: DIA_MAX }));

    corpo.formasPagamento = [...valores.formasPagamento].sort();

    if (corpo.formasPagamento.length === 0) {
      erros.formasPagamento = 'Escolha ao menos uma forma de pagamento.';
    }
  } else {
    corpo.quantidadeMaxima = ler('quantidadeMaxima', lerInteiro(valores.quantidadeMaxima));
  }

  return Object.keys(erros).length > 0 ? { erros } : { corpo };
}

/** Corpo do `PATCH`: só o que mudou em relação aos valores com que o formulário abriu. */
export function edicaoDoItem(tipo, iniciais, corpo) {
  const antes = lerItem(tipo, iniciais);

  return 'corpo' in antes ? soOQueMudou(antes.corpo, corpo) : corpo;
}

const SEM_VERSAO = new Set(['nome', 'descricao', 'arquivado']);

/** Este `PATCH` muda preço ou condição, e por isso cria uma versão? */
export const criaVersao = (edicao) => Object.keys(edicao).some((chave) => !SEM_VERSAO.has(chave));

/**
 * Marca ou desmarca um módulo levando junto o que depende dele: marcar traz os que ele exige;
 * desmarcar tira os que o exigem.
 *
 * @param {{ key: string, requer?: string[] }[]} modulos
 * @param {string[]} marcados
 * @param {string} chave
 * @param {boolean} marcar
 */
export function alternarModulo(modulos, marcados, chave, marcar) {
  const exigidosPor = (key) => modulos.find((modulo) => modulo.key === key)?.requer ?? [];
  const queExigem = (key) =>
    modulos.filter(({ requer = [] }) => requer.includes(key)).map((modulo) => modulo.key);
  const proximos = marcar ? exigidosPor : queExigem;
  const afetados = new Set([chave]);

  // O `Set` cresce durante a volta: alcança o que é exigido pelo exigido.
  for (const atual of afetados) {
    proximos(atual).forEach((key) => afetados.add(key));
  }

  return marcar
    ? [...new Set([...marcados, ...afetados])]
    : marcados.filter((key) => !afetados.has(key));
}

const plural = (quantidade, um, varios) => `${quantidade} ${quantidade === 1 ? um : varios}`;

/**
 * As condições de uma versão, em pares para a tela.
 *
 * @param {string} tipo
 * @param {any} versao
 * @param {{ key: string, name: string }[]} modulos
 * @returns {{ rotulo: string, texto: string }[]}
 */
export function descreverCondicoes(tipo, versao, modulos) {
  const precos = [
    { rotulo: 'Preço mensal', texto: textoDeCentavos(versao.mensalCentavos) },
    { rotulo: 'Preço anual', texto: textoDeCentavos(versao.anualCentavos) },
  ];

  if (tipo === ADDONS) {
    return [
      ...precos,
      {
        rotulo: 'Quantidade máxima',
        texto: versao.quantidadeMaxima?.toLocaleString('pt-BR') ?? 'Sem máximo',
      },
    ];
  }

  const nomes = new Map(modulos.map(({ key, name }) => [key, name]));

  return [
    ...precos,
    ...Object.entries(versao.limites).map(([chave, limite]) => ({
      rotulo: rotuloDoLimite(chave),
      texto: limite?.toLocaleString('pt-BR') ?? 'Ilimitado',
    })),
    {
      rotulo: 'Módulos',
      texto: versao.modulos.map((chave) => nomes.get(chave) ?? chave).join(', ') || 'Nenhum',
    },
    {
      rotulo: 'Teste grátis',
      texto: versao.trialDias > 0 ? plural(versao.trialDias, 'dia', 'dias') : 'Não tem',
    },
    {
      rotulo: 'Vencimento',
      texto: versao.diaVencimento
        ? `Todo dia ${versao.diaVencimento}`
        : 'No dia em que a assinatura começar',
    },
    {
      rotulo: 'Formas de pagamento',
      texto: versao.formasPagamento.map(rotuloDaForma).join(', '),
    },
  ];
}
