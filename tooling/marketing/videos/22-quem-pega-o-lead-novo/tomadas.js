/**
 * @file Tomadas do Reel 22: a distribuição é ligada e o próximo lead já nasce com responsável. A
 * empresa volta a ficar com a distribuição desligada antes de gravar.
 */
import { abrirTomada } from '../../motor/tomada.js';
import {
  api,
  APP,
  encostar,
  JANELA,
  leads,
  sessaoDe,
  usuarios,
} from '../24-pov-memoria-da-empresa/empresa-e4.js';

const ROTA = '/crm/configuracoes/distribuicao';
const NOVO = 'Paula Siqueira';
const dono = await api('marcos');

for (const lead of await leads(dono)) {
  if (lead.nome === NOVO) {
    await dono.delete(`/crm/leads/${lead.id}`);
  }
}

await dono.put(ROTA, { ativo: false, fallback: 'rodizio_geral', regras: [] });

const { grupos } = await dono.get(ROTA);

for (const grupo of grupos) {
  await dono.delete(`${ROTA}/grupos/${grupo.id}`);
}

const membros = [usuarios.camila, usuarios.rafael, usuarios.bianca];
const { id: grupoId } = await dono.post(`${ROTA}/grupos`, { nome: 'Vendas', membros });
const campos = await dono.get('/crm/leads/fields');
const origem = (campos.campos ?? campos).find((campo) => campo.chave === 'fonteLead');

await dono.put(ROTA, {
  ativo: false,
  fallback: 'rodizio_geral',
  regras: [
    {
      nome: 'Leads do site',
      ativo: true,
      condicoes: [{ campoId: origem.id, operador: 'igual', valor: 'organico' }],
      destino: { tipo: 'grupo', id: grupoId },
    },
  ],
});

{
  const t = await abrirTomada({
    nome: 'e4-regra',
    url: `${APP}/crm/configuracoes/distribuicao`,
    aparelho: 'estreito',
    tamanho: { ...JANELA, height: 520 },
    sessao: await sessaoDe('marcos'),
  });
  const { page } = t;
  const chave = page.getByLabel('Distribuir leads novos automaticamente');

  await page.getByText('Leads do site').first().waitFor();
  await encostar(page, chave, 112);
  await t.gravar();
  await t.marca('inicio');
  await t.marca('regra', { x: 0, y: 93, width: 480, height: 413 });
  await t.esperar(0.5);
  await t.clicar(chave, { segundos: 0.8 });
  await t.esperar(1.4);
  await t.marca('ligada');
  await t.fim();
}

{
  const t = await abrirTomada({
    nome: 'e4-novo-lead',
    url: `${APP}/crm/leads/novo`,
    aparelho: 'estreito',
    tamanho: { ...JANELA, height: 660 },
    sessao: await sessaoDe('marcos'),
  });
  const { page } = t;
  const nome = page.getByLabel(/^Nome/).first();

  await nome.waitFor();
  // A origem casa com a regra; o responsável fica para o Matiz escolher.
  await nome.fill(NOVO);
  await page.getByLabel(/^E-mail/).fill('paula.siqueira@exemplo.com.br');
  await page.getByLabel(/^Origem do lead/).click();
  await page.getByRole('option', { name: 'Orgânico' }).click();
  await encostar(page, nome, 125);
  await t.gravar();
  await t.marca('inicio');
  await t.marca('comeco', { x: 0, y: 0, width: 480, height: 413 });
  await t.marca('criar', { x: 0, y: 247, width: 480, height: 413 });
  await t.esperar(0.4);
  await t.clicar(page.getByRole('button', { name: 'Criar lead' }), { segundos: 0.5 });

  const novo = page.getByText(NOVO, { exact: true });

  await t.ate(page.getByRole('checkbox', { name: `Selecionar ${NOVO}` }), 8);
  await t.marca('lista', { x: 0, y: 165, width: 480, height: 413 });
  await t.esperar(0.5);
  await t.clicar(novo, { segundos: 0.6 });
  await t.ate(page.getByText(/Atribuído pela regra/), 8);
  await t.marca('nasceu');
  await t.esperar(1.8);
  await t.marca('ficha', { x: 0, y: 0, width: 480, height: 413 });
  await t.marca('fim');
  await t.fim();
}
