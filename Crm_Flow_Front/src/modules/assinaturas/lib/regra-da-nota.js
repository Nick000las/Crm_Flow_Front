/**
 * @file A regra "Nota fiscal" (M9.5, `assinaturas.nota`): ponto de partida, leitura do formulário e o texto
 * em português. Os erros usam os caminhos da API (`dados.emissor.documento`). Puro.
 */
import { documentoSemMascara } from '../../crm/lib/formatadores.js';
import { textoOuNull } from './assinaturas.js';
import { mascararDocumento } from './clientes.js';

export const TIPO_NOTA = Object.freeze({ tipo: 'assinaturas.nota', sensivel: true });
export const NOME_DA_NOTA = 'Nota fiscal';

export const IMPOSTOS = Object.freeze([
  ['iss', 'ISS'],
  ['pis', 'PIS'],
  ['cofins', 'COFINS'],
  ['csll', 'CSLL'],
  ['inss', 'INSS'],
  ['ir', 'IR'],
]);

const ISS_MAX = 5;
const PERCENTUAL_MAX = 100;

export const CAMPOS_AVANCADOS_MAX = 20;

/** Não é recomendação fiscal. O documento fica em branco: o do contrato é um CNPJ de exemplo. */
export const NOTA_INICIAL = Object.freeze({
  emissor: Object.freeze({ razaoSocial: 'Matiz', documento: '', endereco: null }),
  servico: Object.freeze({ id: null, codigo: '1.05', nome: 'Licenciamento de software' }),
  descricao: 'Licença de uso de software',
  observacoes: null,
  impostos: Object.freeze({
    iss: 2,
    retemIss: false,
    pis: 0,
    cofins: 0,
    csll: 0,
    inss: 0,
    ir: 0,
  }),
  incluirAcrescimos: false,
  camposAvancados: Object.freeze({}),
});

const comVirgula = (valor) => String(valor).replace('.', ',');

export const TEXTO = 'texto';
export const NUMERO = 'numero';
export const SIM_OU_NAO = 'simOuNao';

export const TIPOS_AVANCADOS = Object.freeze([
  { valor: TEXTO, rotulo: 'Texto' },
  { valor: NUMERO, rotulo: 'Número' },
  { valor: SIM_OU_NAO, rotulo: 'Sim ou não' },
]);

function campoAvancado(nome, valor) {
  if (typeof valor === 'boolean') {
    return { nome, tipo: SIM_OU_NAO, valor: valor ? 'sim' : 'nao' };
  }

  return typeof valor === 'number'
    ? { nome, tipo: NUMERO, valor: comVirgula(valor) }
    : { nome, tipo: TEXTO, valor };
}

/** Os `dados` da regra → valores do formulário. @param {any} dados */
export function valoresDaNota({ emissor, servico, impostos, camposAvancados, ...dados }) {
  return {
    razaoSocial: emissor.razaoSocial,
    documento: mascararDocumento(emissor.documento),
    endereco: emissor.endereco ?? '',
    servico: { id: servico.id, codigo: servico.codigo ?? '', nome: servico.nome },
    descricao: dados.descricao,
    observacoes: dados.observacoes ?? '',
    impostos: Object.fromEntries(IMPOSTOS.map(([chave]) => [chave, comVirgula(impostos[chave])])),
    retemIss: impostos.retemIss,
    incluirAcrescimos: dados.incluirAcrescimos,
    avancados: Object.entries(camposAvancados).map(([nome, valor]) => campoAvancado(nome, valor)),
  };
}

const PERCENTUAL = /^\d{1,3}([.,]\d{1,2})?$/;

function lerPercentual(texto, max) {
  const limpo = texto.trim();
  const valor = PERCENTUAL.test(limpo) ? Number(limpo.replace(',', '.')) : NaN;

  return valor <= max ? { valor } : { erro: `Use de 0 a ${max}%, com até duas casas.` };
}

const NOME_AVANCADO = /^[A-Za-z]{1,60}$/;
const DECIMAL = /^-?\d{1,12}([.,]\d{1,6})?$/;

/** @returns {{ valor: string | number | boolean } | { erro: string }} */
function lerValorAvancado({ tipo, valor }) {
  if (tipo === SIM_OU_NAO) {
    return { valor: valor === 'sim' };
  }

  const limpo = valor.trim();

  if (tipo === NUMERO) {
    return DECIMAL.test(limpo)
      ? { valor: Number(limpo.replace(',', '.')) }
      : { erro: 'Use um número, como 1,5.' };
  }

  return limpo ? { valor: limpo } : { erro: 'Informe o valor.' };
}

/** @param {{ nome: string, tipo: string, valor: string }[]} campos */
function lerAvancados(campos) {
  const lidos = {};
  const erros = {};

  campos.forEach((campo, indice) => {
    const nome = campo.nome.trim();
    const { valor, erro } = lerValorAvancado(campo);

    if (!NOME_AVANCADO.test(nome)) {
      erros[`avancado.${indice}.nome`] = 'Use o nome do campo no Asaas, só com letras.';
    } else if (Object.hasOwn(lidos, nome)) {
      erros[`avancado.${indice}.nome`] = 'Este nome já está na lista.';
    } else {
      lidos[nome] = valor;
    }

    if (erro) {
      erros[`avancado.${indice}.valor`] = erro;
    }
  });

  return { lidos, erros };
}

/** @param {Record<string, string>} erros */
export const temErroAvancado = (erros) =>
  Object.keys(erros).some((chave) => chave.startsWith('avancado.'));

/**
 * O formulário → `dados` da regra.
 *
 * @param {ReturnType<typeof valoresDaNota>} valores
 * @returns {{ dados?: any, erros?: Record<string, string> }}
 */
export function lerRegraDaNota(valores) {
  const { servico, retemIss, incluirAcrescimos } = valores;
  const documento = documentoSemMascara(valores.documento);
  const codigo = textoOuNull(servico.codigo);
  const { lidos: camposAvancados, erros } = lerAvancados(valores.avancados);
  const impostos = { retemIss };

  for (const [chave] of IMPOSTOS) {
    const { valor, erro } = lerPercentual(
      valores.impostos[chave],
      chave === 'iss' ? ISS_MAX : PERCENTUAL_MAX,
    );

    impostos[chave] = valor;

    if (erro) {
      erros[`dados.impostos.${chave}`] = erro;
    }
  }

  const obrigatorios = {
    'dados.emissor.razaoSocial': [valores.razaoSocial.trim(), 'Informe a razão social.'],
    // O dígito verificador é conferido no back.
    'dados.emissor.documento': [
      /^\d{11}$/.test(documento) || documento.length === 14,
      'Use os 11 números do CPF ou os 14 caracteres do CNPJ.',
    ],
    'dados.servico.codigo': [
      servico.id || codigo,
      'Escolha o serviço na busca ou informe o código.',
    ],
    'dados.servico.nome': [servico.nome.trim(), 'Informe o nome do serviço.'],
    'dados.descricao': [valores.descricao.trim(), 'Informe a descrição.'],
  };

  for (const [caminho, [valido, mensagem]] of Object.entries(obrigatorios)) {
    if (!valido) {
      erros[caminho] = mensagem;
    }
  }

  return Object.keys(erros).length > 0
    ? { erros }
    : {
        dados: {
          emissor: {
            razaoSocial: valores.razaoSocial.trim(),
            documento,
            endereco: textoOuNull(valores.endereco),
          },
          servico: { id: servico.id, codigo, nome: servico.nome.trim() },
          descricao: valores.descricao.trim(),
          observacoes: textoOuNull(valores.observacoes),
          impostos,
          incluirAcrescimos,
          camposAvancados,
        },
      };
}

/** @param {any} dados */
export function descreverRegraDaNota({
  emissor,
  servico,
  impostos,
  incluirAcrescimos,
  camposAvancados,
}) {
  const cobrados = IMPOSTOS.filter(([chave]) => impostos[chave] > 0).map(
    ([chave, rotulo]) => `${rotulo} de ${comVirgula(impostos[chave])}%`,
  );
  const avancados = Object.keys(camposAvancados);

  return [
    `Emitida por ${emissor.razaoSocial}, ${mascararDocumento(emissor.documento)}.`,
    `Serviço: ${[servico.codigo, servico.nome].filter(Boolean).join(' - ')}.`,
    cobrados.length > 0 ? `Impostos: ${cobrados.join(', ')}.` : 'Nenhum imposto informado.',
    impostos.retemIss && 'O cliente retém o ISS.',
    `Multa e juros ${incluirAcrescimos ? 'entram' : 'não entram'} no valor da nota.`,
    avancados.length > 0 && `Campos avançados: ${avancados.join(', ')}.`,
  ]
    .filter(Boolean)
    .join(' ');
}
