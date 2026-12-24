/**
 * @file Gera a planilha bagunçada do Reel 19: quatorze colunas, seis úteis, duas linhas com
 * problema. Tudo fictício. O .xlsx é um zip sem compressão, montado aqui para não trazer
 * dependência nova.
 */
import { Buffer } from 'node:buffer';
import { writeFileSync } from 'node:fs';
import { crc32 } from 'node:zlib';

const COLUNAS = [
  ...['Nome', 'Telefone 2', 'Empresa', 'Fax', 'Obs', 'Telefone', 'Status'],
  ...['E-mail', 'Obs 2', 'Cidade', 'Status novo', 'Cor', 'Origem', 'NÃO USAR'],
];
const PESSOAS = [
  ['Aline Prates', 'Mercado Prates', 'Itu', 'Indicação'],
  ['Bruno Sales', 'Sales Móveis', 'Salto', 'Evento'],
  ['Célia Ramos', 'Ramos Festas', 'Cotia', 'WhatsApp'],
  ['Davi Lacerda', 'Lacerda Tintas', 'Osasco', 'Indicação'],
  ['Elisa Fontes', 'Fontes Papelaria', 'Suzano', 'Evento'],
  ['Flávio Reis', 'Reis Elétrica', 'Mauá', 'WhatsApp'],
  ['Gisele Motta', 'Motta Buffet', 'Santos', 'Indicação'],
  ['Heitor Brandão', 'Brandão Vidros', 'Jundiaí', 'Evento'],
  ['Ivone Paes', 'Paes Uniformes', 'Barueri', 'Indicação'],
  ['Joel Tavares', 'Tavares Pneus', 'Diadema', 'WhatsApp'],
  ['Karina Luz', 'Luz Presentes', 'Campinas', 'Evento'],
  ['Lauro Bastos', 'Bastos Ferragens', 'Sorocaba', 'Indicação'],
];
const LOTE = 4;

const linhaDe = (indice) => {
  const [nome, empresa, cidade, origem] = PESSOAS[indice % PESSOAS.length];
  const lote = Math.floor(indice / PESSOAS.length);
  const filial = lote ? ` ${lote + 1}` : '';
  const usuario = nome
    .normalize('NFD')
    .replaceAll(/[^A-Za-z ]/g, '')
    .toLowerCase()
    .replace(' ', '.');
  const valores = {
    Nome: nome,
    Empresa: `${empresa}${filial}`,
    Telefone: `(11) 90000-${String(4001 + indice)}`,
    'E-mail': `${usuario}${filial.trim()}@exemplo.com.br`,
    Cidade: cidade,
    Origem: origem,
    Fax: indice % 5 ? '' : 'não tem',
    Obs: indice % 3 ? '' : 'ver com o Rafael',
    'Obs 2': indice % 4 ? '' : 'antigo',
    Status: indice % 2 ? 'ok' : 'ligar',
    'Status novo': indice % 3 ? 'ok?' : '',
    Cor: indice % 2 ? 'verde' : 'amarelo',
  };

  if (indice === 6) {
    valores['E-mail'] = 'gisele.motta#exemplo';
  }

  if (indice === 16) {
    valores.Telefone = '9000';
  }

  return COLUNAS.map((coluna) => valores[coluna] ?? '');
};

const escapar = (texto) =>
  texto.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

function zip(arquivos) {
  const partes = [];
  const indice = [];
  let onde = 0;

  for (const [nome, texto] of arquivos) {
    const dados = Buffer.from(texto);
    const rotulo = Buffer.from(nome);
    const comum = Buffer.alloc(26);

    comum.writeUInt16LE(20, 0);
    comum.writeUInt16LE(0x0800, 2);
    comum.writeUInt16LE(0x21, 8);
    comum.writeUInt32LE(crc32(dados), 10);
    comum.writeUInt32LE(dados.length, 14);
    comum.writeUInt32LE(dados.length, 18);
    comum.writeUInt16LE(rotulo.length, 22);

    const local = Buffer.concat([Buffer.from('PK\u0003\u0004', 'latin1'), comum, rotulo, dados]);
    const fim = Buffer.alloc(14);

    fim.writeUInt32LE(onde, 10);

    indice.push(
      Buffer.concat([Buffer.from('PK\u0001\u0002\u0014\u0000', 'latin1'), comum, fim, rotulo]),
    );

    partes.push(local);
    onde += local.length;
  }

  const central = Buffer.concat(indice);
  const rodape = Buffer.alloc(22);

  rodape.write('PK\u0005\u0006', 0, 'latin1');
  rodape.writeUInt16LE(arquivos.length, 8);
  rodape.writeUInt16LE(arquivos.length, 10);
  rodape.writeUInt32LE(central.length, 12);
  rodape.writeUInt32LE(onde, 16);

  return Buffer.concat([...partes, central, rodape]);
}

/** Grava a planilha em `destino` e devolve o caminho. */
export function gerarPlanilha(destino) {
  const linhas = [COLUNAS, ...Array.from({ length: PESSOAS.length * LOTE }, (_, i) => linhaDe(i))];
  const letra = (i) => String.fromCharCode(65 + i);
  const folha = linhas
    .map(
      (linha, l) =>
        `<row r="${l + 1}">${linha
          .map((v, c) =>
            v ? `<c r="${letra(c)}${l + 1}" t="inlineStr"><is><t>${escapar(v)}</t></is></c>` : '',
          )
          .join('')}</row>`,
    )
    .join('');
  const xml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
  const base = 'http://schemas.openxmlformats.org';
  const tipo = `${base}/officeDocument/2006/relationships`;
  const planilha = 'application/vnd.openxmlformats-officedocument.spreadsheetml';

  writeFileSync(
    destino,
    zip([
      [
        '[Content_Types].xml',
        `${xml}<Types xmlns="${base}/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Override PartName="/xl/workbook.xml" ContentType="${planilha}.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="${planilha}.worksheet+xml"/></Types>`,
      ],
      [
        '_rels/.rels',
        `${xml}<Relationships xmlns="${base}/package/2006/relationships"><Relationship Id="rId1" Type="${tipo}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
      ],
      [
        'xl/workbook.xml',
        `${xml}<workbook xmlns="${base}/spreadsheetml/2006/main" xmlns:r="${tipo}"><sheets><sheet name="Clientes" sheetId="1" r:id="rId1"/></sheets></workbook>`,
      ],
      [
        'xl/_rels/workbook.xml.rels',
        `${xml}<Relationships xmlns="${base}/package/2006/relationships"><Relationship Id="rId1" Type="${tipo}/worksheet" Target="worksheets/sheet1.xml"/></Relationships>`,
      ],
      [
        'xl/worksheets/sheet1.xml',
        `${xml}<worksheet xmlns="${base}/spreadsheetml/2006/main"><sheetData>${folha}</sheetData></worksheet>`,
      ],
    ]),
  );

  return destino;
}
