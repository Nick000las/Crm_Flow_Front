/** @file Textos do prazo de primeira resposta e do reencaminhamento (S3-C04, S3-C05). */
export const TEXTOS_SLA = Object.freeze({
  titulo: 'Prazo de primeira resposta',
  descricao:
    'Alerta quando o cliente espera a primeira resposta de uma pessoa. O prazo só corre no horário de atendimento. Deixe em branco para desligar.',
  prazoRotulo: 'Prazo em minutos de atendimento',
  prazoPlaceholder: 'Desligado',
  reencaminharRotulo: 'Reencaminhar quando ninguém responder no prazo',
  reencaminharAjuda:
    'A conversa volta para a fila e vai para outra pessoa disponível. Sem ninguém, fica na fila sem dono.',
  precisaDeRoteamento: 'Para reencaminhar, ligue o roteamento automático acima.',
  maximoRotulo: 'Máximo de reencaminhamentos por espera',
  invalido: 'Use um prazo de 5 a 10080 minutos e um máximo de 1 a 5.',
  salvar: 'Salvar prazo',
  salvando: 'Salvando…',
  erroCarregar: 'Não foi possível carregar o prazo de resposta',
  erroSalvar: 'Não foi possível salvar o prazo',
  selo: { perto: 'Perto do prazo', estourado: 'Prazo estourado' },
});
