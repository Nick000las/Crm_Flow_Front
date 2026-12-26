/**
 * @file Criar ou editar a regra "Nota fiscal" (M9.5): quem emite, o serviço, os impostos e os campos
 * avançados.
 */
import { useState } from 'react';

import { CampoDeTexto, CampoDeTextoLongo } from '@/modules/financeiro/components/campos';

import { useRascunhoDaRegra } from '../hooks/use-rascunho-da-regra';
import { erroPorCampo } from '../lib/assinaturas';
import { mascararDocumento } from '../lib/clientes';
import {
  IMPOSTOS,
  lerRegraDaNota,
  NOME_DA_NOTA,
  NOTA_INICIAL,
  temErroAvancado,
  TIPO_NOTA,
  valoresDaNota,
} from '../lib/regra-da-nota';
import { CamposAvancados } from './campos-avancados';
import { OpcaoComAjuda } from './opcao-com-ajuda';
import { Aviso } from './partes-da-operacao';
import { FormularioDaRegra, RegraEmDialogo } from './regra-em-dialogo';
import { ServicoDaNota } from './servico-da-nota';

/** Os que mostram o próprio erro. */
const CAMPOS = [
  'dados.emissor.razaoSocial',
  'dados.emissor.documento',
  'dados.emissor.endereco',
  'dados.servico',
  'dados.descricao',
  'dados.observacoes',
  ...IMPOSTOS.map(([chave]) => `dados.impostos.${chave}`),
  'dados.camposAvancados',
];

function Formulario({ regra, iniciais, errosIniciais, onSalva }) {
  const [valores, setValores] = useState(() => valoresDaNota(iniciais));
  const [erros, setErros] = useState(errosIniciais);
  const [avancado, setAvancado] = useState(() => temErroAvancado(errosIniciais));
  const salvar = useRascunhoDaRegra(regra, TIPO_NOTA.tipo, NOME_DA_NOTA);
  const erro = erroPorCampo(erros, salvar.error);

  function mudar(parcial) {
    setValores((atuais) => ({ ...atuais, ...parcial }));
    setErros({});
    salvar.reset();
  }

  const campo = (chave, caminho) => ({
    autoComplete: 'off',
    erro: erro(`dados.${caminho}`),
    id: `regra-nota-${chave}`,
    onChange: (valor) => mudar({ [chave]: valor }),
    value: valores[chave],
  });

  return (
    <FormularioDaRegra
      campos={CAMPOS}
      ler={() => lerRegraDaNota(valores)}
      onErros={(novos) => {
        setErros(novos);

        // Recolhido, o erro não apareceria.
        if (temErroAvancado(novos)) {
          setAvancado(true);
        }
      }}
      onSalva={onSalva}
      salvar={salvar}
    >
      <Aviso>
        Confira com o contador antes de ativar. Os valores iniciais são só um ponto de partida.
      </Aviso>
      <fieldset className="grid gap-3">
        <legend className="mb-2 text-sm font-medium">Quem emite</legend>
        <CampoDeTexto
          {...campo('razaoSocial', 'emissor.razaoSocial')}
          maxLength={200}
          rotulo="Razão social"
        />
        <CampoDeTexto
          {...campo('documento', 'emissor.documento')}
          onChange={(valor) => mudar({ documento: mascararDocumento(valor) })}
          rotulo="CPF ou CNPJ"
        />
        <CampoDeTexto
          {...campo('endereco', 'emissor.endereco')}
          ajuda="Opcional. Aparece nas faturas."
          maxLength={300}
          rotulo="Endereço"
        />
      </fieldset>
      <ServicoDaNota
        erro={erro}
        onMudar={(parcial) => mudar({ servico: { ...valores.servico, ...parcial } })}
        servico={valores.servico}
      />
      <CampoDeTexto
        {...campo('descricao', 'descricao')}
        maxLength={500}
        rotulo="Descrição na nota"
      />
      <CampoDeTextoLongo
        {...campo('observacoes', 'observacoes')}
        ajuda="Opcional."
        maxLength={500}
        rotulo="Observações"
      />
      <fieldset className="grid gap-3">
        <legend className="mb-2 text-sm font-medium">Impostos (%)</legend>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {IMPOSTOS.map(([chave, rotulo]) => (
            <CampoDeTexto
              autoComplete="off"
              erro={erro(`dados.impostos.${chave}`)}
              id={`regra-nota-${chave}`}
              inputMode="decimal"
              key={chave}
              onChange={(valor) => mudar({ impostos: { ...valores.impostos, [chave]: valor } })}
              rotulo={rotulo}
              value={valores.impostos[chave]}
            />
          ))}
        </div>
        <OpcaoComAjuda
          ajuda="Quem paga desconta o ISS e recolhe ele mesmo."
          checked={valores.retemIss}
          id="regra-nota-retem-iss"
          onChange={(retemIss) => mudar({ retemIss })}
          rotulo="O cliente retém o ISS"
        />
      </fieldset>
      <OpcaoComAjuda
        ajuda="Desligado, a nota sai só com o valor da cobrança."
        checked={valores.incluirAcrescimos}
        id="regra-nota-acrescimos"
        onChange={(incluirAcrescimos) => mudar({ incluirAcrescimos })}
        rotulo="Incluir multa e juros no valor da nota"
      />
      <CamposAvancados
        aberto={avancado}
        campos={valores.avancados}
        erro={erro}
        onAbrir={setAvancado}
        onMudar={(avancados) => mudar({ avancados })}
      />
    </FormularioDaRegra>
  );
}

/** @param {{ aberto: { regra?: any, erros?: Record<string, string> } | null, onClose: () => void,
 *   onSalva: (regra: any) => void }} props `erros`: os que a prévia ou a ativação devolveu */
export function RegraDaNotaDialog({ aberto, onClose, onSalva }) {
  return (
    <RegraEmDialogo aberto={aberto} iniciais={NOTA_INICIAL} nome={NOME_DA_NOTA} onClose={onClose}>
      {(dados, regra) => (
        <Formulario
          errosIniciais={aberto.erros ?? {}}
          iniciais={dados}
          onSalva={onSalva}
          regra={regra}
        />
      )}
    </RegraEmDialogo>
  );
}
