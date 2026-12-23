/**
 * @file Agenda a pausa da assinatura (M9.2) para o fim do período atual, com ou sem data de volta.
 */
import { useState } from 'react';

import { CampoDeData } from '@/modules/financeiro/components/campos';
import { formatarDia } from '@/modules/financeiro/lib/financeiro';

import { pausar } from '../api/assinaturas.api';
import { useAcaoDaAssinatura } from '../hooks/use-assinaturas';
import { erroPorCampo } from '../lib/assinaturas';
import { somarDias } from '../lib/ciclo';
import { lerPausa } from '../lib/contratacao';
import { FormularioEmDialogo } from './formulario-em-dialogo';

/** @param {{ assinatura: any, onClose: () => void, onFeito: (assinatura: any) => void }} props */
export function PausaDialog({ assinatura, onClose, onFeito }) {
  // A pausa começa quando o período acaba; a data não muda com o diálogo aberto.
  const [renovaEm] = useState(assinatura.periodo.renovaEm);
  const [voltaEm, setVoltaEm] = useState('');
  const [erros, setErros] = useState({});
  const gravacao = useAcaoDaAssinatura(assinatura.id, pausar);

  return (
    <FormularioEmDialogo
      campos={['voltaEm']}
      confirmando="Agendando…"
      confirmar="Agendar pausa"
      descricao={`A pausa começa em ${formatarDia(renovaEm)}, quando o período atual acaba. Pausada, a assinatura não gera cobrança. O acesso da empresa não muda.`}
      gravacao={gravacao}
      ler={() => lerPausa(voltaEm, renovaEm)}
      onClose={onClose}
      onErros={setErros}
      onFeito={onFeito}
      titulo="Pausar assinatura"
    >
      {assinatura.troca && (
        <p className="text-sm text-muted-foreground">
          A troca agendada passa a valer quando a pausa começar.
        </p>
      )}
      <CampoDeData
        ajuda="Neste dia começa um período novo, com cobrança. Em branco, fica pausada até você retomar."
        erro={erroPorCampo(erros, gravacao.error)('voltaEm')}
        id="pausa-volta"
        min={somarDias(renovaEm, 1)}
        onChange={(valor) => {
          setVoltaEm(valor);
          setErros({});
          gravacao.reset();
        }}
        rotulo="Volta em (opcional)"
        value={voltaEm}
      />
    </FormularioEmDialogo>
  );
}
