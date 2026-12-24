/** @file Tomada do Reel 24: a ficha da Renata, com os combinados anotados. */
import { as, util } from '../../demo/datas.js';
import { abrirTomada } from '../../motor/tomada.js';
import {
  anotar,
  api,
  APP,
  caixaDoTexto,
  JANELA,
  leadDe,
  limparAtividades,
  sessaoDe,
} from './empresa-e4.js';

const cliente = await api('bianca');
const { id } = await leadDe(cliente, 'Renata Queiroz');

await limparAtividades(cliente, id);

await anotar(cliente, id, {
  tipo: 'tarefa',
  titulo: 'Enviar a proposta por e-mail',
  notas: 'A Renata prefere e-mail. WhatsApp, só para urgência.',
  agendadaPara: as(util(5), '10:00').toISOString(),
});

await anotar(cliente, id, {
  tipo: 'ligacao',
  titulo: 'Fechar o pedido com desconto',
  notas: 'Desconto combinado: 5% à vista.',
  agendadaPara: as(util(4), '14:00').toISOString(),
});

const t = await abrirTomada({
  nome: 'e4-memoria',
  url: `${APP}/crm/leads/${id}`,
  aparelho: 'estreito',
  tamanho: JANELA,
  sessao: await sessaoDe('bianca'),
});
const aba = t.page.getByRole('tab', { name: 'Atividades' });

await aba.click();

const nota = t.page.getByRole('listitem').filter({ hasText: 'Desconto combinado' });

await nota.waitFor();
await t.gravar();
await t.marca('historico', { x: 0, y: 0, width: 480, height: 520 });
await t.marca('desconto', await caixaDoTexto(t.page.getByText(/^Desconto combinado/)));
await t.marca('perto', { x: 48, y: (await nota.boundingBox()).y - 34, width: 322, height: 200 });
await t.esperar(0.3);
await t.fim();
