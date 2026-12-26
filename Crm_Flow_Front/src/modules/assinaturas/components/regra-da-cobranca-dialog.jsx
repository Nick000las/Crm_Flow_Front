/**
 * @file Criar ou editar a regra "Cobrança pelo Asaas" (M9.3): antecedência, multa, juros, tentativas
 * no cartão e o intervalo entre elas.
 */
import { useState } from 'react';

import { CampoDeTexto } from '@/modules/financeiro/components/campos';

import { useRascunhoDaRegra } from '../hooks/use-rascunho-da-regra';
import { erroPorCampo } from '../lib/assinaturas';
import {
  COBRANCA_PADRAO,
  lerRegraDaCobranca,
  LIMITES_DA_COBRANCA as LIMITES,
  NOME_DA_COBRANCA,
  TIPO_COBRANCA,
  valoresDaRegraDaCobranca,
} from '../lib/regra-da-cobranca';
import { FormularioDaRegra, RegraEmDialogo } from './regra-em-dialogo';

const CAMPOS = [
  {
    campo: 'antecedenciaDias',
    rotulo: 'Enviar quantos dias antes do vencimento',
    ajuda: `De 0 a ${LIMITES.antecedenciaDias}. 0 envia no próprio dia.`,
    inputMode: 'numeric',
  },
  {
    campo: 'multaPercentual',
    rotulo: 'Multa por atraso (%)',
    ajuda: `Uma vez, sobre o valor. Até ${LIMITES.multaPercentual}%.`,
    inputMode: 'decimal',
  },
  {
    campo: 'jurosPercentual',
    rotulo: 'Juros ao mês (%)',
    ajuda: `Até ${LIMITES.jurosPercentual}% ao mês.`,
    inputMode: 'decimal',
  },
  {
    campo: 'tentativasDoCartao',
    rotulo: 'Novas tentativas no cartão',
    ajuda: `Se o cartão automático for recusado no vencimento. Até ${LIMITES.tentativasDoCartao}.`,
    inputMode: 'numeric',
  },
  {
    campo: 'intervaloDoCartaoDias',
    rotulo: 'Dias entre as tentativas no cartão',
    ajuda: `De 1 a ${LIMITES.intervaloDoCartaoDias}.`,
    inputMode: 'numeric',
  },
];

function Formulario({ regra, iniciais, onSalva }) {
  const [valores, setValores] = useState(() => valoresDaRegraDaCobranca(iniciais));
  const [erros, setErros] = useState({});
  const salvar = useRascunhoDaRegra(regra, TIPO_COBRANCA.tipo, NOME_DA_COBRANCA);
  const erro = erroPorCampo(erros, salvar.error);

  return (
    <FormularioDaRegra
      campos={CAMPOS.map(({ campo }) => `dados.${campo}`)}
      ler={() => lerRegraDaCobranca(valores)}
      onErros={setErros}
      onSalva={onSalva}
      salvar={salvar}
    >
      {CAMPOS.map(({ campo, ...props }) => (
        <CampoDeTexto
          key={campo}
          {...props}
          autoComplete="off"
          erro={erro(`dados.${campo}`)}
          id={`regra-cobranca-${campo}`}
          onChange={(valor) => {
            setValores((atuais) => ({ ...atuais, [campo]: valor }));
            setErros({});
            salvar.reset();
          }}
          value={valores[campo]}
        />
      ))}
    </FormularioDaRegra>
  );
}

/** @param {{ aberto: { regra?: any } | null, onClose: () => void, onSalva: (regra: any) => void }} props */
export function RegraDaCobrancaDialog({ aberto, onClose, onSalva }) {
  return (
    <RegraEmDialogo
      aberto={aberto}
      iniciais={COBRANCA_PADRAO}
      nome={NOME_DA_COBRANCA}
      onClose={onClose}
    >
      {(dados, regra) => <Formulario iniciais={dados} onSalva={onSalva} regra={regra} />}
    </RegraEmDialogo>
  );
}
