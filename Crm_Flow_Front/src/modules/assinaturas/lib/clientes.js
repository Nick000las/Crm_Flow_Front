/**
 * @file Clientes das assinaturas (M9.1): filtro da lista na URL, máscaras e o corpo parcial da ficha
 * fiscal. Os campos do formulário usam o caminho da API (`endereco.cep`). Puro.
 */
import { validateEmail } from '../../../lib/form-validation.js';
import {
  documentoSemMascara,
  mascararCep,
  mascararCnpj,
  mascararCpf,
  mascararTelefone,
} from '../../crm/lib/formatadores.js';
import { TAMANHOS_DA_LISTA, textoOuNull } from './assinaturas.js';

const DIGITOS_CPF = 11;
const DIGITOS_CNPJ = 14;
const DIGITOS_CEP = 8;
const DDI = '55';

export const SITUACOES_DO_CLIENTE = Object.freeze({
  pendente: 'Pendentes',
  completo: 'Completos',
});

export const UFS = Object.freeze(
  'AC AL AM AP BA CE DF ES GO MA MG MS MT PA PB PE PI PR RJ RN RO RR RS SC SE SP TO'.split(' '),
);

/** CPF até 11 dígitos; com letra ou mais que isso, CNPJ (que aceita letras). @param {unknown} valor */
export function mascararDocumento(valor) {
  const limpo = documentoSemMascara(valor);

  return /^\d{0,11}$/.test(limpo) ? mascararCpf(limpo) : mascararCnpj(limpo);
}

const soDigitos = (valor) => String(valor ?? '').replace(/\D/g, '');

/** DDD e número, sem o `+55`. */
function telefoneNacional(valor) {
  const digitos = soDigitos(valor);

  return String(valor).trim().startsWith('+') && digitos.startsWith(DDI)
    ? digitos.slice(DDI.length)
    : digitos;
}

const textoLivre = { exibir: (valor) => valor, limpar: (valor) => valor.trim() };

/** Como cada campo aparece no formulário e volta à forma da API. */
const CAMPOS = Object.freeze({
  razaoSocial: textoLivre,
  documento: { exibir: mascararDocumento, limpar: documentoSemMascara },
  emailCobranca: { exibir: (valor) => valor, limpar: (valor) => valor.trim().toLowerCase() },
  telefone: { exibir: mascararTelefone, limpar: telefoneNacional },
  inscricaoMunicipal: textoLivre,
  'endereco.cep': { exibir: mascararCep, limpar: soDigitos },
  'endereco.logradouro': textoLivre,
  'endereco.numero': textoLivre,
  'endereco.complemento': textoLivre,
  'endereco.bairro': textoLivre,
  'endereco.cidade': textoLivre,
  'endereco.uf': textoLivre,
});

export const CAMPOS_DO_CLIENTE = Object.freeze(Object.keys(CAMPOS));

const noCaminho = (objeto, caminho) =>
  caminho.split('.').reduce((valor, chave) => valor?.[chave], objeto);

/** Cliente da API → textos do formulário. */
export function valoresDoCliente(cliente) {
  return Object.fromEntries(
    Object.entries(CAMPOS).map(([caminho, { exibir }]) => [
      caminho,
      exibir(noCaminho(cliente, caminho) ?? ''),
    ]),
  );
}

/** @param {Record<string, string>} valores @returns {Record<string, string>} */
export function validarCliente(valores) {
  const erros = {};
  const documento = documentoSemMascara(valores.documento);
  const telefone = telefoneNacional(valores.telefone);
  const cep = soDigitos(valores['endereco.cep']);

  // O dígito verificador é conferido no back.
  if (documento && !/^\d{11}$/.test(documento) && documento.length !== DIGITOS_CNPJ) {
    erros.documento = `Use os ${DIGITOS_CPF} números do CPF ou os ${DIGITOS_CNPJ} caracteres do CNPJ.`;
  }

  if (valores.emailCobranca.trim() && validateEmail(valores.emailCobranca)) {
    erros.emailCobranca = 'Informe um endereço de e-mail válido.';
  }

  if (valores.telefone.trim() && ![10, 11].includes(telefone.length)) {
    erros.telefone = 'Informe o DDD e o número.';
  }

  if (cep && cep.length !== DIGITOS_CEP) {
    erros['endereco.cep'] = `O CEP tem ${DIGITOS_CEP} números.`;
  }

  return erros;
}

/**
 * Corpo do `PATCH`: só o que mudou, com `null` no que foi apagado. O endereço também é parcial.
 *
 * @param {Record<string, string>} iniciais
 * @param {Record<string, string>} valores
 */
export function corpoDoCliente(iniciais, valores) {
  const corpo = {};

  for (const [caminho, { limpar }] of Object.entries(CAMPOS)) {
    const novo = textoOuNull(limpar(valores[caminho]));

    if (novo !== textoOuNull(limpar(iniciais[caminho]))) {
      const [chave, parte] = caminho.split('.');

      if (parte) {
        corpo[chave] = { ...corpo[chave], [parte]: novo };
      } else {
        corpo[chave] = novo;
      }
    }
  }

  return corpo;
}

/** Filtro da URL; valor inválido cai no padrão. @param {URLSearchParams} params */
export function lerFiltroDeClientes(params) {
  const situacao = params.get('situacao') ?? '';
  const pagina = Number(params.get('pagina'));
  const tamanho = Number(params.get('tamanho'));

  return {
    busca: params.get('busca') ?? '',
    situacao: Object.hasOwn(SITUACOES_DO_CLIENTE, situacao) ? situacao : '',
    pagina: Number.isInteger(pagina) && pagina > 0 ? pagina : 1,
    tamanho: TAMANHOS_DA_LISTA.includes(tamanho) ? tamanho : TAMANHOS_DA_LISTA[0],
  };
}

/** @param {ReturnType<typeof lerFiltroDeClientes>} filtro */
export function queryDosClientes({ busca, situacao, pagina, tamanho }) {
  const params = new URLSearchParams({ page: String(pagina), perPage: String(tamanho) });

  if (busca.trim()) {
    params.set('busca', busca.trim());
  }

  if (situacao) {
    params.set('situacao', situacao);
  }

  return params.toString();
}
