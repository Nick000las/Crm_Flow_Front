/**
 * @file Os serviços de fora que o atendimento usa, fingidos nesta máquina: a Graph API da Meta (HTTPS)
 * e a IA (HTTP, no formato da OpenAI). Uso:
 * `node servicos-falsos.js --meta 3491 --ia 3492 --api http://127.0.0.1:3490 --certificados PASTA`.
 */
import { parseArgs } from 'node:util';

import { subirIaFalsa } from './atendimento-ia-falsa.js';
import { subirMetaFalsa } from './atendimento-meta-falsa.js';

const { values } = parseArgs({
  options: {
    meta: { type: 'string' },
    ia: { type: 'string' },
    api: { type: 'string' },
    certificados: { type: 'string' },
  },
});

subirMetaFalsa({
  porta: Number(values.meta),
  api: values.api,
  certificados: values.certificados,
});

subirIaFalsa({ porta: Number(values.ia) });
console.log(`Meta em ${values.meta} e IA em ${values.ia}, só nesta máquina.`);
