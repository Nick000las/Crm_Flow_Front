/**
 * @file Tomadas do Reel 23: o combinado que o Rafael anotou na ficha e os clientes dele passando
 * para a Bianca. A troca é desfeita antes de cada gravação.
 */
import { as, util } from '../../demo/datas.js';
import { abrirTomada } from '../../motor/tomada.js';
import {
  anotar,
  api,
  APP,
  encostar,
  JANELA,
  leadDe,
  leads,
  limparAtividades,
  sessaoDe,
  usuarios,
} from '../24-pov-memoria-da-empresa/empresa-e4.js';

const dono = await api('marcos');
const rafael = await api('rafael');
const antes = await leads(dono);
const deRafael = antes.filter((lead) => lead.usuario_responsavel_id === usuarios.rafael);
const { id } = await leadDe(dono, 'Fábio Nogueira');

await limparAtividades(dono, id);

await anotar(rafael, id, {
  tipo: 'ligacao',
  titulo: 'Preço das ferramentas de corte',
  notas: 'Desconto combinado: 8% se fechar o ano inteiro.',
  concluida: true,
  quando: as(util(-9, -1), '15:40'),
});

{
  const t = await abrirTomada({
    nome: 'e4-conversa',
    url: `${APP}/crm/leads/${id}`,
    aparelho: 'estreito',
    tamanho: JANELA,
    sessao: await sessaoDe('marcos'),
  });

  await t.page.getByRole('tab', { name: 'Atividades' }).click();

  const nota = t.page.getByRole('listitem').filter({ hasText: 'Desconto combinado' });

  await nota.waitFor();
  await t.gravar();
  await t.marca('cabecalho', { x: 0, y: 0, width: 480, height: 461 });
  await t.marca('combinado', nota);
  await t.marca('perto', { x: 46, y: (await nota.boundingBox()).y - 74, width: 340, height: 240 });
  await t.esperar(0.3);
  await t.fim();
}

try {
  const t = await abrirTomada({
    nome: 'e4-troca',
    url: `${APP}/crm`,
    aparelho: 'estreito',
    tamanho: { ...JANELA, height: 560 },
    sessao: await sessaoDe('marcos'),
  });
  const { page } = t;
  const todos = page.getByRole('checkbox', { name: 'Selecionar os leads desta página' });
  const opcao = (name) => page.getByRole('option', { name });

  await todos.waitFor();
  await page.getByRole('button', { name: 'Filtros' }).click();
  await page.getByLabel('Responsável', { exact: true }).click();
  await opcao('Rafael Nunes').click();
  await page.getByRole('button', { name: 'Aplicar', exact: true }).click();
  // A troca vale para tudo o que estiver marcado: sem o filtro, pegaria a carteira dos outros.
  await page.getByText(`${deRafael.length} leads`, { exact: true }).first().waitFor();
  await t.assentar();

  await encostar(page, todos, 230);
  await t.gravar();
  await t.marca('inicio');
  await t.esperar(0.3);
  await t.clicar(todos, { segundos: 0.6 });
  await t.esperar(0.5);
  await t.clicar(page.getByRole('button', { name: 'Editar em massa' }), { segundos: 0.6 });
  await t.ate(page.getByLabel('Alterar responsável'));
  await t.esperar(0.3);
  await t.clicar(page.getByLabel('Alterar responsável'), { segundos: 0.5 });
  await t.ate(page.getByLabel('Novo responsável'));
  await t.esperar(0.2);
  await t.clicar(page.getByLabel('Novo responsável'), { segundos: 0.4 });
  await t.ate(opcao('Bianca Prado'));
  await t.clicar(opcao('Bianca Prado'), { segundos: 0.4 });
  await t.esperar(0.5);

  await t.clicar(page.getByRole('button', { name: `Aplicar a ${deRafael.length} leads` }), {
    segundos: 0.5,
  });

  await t.ate(page.getByRole('dialog').getByRole('status'));
  await t.esperar(1.2);
  await t.marca('fim');
  await t.fim();
} finally {
  // Cada cliente volta para quem era: dá para gravar de novo.
  const donoAntes = new Map(antes.map((lead) => [lead.id, lead.usuario_responsavel_id]));

  for (const lead of await leads(dono)) {
    const usuarioResponsavelId = donoAntes.get(lead.id);

    if (usuarioResponsavelId && usuarioResponsavelId !== lead.usuario_responsavel_id) {
      await dono.put(`/crm/leads/${lead.id}`, { usuarioResponsavelId });
    }
  }
}
