/**
 * @file O logotipo fictício da Aurora, desenhado aqui: um sol nascendo sobre o horizonte, em PNG,
 * que é o formato que a marca do orçamento aceita.
 */
import { Buffer } from 'node:buffer';
import { crc32, deflateSync } from 'node:zlib';

export const COR_DA_MARCA = '#1E3A8A';

const LADO = 192;
const AMOSTRAS = 4;
const BRANCO = [255, 255, 255];
const SOL = [251, 191, 36];
const AZUL = [30, 58, 138];
const ASSINATURA = Buffer.from('89504e470d0a1a0a', 'hex');
const RGBA = 6;
const BITS = 8;

const CENTRO = { x: 0.5, y: 0.62 };
const RAIO_DO_SOL = 0.2;
const RAIOS = { de: 0.27, ate: 0.38, meiaLargura: 0.025, quantos: 5 };
const LINHAS = [
  { y: 0.68, meia: 0.36 },
  { y: 0.77, meia: 0.24 },
];

/** A cor do ponto (0 a 1 nos dois eixos), ou `null` fora do quadrado de cantos redondos. */
function corEm(x, y) {
  const canto = 0.2;
  const dx = Math.max(canto - x, x - (1 - canto), 0);
  const dy = Math.max(canto - y, y - (1 - canto), 0);

  if (Math.hypot(dx, dy) > canto) {
    return null;
  }

  if (LINHAS.some((linha) => Math.abs(y - linha.y) < 0.02 && Math.abs(x - 0.5) < linha.meia)) {
    return BRANCO;
  }

  const [px, py] = [x - CENTRO.x, CENTRO.y - y];
  const distancia = Math.hypot(px, py);

  if (py < 0) {
    return AZUL;
  }

  if (distancia < RAIO_DO_SOL) {
    return SOL;
  }

  const passo = Math.PI / (RAIOS.quantos + 1);
  const raio = Math.round(Math.atan2(py, px) / passo);
  const desvio = Math.abs(distancia * Math.sin(Math.atan2(py, px) - raio * passo));
  const noRaio = distancia > RAIOS.de && distancia < RAIOS.ate && desvio < RAIOS.meiaLargura;

  return noRaio && raio > 0 && raio <= RAIOS.quantos ? SOL : AZUL;
}

/** Média das amostras do pixel: bordas lisas. */
function pixel(coluna, linha) {
  const soma = [0, 0, 0, 0];

  for (let i = 0; i < AMOSTRAS ** 2; i += 1) {
    const x = (coluna + ((i % AMOSTRAS) + 0.5) / AMOSTRAS) / LADO;
    const y = (linha + (Math.floor(i / AMOSTRAS) + 0.5) / AMOSTRAS) / LADO;
    const cor = corEm(x, y);

    if (cor) {
      cor.forEach((canal, indice) => {
        soma[indice] += canal;
      });

      soma[3] += 1;
    }
  }

  const cheias = soma[3] || 1;

  return [
    ...soma.slice(0, 3).map((canal) => Math.round(canal / cheias)),
    Math.round((soma[3] / AMOSTRAS ** 2) * 255),
  ];
}

function bloco(tipo, dados) {
  const corpo = Buffer.concat([Buffer.from(tipo, 'latin1'), dados]);
  const tamanho = Buffer.alloc(4);
  const conferencia = Buffer.alloc(4);

  tamanho.writeUInt32BE(dados.length);
  conferencia.writeUInt32BE(crc32(corpo));

  return Buffer.concat([tamanho, corpo, conferencia]);
}

/** @returns {string} o logotipo em `data:image/png;base64,...` */
export function logotipo() {
  const cabecalho = Buffer.alloc(13);
  const linhas = [];

  cabecalho.writeUInt32BE(LADO, 0);
  cabecalho.writeUInt32BE(LADO, 4);
  cabecalho.set([BITS, RGBA], 8);

  for (let linha = 0; linha < LADO; linha += 1) {
    linhas.push(0);

    for (let coluna = 0; coluna < LADO; coluna += 1) {
      linhas.push(...pixel(coluna, linha));
    }
  }

  const png = Buffer.concat([
    ASSINATURA,
    bloco('IHDR', cabecalho),
    bloco('IDAT', deflateSync(Buffer.from(linhas))),
    bloco('IEND', Buffer.alloc(0)),
  ]);

  return `data:image/png;base64,${png.toString('base64')}`;
}
