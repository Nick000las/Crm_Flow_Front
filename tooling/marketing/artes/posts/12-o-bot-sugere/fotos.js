/** @file Foto da ação que o bot sugeriu, à espera da equipe. Só olha: não aprova nem rejeita. */
import { readFileSync } from 'node:fs';
import path from 'node:path';

import { APP, entrar } from '../../../demo/entrar.js';
import { CACHE } from '../../../motor/ambiente.js';
import { abrirTomada } from '../../../motor/tomada.js';

const { atendimento, conversas = atendimento.conversas } = JSON.parse(
  readFileSync(path.join(CACHE, '../demo/sessoes/e6.json'), 'utf8'),
);

const t = await abrirTomada({
  nome: 'e7-post-12',
  url: APP + conversas.gustavo.rota,
  aparelho: 'computador',
  tamanho: { width: 1100, height: 900, dpr: 6 },
  sessao: await entrar('e6', 'camila'),
});

const titulo = t.page.getByText('O bot sugeriu uma ação').first();

await titulo.waitFor();
await t.esperar(1.5);
await t.foto('e7-post-12-acao', titulo.locator('xpath=ancestor::*[.//button][1]'));
await t.fim();
