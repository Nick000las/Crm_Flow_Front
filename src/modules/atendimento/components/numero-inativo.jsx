/**
 * @file Aviso depois de salvar um número que ficou inativo: ativa num clique ou leva a completar o que
 * falta. Some quando o número é ativado ou dispensado.
 */
import { ApiErrorAlert } from '@/components/api-error-alert';
import { FieldError } from '@/components/field-error';
import { Recolhivel } from '@/components/motion/recolhivel';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';

import { ESTADOS_CANAL } from '../constants';
import { useAtualizarCanal } from '../hooks/use-canais';
import { erroDoCanal, pendenciaParaAtivar } from '../lib/canais';
import { TEXTOS_CANAIS as T } from '../lib/canais-textos';

/**
 * @param {{
 *   canal: import('../api/canais.api').Canal | undefined,
 *   onAviso: (texto: string) => void,
 *   onCompletar: (canal: import('../api/canais.api').Canal) => void,
 *   onDispensar: () => void,
 * }} props `canal`: o recém-salvo, com o estado atual da lista
 */
export function NumeroInativo({ canal, onAviso, onCompletar, onDispensar }) {
  const atualizar = useAtualizarCanal();
  const pendencia = pendenciaParaAtivar(canal);
  const { porCampo, geral } = erroDoCanal(
    atualizar.variables?.id === canal?.id ? atualizar.error : null,
  );

  function ativar() {
    atualizar.mutate(
      { id: canal.id, parcial: { estado: ESTADOS_CANAL.ATIVO } },
      {
        onSuccess: () => {
          onAviso(T.ativado);
          onDispensar();
        },
      },
    );
  }

  return (
    <Recolhivel aberto={pendencia !== null}>
      {canal && (
        <div className="pb-4">
          <Alert role="alert" variant="warning">
            <div className="grid gap-2">
              <div className="grid gap-0.5 text-foreground">
                <p className="font-medium">{T.inativoTitulo(canal.nome)}</p>
                {pendencia === 'completar' && <p>{T.inativoCompletar}</p>}
              </div>
              <FieldError message={Object.values(porCampo)[0]} />
              <ApiErrorAlert error={geral} />
              <div className="flex flex-wrap gap-2">
                {pendencia === 'completar' ? (
                  <Button onClick={() => onCompletar(canal)} size="sm">
                    {T.completarDados}
                  </Button>
                ) : (
                  <Button
                    loading={atualizar.isPending}
                    loadingText={T.ativando}
                    onClick={ativar}
                    size="sm"
                  >
                    {T.ativarAgora}
                  </Button>
                )}
                <Button
                  disabled={atualizar.isPending}
                  onClick={onDispensar}
                  size="sm"
                  variant="outline"
                >
                  {T.agoraNao}
                </Button>
              </div>
            </div>
          </Alert>
        </div>
      )}
    </Recolhivel>
  );
}
