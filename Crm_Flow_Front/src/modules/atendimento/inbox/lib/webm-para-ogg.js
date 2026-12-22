/**
 * @file Troca o contêiner da gravação de WebM/Opus para OGG/Opus (S3-F09), sem recodificar: o
 * Chrome antigo só grava WebM, que a Meta recusa. Lê o EBML (RFC 9559), tira os pacotes Opus e os
 * remonta em páginas OGG (RFC 3533 e 7845). Entrada truncada, com outro codec ou malformada lança
 * erro: melhor avisar do que mandar um áudio cortado.
 */

/** IDs EBML usados (os demais elementos são pulados). */
const ID = Object.freeze({
  EBML: 0x1a45dfa3,
  SEGMENT: 0x18538067,
  TRACKS: 0x1654ae6b,
  TRACK_ENTRY: 0xae,
  TRACK_NUMBER: 0xd7,
  CODEC_ID: 0x86,
  CODEC_PRIVATE: 0x63a2,
  CLUSTER: 0x1f43b675,
  SIMPLE_BLOCK: 0xa3,
  BLOCK_GROUP: 0xa0,
  BLOCK: 0xa1,
  DISCARD_PADDING: 0x75a2,
});

/** Elementos que só agrupam outros: entra neles em vez de pular (o tamanho pode ser desconhecido). */
const GRUPOS = new Set([ID.SEGMENT, ID.TRACKS, ID.TRACK_ENTRY, ID.CLUSTER, ID.BLOCK_GROUP]);

/** O granule do OGG/Opus conta sempre em 48 kHz, seja qual for a taxa do microfone. */
const AMOSTRAS_POR_MS = 48;
const MAXIMO_DE_AMOSTRAS_POR_PACOTE = 120 * AMOSTRAS_POR_MS;
/** Uma página por segundo de áudio, como recomenda a RFC 7845. */
const AMOSTRAS_POR_PAGINA = 1000 * AMOSTRAS_POR_MS;
const MAXIMO_DE_SEGMENTOS = 255;
const CABECALHO_DA_PAGINA = 27;
const TAMANHO_MINIMO_DO_OPUS_HEAD = 19;
const INICIO_DO_STREAM = 2;
const FIM_DO_STREAM = 4;

const falhar = (motivo) => {
  throw new Error(`WebM inválido: ${motivo}`);
};

const ascii = (bytes) => String.fromCharCode(...bytes);
const inteiro = (bytes) => bytes.reduce((total, byte) => total * 256 + byte, 0);

/** Inteiro de tamanho variável do EBML; `valor` é `null` quando o tamanho é "desconhecido". */
function lerVint(bytes, posicao, manterMarcador = false) {
  const primeiro = bytes[posicao];

  if (!primeiro) {
    falhar('inteiro ausente ou longo demais');
  }

  const tamanho = Math.clz32(primeiro) - 23;
  const fim = posicao + tamanho;

  if (fim > bytes.length) {
    falhar('arquivo truncado');
  }

  const resto = bytes.subarray(posicao + 1, fim);
  const mascara = 0xff >> tamanho;
  const desconhecido = (primeiro & mascara) === mascara && resto.every((byte) => byte === 0xff);
  const inicial = manterMarcador ? primeiro : primeiro & mascara;

  return {
    valor: desconhecido && !manterMarcador ? null : resto.reduce((t, b) => t * 256 + b, inicial),
    fim,
  };
}

/** Percorre os elementos em ordem, entrando nos grupos. */
function* elementos(bytes) {
  let posicao = 0;

  while (posicao < bytes.length) {
    const id = lerVint(bytes, posicao, true);
    const tamanho = lerVint(bytes, id.fim);
    const grupo = GRUPOS.has(id.valor);

    if (tamanho.valor === null && !grupo) {
      falhar('tamanho desconhecido fora de um grupo');
    }

    const fim = tamanho.fim + (tamanho.valor ?? 0);

    if (fim > bytes.length) {
      falhar('arquivo truncado');
    }

    yield { id: id.valor, dados: bytes.subarray(tamanho.fim, grupo ? tamanho.fim : fim) };
    posicao = grupo ? tamanho.fim : fim;
  }
}

/** `DiscardPadding` (inteiro com sinal, em ns): amostras de sobra no fim do último pacote. */
function amostrasDescartadas(bytes) {
  const sinal = bytes[0] & 0x80 ? 2 ** (8 * bytes.length) : 0;

  return Math.max(Math.round(((inteiro(bytes) - sinal) * AMOSTRAS_POR_MS) / 1e6), 0);
}

/** O pacote de um bloco: número da faixa, tempo (2 bytes), flags e os dados. */
function lerBloco(dados) {
  const faixa = lerVint(dados, 0);
  const inicio = faixa.fim + 3;

  if (inicio >= dados.length) {
    falhar('bloco vazio');
  }

  if (dados[inicio - 1] & 0x06) {
    falhar('bloco com mais de um pacote');
  }

  return { faixa: faixa.valor, pacote: dados.subarray(inicio) };
}

/** Lê a faixa Opus: o `OpusHead`, os pacotes na ordem e a sobra do fim. */
function lerWebm(bytes) {
  const faixas = [];
  const blocos = [];
  let descarte = 0;

  for (const { id, dados } of elementos(bytes)) {
    const faixa = faixas.at(-1);

    switch (id) {
      case ID.TRACK_ENTRY:
        faixas.push({});
        break;
      case ID.TRACK_NUMBER:
      case ID.CODEC_ID:
      case ID.CODEC_PRIVATE:
        if (!faixa) {
          falhar('dado de faixa fora de lugar');
        }

        faixa[id] = dados;
        break;
      case ID.SIMPLE_BLOCK:
      case ID.BLOCK:
        blocos.push(lerBloco(dados));
        descarte = 0;
        break;
      case ID.DISCARD_PADDING:
        descarte = amostrasDescartadas(dados);
        break;
      default:
    }
  }

  const opus = faixas.find((faixa) => ascii(faixa[ID.CODEC_ID] ?? []) === 'A_OPUS');

  if (!opus) {
    falhar('sem faixa Opus');
  }

  const cabecalho = opus[ID.CODEC_PRIVATE];
  const numero = inteiro(opus[ID.TRACK_NUMBER] ?? []);

  if (
    !cabecalho ||
    cabecalho.length < TAMANHO_MINIMO_DO_OPUS_HEAD ||
    ascii(cabecalho.subarray(0, 8)) !== 'OpusHead'
  ) {
    falhar('sem OpusHead');
  }

  const pacotes = blocos.filter(({ faixa }) => faixa === numero).map(({ pacote }) => pacote);

  if (pacotes.length === 0) {
    falhar('sem áudio');
  }

  return { cabecalho, pacotes, descarte };
}

/**
 * Duração do pacote Opus em amostras de 48 kHz, pelo byte TOC (RFC 6716, seção 3.1).
 *
 * @param {Uint8Array} pacote
 */
export function amostrasDoPacote(pacote) {
  const configuracao = pacote[0] >> 3;
  let ms = [2.5, 5, 10, 20][configuracao % 4];

  if (configuracao < 12) {
    ms = [10, 20, 40, 60][configuracao % 4];
  } else if (configuracao < 16) {
    ms = [10, 20][configuracao % 2];
  }

  const codigo = pacote[0] & 3;
  const quadros = codigo === 3 ? pacote[1] & 0x3f : Math.min(codigo + 1, 2);
  const amostras = ms * AMOSTRAS_POR_MS * quadros;

  if (!(amostras > 0 && amostras <= MAXIMO_DE_AMOSTRAS_POR_PACOTE)) {
    falhar('pacote Opus malformado');
  }

  return amostras;
}

const TABELA_DO_CRC = Uint32Array.from({ length: 256 }, (_, indice) => {
  let resto = indice << 24;

  for (let bit = 0; bit < 8; bit += 1) {
    resto = resto & 0x80000000 ? (resto << 1) ^ 0x04c11db7 : resto << 1;
  }

  return resto >>> 0;
});

/**
 * CRC-32 do OGG: polinômio 0x04c11db7, sem reflexão, começa e termina em zero (não é o do ZIP).
 *
 * @param {Uint8Array} bytes
 */
export function crcDoOgg(bytes) {
  let crc = 0;

  for (const byte of bytes) {
    crc = (crc << 8) ^ TABELA_DO_CRC[(crc >>> 24) ^ byte];
  }

  return crc >>> 0;
}

const segmentosDoPacote = (pacote) => Math.floor(pacote.length / 255) + 1;

/** Uma página com pacotes inteiros (um pacote Opus sempre cabe em uma). */
function montarPagina({ pacotes, granule, tipo, serie, sequencia }) {
  const tabela = pacotes.flatMap((pacote) => [
    ...Array(segmentosDoPacote(pacote) - 1).fill(255),
    pacote.length % 255,
  ]);

  if (tabela.length > MAXIMO_DE_SEGMENTOS) {
    falhar('pacote grande demais');
  }

  const corpo = pacotes.reduce((total, pacote) => total + pacote.length, 0);
  const pagina = new Uint8Array(CABECALHO_DA_PAGINA + tabela.length + corpo);
  const campos = new DataView(pagina.buffer);

  pagina.set([0x4f, 0x67, 0x67, 0x53, 0, tipo]); // "OggS", versão 0
  campos.setBigUint64(6, BigInt(granule), true);
  campos.setUint32(14, serie, true);
  campos.setUint32(18, sequencia, true);
  pagina[26] = tabela.length;
  pagina.set(tabela, CABECALHO_DA_PAGINA);

  let posicao = CABECALHO_DA_PAGINA + tabela.length;

  for (const pacote of pacotes) {
    pagina.set(pacote, posicao);
    posicao += pacote.length;
  }

  campos.setUint32(22, crcDoOgg(pagina), true);

  return pagina;
}

/** `OpusTags` mínimo: o fornecedor e nenhum comentário. */
function montarOpusTags() {
  const fornecedor = new TextEncoder().encode('Flow CRM');
  const tags = new Uint8Array(16 + fornecedor.length);

  tags.set(new TextEncoder().encode('OpusTags'));
  new DataView(tags.buffer).setUint32(8, fornecedor.length, true);
  tags.set(fornecedor, 12);

  return tags;
}

/** Agrupa os pacotes em páginas de até um segundo; `granule` é o total acumulado ao fim de cada. */
function paginarAudio(pacotes) {
  const paginas = [];
  let atual = null;
  let granule = 0;

  for (const pacote of pacotes) {
    const amostras = amostrasDoPacote(pacote);
    const segmentos = segmentosDoPacote(pacote);

    if (
      !atual ||
      atual.amostras + amostras > AMOSTRAS_POR_PAGINA ||
      atual.segmentos + segmentos > MAXIMO_DE_SEGMENTOS
    ) {
      atual = { pacotes: [], amostras: 0, segmentos: 0, granule };
      paginas.push(atual);
    }

    granule += amostras;
    atual.pacotes.push(pacote);
    atual.amostras += amostras;
    atual.segmentos += segmentos;
    atual.granule = granule;
  }

  return paginas;
}

/**
 * Remonta uma gravação WebM/Opus como OGG/Opus.
 *
 * @param {Uint8Array} webm
 * @param {{ serie?: number }} [opcoes]  número de série do stream OGG
 * @returns {Uint8Array[]} as páginas, na ordem (servem direto para o `Blob`)
 * @throws {Error} se a entrada não for um WebM/Opus íntegro
 */
export function webmParaOgg(webm, { serie = Math.floor(Math.random() * 2 ** 32) } = {}) {
  if (webm.length < 4 || lerVint(webm, 0, true).valor !== ID.EBML) {
    falhar('sem cabeçalho EBML');
  }

  const { cabecalho, pacotes, descarte } = lerWebm(webm);
  const audio = paginarAudio(pacotes);
  const ultima = audio.at(-1);

  ultima.granule -= Math.min(descarte, ultima.amostras);

  return [
    { pacotes: [cabecalho], granule: 0, tipo: INICIO_DO_STREAM },
    { pacotes: [montarOpusTags()], granule: 0, tipo: 0 },
    ...audio.map((pagina) => ({ ...pagina, tipo: pagina === ultima ? FIM_DO_STREAM : 0 })),
  ].map((pagina, sequencia) => montarPagina({ ...pagina, serie, sequencia }));
}
