/**
 * @file A fatura de uma cobrança (M9.5), sem valor fiscal: a mesma na conta da empresa e na Matiz. O que
 * dizer do total, da nota e dos documentos de crédito, e quem a emite e recebe. Puro.
 */
import { textoDeCentavos } from '../../../lib/dinheiro.js';
import { formatarDia } from '../../financeiro/lib/financeiro.js';
import { ROTAS_ASSINATURAS } from './assinaturas.js';
import { COBRANCA_PAGA } from './ciclo.js';
import { mascararDocumento } from './clientes.js';

export const FATURAS_POR_PAGINA = 20;

const id = encodeURIComponent;

/** Na conta da empresa. @param {string} faturaId */
export const rotaDaFaturaNaConta = (faturaId) => `/configuracoes/faturas/${id(faturaId)}`;

/** Na Matiz, pela cobrança. */
export const rotaDaFatura = (assinaturaId, cobrancaId) =>
  `${ROTAS_ASSINATURAS.ASSINATURAS}/${id(assinaturaId)}/cobrancas/${id(cobrancaId)}/fatura`;

/** Só `https`: o endereço vem de fora. @param {unknown} link */
export const linkSeguro = (link) =>
  typeof link === 'string' && link.startsWith('https://') ? link : null;

/** Os arquivos da nota que existirem. @param {{ linkPdf?: string | null, linkXml?: string | null }} nota */
export const arquivosDaNota = ({ linkPdf, linkXml }) =>
  [
    ['PDF', linkSeguro(linkPdf)],
    ['XML', linkSeguro(linkXml)],
  ].filter(([, link]) => link);

const NOTAS = Object.freeze({
  em_emissao: () => 'Nota fiscal em emissão',
  emitida: ({ numero }) => (numero ? `Nota fiscal nº ${numero}` : 'Nota fiscal emitida'),
  cancelada: () => 'Nota fiscal cancelada',
});

/** O que a empresa vê da nota; `null` se não há nada a dizer. @param {any} nota da fatura */
export const textoDaNotaNaFatura = (nota) => NOTAS[nota?.estado]?.(nota) ?? null;

/** @param {{ numero: number, valorCentavos: number, data: string }} credito */
export const textoDoCredito = ({ numero, valorCentavos, data }) =>
  `Documento de crédito nº ${numero}, ${textoDeCentavos(valorCentavos)} devolvidos em ${formatarDia(data)}`;

/** Na paga é o que entrou; nas outras, o que se deve. @param {string} estado */
export const rotuloDoTotal = (estado) =>
  estado === COBRANCA_PAGA ? 'Total pago' : 'Total a pagar';

/** @param {any} endereco o do cliente, em partes; qualquer uma pode faltar */
export function textoDoEndereco(endereco) {
  const { logradouro, numero, complemento, bairro, cidade, uf, cep } = endereco ?? {};

  return (
    [
      [logradouro, numero, complemento].filter(Boolean).join(', '),
      bairro,
      [cidade, uf].filter(Boolean).join('/'),
      cep && `CEP ${cep.replace(/^(\d{5})(\d{3})$/, '$1-$2')}`,
    ]
      .filter(Boolean)
      .join(' · ') || null
  );
}

const linhas = (nome, ...resto) => ({ nome, linhas: resto.filter(Boolean) });
const linhaDoDocumento = (documento) => documento && `CPF/CNPJ ${mascararDocumento(documento)}`;

/** Quem emite e quem recebe; o que for `null` não vira linha. @param {any} fatura */
export const partesDaFatura = ({ emissor, cliente }) => ({
  emissor: linhas(emissor.razaoSocial, linhaDoDocumento(emissor.documento), emissor.endereco),
  cliente: linhas(
    cliente.razaoSocial ?? cliente.nome,
    cliente.razaoSocial && cliente.razaoSocial !== cliente.nome && cliente.nome,
    linhaDoDocumento(cliente.documento),
    cliente.inscricaoMunicipal && `Inscrição municipal ${cliente.inscricaoMunicipal}`,
    textoDoEndereco(cliente.endereco),
  ),
});
