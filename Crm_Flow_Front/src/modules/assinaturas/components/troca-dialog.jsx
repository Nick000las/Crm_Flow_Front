/**
 * @file Troca o plano, o ciclo ou os add-ons de uma assinatura (M9.2), com a prévia antes de confirmar.
 */
import { useState } from 'react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { FormSkeleton } from '@/components/loading-skeletons';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

import { previaDaTroca, trocar } from '../api/assinaturas.api';
import { useAcaoDaAssinatura, useItens } from '../hooks/use-assinaturas';
import { ADDONS, PLANOS } from '../lib/catalogo';
import { lerTroca, linhasDeAddons, valoresDaTroca } from '../lib/contratacao';
import { CamposDaConfiguracao } from './campos-da-configuracao';
import { FormularioComPrevia } from './formulario-com-previa';

const CAMPOS = ['planoId', 'ciclo', 'addons'];

/** @param {{ assinatura: any, ciclos: string[], onClose: () => void, onFeito: (assinatura: any) => void }} props */
export function TrocaDialog({ assinatura: atual, ciclos, onClose, onFeito }) {
  // A de quando abriu: é contra ela que se vê o que a pessoa mudou.
  const [assinatura] = useState(atual);
  const planos = useItens(PLANOS, false);
  const addons = useItens(ADDONS, false);
  const gravacao = useAcaoDaAssinatura(assinatura.id, trocar);
  const catalogo = {
    planos: planos.data ?? [],
    linhas: linhasDeAddons(addons.data ?? [], assinatura.addons),
  };

  return (
    <Dialog onOpenChange={(aberto) => !aberto && !gravacao.isPending && onClose()} open>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Trocar plano, ciclo ou add-ons</DialogTitle>
          <DialogDescription>
            Quando vale e a diferença a acertar aparecem na prévia. Mudar o ciclo vale sempre na
            renovação.
          </DialogDescription>
        </DialogHeader>
        {!planos.data || !addons.data ? (
          (planos.error ?? addons.error) ? (
            <ApiErrorAlert
              error={planos.error ?? addons.error}
              title="Não foi possível carregar os planos e add-ons"
            />
          ) : (
            <FormSkeleton fields={3} label="Carregando planos e add-ons…" />
          )
        ) : (
          <FormularioComPrevia
            calcular={(api, corpo) => previaDaTroca(api, assinatura.id, corpo)}
            campos={CAMPOS}
            clienteId={assinatura.cliente.id}
            confirmando="Trocando…"
            confirmar="Confirmar troca"
            gravacao={gravacao}
            iniciais={valoresDaTroca(assinatura)}
            ler={(valores) => lerTroca(assinatura, valores, catalogo)}
            onFeito={onFeito}
          >
            {({ valores, mudar, erro }) => (
              <CamposDaConfiguracao
                ajudaDoPlano="Escolher um plano adota a versão atual dele. Quem fica no mesmo plano mantém as condições que assinou."
                atual={assinatura.plano}
                ciclos={ciclos}
                erro={erro}
                linhas={catalogo.linhas}
                onMudar={mudar}
                planos={catalogo.planos}
                valores={valores}
              />
            )}
          </FormularioComPrevia>
        )}
      </DialogContent>
    </Dialog>
  );
}
