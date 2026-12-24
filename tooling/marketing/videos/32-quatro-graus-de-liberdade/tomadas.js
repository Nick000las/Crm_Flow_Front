/**
 * @file Filma "O que o bot pode fazer", bloco Agenda: as linhas recebem os quatro níveis. O menu
 * nativo não aparece na captura, então a troca é pelo teclado. No fim, tudo volta ao que era.
 */
import { APP, entrar } from '../../demo/entrar.js';
import { abrirTomada } from '../../motor/tomada.js';

const LINHAS = [
  ['consultar', 'Consultar horários livres', 'Faz sozinho'],
  ['reservar', 'Reservar horário', 'Pede minha aprovação'],
  ['confirmar', 'Confirmar o agendamento', 'Pede minha aprovação'],
  ['remarcar', 'Remarcar agendamento', 'Passa para a equipe'],
  ['cancelar', 'Cancelar agendamento', 'Nunca faz'],
];
/** Sem troca em cena: a repetida já vem pronta e "Nunca faz" é o ponto de partida. */
const PARADAS = new Set(['confirmar', 'cancelar']);

const abrir = async (nome) =>
  abrirTomada({
    nome,
    url: `${APP}/atendimento/configuracoes/autonomia`,
    aparelho: 'computador',
    tamanho: { width: 480, height: 860, dpr: 3 },
    sessao: await entrar('e6'),
  });
const campo = (page, nome) => page.getByLabel(nome, { exact: true });
const valorDe = (page, nome) => campo(page, nome).evaluate((el) => el.selectedOptions[0].text);
const originais = {};
const t = await abrir('e6-32-autonomia');

await campo(t.page, LINHAS[0][1]).waitFor();

for (const [, nome] of LINHAS) {
  originais[nome] = await valorDe(t.page, nome);
}

console.log(originais);

async function escolher(tomada, nome, nivel) {
  if ((await valorDe(tomada.page, nome)) !== nivel) {
    await campo(tomada.page, nome).selectOption({ label: nivel });
    await tomada.assentar(600);
  }
}

try {
  for (const [chave, nome, nivel] of LINHAS) {
    await escolher(t, nome, chave === 'confirmar' ? nivel : 'Nunca faz');
  }

  await t.assentar(4000);

  await campo(t.page, 'Confirmar o agendamento').evaluate((el) =>
    el.scrollIntoView({ block: 'center', behavior: 'instant' }),
  );

  await t.gravar();

  for (const [chave, nome] of LINHAS) {
    await t.marca(chave, campo(t.page, nome));
  }

  await t.esperar(0.3);

  for (const [chave, nome, nivel] of LINHAS.filter(([linha]) => !PARADAS.has(linha))) {
    await t.mover(campo(t.page, nome), 0.4, { x: 150, y: 0 });
    await campo(t.page, nome).evaluate((el) => el.focus({ preventScroll: true }));

    for (let i = 0; i < 4 && (await valorDe(t.page, nome)) !== nivel; i += 1) {
      await t.tecla('ArrowUp');
      await t.esperar(0.2);
    }

    await t.marca(`${chave}-pronto`, campo(t.page, nome));
    await t.esperar(0.25);
  }

  await t.mover(campo(t.page, 'Cancelar agendamento'), 0.4, { x: 150, y: 0 });
  await t.esperar(2);
} finally {
  await t.fim();

  const volta = await abrir('e6-32-volta');

  await campo(volta.page, LINHAS[0][1]).waitFor();

  for (const [, nome] of LINHAS) {
    await escolher(volta, nome, originais[nome]);
    console.log(nome, await valorDe(volta.page, nome));
  }

  await volta.fim();
}
