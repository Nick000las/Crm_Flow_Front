import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  avisoDaNota,
  avisoDasMarcadas,
  criaOutra,
  descreverNota,
  lerFiltroDeNotas,
  OPCOES_DE_ESTADO,
  rotuloDeEmitir,
} from './notas.js';

const nota = (estado, dados) => ({
  estado,
  falha: null,
  faltando: [],
  cancelamentoPedido: false,
  ...dados,
});
const de = (estado, dados) => descreverNota(nota(estado, dados));

test('cada estado diz o que a tabela do contrato pede', () => {
  assert.equal(de('pendente').rotulo, 'Na fila');
  assert.equal(de('pendente', { faltando: ['documento'] }).rotulo, 'Faltam dados do cliente');
  assert.equal(de('processando').rotulo, 'Esperando a prefeitura');

  const agendada = de('processando', { falha: 'Fora do horário', cancelamentoPedido: true });

  assert.equal(agendada.rotulo, 'Agendada no Asaas');
  assert.equal(agendada.detalhe, 'Fora do horário');
  assert.equal(agendada.aviso, 'Será cancelada assim que sair.');

  assert.equal(de('emitida').detalhe, null);
  assert.match(de('emitida', { falha: 'Prazo vencido' }).detalhe, /negado: Prazo vencido/);
  assert.equal(de('erro', { falha: 'Inscrição inválida' }).detalhe, 'Inscrição inválida');
  assert.equal(de('cancelando').rotulo, 'Cancelamento em andamento');

  const negada = de('cancelamento_negado', { falha: 'Prazo vencido' });

  assert.equal(negada.grave, true);
  assert.match(negada.aviso, /continua valendo\. Fale com o contador/);
  assert.match(de('dispensada').detalhe, /o pagamento voltou/);
  assert.match(de('teste').detalhe, /não vale/);
  assert.equal(de('nova').rotulo, 'nova');
});

test('na cobrança, sem `faltando`, não afirma qual das duas é', () => {
  assert.match(descreverNota({ estado: 'pendente' }).rotulo, /Na fila ou esperando dados/);
});

test('emitir: a que deu erro é repetida; as outras criam uma nova', () => {
  assert.equal(rotuloDeEmitir({ estado: 'erro' }), 'Tentar de novo');
  assert.equal(criaOutra({ estado: 'erro' }), false);
  assert.equal(rotuloDeEmitir({ estado: 'cancelada' }), 'Emitir de novo');
  assert.equal(criaOutra({ estado: 'teste' }), true);
});

test('avisos depois da ação', () => {
  assert.match(avisoDaNota(nota('processando')), /^Esperando a prefeitura\. Pode demorar/);
  assert.match(avisoDaNota(nota('cancelando')), /atualize a lista/);
  assert.equal(avisoDaNota(nota('emitida')), 'Emitida.');

  assert.equal(
    avisoDaNota(nota('erro', { falha: 'CNPJ inválido' })),
    'Não emitida. CNPJ inválido.',
  );

  assert.match(avisoDasMarcadas(0), /^Nenhuma/);
  assert.match(avisoDasMarcadas(1), /^1 nota será/);
  assert.match(avisoDasMarcadas(7), /^7 notas serão/);
});

test('filtro: estado desconhecido cai fora, e há opção para os nove', () => {
  const ler = (query) => lerFiltroDeNotas(new URLSearchParams(query));

  assert.deepEqual(ler('estado=erro&clienteId=c1&pagina=2'), {
    estado: 'erro',
    clienteId: 'c1',
    pagina: 2,
    tamanho: 25,
  });

  assert.equal(ler('estado=constructor').estado, '');
  assert.equal(OPCOES_DE_ESTADO.length, 9);
});
