import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  avisoDeFunilDuplicado,
  rotaDaCopiaNoQuadro,
  searchDaCopia,
  TEXTO_DO_QUE_A_COPIA_LEVA,
} from './duplicar-funil.js';

test('em Configurações, seleciona a cópia, abre o editor e preserva o resto da URL', () => {
  assert.equal(searchDaCopia('pipeline=p1&x=1', 'p9'), '?pipeline=p9&x=1&editar=funil');
  assert.equal(searchDaCopia('', 'p9'), '?pipeline=p9&editar=funil');
});

test('no quadro, vai para o quadro da cópia com o editor aberto', () => {
  assert.equal(rotaDaCopiaNoQuadro('p9'), '/crm/negocios?pipeline=p9&editar=funil');
  assert.equal(rotaDaCopiaNoQuadro('a b'), '/crm/negocios?pipeline=a%20b&editar=funil');
});

test('o aviso e o texto falam só em funil e etapa', () => {
  assert.match(avisoDeFunilDuplicado('Vendas (cópia)'), /Funil "Vendas \(cópia\)" criado/);
  assert.match(TEXTO_DO_QUE_A_COPIA_LEVA, /automação, desligada/);

  assert.doesNotMatch(
    `${avisoDeFunilDuplicado('x')}${TEXTO_DO_QUE_A_COPIA_LEVA}`,
    /pipeline|status/i,
  );
});
