/**
 * @file Dublê da IA (HTTP, formato da OpenAI). Não há modelo: as respostas saem por regras, sempre a
 * partir do que o próprio back mandou no pedido (catálogo, perguntas frequentes, dados do negócio).
 */
import { Buffer } from 'node:buffer';
import { createHash } from 'node:crypto';
import { createServer } from 'node:http';
import { setTimeout as esperar } from 'node:timers/promises';

import { resumoDaConversa } from './atendimento-conversas.js';

const DIMENSOES = 1_536;
const RAIZ = 5;
const LATENCIA_MS = 1_100;
const VARIACAO_MS = 700;
const CARACTERES_POR_TOKEN = 4;
const VAZIAS = new Set(
  'a o e de da do das dos em no na um uma para pra por com que qual quais os as se voces vcs tem quanto como eu me ja custa preco valor'.split(
    ' ',
  ),
);

const plano = (texto) =>
  String(texto ?? '')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase();

/** Raízes das palavras que contam, sem acento: "cadeiras" e "cadeira" viram a mesma. */
const raizes = (texto) =>
  (plano(texto).match(/[a-z0-9]+/gu) ?? [])
    .filter((palavra) => !VAZIAS.has(palavra) && (palavra.length > 2 || /\d/u.test(palavra)))
    .map((palavra) => palavra.slice(0, RAIZ));

/** Vetor determinístico: textos com as mesmas palavras ficam próximos, e a busca funciona. */
export function vetorDoTexto(texto) {
  const vetor = new Array(DIMENSOES).fill(0);

  for (const raiz of raizes(texto)) {
    vetor[createHash('md5').update(raiz).digest().readUInt32BE(0) % DIMENSOES] += 1;
  }

  const norma = Math.hypot(...vetor);

  if (norma === 0) {
    vetor[0] = 1;

    return vetor;
  }

  return vetor.map((valor) => Number((valor / norma).toFixed(6)));
}

const semelhanca = (a, b) => {
  const deB = new Set(raizes(b));
  const deA = [...new Set(raizes(a))];

  return deA.length === 0 ? 0 : deA.filter((raiz) => deB.has(raiz)).length / deA.length;
};

/** O back só deixa sair duração que esteja no prazo do item: o resumo vai sem as outras. */
function semDuracao(resumo) {
  const limpo = resumo?.replace(/, ([^,]+) e garantia de \d+ anos?/u, ' e $1');

  return !limpo || /(?:\d+|\bum) (?:dias?|mês|meses|anos?)(?!\p{L})/u.test(limpo) ? null : limpo;
}

/** O que o bot sabe, lido do próprio prompt. */
function lerPrompt(sistema) {
  return {
    faq: [...sistema.matchAll(/^P: (.+)\nR: (.+)$/gmu)].map(([, pergunta, resposta]) => ({
      pergunta,
      resposta,
    })),
    produtos: [...sistema.matchAll(/^- (.+?) \(([^)]*(?:R\$|consulta)[^)]*)\)(.*)$/gmu)].map(
      ([, nome, preco, resto]) => ({
        nome,
        preco: preco.replace(/, preço especial.*$/u, ''),
        resumo: semDuracao(resto.match(/^: ([^;]+?)\.?(?:;|$)/u)?.[1]),
        inclui: resto.match(/; inclui: ([^;]+)/u)?.[1] ?? null,
        opcional: resto.match(/; opcional: ([^;]+)/u)?.[1] ?? null,
        prazo: resto.match(/; prazo: ([^;]+)/u)?.[1] ?? null,
      }),
    ),
    rotinas: [...sistema.matchAll(/^- (R\d+) "([^"]+)"/gmu)].map(([, codigo, titulo]) => ({
      codigo,
      titulo: plano(titulo),
    })),
    transfere: sistema.includes('transferir_para_equipe'),
  };
}

const semMarca = (texto) => texto.replace(/<\/?mensagem_do_cliente>/gu, '').trim();

function lerConversa(mensagens) {
  const falas = mensagens
    .filter(({ role }) => role !== 'system')
    .map(({ role, content }) => ({
      doCliente: role === 'user',
      texto: semMarca(
        typeof content === 'string' ? content : content.map(({ text }) => text ?? '').join(' '),
      ),
    }));
  const ultimaDaEmpresa = falas.findLastIndex(({ doCliente }) => !doCliente);

  return {
    agora: falas
      .slice(ultimaDaEmpresa + 1)
      .map(({ texto }) => texto)
      .join(' '),
    antes: falas.slice(0, ultimaDaEmpresa + 1).map(({ texto }) => texto),
  };
}

const produtoCitado = (texto, produtos) => {
  const doTexto = new Set(raizes(texto));
  const [melhor] = produtos
    .map((produto) => ({
      produto,
      nota: raizes(produto.nome).filter((raiz) => doTexto.has(raiz)).length,
    }))
    .sort((a, b) => b.nota - a.nota);

  return melhor?.nota > 0 ? melhor.produto : null;
};

const minuscula = (texto) => texto.charAt(0).toLowerCase() + texto.slice(1);

function sobreOProduto(produto, { prazo, opcional }) {
  if (opcional && produto.opcional) {
    return `Tem, sim, como opcional: ${minuscula(produto.opcional).replace(/ \((\+[^)]+)\)/gu, ' ($1)')}. Quer incluir no seu pedido?`;
  }

  if (prazo && /^\d/u.test(produto.prazo ?? '')) {
    return `${produto.nome}: a entrega leva ${produto.prazo}. Para quando você precisa?`;
  }

  const partes = [
    `${produto.nome}: ${produto.preco}.`,
    ...(produto.resumo ? [`${produto.resumo}.`] : []),
    ...(produto.inclui ? [`Já inclui ${minuscula(produto.inclui)}.`] : []),
    'Quantas unidades você precisa?',
  ];

  return partes.join(' ');
}

/** Assuntos respondidos com o texto do dono, e a pergunta que leva a conversa adiante. */
const ASSUNTOS = [
  [/estacionamento/u, 'duvida', 'Prefere que a gente entregue ou você retira aqui?'],
  [/pagament|pagar|cartao|\bpix\b|boleto|parcel/u, 'duvida', 'Qual forma fica melhor para você?'],
  [/horario|que horas|abre|aberto|sabado|funciona/u, 'duvida', 'Posso ajudar com algum produto?'],
  [/montagem|montad/u, 'duvida', 'A montagem seria em qual bairro?'],
  [/visita|medir|medicao/u, 'agendamento', 'Prefere de manhã ou à tarde?'],
  [/garantia|troca|devol/u, 'suporte', 'Qual produto você quer consultar?'],
  [/contrato|todo mes|mensal|recorren/u, 'duvida', 'Quais itens vocês compram todo mês?'],
  [/atendem|regiao|cidade|interior/u, 'duvida', 'Quais produtos você quer receber?'],
  [/prazo|entreg|chega|demora/u, 'duvida', 'Para qual bairro ou cidade seria a entrega?'],
  [/onde fica|endereco/u, 'duvida', 'Quer passar aqui em qual dia?'],
];

function doAssunto(texto, faq) {
  const limpo = plano(texto);

  for (const [padrao, intencao, pergunta] of ASSUNTOS) {
    const item =
      padrao.test(limpo) &&
      (faq.find((atual) => padrao.test(plano(atual.pergunta))) ??
        faq.find((atual) => padrao.test(plano(atual.resposta))));

    if (item) {
      return {
        intencao,
        resposta: item.resposta.includes('?') ? item.resposta : `${item.resposta} ${pergunta}`,
      };
    }
  }

  const [melhor] = faq
    .map((item) => ({ item, nota: semelhanca(texto, item.pergunta) }))
    .sort((a, b) => b.nota - a.nota);

  return melhor?.nota > 0.6 ? { intencao: 'duvida', resposta: melhor.item.resposta } : null;
}

const daRotina = (rotinas, palavra) => {
  const rotina = rotinas.find(({ titulo }) => titulo.includes(palavra));

  return rotina ? { rotina: { codigo: rotina.codigo, situacao: 'seguindo' } } : {};
};

const quantidadeDita = (texto) =>
  plano(texto).match(/\b(\d{1,4})\b(?!\s*(?:h|m2|m²|cm|reais))/u)?.[1];

function orcamento({ texto, produto, base }) {
  const quantidade = quantidadeDita(texto);
  const pronto = quantidade && produto;
  const pedido = pronto ? `${quantidade} × ${produto.nome}` : null;

  return {
    decisao: pronto ? 'responder' : 'perguntar',
    intencao: 'orcamento',
    resposta: pronto
      ? `Perfeito, anotei: ${pedido}. O preço é ${produto.preco}. A equipe já vai preparar o seu orçamento. Para quando você precisa, e em qual bairro é a entrega?`
      : 'Claro, preparo com você. Quais produtos e quantas unidades de cada um?',
    ...daRotina(base.rotinas, 'orcamento'),
    ...(pronto
      ? {
          leadQuente: true,
          resumoDoLead: `Pediu orçamento de ${pedido}. Falta confirmar data e bairro da entrega.`,
          ...(base.transfere
            ? {
                ferramentas: [
                  {
                    nome: 'transferir_para_equipe',
                    entrada: {
                      motivo: 'pediu_orcamento',
                      resumo: `Cliente pediu orçamento de ${pedido}. Falta confirmar a data e o bairro da entrega.`,
                    },
                  },
                ],
              }
            : {}),
        }
      : {}),
  };
}

/** A decisão do bot, no JSON que o back espera. */
function decidir(sistema, mensagens) {
  const base = lerPrompt(sistema);
  const { agora, antes } = lerConversa(mensagens);
  const limpo = plano(agora);
  const citadoAgora = produtoCitado(agora, base.produtos);
  const produto = citadoAgora ?? produtoCitado(antes.slice(-4).join(' '), base.produtos);
  const responder = (intencao, resposta, extras = {}) => ({
    decisao: resposta.trim().endsWith('?') ? 'perguntar' : 'responder',
    intencao,
    resposta,
    ...extras,
  });

  if (/atendente|humano|vendedor|falar com (?:alguem|uma pessoa|a |o )/u.test(limpo)) {
    return { decisao: 'transbordar', intencao: 'falar_com_pessoa', resposta: '' };
  }

  if (/orcament|cotac|proposta/u.test(limpo)) {
    return orcamento({ texto: agora, produto, base });
  }

  if (/assinatura|assinar/u.test(limpo)) {
    return responder('compra', 'Claro! Vou conferir os dados do contrato e já envio por aqui.');
  }

  if (/\bcaro\b|barato|metade|desconto|condicao melhor/u.test(limpo)) {
    return responder(
      'orcamento',
      'Entendo! A equipe pode avaliar uma condição para o seu volume. Quantas unidades você precisa?',
    );
  }

  if (/meu pedido|status|rastrei|ja saiu/u.test(limpo)) {
    return responder(
      'suporte',
      'Vou localizar para você. Qual o número do pedido, ou o nome da empresa na nota?',
      daRotina(base.rotinas, 'entrega'),
    );
  }

  const perguntas = {
    prazo: /prazo|demora|quando chega|entrega/u.test(limpo),
    opcional: /apoio de cabeca|logo|opcional/u.test(limpo),
  };

  if (produto && (citadoAgora || /quanto|preco|valor|custa/u.test(limpo) || perguntas.opcional)) {
    return responder('duvida', sobreOProduto(produto, perguntas));
  }

  if (produto && antes.length > 0 && quantidadeDita(agora)) {
    return responder(
      'compra',
      `Anotado: ${quantidadeDita(agora)} × ${produto.nome}. Quer que eu prepare o orçamento, ou prefere tirar alguma dúvida antes?`,
    );
  }

  const assunto = doAssunto(agora, base.faq);

  if (assunto) {
    return responder(
      assunto.intencao,
      assunto.resposta,
      assunto.intencao === 'agendamento' ? daRotina(base.rotinas, 'visita') : {},
    );
  }

  if (/obrigad|valeu|agradec|perfeito|show/u.test(limpo)) {
    return responder(
      'agradecimento',
      'Eu que agradeço! Se precisar de mais algum item, é só escrever.',
    );
  }

  if (/^(?:oi|ola|bom dia|boa tarde|boa noite|opa|e ai)\b/u.test(limpo) && limpo.length < 40) {
    return responder(
      'saudacao',
      'Que bom falar com você! Procura algo para o escritório ou para a oficina?',
    );
  }

  if (/quanto|preco|valor|custa|servico de voces|voces vendem/u.test(limpo)) {
    return responder(
      'duvida',
      'Temos móveis, ferramentas, limpeza e papelaria para empresas. Qual produto você procura?',
    );
  }

  if (antes.length > 0) {
    return responder('duvida', 'Combinado! Vou conferir aqui e já te respondo.');
  }

  return responder(
    'duvida',
    'Entendi. Para eu indicar o melhor produto: é para escritório ou oficina, e para quantas pessoas?',
  );
}

/** Sugestão de texto do atendente, sem tocar em número nenhum. */
function melhorar(mensagens) {
  const texto =
    mensagens
      .map(({ content }) => String(content))
      .join('\n')
      .match(/<texto_do_atendente>([\s\S]*?)<\/texto_do_atendente>/u)?.[1]
      ?.trim() ?? '';
  const trocas = [
    [/\bvc\b/giu, 'você'],
    [/\bvcs\b/giu, 'vocês'],
    [/\bpra\b/giu, 'para'],
    [/\btb\b/giu, 'também'],
    [/\bpq\b/giu, 'porque'],
    [/\bhj\b/giu, 'hoje'],
    [/\bqdo\b/giu, 'quando'],
    [/\bobg\b/giu, 'obrigada'],
    [/\bblz\b/giu, 'tudo certo'],
    [/\bta\b/giu, 'está'],
    [/\bn\b/giu, 'não'],
  ];
  const limpo = trocas
    .reduce((atual, [de, para]) => atual.replace(de, para), texto)
    .replace(/\s+/gu, ' ')
    .replace(/(^|[.!?]\s+)(\p{Ll})/gu, (_, antes, letra) => antes + letra.toUpperCase());

  return /[.!?]$/u.test(limpo) ? limpo : `${limpo}.`;
}

/** Resposta do copiloto com o trecho mais parecido, e a fonte dele. */
function consultar(mensagens) {
  const tudo = mensagens.map(({ content }) => String(content)).join('\n');
  const trechos = [...tudo.matchAll(/<(\w+)[^>]*\bfonte="([^"]+)"[^>]*>([\s\S]*?)<\/\1>/gu)].map(
    ([, , fonte, texto]) => ({ fonte, texto: texto.trim() }),
  );
  const pergunta = semMarca(String(mensagens.at(-1).content))
    .split('\n')
    .findLast((linha) => linha.trim() && !linha.includes('<'));
  const frases = trechos.flatMap(({ fonte, texto }) =>
    texto
      .split(/(?<=[.!?])\s+|\n+/u)
      .filter((frase) => frase.length > 25)
      .map((frase) => ({ fonte, frase, nota: semelhanca(pergunta, frase) })),
  );
  const melhores = frases.sort((a, b) => b.nota - a.nota).slice(0, 2);

  if (!melhores[0] || melhores[0].nota < 0.2) {
    return JSON.stringify({ coberta: false });
  }

  const usadas = melhores.filter(({ nota }) => nota >= 0.2);

  return JSON.stringify({
    coberta: true,
    resposta: usadas.map(({ frase }) => frase).join(' '),
    fontes: [...new Set(usadas.map(({ fonte }) => fonte))],
  });
}

function resumir(mensagens) {
  const texto = mensagens.map(({ content }) => String(content)).join('\n');
  const pronto = resumoDaConversa(texto);

  if (pronto) {
    return pronto.join('\n');
  }

  const falas = [
    ...texto.matchAll(/<mensagem_do_cliente>\n?([\s\S]*?)\n?<\/mensagem_do_cliente>/gu),
  ]
    .map(([, fala]) => fala.trim().replace(/\s+/gu, ' '))
    .filter((fala) => fala.length > 8);

  return [
    `Pedido do cliente: ${falas[0] ?? 'ainda sem detalhes'}`,
    ...(falas.length > 1 ? [`Última mensagem: ${falas.at(-1)}`] : []),
    'Falta: confirmar os detalhes com o cliente.',
  ].join('\n');
}

/** Descobre qual pedido do produto é este pela primeira mensagem de sistema. */
export function responderConversa(mensagens) {
  const sistema = mensagens
    .filter(({ role }) => role === 'system')
    .map(({ content }) => content)
    .join('\n');

  if (/^Você resume uma conversa/u.test(sistema)) {
    return resumir(mensagens);
  }

  if (/^Você revisa a mensagem/u.test(sistema)) {
    return melhorar(mensagens);
  }

  if (/^Você responde à pergunta de um atendente/u.test(sistema)) {
    return consultar(mensagens);
  }

  if (/assistente virtual/u.test(sistema)) {
    return JSON.stringify(decidir(sistema, mensagens));
  }

  // Pedido que o dublê não conhece: o produto cai no caminho sem IA.
  return '{}';
}

const tokens = (texto) => Math.ceil(texto.length / CARACTERES_POR_TOKEN);

async function lerCorpo(req) {
  const partes = [];

  for await (const parte of req) {
    partes.push(parte);
  }

  return Buffer.concat(partes);
}

async function responder(req) {
  const corpo = await lerCorpo(req);

  if (req.url.endsWith('/audio/transcriptions')) {
    return { text: 'Oi, queria saber o prazo de entrega das cadeiras, por favor.', duration: 5.2 };
  }

  const { model, input, messages } = JSON.parse(corpo.toString('utf8'));

  if (req.url.endsWith('/embeddings')) {
    const textos = [input].flat();
    const total = tokens(textos.join(' '));

    return {
      object: 'list',
      model,
      data: textos.map((texto, index) => ({
        object: 'embedding',
        index,
        embedding: vetorDoTexto(texto),
      })),
      usage: { prompt_tokens: total, total_tokens: total },
    };
  }

  const content = responderConversa(messages);
  const entrada = tokens(JSON.stringify(messages));

  await esperar(LATENCIA_MS + Math.random() * VARIACAO_MS);

  return {
    id: `resposta-${Date.now()}`,
    object: 'chat.completion',
    model,
    choices: [{ index: 0, message: { role: 'assistant', content }, finish_reason: 'stop' }],
    usage: {
      prompt_tokens: entrada,
      completion_tokens: tokens(content),
      total_tokens: entrada + tokens(content),
      prompt_tokens_details: { cached_tokens: 0 },
    },
  };
}

/** @param {{ porta: number }} opcoes */
export function subirIaFalsa({ porta }) {
  createServer((req, res) => {
    responder(req)
      .then((corpo) => [200, corpo])
      .catch((erro) => [500, { error: { message: erro.message } }])
      .then(([status, corpo]) => {
        res.writeHead(status, { 'content-type': 'application/json' });
        res.end(JSON.stringify(corpo));
      });
  }).listen(porta, '127.0.0.1');
}
