import assert from 'node:assert/strict';
import { Buffer } from 'node:buffer';
import { describe, it } from 'node:test';

import { amostrasDoPacote, crcDoOgg, webmParaOgg } from './webm-para-ogg.js';

const PRE_SKIP = 312;
const TOC_20MS = 0xfc; // CELT fullband, 20 ms, um quadro
const TAMANHO_DESCONHECIDO = [0x01, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff];

const junta = (...partes) => Buffer.concat(partes.map((parte) => Buffer.from(parte)));
const texto = (valor) => Buffer.from(valor, 'latin1');

function elemento(id, ...partes) {
  const dados = junta(...partes);
  const tamanho = Buffer.alloc(4);

  tamanho.writeUInt32BE(0x10000000 + dados.length);

  return junta(Buffer.from(id, 'hex'), tamanho, dados);
}

const grupoAberto = (id, ...partes) =>
  junta(Buffer.from(id, 'hex'), TAMANHO_DESCONHECIDO, ...partes);

function opusHead() {
  const head = Buffer.alloc(19);

  head.write('OpusHead', 'latin1');
  head[8] = 1;
  head[9] = 1;
  head.writeUInt16LE(PRE_SKIP, 10);
  head.writeUInt32LE(48000, 12);

  return head;
}

const pacoteDe = (tamanho, semente = 0) =>
  Buffer.from(
    Array.from({ length: tamanho }, (_, i) => (i === 0 ? TOC_20MS : (i * 7 + semente) % 256)),
  );

const bloco = (pacote, { faixa = 1, flags = 0x80 } = {}) =>
  elemento('a3', [0x80 | faixa, 0, 0, flags], pacote);

/** WebM como o do `MediaRecorder`: Segment e Cluster com tamanho desconhecido. */
function webm(blocos, { codec = 'A_OPUS', cabecalho = opusHead() } = {}) {
  const clusters = [];

  for (let i = 0; i < blocos.length; i += 50) {
    clusters.push(grupoAberto('1f43b675', elemento('e7', [0]), ...blocos.slice(i, i + 50)));
  }

  return junta(
    elemento('1a45dfa3', elemento('4282', texto('webm'))),
    grupoAberto(
      '18538067',
      elemento('1549a966', elemento('2ad7b1', [0x0f, 0x42, 0x40])),
      elemento(
        '1654ae6b',
        elemento(
          'ae',
          elemento('d7', [1]),
          elemento('86', texto(codec)),
          elemento('63a2', cabecalho),
        ),
      ),
      ...clusters,
    ),
  );
}

/** Leitor de OGG independente do código testado: confere a estrutura e devolve as páginas. */
function lerOgg(partes) {
  const ogg = junta(...partes);
  const paginas = [];
  let posicao = 0;

  while (posicao < ogg.length) {
    assert.equal(ogg.toString('latin1', posicao, posicao + 4), 'OggS');

    const segmentos = ogg.subarray(posicao + 27, posicao + 27 + ogg[posicao + 26]);
    const inicio = posicao + 27 + segmentos.length;
    const pacotes = [];
    let cursor = inicio;
    let tamanho = 0;

    for (const segmento of segmentos) {
      tamanho += segmento;

      if (segmento < 255) {
        pacotes.push(ogg.subarray(cursor, cursor + tamanho));
        cursor += tamanho;
        tamanho = 0;
      }
    }

    const semCrc = Buffer.from(ogg.subarray(posicao, cursor));

    semCrc.writeUInt32LE(0, 22);

    paginas.push({
      tipo: ogg[posicao + 5],
      granule: Number(ogg.readBigUInt64LE(posicao + 6)),
      serie: ogg.readUInt32LE(posicao + 14),
      sequencia: ogg.readUInt32LE(posicao + 18),
      crc: ogg.readUInt32LE(posicao + 22),
      semCrc,
      pacotes,
    });

    posicao = cursor;
  }

  return paginas;
}

/** CRC bit a bit, para não conferir a tabela com ela mesma. */
function crcBitABit(bytes) {
  let crc = 0n;

  for (const byte of bytes) {
    crc ^= BigInt(byte) << 24n;

    for (let bit = 0; bit < 8; bit += 1) {
      crc = crc & 0x80000000n ? ((crc << 1n) ^ 0x04c11db7n) & 0xffffffffn : crc << 1n;
    }
  }

  return Number(crc);
}

describe('crcDoOgg', () => {
  it('bate com o valor de referência do CRC-32 0x04c11db7 sem reflexão e início zero', () => {
    // CRC-32/CKSUM sem o XOR final e sem o comprimento: "123456789" → 0x89a1897f.
    assert.equal(crcDoOgg(texto('123456789')), 0x89a1897f);
    assert.equal(crcDoOgg([]), 0);
  });
});

describe('amostrasDoPacote', () => {
  it('lê a duração do TOC em cada modo do Opus', () => {
    const casos = [
      [[0xfc], 960], // CELT 20 ms
      [[0xe0], 120], // CELT 2,5 ms
      [[0x18], 2880], // SILK 60 ms
      [[0x60], 480], // híbrido 10 ms
      [[0xfd], 1920], // dois quadros iguais
      [[0xfe], 1920], // dois quadros diferentes
      [[0xff, 0x03], 2880], // três quadros
    ];

    for (const [pacote, amostras] of casos) {
      assert.equal(amostrasDoPacote(Uint8Array.from(pacote)), amostras, pacote.join());
    }
  });

  it('recusa zero quadro, contagem ausente e mais de 120 ms', () => {
    for (const pacote of [[0xff, 0], [0xff], [0xff, 0x07]]) {
      assert.throws(() => amostrasDoPacote(Uint8Array.from(pacote)), /malformado/);
    }
  });
});

describe('webmParaOgg', () => {
  it('preserva os pacotes e monta cabeçalhos, sequência, série e CRC', () => {
    // 254, 255, 256 e 510 cobrem as bordas da tabela de segmentos.
    const pacotes = [3, 254, 255, 256, 510, 1275].map(pacoteDe);
    const paginas = lerOgg(webmParaOgg(webm(pacotes.map((p) => bloco(p))), { serie: 0xdeadbeef }));

    assert.deepEqual(
      paginas.map(({ tipo }) => tipo),
      [2, 0, 4],
    );

    assert.deepEqual(paginas[0].pacotes, [opusHead()]);
    assert.equal(paginas[1].pacotes[0].toString('latin1', 0, 8), 'OpusTags');
    assert.deepEqual(paginas[2].pacotes, pacotes);

    paginas.forEach((pagina, indice) => {
      assert.equal(pagina.sequencia, indice);
      assert.equal(pagina.serie, 0xdeadbeef);
      assert.equal(pagina.crc, crcBitABit(pagina.semCrc));
    });
  });

  it('o granule acumula a duração em 48 kHz, uma página por segundo', () => {
    const paginas = lerOgg(
      webmParaOgg(webm(Array.from({ length: 120 }, () => bloco(pacoteDe(80))))),
    );

    assert.deepEqual(
      paginas.map(({ granule }) => granule),
      [0, 0, 48000, 96000, 115200],
    );
  });

  it('converte 5 minutos sem perder pacote nem estourar a página', () => {
    const total = 300 * 50;
    const blocos = Array.from({ length: total }, (_, i) => bloco(pacoteDe(320, i)));
    const paginas = lerOgg(webmParaOgg(webm(blocos)));

    assert.equal(paginas.at(-1).granule, 300 * 48000);
    assert.equal(paginas.at(-1).tipo, 4);
    assert.equal(paginas.slice(2).flatMap(({ pacotes }) => pacotes).length, total);
    assert.equal(paginas.length, 302);
    assert.ok(paginas.every(({ crc, semCrc }) => crc === crcDoOgg(semCrc)));
  });

  it('aceita BlockGroup e desconta o DiscardPadding do fim', () => {
    const ultimo = elemento(
      'a0',
      elemento('a1', [0x81, 0, 0, 0], pacoteDe(40)),
      elemento('75a2', [0x00, 0x98, 0x96, 0x80]), // 10 ms em ns
    );

    assert.equal(lerOgg(webmParaOgg(webm([bloco(pacoteDe(40)), ultimo]))).at(-1).granule, 1440);
  });

  it('ignora blocos de outra faixa', () => {
    const paginas = lerOgg(
      webmParaOgg(webm([bloco(pacoteDe(9), { faixa: 2 }), bloco(pacoteDe(40))])),
    );

    assert.deepEqual(paginas[2].pacotes, [pacoteDe(40)]);
  });

  it('arquivo truncado em qualquer ponto de um elemento é recusado', () => {
    const blocos = [bloco(pacoteDe(40)), bloco(pacoteDe(40))];
    const inteiro = webm(blocos);
    const fronteira = inteiro.length - blocos[1].length;

    for (let corte = 0; corte < inteiro.length; corte += 1) {
      // Cortado exatamente entre dois blocos, o que sobra é um WebM válido e mais curto.
      if (corte !== fronteira) {
        assert.throws(() => webmParaOgg(inteiro.subarray(0, corte)), /WebM inválido/, `${corte}`);
      }
    }
  });

  it('recusa outro codec, OpusHead ausente, lacing e arquivo que não é WebM', () => {
    const normal = [bloco(pacoteDe(40))];

    assert.throws(() => webmParaOgg(webm(normal, { codec: 'A_VORBIS' })), /sem faixa Opus/);
    assert.throws(() => webmParaOgg(webm(normal, { cabecalho: texto('nada') })), /sem OpusHead/);
    assert.throws(() => webmParaOgg(webm([bloco(pacoteDe(40), { flags: 0x82 })])), /mais de um/);
    assert.throws(() => webmParaOgg(webm([])), /sem áudio/);
    assert.throws(() => webmParaOgg(texto('OggS0000000000')), /EBML|WebM/);
  });
});
