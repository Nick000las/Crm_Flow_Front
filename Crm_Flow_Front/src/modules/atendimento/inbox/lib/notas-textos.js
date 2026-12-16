/**
 * @file Textos das notas internas e da menção a colega (S2-G03, INB-06 e INB-07).
 */
export const TEXTOS_NOTAS = Object.freeze({
  // Botão e diálogo
  botao: 'Nota interna',
  botaoAria: 'Escrever uma nota interna',
  titulo: 'Nota interna',
  descricao:
    'Só a equipe vê esta nota. Ela não é enviada ao cliente. Digite @ para avisar um colega.',
  campo: 'Nota',
  placeholder: 'Escreva para a equipe… use @ para mencionar um colega',
  ajudaMencao: 'O colega mencionado recebe um aviso no sino e abre esta conversa.',
  semColegas: 'Não há colegas que vejam esta conversa para mencionar.',
  carregandoColegas: 'Carregando colegas…',
  erroColegas: 'Não foi possível carregar os colegas.',
  listaDeColegas: 'Colegas para mencionar',
  nenhumColega: 'Nenhum colega com esse nome.',
  mencionando: (nomes) =>
    nomes.length === 1 ? `Avisa: ${nomes[0]}` : `Avisa: ${nomes.join(', ')}`,
  cancelar: 'Cancelar',
  salvar: 'Salvar nota',
  salvando: 'Salvando…',
  salvaAviso: 'Nota salva. Só a equipe vê.',
  erroSalvar: 'Não foi possível salvar a nota.',
  contador: (usados, maximo) => `${usados}/${maximo}`,

  // Na linha do tempo
  rotulo: 'Nota interna',
  soEquipe: 'só a equipe vê',
  autorDesconhecido: 'Um colega',
  notaDe: (autor) => `Nota interna de ${autor}`,
  notasAria: 'Notas internas da conversa',
});
