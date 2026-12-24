/** @file Foto do carrossel: Previsão de vendas do funil Vendas. */
import { abrir } from '../demonstracao.js';

const t = await abrir('e8-04', '/crm/forecast', { height: 1300 });

await t.foto('e8-previsao');
await t.fim();
