/**
 * @file Tomada do Reel 21: o CNPJ traz os dados da empresa. Empresa e CNPJ fictícios: a consulta
 * é respondida pelo cache da demonstração, que não tem rede.
 */
import { executar, sql } from '../../demo/banco.js';
import { abrirTomada } from '../../motor/tomada.js';
import { APP, encostar, JANELA, sessaoDe } from '../24-pov-memoria-da-empresa/empresa-e4.js';

const CNPJ = '99345678000173';
const DADOS = {
  razaoSocial: 'Vila Clara Embalagens Ltda',
  nomeFantasia: 'Vila Clara Embalagens',
  situacao: 'ATIVA',
  cnae: 'Comércio atacadista de embalagens',
  logradouro: 'Rua das Oficinas',
  numero: '120',
  bairro: 'Centro',
  municipio: 'Itu',
  uf: 'SP',
  cep: '13300000',
};

// O cache é comum às oito empresas: só a linha deste CNPJ fictício é tocada.
executar([
  sql`INSERT INTO modulo_crm.crm_cnpj_cache (cnpj, status, dados, provedor)
    VALUES (${CNPJ}, 'ok', ${DADOS}, 'brasilapi')
    ON CONFLICT (cnpj) DO UPDATE SET dados = EXCLUDED.dados, consultado_em = now()`,
]);

const t = await abrirTomada({
  nome: 'e4-cnpj',
  url: `${APP}/crm/leads/novo`,
  aparelho: 'estreito',
  tamanho: { ...JANELA, height: 667 },
  sessao: await sessaoDe('marcos'),
});
const { page } = t;
const campo = page.getByLabel(/^CNPJ/);
const buscar = page.getByRole('button', { name: 'Buscar dados na Receita' });
const aplicar = page.getByRole('button', { name: 'Aplicar ao formulário' });

await campo.waitFor();
await campo.fill('99.345.678/0001-73');
await buscar.waitFor();

const rolavel = await encostar(page, page.getByLabel(/^Empresa/), 130);

await t.gravar();
await t.marca('campo');
await t.marca('inicio');
await t.clicar(buscar, { segundos: 0.6 });
await t.ate(aplicar);
await t.marca('sugestoes', page.getByRole('list', { name: 'Sugestões para o formulário' }));
await t.esperar(1);

const { y } = await aplicar.boundingBox();

await t.rolar(y - 480, 1.1, rolavel);
await t.marca('aplicar', aplicar);
await t.clicar(aplicar, { segundos: 0.5 });
await t.esperar(0.4);

const empresa = await page.getByLabel(/^Empresa/).boundingBox();

await t.marca('aplicado');
await t.rolar(empresa.y - 130, 0.8, rolavel);
await t.esperar(1.6);
await t.marca('empresa', page.getByLabel(/^Empresa/));
await t.marca('cidade', page.getByLabel(/^Cidade/));
await t.marca('uf', page.getByLabel(/^UF/));
await t.marca('fim');
await t.fim();
