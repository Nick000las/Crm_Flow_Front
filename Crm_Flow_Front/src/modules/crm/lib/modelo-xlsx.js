/**
 * @file Gera uma planilha .xlsx mínima (OOXML/ZIP sem compressão) no cliente para servir de
 * modelo de importação com as colunas ativas do CRM.
 */
import { CHAVE_SCORE, TIPOS_CAMPO } from '../constants.js';

const MIME_XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

const EXEMPLOS_POR_TIPO = Object.freeze({
  [TIPOS_CAMPO.TEXTO]: 'Exemplo',
  [TIPOS_CAMPO.TEXTO_LONGO]: 'Observação de exemplo',
  [TIPOS_CAMPO.EMAIL]: 'contato@empresa.com.br',
  [TIPOS_CAMPO.TELEFONE]: '(11) 99999-0000',
  [TIPOS_CAMPO.URL]: 'https://empresa.com.br',
  [TIPOS_CAMPO.NUMERO]: '10',
  [TIPOS_CAMPO.MONETARIO]: '1500,00',
  [TIPOS_CAMPO.DATA]: '2026-05-15',
  [TIPOS_CAMPO.HORA]: '14:30',
  [TIPOS_CAMPO.BOOLEANO]: 'Sim',
  [TIPOS_CAMPO.CPF]: '000.000.000-00',
  [TIPOS_CAMPO.CNPJ]: '00.000.000/0001-00',
  [TIPOS_CAMPO.CEP]: '01310-100',
});

const EXEMPLOS_POR_CHAVE = Object.freeze({
  nome: 'Maria Silva',
  empresa: 'Empresa Exemplo Ltda',
});

const TABELA_CRC32 = (() => {
  const tabela = new Uint32Array(256);

  for (let i = 0; i < 256; i++) {
    let valor = i;

    for (let bit = 0; bit < 8; bit++) {
      valor = valor & 1 ? 0xedb88320 ^ (valor >>> 1) : valor >>> 1;
    }

    tabela[i] = valor >>> 0;
  }

  return tabela;
})();

function crc32(bytes) {
  let crc = 0xffffffff;

  for (let i = 0; i < bytes.length; i++) {
    crc = TABELA_CRC32[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }

  return (crc ^ 0xffffffff) >>> 0;
}

function escaparXml(texto) {
  return String(texto ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

function letraColuna(indice) {
  let n = indice + 1;
  let letras = '';

  while (n > 0) {
    const resto = (n - 1) % 26;

    letras = String.fromCharCode(65 + resto) + letras;
    n = Math.floor((n - 1) / 26);
  }

  return letras;
}

function exemploDoCampo(campo) {
  if (EXEMPLOS_POR_CHAVE[campo.chave]) {
    return EXEMPLOS_POR_CHAVE[campo.chave];
  }

  const primeiraOpcao = campo.opcoes?.find((opcao) => opcao.ativo !== false);

  if (primeiraOpcao) {
    return primeiraOpcao.label ?? primeiraOpcao.key ?? '';
  }

  return EXEMPLOS_POR_TIPO[campo.tipo] ?? '';
}

/**
 * Seleciona e ordena as colunas elegíveis para a planilha modelo a partir de `/crm/leads/fields`.
 *
 * @param {import('../types.js').Campo[]} campos
 * @returns {{ cabecalho: string, exemplo: string }[]}
 */
export function colunasDoModelo(campos) {
  const elegiveis = (campos ?? []).filter(
    (campo) =>
      campo &&
      campo.chave !== CHAVE_SCORE &&
      !campo.calculado &&
      campo.acesso !== 'view' &&
      campo.tipo !== TIPOS_CAMPO.ENDERECO &&
      campo.tipo !== TIPOS_CAMPO.INTERVALO_DATAS &&
      campo.tipo !== TIPOS_CAMPO.USUARIO,
  );

  if (elegiveis.length === 0) {
    return [
      { cabecalho: 'Nome', exemplo: 'Maria Silva' },
      { cabecalho: 'E-mail', exemplo: 'contato@empresa.com.br' },
      { cabecalho: 'Telefone', exemplo: '(11) 99999-0000' },
    ];
  }

  return elegiveis.map((campo) => ({
    cabecalho: campo.label,
    exemplo: exemploDoCampo(campo),
  }));
}

function xmlDaPlanilha(colunas) {
  const linha = (numero, valores) =>
    `<row r="${numero}">${valores
      .map(
        (valor, indice) =>
          `<c r="${letraColuna(indice)}${numero}" t="inlineStr"><is><t>${escaparXml(valor)}</t></is></c>`,
      )
      .join('')}</row>`;

  const cabecalhos = colunas.map((item) => item.cabecalho);
  const exemplos = colunas.map((item) => item.exemplo);

  return (
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
    `<sheetData>${linha(1, cabecalhos)}${linha(2, exemplos)}</sheetData>` +
    '</worksheet>'
  );
}

const CONTENT_TYPES_XML =
  '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
  '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
  '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
  '<Default Extension="xml" ContentType="application/xml"/>' +
  '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
  '<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>' +
  '</Types>';

const ROOT_RELS_XML =
  '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
  '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
  '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>' +
  '</Relationships>';

const WORKBOOK_XML =
  '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
  '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" ' +
  'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
  '<sheets><sheet name="Leads" sheetId="1" r:id="rId1"/></sheets>' +
  '</workbook>';

const WORKBOOK_RELS_XML =
  '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
  '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
  '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>' +
  '</Relationships>';

function empacotarZip(arquivos) {
  const encoder = new TextEncoder();
  const partesLocais = [];
  const partesCentrais = [];
  let offset = 0;

  for (const { nome, conteudo } of arquivos) {
    const nomeBytes = encoder.encode(nome);
    const dadosBytes = encoder.encode(conteudo);
    const soma = crc32(dadosBytes);

    const local = new Uint8Array(30 + nomeBytes.length);
    const localView = new DataView(local.buffer);

    localView.setUint32(0, 0x04034b50, true);
    localView.setUint16(4, 20, true);
    localView.setUint16(8, 0, true);
    localView.setUint32(14, soma, true);
    localView.setUint32(18, dadosBytes.length, true);
    localView.setUint32(22, dadosBytes.length, true);
    localView.setUint16(26, nomeBytes.length, true);
    local.set(nomeBytes, 30);

    const central = new Uint8Array(46 + nomeBytes.length);
    const centralView = new DataView(central.buffer);

    centralView.setUint32(0, 0x02014b50, true);
    centralView.setUint16(4, 20, true);
    centralView.setUint16(6, 20, true);
    centralView.setUint16(10, 0, true);
    centralView.setUint32(16, soma, true);
    centralView.setUint32(20, dadosBytes.length, true);
    centralView.setUint32(24, dadosBytes.length, true);
    centralView.setUint16(28, nomeBytes.length, true);
    centralView.setUint32(42, offset, true);
    central.set(nomeBytes, 46);

    partesLocais.push(local, dadosBytes);
    partesCentrais.push(central);
    offset += local.length + dadosBytes.length;
  }

  const tamanhoCentral = partesCentrais.reduce((soma, parte) => soma + parte.length, 0);
  const fim = new Uint8Array(22);
  const fimView = new DataView(fim.buffer);

  fimView.setUint32(0, 0x06054b50, true);
  fimView.setUint16(8, arquivos.length, true);
  fimView.setUint16(10, arquivos.length, true);
  fimView.setUint32(12, tamanhoCentral, true);
  fimView.setUint32(16, offset, true);

  const total = offset + tamanhoCentral + fim.length;
  const saida = new Uint8Array(total);
  let posicao = 0;

  for (const parte of [...partesLocais, ...partesCentrais, fim]) {
    saida.set(parte, posicao);
    posicao += parte.length;
  }

  return saida;
}

/**
 * Monta os bytes de um arquivo `.xlsx` válido com cabeçalho e uma linha de exemplo.
 *
 * @param {import('../types.js').Campo[]} campos
 * @returns {Uint8Array}
 */
export function construirXlsxBytes(campos) {
  const colunas = colunasDoModelo(campos);

  return empacotarZip([
    { nome: '[Content_Types].xml', conteudo: CONTENT_TYPES_XML },
    { nome: '_rels/.rels', conteudo: ROOT_RELS_XML },
    { nome: 'xl/workbook.xml', conteudo: WORKBOOK_XML },
    { nome: 'xl/_rels/workbook.xml.rels', conteudo: WORKBOOK_RELS_XML },
    { nome: 'xl/worksheets/sheet1.xml', conteudo: xmlDaPlanilha(colunas) },
  ]);
}

/**
 * Gera o `Blob` `.xlsx` pronto para download.
 *
 * @param {import('../types.js').Campo[]} campos
 * @returns {Blob}
 */
export function gerarModeloXlsx(campos) {
  return new Blob([construirXlsxBytes(campos)], { type: MIME_XLSX });
}
