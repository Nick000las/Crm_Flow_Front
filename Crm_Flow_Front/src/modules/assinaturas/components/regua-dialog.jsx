/**
 * @file Criar ou editar a regra "Atraso e suspensão" (M9.4): avisos, carência e o que acontece no fim.
 */
import { useState } from 'react';

import { CampoDeSelect, CampoDeTexto } from '@/modules/financeiro/components/campos';

import { useRascunhoDaRegra } from '../hooks/use-rascunho-da-regra';
import { erroPorCampo } from '../lib/assinaturas';
import {
  AVISOS_MAX,
  HORA_DOS_AVISOS,
  lerRegua,
  NOME_DA_REGUA,
  OPCOES_DE_ACAO,
  REGUA_INICIAL,
  SUSPENDER,
  TIPO_REGUA,
  valoresDaRegua,
} from '../lib/regua';
import { FormularioDaRegra, RegraEmDialogo } from './regra-em-dialogo';

const SUSPENSAO = 'dados.suspensaoDias';
const CAMPOS = [
  'dados.avisos',
  'dados.horaDosAvisos',
  'dados.acaoFinal',
  'dados.carenciaDias',
  SUSPENSAO,
];

function Formulario({ regra, iniciais, onSalva }) {
  const [valores, setValores] = useState(() => valoresDaRegua(iniciais));
  const [erros, setErros] = useState({});
  const salvar = useRascunhoDaRegra(regra, TIPO_REGUA.tipo, NOME_DA_REGUA);
  const suspende = valores.acaoFinal === SUSPENDER;
  // Sem o campo na tela, o erro dele aparece no aviso geral.
  const campos = suspende ? CAMPOS : CAMPOS.filter((campo) => campo !== SUSPENSAO);
  const erro = erroPorCampo(erros, salvar.error);

  /** O que todo campo tem em comum. */
  const controle = (campo) => ({
    erro: erro(`dados.${campo}`),
    id: `regua-${campo}`,
    onChange: (valor) => {
      setValores((atuais) => ({ ...atuais, [campo]: valor }));
      setErros({});
      salvar.reset();
    },
    value: valores[campo],
  });

  return (
    <FormularioDaRegra
      campos={campos}
      ler={() => lerRegua(valores)}
      onErros={setErros}
      onSalva={onSalva}
      salvar={salvar}
    >
      <CampoDeTexto
        ajuda={`Dias depois do vencimento, separados por vírgula. 0 é o próprio dia. Até ${AVISOS_MAX} avisos.`}
        autoComplete="off"
        placeholder="0, 3, 7"
        rotulo="Avisar por e-mail em"
        {...controle('avisos')}
      />
      <CampoDeTexto
        ajuda={`De ${HORA_DOS_AVISOS.min} a ${HORA_DOS_AVISOS.max}. Os avisos do dia saem a partir dela.`}
        autoComplete="off"
        inputMode="numeric"
        rotulo="Hora dos avisos"
        {...controle('horaDosAvisos')}
      />
      <CampoDeSelect opcoes={OPCOES_DE_ACAO} rotulo="O que fazer" {...controle('acaoFinal')} />
      <CampoDeTexto
        ajuda="Quantos dias de atraso são tolerados antes de marcar como inadimplente."
        autoComplete="off"
        inputMode="numeric"
        rotulo="Carência, em dias"
        {...controle('carenciaDias')}
      />
      {suspende && (
        <CampoDeTexto
          ajuda="Depois da carência e do último aviso. A empresa perde o acesso até pagar."
          autoComplete="off"
          inputMode="numeric"
          rotulo="Suspender com quantos dias de atraso"
          {...controle('suspensaoDias')}
        />
      )}
    </FormularioDaRegra>
  );
}

/** @param {{ aberto: { regra?: any } | null, onClose: () => void, onSalva: (regra: any) => void }} props */
export function ReguaDialog({ aberto, onClose, onSalva }) {
  return (
    <RegraEmDialogo aberto={aberto} iniciais={REGUA_INICIAL} nome={NOME_DA_REGUA} onClose={onClose}>
      {(dados, regra) => <Formulario iniciais={dados} onSalva={onSalva} regra={regra} />}
    </RegraEmDialogo>
  );
}
