/** @file Foto do Início no celular, com negócios atrasados e leads esfriando. */
import { APP, entrar } from '../../../demo/entrar.js';
import { abrirTomada } from '../../../motor/tomada.js';

const t = await abrirTomada({
  nome: 'e7-post-03',
  url: `${APP}/dashboard`,
  tamanho: { width: 390, height: 1500, dpr: 3, toque: true },
  sessao: await entrar('e7', 'rafael'),
});

await t.page.getByText('Leandro Vidal').first().waitFor();
await t.esperar(1.5);
await t.foto('e7-post-03-inicio');
await t.fim();
