/**
 * @file Passa para assinatura um cliente que paga por fora (M9.8), com a prévia antes de confirmar.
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
import { hojeEmSaoPaulo } from '@/modules/admin/lib/pagamentos';
import { CampoDeData } from '@/modules/financeiro/components/campos';

import { migrar, previaDaMigracao } from '../api/assinaturas.api';
import { useContratacao, useItens } from '../hooks/use-assinaturas';
import { ADDONS, PLANOS } from '../lib/catalogo';
import { linhasDeAddons } from '../lib/contratacao';
import {
  ajudaDaData,
  dataDaMigracao,
  detalheDoPagamento,
  lerMigracao,
  SEM_AVISO_AO_CLIENTE,
  valorDoPagamento,
  valoresDaMigracao,
} from '../lib/migracao';
import { CampoDeCupom } from './campo-de-cupom';
import { CamposDaConfiguracao } from './campos-da-configuracao';
import { FormularioComPrevia } from './formulario-com-previa';
import { PreviaDaMigracao } from './previa-da-migracao';

const CAMPOS = ['planoId', 'ciclo', 'addons', 'cupomId', 'primeiroVencimento', 'diaVencimento'];

/**
 * @param {{ item: { cliente: { id: string, nome: string }, ultimoPagamento: any, sugestao: any },
 *   ciclos: string[], onClose: () => void, onFeito: (assinatura: any) => void }} props `item`: o da lista
 */
export function MigracaoDialog({ item: atual, ciclos, onClose, onFeito }) {
  // O de quando abriu: depois de um 409, a lista é relida e ele pode sair dela.
  const [{ cliente, ultimoPagamento, sugestao }] = useState(atual);
  const planos = useItens(PLANOS, false);
  const addons = useItens(ADDONS, false);
  const gravacao = useContratacao(migrar);
  const catalogo = { planos: planos.data ?? [], linhas: linhasDeAddons(addons.data ?? []) };

  return (
    <Dialog onOpenChange={(aberto) => !aberto && !gravacao.isPending && onClose()} open>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Migrar {cliente.nome}</DialogTitle>
          <DialogDescription>
            A assinatura começa já, sem cobrar o mês que foi pago por fora. {SEM_AVISO_AO_CLIENTE}
          </DialogDescription>
        </DialogHeader>
        {!planos.data || !addons.data ? (
          (planos.error ?? addons.error) ? (
            <ApiErrorAlert
              error={planos.error ?? addons.error}
              title="Não foi possível carregar os planos e add-ons"
            />
          ) : (
            <FormSkeleton fields={4} label="Carregando planos e add-ons…" />
          )
        ) : (
          <FormularioComPrevia
            Previa={PreviaDaMigracao}
            calcular={previaDaMigracao}
            campos={CAMPOS}
            confirmando="Migrando…"
            confirmar="Migrar"
            gravacao={gravacao}
            iniciais={valoresDaMigracao(cliente.id)}
            ler={(valores) =>
              lerMigracao(valores, { ...catalogo, sugestao, hoje: hojeEmSaoPaulo() })
            }
            onFeito={onFeito}
          >
            {({ valores, mudar, erro }) => (
              <>
                <p className="rounded-lg border border-border bg-surface/60 px-3 py-2 text-sm">
                  Último pagamento por fora:{' '}
                  <span className="font-medium">{valorDoPagamento(ultimoPagamento)}</span>
                  {ultimoPagamento && (
                    <span className="block text-xs text-muted-foreground">
                      {detalheDoPagamento(ultimoPagamento)}
                    </span>
                  )}
                </p>
                <CamposDaConfiguracao
                  ajudaDoPlano="Se o cliente paga outro valor, use um cupom ou crie um plano com esse preço."
                  ciclos={ciclos}
                  erro={erro}
                  linhas={catalogo.linhas}
                  onMudar={mudar}
                  planos={catalogo.planos}
                  valores={valores}
                />
                <CampoDeData
                  ajuda={ajudaDaData(valores, sugestao)}
                  erro={erro('primeiroVencimento') ?? erro('diaVencimento')}
                  id="migracao-vencimento"
                  onChange={(data) => mudar({ data })}
                  rotulo="Próximo vencimento"
                  value={dataDaMigracao(valores, sugestao)}
                />
                <CampoDeCupom
                  ajuda="Conta um uso do cupom quando o cliente for migrado."
                  erro={erro('cupomId')}
                  onChange={(cupomId) => mudar({ cupomId })}
                  rotulo="Cupom (opcional)"
                  value={valores.cupomId}
                  vazio="Sem cupom"
                />
              </>
            )}
          </FormularioComPrevia>
        )}
      </DialogContent>
    </Dialog>
  );
}
