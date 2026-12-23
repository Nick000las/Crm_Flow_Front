/**
 * @file Limite diário de e-mails escritos à mão pelo tenant (Negócio M6.4) e a troca com motivo
 * (`PUT /admin/tenants/:id/limite-emails`), gravada no histórico. Zero bloqueia o envio.
 */
import { useState } from 'react';

import { FieldError } from '@/components/field-error';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Form } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

import {
  descreverLimiteDeEmails,
  ERRO_LIMITE_EMAILS,
  lerLimiteDeEmails,
} from '../lib/limite-emails';
import { MotivoDialog } from './motivo-dialog';

const ID_CAMPO = 'tenant-limite-emails';
const ERRO_ID = `${ID_CAMPO}-erro`;

/** Montado com `key` pelo limite: depois da troca, recomeça no valor novo. */
export function TenantLimiteEmailsSection({ tenant, adminApi, onSaved }) {
  const atual = tenant.limiteEmailsDia;
  const [texto, setTexto] = useState(String(atual));
  const [erro, setErro] = useState(null);
  const [dialogoAberto, setDialogoAberto] = useState(false);
  const limite = lerLimiteDeEmails(texto);

  async function aplicar(motivo) {
    await adminApi.put(`/admin/tenants/${tenant.id}/limite-emails`, { limite, motivo });
    setDialogoAberto(false);
    await onSaved();
  }

  function handleSubmit(event) {
    event.preventDefault();

    if (limite === null) {
      setErro(ERRO_LIMITE_EMAILS);
      document.getElementById(ID_CAMPO)?.focus();

      return;
    }

    setDialogoAberto(true);
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-start justify-between gap-6">
          <div className="grid gap-1">
            <CardTitle>Limite de e-mails</CardTitle>
            <CardDescription>
              Quantos e-mails a empresa pode escrever aos leads por dia, no fuso dela. Lembretes
              automáticos não contam. Zero bloqueia o envio.
            </CardDescription>
          </div>
          <Badge variant={atual === 0 ? 'destructive' : 'outline'}>
            {descreverLimiteDeEmails(atual)}
          </Badge>
        </div>
      </CardHeader>

      <CardContent>
        <Form className="grid gap-4" noValidate onSubmit={handleSubmit}>
          <div className="grid gap-2">
            <Label htmlFor={ID_CAMPO}>E-mails por dia</Label>
            <Input
              aria-describedby={erro ? ERRO_ID : undefined}
              aria-invalid={erro ? true : undefined}
              className="w-full sm:w-64"
              id={ID_CAMPO}
              inputMode="numeric"
              onChange={(event) => {
                setTexto(event.target.value);
                setErro(null);
              }}
              value={texto}
            />
            <FieldError id={ERRO_ID} message={erro} />
          </div>

          <div>
            <Button disabled={limite === atual} type="submit">
              Alterar limite
            </Button>
          </div>
        </Form>
      </CardContent>

      <MotivoDialog
        confirmLabel="Alterar limite"
        description={
          limite === 0
            ? 'A empresa deixa de poder escrever e-mails aos leads.'
            : `De ${descreverLimiteDeEmails(atual)} para ${descreverLimiteDeEmails(limite)}.`
        }
        destructive={limite === 0}
        onConfirm={aplicar}
        onOpenChange={setDialogoAberto}
        open={dialogoAberto}
        title={`Alterar o limite de e-mails de ${tenant.nome}?`}
      />
    </Card>
  );
}
