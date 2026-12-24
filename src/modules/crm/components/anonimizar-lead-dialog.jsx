/**
 * @file Anonimizar o lead a pedido do titular (LGPD, DONO/MASTER). Irreversível: a trava é
 * digitar o nome do lead. Depois, o lead é buscado de novo (o hook invalida) e quem chamou
 * mostra o resumo.
 */
import { useState } from 'react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { Surge } from '@/components/motion/surge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Form } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

import { useAnonimizarLead } from '../hooks/use-lgpd';
import { confirmacaoBate, resumoDaAnonimizacao, textoDeConfirmacao } from '../lib/lgpd';

const CONFIRMACAO_ID = 'anonimizar-confirmacao';
const AJUDA_ID = 'anonimizar-confirmacao-ajuda';

/** Montado só com o dialog aberto: cada abertura começa com o campo vazio. */
function FormAnonimizar({ lead, comFormularios, onAnonimizado }) {
  const [digitado, setDigitado] = useState('');
  const anonimizar = useAnonimizarLead();
  const esperado = textoDeConfirmacao(lead);
  const confere = confirmacaoBate(digitado, esperado);

  function handleSubmit(event) {
    event.preventDefault();

    if (!confere || anonimizar.isPending) {
      return;
    }

    anonimizar.mutate(lead.id, {
      onSuccess: (resultado) => onAnonimizado(resumoDaAnonimizacao(resultado)),
    });
  }

  return (
    <Form className="flex flex-col gap-4" noValidate onSubmit={handleSubmit}>
      <div className="grid gap-2 text-sm">
        <p>
          <span className="font-medium">Sai de vez:</span> nome (vira "Lead anonimizado"), e-mail,
          telefone, empresa, cargo, CPF, CNPJ, endereço, CEP, os campos personalizados que
          identificam a pessoa e as notas das atividades.
        </p>
        {comFormularios && (
          <p>
            As respostas de formulários e os alertas desta pessoa também serão apagados, e os links
            ainda não respondidos, cancelados.
          </p>
        )}
        <p>
          <span className="font-medium">Fica, para as estatísticas:</span> etapa, valor, origem,
          perfil, interesse, datas, responsável, cidade/UF, etiquetas e o histórico (sem os valores
          pessoais).
        </p>
        <p>Os leads que foram mesclados neste também são anonimizados.</p>
      </div>

      <div className="grid gap-1.5">
        <Label htmlFor={CONFIRMACAO_ID}>
          <span className="min-w-0 leading-snug wrap-anywhere">
            Para confirmar, digite <span className="font-semibold">{esperado}</span>
          </span>
        </Label>
        <Input
          aria-describedby={AJUDA_ID}
          autoComplete="off"
          autoFocus

          id={CONFIRMACAO_ID}
          onChange={(event) => {
            setDigitado(event.target.value);

            if (anonimizar.error) {
              anonimizar.reset();
            }
          }}
          value={digitado}
        />
        <p className="text-xs text-muted-foreground" id={AJUDA_ID}>
          Não tem volta: os dados apagados não podem ser recuperados pelo CRM.
        </p>
      </div>

      <Surge gap={4} visivel={Boolean(anonimizar.error)}>
        <ApiErrorAlert
          error={anonimizar.error}
          id="anonimizar-erro"
          title="Não foi possível anonimizar"
        />
      </Surge>

      <DialogFooter>
        <DialogClose
          render={<Button disabled={anonimizar.isPending} type="button" variant="outline" />}
        >
          Cancelar
        </DialogClose>
        <Button
          aria-busy={anonimizar.isPending}
          disabled={!confere || anonimizar.isPending}
          type="submit"
          variant="destructive"
          loading={anonimizar.isPending}
          loadingText="Anonimizando…"
        >
          {'Anonimizar de vez'}
        </Button>
      </DialogFooter>
    </Form>
  );
}

/**
 * Anonimizar o lead a pedido do titular (LGPD, DONO/MASTER). Irreversível:
 * a trava é digitar o nome do lead. Depois, o lead é buscado de novo (o
 * hook invalida) e quem chamou mostra o resumo.
 *
 * @param {{
 *   lead: { id: string, nome?: string | null } | null,
 *   onOpenChange: (open: boolean) => void,
 *   onAnonimizado: (resumo: string) => void,
 *   comFormularios?: boolean,
 * }} props aberto enquanto houver `lead`; `comFormularios` (FM6) avisa das respostas
 */
export function AnonimizarLeadDialog({
  lead,
  onOpenChange,
  onAnonimizado,
  comFormularios = false,
}) {
  return (
    <Dialog onOpenChange={onOpenChange} open={Boolean(lead)}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Anonimizar lead</DialogTitle>
          <DialogDescription>
            Pedido do titular dos dados (LGPD). Esta ação não pode ser desfeita.
          </DialogDescription>
        </DialogHeader>
        {lead && (
          <FormAnonimizar
            comFormularios={comFormularios}
            key={lead.id}
            lead={lead}
            onAnonimizado={(resumo) => {
              onOpenChange(false);
              onAnonimizado(resumo);
            }}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
