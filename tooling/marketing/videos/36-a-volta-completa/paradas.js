/**
 * @file As seis paradas da volta. `camera`: [instante na tomada (marca ou segundos), duração, caixa],
 * para o close acompanhar a mão. `velocidade` ajusta a tomada ao tempo da fala.
 */
const caixa = (x, y, w, h) => ({ x, y, w, h });
const JANELA = { moldura: 'janela', largura: 960, altura: 860 };

export const PARADAS = [
  {
    id: 'lead',
    tomada: 'e6-36-lead',
    nome: 'Primeiro contato',
    fala: 'A Lívia chegou agora. Nome, e-mail e telefone já viram ficha.',
    ...{ moldura: 'celular', largura: 760, altura: 900 },
    velocidade: 1.35,
    camera: [
      [0, 0.6, caixa(10, 95, 340, 400)],
      ['criou', 0.4, 'tudo'],
      ['lista', 0.6, caixa(10, 330, 400, 240)],
      ['ficha', 0.7, caixa(10, 10, 400, 480)],
    ],
  },
  {
    id: 'funil',
    tomada: 'e6-36-funil',
    nome: 'Funil',
    fala: 'No funil, ela anda pelas etapas da sua empresa.',
    ...JANELA,
    camera: [
      [0, 0.5, caixa(20, 290, 380, 330)],
      [1, 1, caixa(325, 290, 385, 330)],
    ],
  },
  {
    id: 'tarefa',
    tomada: 'e6-36-tarefa',
    nome: 'Próximo passo',
    fala: 'O próximo passo fica marcado. Ninguém precisa guardar de cabeça.',
    ...{ moldura: 'solta', largura: 940, altura: 860 },
    velocidade: 0.95,
    camera: [
      [0, 0.6, caixa(84, 160, 472, 432)],
      ['criou', 0.7, caixa(70, 360, 420, 200)],
    ],
  },
  {
    id: 'orcamento',
    tomada: 'e6-36-orcamento',
    nome: 'Orçamento',
    fala: 'O orçamento nasce aqui dentro, com os itens do seu catálogo.',
    ...JANELA,
    velocidade: 1.15,
    camera: [
      [0, 0.5, caixa(10, 90, 480, 330)],
      [2.1, 0.6, caixa(20, 330, 610, 340)],
      ['criou', 0.8, caixa(80, 440, 560, 260)],
    ],
  },
  {
    id: 'ganhou',
    tomada: 'e6-36-ganhou',
    nome: 'Ganhou',
    fala: 'Ela fechou. O cartão vai para Ganhou.',
    ...JANELA,
    camera: [
      [0, 0.5, caixa(250, 300, 390, 330)],
      [0.95, 1.1, caixa(20, 400, 480, 360)],
      [2.75, 0.7, caixa(150, 40, 440, 380)],
    ],
  },
  {
    id: 'pos',
    tomada: 'e6-36-pos',
    nome: 'Pós-venda',
    fala: 'E o pós-venda já está aberto, com a ficha dela junto.',
    ...JANELA,
    velocidade: 0.8,
    camera: [
      [0, 0.5, caixa(10, 90, 430, 460)],
      ['abriu', 0.8, caixa(75, 10, 565, 500)],
    ],
  },
];
