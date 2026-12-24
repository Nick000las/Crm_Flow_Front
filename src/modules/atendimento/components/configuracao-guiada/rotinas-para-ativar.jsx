/**
 * @file Passo 3 da configuração guiada com rotina salva mas nenhuma ativa: mostra as rotinas e o
 * "Ativar agora", sem precisar ir à lista.
 */
import { ApiErrorAlert } from '@/components/api-error-alert';
import { Recolhivel } from '@/components/motion/recolhivel';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';

import { useDefinirRotinaAtiva } from '../../hooks/use-rotinas';
import { TEXTOS_GUIADA } from '../../lib/configuracao-guiada-textos';
import { TEXTOS_ROTINAS } from '../../lib/rotinas-textos';

const T = TEXTOS_GUIADA.passos.modelo;
/** O resto fica a um clique, na tela das rotinas. */
const QUANTAS = 3;

/** @param {{ rotinas: import('../../api/rotinas.api').Rotina[] }} props vazia = não mostra nada */
export function RotinasParaAtivar({ rotinas }) {
  const ativar = useDefinirRotinaAtiva();

  return (
    <Recolhivel aberto={rotinas.length > 0} className="-mt-4">
      <div className="grid gap-3 pt-4">
        <Alert variant="warning">
          <div className="grid gap-3">
            <p className="text-foreground">{T.paraAtivar}</p>
            <ul className="grid gap-2">
              {rotinas.slice(0, QUANTAS).map((rotina) => (
                <li
                  className="flex flex-wrap items-center justify-between gap-2 text-foreground"
                  key={rotina.id}
                >
                  <span className="min-w-0 font-medium wrap-anywhere">{rotina.titulo}</span>
                  <Button
                    aria-label={T.ativarRotina(rotina.titulo)}
                    disabled={ativar.isPending}
                    loading={ativar.isPending && ativar.variables.id === rotina.id}
                    loadingText={T.ativando}
                    onClick={() => ativar.mutate({ id: rotina.id, ativa: true })}
                    size="sm"
                  >
                    {T.ativar}
                  </Button>
                </li>
              ))}
            </ul>
          </div>
        </Alert>
        <ApiErrorAlert error={ativar.error} title={TEXTOS_ROTINAS.erroEstadoDaRotina} />
      </div>
    </Recolhivel>
  );
}
