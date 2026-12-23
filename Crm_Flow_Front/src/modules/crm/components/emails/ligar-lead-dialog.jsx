/**
 * @file Ligar um e-mail da triagem a um lead (Negócio M6.4): busca, escolha e confirmação. Não há
 * como desligar depois, então a escolha é confirmada.
 */
import { useState } from 'react';
import { TriangleAlert } from 'lucide-react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { toApiError } from '@/services/api';

import { useVincularEmail } from '../../hooks/use-emails';
import { assuntoDoEmail, motivoDaTriagem, nomeDoRemetente } from '../../lib/emails';
import { tituloDoLead } from '../../lib/layout';
import { EscolherLead } from '../escolher-lead';

/**
 * Montado só aberto.
 *
 * @param {{
 *   email: import('../../api/emails.api').EmailDoLead,
 *   onLigado: (lead: import('../../types').Lead) => void,
 *   onFechar: () => void,
 * }} props
 */
export function LigarLeadDialog({ email, onLigado, onFechar }) {
  const [lead, setLead] = useState(null);
  const vincular = useVincularEmail();
  const { suspeito } = motivoDaTriagem(email);
  const naoServeMais = vincular.error && toApiError(vincular.error).status === 404;
  // Sem lead com este endereço, a busca começaria vazia.
  const buscaInicial = email.motivo === 'remetente_desconhecido' ? '' : (email.remetente ?? '');

  function ligar() {
    vincular.mutate({ emailId: email.id, leadId: lead.id }, { onSuccess: () => onLigado(lead) });
  }

  return (
    <Dialog onOpenChange={(proximo) => !proximo && !vincular.isPending && onFechar()} open>
      <DialogContent className="sm:max-w-lg" showCloseButton={!vincular.isPending}>
        <DialogHeader>
          <DialogTitle>Ligar a um lead</DialogTitle>
          <DialogDescription className="break-words">
            &quot;{assuntoDoEmail(email)}&quot;, de {nomeDoRemetente(email)}. Ele passa a aparecer
            na ficha do lead.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-3">
          {suspeito && (
            <Alert icon={TriangleAlert} variant="destructive">
              <p>
                Não deu para confirmar que este e-mail veio mesmo de {email.remetente}. Pode ser
                golpe: confira com a pessoa por outro meio antes de ligar.
              </p>
            </Alert>
          )}

          {lead ? (
            <p className="text-sm break-words">
              Ligar este e-mail a <span className="font-medium">{tituloDoLead(lead)}</span>
              {lead.email && ` (${lead.email})`}? Não dá para desligar depois.
            </p>
          ) : (
            <EscolherLead
              buscaInicial={buscaInicial}
              idErro="triagem-busca-erro"
              onEscolher={setLead}
            />
          )}

          {naoServeMais ? (
            <Alert icon={TriangleAlert} variant="destructive">
              <p>Este e-mail já saiu da triagem ou o lead não está mais ativo.</p>
            </Alert>
          ) : (
            <ApiErrorAlert
              error={vincular.error}
              id="triagem-ligar-erro"
              title="Não foi possível ligar o e-mail"
            />
          )}
        </div>

        <DialogFooter>
          <Button
            disabled={vincular.isPending}
            onClick={() => {
              if (lead) {
                vincular.reset();
                setLead(null);
              } else {
                onFechar();
              }
            }}
            type="button"
            variant="outline"
          >
            {lead ? 'Escolher outro' : 'Cancelar'}
          </Button>
          {lead && (
            <Button
              loading={vincular.isPending}
              loadingText="Ligando…"
              onClick={ligar}
              type="button"
            >
              Ligar ao lead
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
