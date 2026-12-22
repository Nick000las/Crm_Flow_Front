/**
 * @file Ficha fiscal de um cliente das assinaturas (M9.1): destaca o que falta para faturar e salva só
 * o que mudou. O nome é o da empresa e não se edita aqui.
 */
import { useRef, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Form } from '@/components/ui/form';
import { mascararCep, mascararTelefone } from '@/modules/crm/lib/formatadores';
import { CampoDeSelect, CampoDeTexto } from '@/modules/financeiro/components/campos';

import { editarCliente } from '../api/assinaturas.api';
import { useGravacao } from '../hooks/use-assinaturas';
import { erroPorCampo } from '../lib/assinaturas';
import {
  CAMPOS_DO_CLIENTE,
  corpoDoCliente,
  mascararDocumento,
  UFS,
  validarCliente,
  valoresDoCliente,
} from '../lib/clientes';
import { focarPrimeiroErro } from '../lib/foco';
import { ErroAoSalvar } from './erro-ao-salvar';

const DADOS = [
  { caminho: 'razaoSocial', rotulo: 'Razão social ou nome completo', maxLength: 200 },
  {
    caminho: 'documento',
    rotulo: 'CPF ou CNPJ',
    mascarar: mascararDocumento,
    ajuda: 'O CNPJ pode ter letras.',
  },
  { caminho: 'emailCobranca', rotulo: 'E-mail de cobrança', type: 'email', maxLength: 254 },
  { caminho: 'telefone', rotulo: 'Telefone', mascarar: mascararTelefone, inputMode: 'tel' },
  { caminho: 'inscricaoMunicipal', rotulo: 'Inscrição municipal', maxLength: 30 },
];
const ENDERECO = [
  { caminho: 'endereco.cep', rotulo: 'CEP', mascarar: mascararCep, inputMode: 'numeric' },
  { caminho: 'endereco.logradouro', rotulo: 'Logradouro', maxLength: 200 },
  { caminho: 'endereco.numero', rotulo: 'Número', maxLength: 20 },
  { caminho: 'endereco.complemento', rotulo: 'Complemento', maxLength: 100 },
  { caminho: 'endereco.bairro', rotulo: 'Bairro', maxLength: 100 },
  { caminho: 'endereco.cidade', rotulo: 'Cidade', maxLength: 100 },
];
const OPCOES_DE_UF = UFS.map((uf) => ({ valor: uf, rotulo: uf }));
const idDoCampo = (caminho) => `cliente-${caminho.replace('.', '-')}`;

/** @param {{ cliente: any, podeEditar: boolean, onSalvo: () => void }} props */
export function FichaFiscal({ cliente, podeEditar, onSalvo }) {
  // Uma releitura não apaga o que está sendo digitado: a base só muda ao salvar.
  const [iniciais, setIniciais] = useState(() => valoresDoCliente(cliente));
  const [valores, setValores] = useState(iniciais);
  const [erros, setErros] = useState({});
  const form = useRef(null);
  const gravar = useGravacao((api, corpo) => editarCliente(api, cliente.id, corpo));
  const erro = erroPorCampo(erros, gravar.error);
  const corpo = corpoDoCliente(iniciais, valores);
  const nadaMudou = Object.keys(corpo).length === 0;

  function mudar(caminho, valor) {
    setValores((atuais) => ({ ...atuais, [caminho]: valor }));
    setErros({});
    gravar.reset();
  }

  function enviar(event) {
    event.preventDefault();

    if (gravar.isPending || nadaMudou) {
      return;
    }

    const encontrados = validarCliente(valores);

    if (Object.keys(encontrados).length > 0) {
      setErros(encontrados);
      focarPrimeiroErro(form);

      return;
    }

    gravar.mutate(corpo, {
      onSuccess: (salvo) => {
        const novos = valoresDoCliente(salvo);

        setIniciais(novos);
        setValores(novos);
        onSalvo();
      },
      onError: () => focarPrimeiroErro(form),
    });
  }

  const propsDoCampo = ({ caminho, rotulo, ajuda }) => ({
    ajuda:
      cliente.faltando.includes(caminho) && !valores[caminho].trim() ? (
        <span className="font-medium text-warning-foreground dark:text-warning">
          Falta para faturar
        </span>
      ) : (
        ajuda
      ),
    disabled: !podeEditar || gravar.isPending,
    erro: erro(caminho),
    id: idDoCampo(caminho),
    rotulo,
    value: valores[caminho],
  });
  const renderCampo = ({ mascarar = (valor) => valor, ...campo }) => {
    const { caminho, ...input } = campo;

    return (
      <CampoDeTexto
        key={caminho}
        {...input}
        {...propsDoCampo(campo)}
        onChange={(valor) => mudar(caminho, mascarar(valor))}
      />
    );
  };

  return (
    <Form
      className="grid gap-8"
      data-tour="assinaturas-ficha"
      noValidate
      onSubmit={enviar}
      ref={form}
    >
      <fieldset className="grid items-start gap-4 sm:grid-cols-2">
        <legend className="mb-3 text-base font-semibold">Dados fiscais</legend>
        {DADOS.map(renderCampo)}
      </fieldset>
      <fieldset className="grid items-start gap-4 sm:grid-cols-2">
        <legend className="mb-3 text-base font-semibold">Endereço</legend>
        {ENDERECO.map(renderCampo)}
        <CampoDeSelect
          {...propsDoCampo({ caminho: 'endereco.uf', rotulo: 'UF' })}
          onChange={(uf) => mudar('endereco.uf', uf)}
          opcoes={OPCOES_DE_UF}
          vazio="Sem UF"
        />
      </fieldset>
      <ErroAoSalvar campos={CAMPOS_DO_CLIENTE} error={gravar.error} />
      {podeEditar && (
        <div>
          <Button
            disabled={nadaMudou}
            loading={gravar.isPending}
            loadingText="Salvando…"
            type="submit"
          >
            Salvar
          </Button>
        </div>
      )}
    </Form>
  );
}
