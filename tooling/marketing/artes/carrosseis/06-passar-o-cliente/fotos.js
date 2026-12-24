/** @file Foto do carrossel: o que o Rafael deixou anotado na ficha antes de passar o cliente. */
import { clienteDaApi } from '../../../demo/api.js';
import { as, util } from '../../../demo/datas.js';
import { SENHA } from '../../../demo/equipe.js';
import { abrir } from '../demonstracao.js';

const rafael = await clienteDaApi('http://127.0.0.1:3490').entrar(
  'rafael.nunes.e8@exemplo.com.br',
  SENHA,
);
const { itens } = await rafael.post('/crm/leads/search', {
  paginacao: { pagina: 1, tamanho: 100 },
});
const { id } = itens.find(({ nome }) => nome === 'Fábio Nogueira');
const rota = `/crm/leads/${id}/atividades`;

for (const atividade of await rafael.get(rota)) {
  if (atividade.origem !== 'agenda') {
    await rafael.delete(`${rota}/${atividade.id}`);
  }
}

for (const [titulo, notas, dias] of [
  ['Levar a amostra das pastilhas', 'Prometi para terça, sem custo.', 5],
  ['Ligar para saber do teste', 'O Fábio compra. Quem aprova é o Sérgio, da usinagem.', 7],
]) {
  await rafael.post(rota, {
    tipo: 'ligacao',
    titulo,
    notas,
    agendadaPara: as(util(dias), '10:00'),
  });
}

const t = await abrir('e8-06', `/crm/leads/${id}`, { height: 1300 });

await t.page.getByRole('tab', { name: 'Atividades' }).click();
await t.assentar(1000);
await t.foto('e8-historico');
await t.fim();
