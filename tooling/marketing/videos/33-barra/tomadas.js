/**
 * @file Filma as quatro teclas: barra, p, r e Enter. A resposta pronta entra no campo e é enviada.
 * Antes, faça chegar a pergunta: `node demo/mensagem-recebida.js --equipe e6 --de fernanda "…"`.
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';

import { APP, entrar } from '../../demo/entrar.js';
import { abrirTomada } from '../../motor/tomada.js';

const { conversas } = JSON.parse(
  readFileSync(path.join(process.env.MKT_CACHE, '../demo/sessoes/e6.json'), 'utf8'),
);
const t = await abrirTomada({
  nome: 'e6-33-barra',
  url: `${APP}${conversas.fernanda.rota}`,
  aparelho: 'computador',
  tamanho: { width: 460, height: 900, dpr: 3 },
  sessao: await entrar('e6', 'camila'),
});
const { page } = t;
const campo = page.locator('textarea[data-campo-de-resposta]');

await campo.waitFor();
// A resposta sobre pagamento não entra em cena: o vídeo não fala de cobrança.
await page.addStyleTag({ content: '[data-atalho="pix"]{display:none!important}' });
await campo.click();
await t.gravar();
await t.marca('campo', campo);
await t.marca('pergunta', page.getByText('Se eu pedir mais cadeiras').last());
await t.esperar(0.6);

for (const [i, letra] of ['/', 'p', 'r'].entries()) {
  await t.digitar(letra, 30);
  await t.marca(`tecla-${i}`);
  await t.assentar(150);
  await t.esperar(0.9);
  await t.marca(`lista-${i}`, page.locator('[data-sugestoes-de-resposta]'));
}

await t.marca('prazo', page.locator('[data-atalho="prazo"]'));
await t.tecla('Enter');
await t.marca('tecla-3');
await t.esperar(1.6);
await t.marca('cheio', campo);
console.log(await campo.inputValue());

const enviar = page.getByRole('button', { name: 'Enviar', exact: true });

await t.marca('enviar', enviar);
await t.clicar(enviar, { segundos: 0.5 });
await t.marca('clicou');
await t.esperar(2);
await t.marca('mensagem', page.getByText('O prazo é de 5 dias úteis').last());
await t.esperar(0.6);
await t.fim();
