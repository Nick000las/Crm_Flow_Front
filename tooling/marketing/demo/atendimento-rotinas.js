/** @file As rotinas do bot da Aurora, desenhadas em fluxo e publicadas pela API, como o dono faria. */

const LARGURA = 330;
const ALTURA = 190;

/** Bloco do fluxo, no passo (de cima para baixo) e na coluna do canvas. */
const no = (id, tipo, passo, coluna, dados) => ({
  id,
  tipo,
  posicao: { x: coluna * LARGURA, y: passo * ALTURA },
  dados,
});

const livre = { tipo: 'livre', rotuloDoBotao: null, opcoes: [] };

const botoes = (...titulos) => ({
  tipo: 'botoes',
  rotuloDoBotao: null,
  opcoes: titulos.map((titulo, indice) => ({ id: `op${indice + 1}`, titulo, descricao: null })),
});

const pergunta = (texto, resposta = livre) => ({ texto, campo: null, resposta });

const acao = (ferramenta, instrucao, parametros = {}) => ({
  ferramenta,
  autonomia: 'sombra',
  instrucao,
  parametros,
});

/** Ligações escritas como `de:saida>para`; sem saída, é a única do bloco. */
const ligar = (...pares) =>
  pares.map((par, indice) => {
    const [origem, para] = par.split('>');
    const [de, saida = 'padrao'] = origem.split(':');

    return { id: `lig${indice + 1}`, de, saida, para };
  });

const fluxo = ({ nos, arestas, quandoTermina, aoTerminar }) => ({
  esquema: 1,
  nos,
  arestas,
  fim: { quandoTermina, aoTerminar },
});

const sombra = (...nomes) => nomes.map((nome) => ({ nome, autonomia: 'sombra' }));

const ROTINAS = [
  {
    chave: 'orcamento',
    titulo: 'Pedido de orçamento',
    quandoUsar: 'o cliente pedir orçamento, cotação ou proposta de um ou mais produtos',
    passos:
      '1. Pergunte quais produtos e quantas unidades.\n2. Pergunte para quando precisa e o bairro da entrega.\n3. Monte o orçamento e passe para a equipe.',
    quandoTermina: 'quando a equipe receber o orçamento montado',
    aoTerminar: 'transbordar',
    ferramentas: sombra('montar_orcamento', 'mover_etapa', 'transferir_para_equipe'),
    grafo: ({ quandoUsar, quandoTermina, aoTerminar }) =>
      fluxo({
        nos: [
          no('inicio', 'trigger', 0, 1, { quandoUsar }),
          no(
            'produtos',
            'question',
            1,
            1,
            pergunta('Quais produtos você precisa, e quantas unidades de cada um?'),
          ),
          no(
            'prazo',
            'question',
            2,
            1,
            pergunta('Para quando você precisa?', botoes('Esta semana', 'Este mês', 'Sem pressa')),
          ),
          no('porte', 'condition', 3, 1, {
            texto: 'Qual é o tamanho do pedido?',
            ramos: [
              { id: 'grande', quando: 'mais de 20 unidades ou mais de um endereço de entrega' },
            ],
          }),
          no('especialista', 'human_handoff', 4, 0, {
            instrucao: 'Avise que um consultor vai cuidar do pedido e passe o resumo.',
            filaId: null,
          }),
          no(
            'montar',
            'crm_action',
            4,
            2,
            acao('montar_orcamento', 'Monte o orçamento com os itens e as quantidades informadas.'),
          ),
          no(
            'etapa',
            'crm_action',
            5,
            2,
            acao('mover_etapa', 'Leve o negócio para a etapa Qualificação.'),
          ),
          no('equipe', 'human_handoff', 6, 2, {
            instrucao: 'Passe para o responsável conferir e enviar o orçamento.',
            filaId: null,
          }),
        ],
        arestas: ligar(
          'inicio>produtos',
          'produtos>prazo',
          'prazo:op1>porte',
          'prazo:op2>porte',
          'prazo:op3>porte',
          'prazo>porte',
          'porte:grande>especialista',
          'porte:senao>montar',
          'montar>etapa',
          'etapa>equipe',
        ),
        quandoTermina,
        aoTerminar,
      }),
  },
  {
    chave: 'entrega',
    titulo: 'Status da entrega',
    quandoUsar: 'o cliente perguntar onde está o pedido ou quando a entrega chega',
    passos:
      '1. Peça o nome da empresa ou o número do pedido.\n2. Consulte o status do pedido.\n3. Informe a situação. Se estiver atrasado, passe para a equipe.',
    quandoTermina: 'quando o cliente souber a situação do pedido',
    aoTerminar: 'voltar_ao_fluxo',
    ferramentas: sombra('consultar_status_do_pedido', 'criar_tarefa'),
    grafo: ({ quandoUsar, quandoTermina, aoTerminar }) =>
      fluxo({
        nos: [
          no('inicio', 'trigger', 0, 1, { quandoUsar }),
          no(
            'pedido',
            'question',
            1,
            1,
            pergunta('Qual é o número do pedido, ou o nome da empresa na nota?'),
          ),
          no(
            'consulta',
            'crm_action',
            2,
            1,
            acao('consultar_status_do_pedido', 'Busque a situação do pedido do cliente.'),
          ),
          no('situacao', 'condition', 3, 1, {
            texto: 'A entrega está no prazo?',
            ramos: [{ id: 'atrasada', quando: 'a data combinada já passou' }],
          }),
          no(
            'tarefa',
            'crm_action',
            4,
            0,
            acao(
              'criar_tarefa',
              'Crie uma tarefa para a equipe confirmar a nova data com a transportadora.',
            ),
          ),
          no('equipe', 'human_handoff', 5, 0, {
            instrucao: 'Peça desculpas pelo atraso e passe para a equipe.',
            filaId: null,
          }),
          no('informar', 'ai_handoff_block', 4, 2, {
            objetivo: 'Informe a data e a janela de entrega, e pergunte se há alguém para receber.',
            ferramentas: [],
          }),
        ],
        arestas: ligar(
          'inicio>pedido',
          'pedido>consulta',
          'consulta>situacao',
          'situacao:atrasada>tarefa',
          'situacao:senao>informar',
          'tarefa>equipe',
        ),
        quandoTermina,
        aoTerminar,
      }),
  },
  {
    chave: 'visita',
    titulo: 'Agendar visita técnica',
    quandoUsar: 'o cliente quiser medir o espaço, fazer projeto de layout ou receber um consultor',
    passos:
      '1. Pergunte o endereço e o tamanho do espaço.\n2. Pergunte o melhor período.\n3. Consulte os horários livres e agende a visita.',
    quandoTermina: 'quando a visita estiver marcada',
    aoTerminar: 'voltar_ao_fluxo',
    ferramentas: sombra('consultar_disponibilidade', 'agendar_horario'),
    grafo: ({ quandoUsar, quandoTermina, aoTerminar }) =>
      fluxo({
        nos: [
          no('inicio', 'trigger', 0, 1, { quandoUsar }),
          no(
            'espaco',
            'question',
            1,
            1,
            pergunta('Qual é o endereço, e o tamanho aproximado do espaço?'),
          ),
          no(
            'periodo',
            'question',
            2,
            1,
            pergunta('Qual período fica melhor para você?', botoes('Manhã', 'Tarde')),
          ),
          no(
            'horarios',
            'schedule_action',
            3,
            1,
            acao(
              'consultar_disponibilidade',
              'Ofereça até três horários livres no período escolhido.',
            ),
          ),
          no(
            'agendar',
            'schedule_action',
            4,
            1,
            acao('agendar_horario', 'Agende a visita no horário que o cliente escolher.'),
          ),
          no('confirmar', 'ai_handoff_block', 5, 1, {
            objetivo: 'Confirme o dia, a hora e o endereço, e diga quem vai na visita.',
            ferramentas: [],
          }),
        ],
        arestas: ligar(
          'inicio>espaco',
          'espaco>periodo',
          'periodo:op1>horarios',
          'periodo:op2>horarios',
          'periodo>horarios',
          'horarios>agendar',
          'agendar>confirmar',
        ),
        quandoTermina,
        aoTerminar,
      }),
  },
];

/** Cria, desenha, publica e liga as rotinas. Devolve `chave → { id, titulo, versao }`. */
export async function criarRotinas(dono) {
  const base = '/atendimento/configuracao/rotinas';
  const criadas = {};

  for (const { chave, grafo, ...conteudo } of ROTINAS) {
    const { id, versao } = await dono.post(base, conteudo);
    const { revisao } = await dono.put(`${base}/${id}/rascunho`, {
      grafo: grafo(conteudo),
      revisao: 0,
      versaoLida: versao,
    });

    await dono.post(`${base}/${id}/publicar`, { revisao, confirmarAvisos: true });
    await dono.put(`${base}/${id}/ativa`, { ativa: true });
    criadas[chave] = { id, titulo: conteudo.titulo, versao: versao + 1 };
  }

  return criadas;
}
