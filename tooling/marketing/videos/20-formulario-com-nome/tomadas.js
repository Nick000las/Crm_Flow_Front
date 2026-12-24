/**
 * @file Tomadas do Reel 20: a Vanessa responde pelo link pessoal e a resposta aparece na ficha
 * dela. O envio é de verdade, então a segunda tomada mostra o que a primeira preencheu.
 */
import { abrirTomada } from '../../motor/tomada.js';
import { api, APP, JANELA, leadDe, sessaoDe } from '../24-pov-memoria-da-empresa/empresa-e4.js';

const NOME = 'Dados para entrega';
const ROTA = '/crm/configuracoes/formularios';
const dono = await api('marcos');
const camila = await api('camila');
const { id: leadId } = await leadDe(camila, 'Vanessa Teles');
const lista = await dono.get(ROTA);
let formulario = (lista.formularios ?? lista).find((item) => item.nome === NOME);

if (!formulario) {
  formulario = await dono.post(ROTA, { nome: NOME, validadeDias: 7 });

  await dono.put(`${ROTA}/${formulario.id}`, {
    rascunho: {
      secoes: [
        {
          titulo: null,
          itens: [
            { pergunta: { rotulo: 'Quem recebe a entrega?', tipo: 'texto' }, obrigatorio: true },
            {
              pergunta: {
                rotulo: 'Melhor horário',
                tipo: 'selecao',
                opcoes: ['Manhã, das 8h às 12h', 'Tarde, das 13h às 17h'],
              },
              obrigatorio: true,
            },
          ],
        },
      ],
      termo: 'Uso estes dados só para combinar a entrega do pedido.',
      alertas: [],
    },
  });

  await dono.post(`${ROTA}/${formulario.id}/publicar`);
}

const { url } = await camila.post(`/crm/leads/${leadId}/formularios/${formulario.id}/link`);
const link = `${APP}${new URL(url).pathname}`;

{
  const t = await abrirTomada({
    nome: 'e4-responde',
    url: link,
    aparelho: 'celular',
    tamanho: { dpr: 3 },
  });
  const { page } = t;

  await page.getByText('Quem recebe a entrega?').waitFor();
  await t.gravar();
  await t.marca('tudo');
  await t.marca('inicio');
  await t.clicar(page.getByLabel(/Quem recebe a entrega/), { segundos: 0.4 });
  await t.digitar('Joana, na padaria', 14);
  await t.clicar(page.getByLabel(/Melhor horário/), { segundos: 0.5 });
  await t.ate(page.getByRole('option', { name: /Manhã/ }));
  await t.clicar(page.getByRole('option', { name: /Manhã/ }), { segundos: 0.4 });
  await t.esperar(0.3);

  const enviar = page.getByRole('button', { name: 'Enviar respostas' });

  await t.rolar(600, 0.9);
  await t.clicar(page.getByLabel('Li e aceito o termo'), { segundos: 0.4 });
  await t.clicar(enviar, { segundos: 0.5 });
  await t.ate(page.getByText('Respostas enviadas'));
  await t.esperar(1);
  await t.marca('enviado');
  await t.fim();
}

{
  const t = await abrirTomada({
    nome: 'e4-recebe',
    url: `${APP}/crm/leads/${leadId}`,
    aparelho: 'estreito',
    tamanho: JANELA,
    sessao: await sessaoDe('camila'),
  });
  const { page } = t;

  await page.getByRole('tab', { name: 'Formulários' }).click();

  const resposta = page.getByRole('button', { name: new RegExp(NOME) }).first();

  await resposta.waitFor();
  await t.gravar();
  await t.marca('inicio');
  await t.esperar(1);
  await t.clicar(resposta, { segundos: 0.8 });
  await t.ate(page.getByText('Joana, na padaria'));
  await t.esperar(1.5);
  await t.marca('fim');
  await t.fim();
}
