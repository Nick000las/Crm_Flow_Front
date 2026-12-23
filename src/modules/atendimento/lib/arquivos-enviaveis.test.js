import assert from 'node:assert/strict';
import { test } from 'node:test';

import { ApiError } from '../../../services/api-error.js';
import {
  botNaoEnxergaTodos,
  corpoDaEdicao,
  extensaoDoNome,
  filtrarArquivos,
  limitesEmTexto,
  mensagemDoErroDoEnvio,
  nomeSugerido,
  primeiroArquivo,
  tagsDoTexto,
  usoDaBiblioteca,
  validarArquivoEscolhido,
  validarFormulario,
  valoresIniciais,
} from './arquivos-enviaveis.js';

const MB = 1024 * 1024;

test('extensão e nome sugerido ignoram o caminho', () => {
  assert.equal(extensaoDoNome('C:\\docs\\Cardápio.Final.PDF'), 'pdf');
  assert.equal(extensaoDoNome('semextensao'), '');
  assert.equal(nomeSugerido('/x/Cardápio  Final.pdf'), 'Cardápio Final');
});

test('validarArquivoEscolhido recusa executável, tipo estranho, vazio e acima do teto do tipo', () => {
  assert.match(validarArquivoEscolhido({ name: 'a.exe', size: 10 }).motivo, /executáveis/);
  assert.match(validarArquivoEscolhido({ name: 'a.docx', size: 10 }).motivo, /PDF/);
  assert.match(validarArquivoEscolhido({ name: 'a.pdf', size: 0 }).motivo, /vazio/);
  assert.match(validarArquivoEscolhido({ name: 'a.png', size: 6 * MB }).motivo, /5 MB/);

  assert.deepEqual(validarArquivoEscolhido({ name: 'a.PDF', size: 9 * MB }), {
    ok: true,
    tipo: 'documento',
  });

  assert.equal(validarArquivoEscolhido({ name: 'v.ogg', size: MB }).tipo, 'audio');
});

test('os limites do back, quando chegam, valem no lugar do padrão', () => {
  const limites = { tamanhoPorTipoBytes: { imagem: MB } };

  assert.equal(validarArquivoEscolhido({ name: 'a.jpg', size: 2 * MB }, limites).ok, false);
  assert.equal(limitesEmTexto(limites).imagem, '1 MB');
  assert.equal(limitesEmTexto(limites).documento, '10 MB');
});

test('tagsDoTexto normaliza, tira repetidas e vazias', () => {
  assert.deepEqual(tagsDoTexto(' Preço, preço ,,Cardápio '), ['preço', 'cardápio']);
  assert.deepEqual(tagsDoTexto(''), []);
});

test('validarFormulario exige nome e "quando enviar" e respeita os limites', () => {
  const base = { nome: 'Cardápio', quandoEnviar: 'Quando pedirem preços', tags: '' };

  assert.deepEqual(validarFormulario(base), {});
  assert.ok(validarFormulario({ ...base, nome: ' ' }).nome);
  assert.ok(validarFormulario({ ...base, quandoEnviar: '' }).quandoEnviar);
  assert.match(validarFormulario({ ...base, quandoEnviar: 'x'.repeat(301) }).quandoEnviar, /300/);
  assert.ok(validarFormulario({ ...base, tags: 'a,b,c,d,e,f,g,h,i,j,k' }).tags);
});

test('valoresIniciais e corpoDaEdicao', () => {
  assert.deepEqual(valoresIniciais({ arquivo: { name: 'tabela de preços.pdf' } }), {
    nome: 'tabela de preços',
    quandoEnviar: '',
    tags: '',
  });

  assert.deepEqual(valoresIniciais({ item: { nome: 'N', quandoEnviar: 'Q', tags: ['a', 'b'] } }), {
    nome: 'N',
    quandoEnviar: 'Q',
    tags: 'a, b',
  });

  assert.deepEqual(corpoDaEdicao({ nome: ' N ', quandoEnviar: ' Q ', tags: 'A, a' }), {
    nome: 'N',
    quandoEnviar: 'Q',
    tags: ['a'],
  });
});

test('usoDaBiblioteca calcula porcentagem, teto e texto', () => {
  const uso = usoDaBiblioteca({ arquivos: 50, espacoBytes: 100 * MB });

  assert.equal(uso.percentual, 50);
  assert.equal(uso.noLimiteDeArquivos, true);
  assert.equal(uso.noLimiteDeEspaco, false);
  assert.equal(uso.texto, '50 de 50 arquivos · 100 MB de 200 MB');
  assert.equal(usoDaBiblioteca({ arquivos: 1, espacoBytes: 999 * MB }).percentual, 100);
  assert.equal(usoDaBiblioteca(undefined).arquivos, 0);
});

test('filtrarArquivos e o aviso de quantos o bot enxerga', () => {
  const itens = [{ estado: 'ativo' }, { estado: 'arquivado' }];

  assert.equal(filtrarArquivos(itens, 'todos').length, 2);
  assert.deepEqual(filtrarArquivos(itens, 'ativos'), [{ estado: 'ativo' }]);
  assert.deepEqual(filtrarArquivos(itens, 'arquivados'), [{ estado: 'arquivado' }]);
  assert.equal(botNaoEnxergaTodos(20), false);
  assert.equal(botNaoEnxergaTodos(21), true);
});

test('mensagemDoErroDoEnvio traduz o motivo do back e cai na mensagem', () => {
  const erro = (motivo, message = 'texto do back') =>
    new ApiError(message, { status: 400, details: { motivo } });

  assert.match(mensagemDoErroDoEnvio(erro('executavel_recusado')), /executáveis/);
  assert.match(mensagemDoErroDoEnvio(erro('duplicado')), /já está/);
  assert.equal(mensagemDoErroDoEnvio(erro('outro')), 'texto do back');
  assert.match(mensagemDoErroDoEnvio(new Error('x')), /Não foi possível/);
  assert.equal(mensagemDoErroDoEnvio(null), null);
});

test('primeiroArquivo pega o primeiro e avisa de vários', () => {
  assert.deepEqual(primeiroArquivo([]), { arquivo: null, varios: false });
  assert.deepEqual(primeiroArquivo(['a', 'b']), { arquivo: 'a', varios: true });
});
