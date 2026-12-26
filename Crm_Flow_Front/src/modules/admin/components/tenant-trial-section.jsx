/**
 * @file Fim do trial do tenant (Negócio M6): mostra a data no fuso do tenant e troca com motivo
 * (`PUT /admin/tenants/:id/trial`). O fim do trial só manda o aviso; o status não muda sozinho.
 */
import { useState } from 'react';
import { Link } from 'react-router-dom';

import { FieldError } from '@/components/field-error';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Form } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

import {
  diaDoTrialValido,
  diaNoFuso,
  formatarDiaNoFuso,
  rotuloDaSituacaoDoTrial,
  situacaoDoTrial,
} from '../lib/trial';
import { MotivoDialog } from './motivo-dialog';

const VARIANTE = Object.freeze({ sem: 'outline', ativo: 'warning', encerrado: 'destructive' });
const ERRO_ID = 'tenant-trial-erro';

/** `PUT /admin/tenants/:id/trial` */
export function TenantTrialSection({ tenant, adminApi, onSaved }) {
  const fuso = tenant.fusoHorario;
  const atual = diaNoFuso(tenant.trialAte, fuso);
  const [dia, setDia] = useState(atual);
  const [erro, setErro] = useState(null);
  const [dialogoAberto, setDialogoAberto] = useState(false);
  const situacao = situacaoDoTrial(tenant.trialAte, fuso);
  const mudou = dia !== atual;

  async function aplicar(motivo) {
    await adminApi.put(`/admin/tenants/${tenant.id}/trial`, { trialAte: dia, motivo });
    setDialogoAberto(false);
    await onSaved();
  }

  function handleSubmit(event) {
    event.preventDefault();

    if (!diaDoTrialValido(dia)) {
      setErro('Escolha uma data válida.');

      return;
    }

    setErro(null);
    setDialogoAberto(true);
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-start justify-between gap-6">
          <div className="grid gap-1">
            <CardTitle>Fim do trial</CardTitle>
            <CardDescription>
              {tenant.trialAte
                ? `Vai até ${formatarDiaNoFuso(tenant.trialAte, fuso)}, no fuso do tenant${fuso ? ` (${fuso})` : ''}.`
                : 'Este tenant não está em trial.'}{' '}
              O DONO recebe um e-mail antes do fim, no prazo definido em{' '}
              <Link className="underline underline-offset-4" to="/admin/trial">
                Trial
              </Link>
              , e outro no último dia. O status não muda sozinho.
            </CardDescription>
          </div>
          <Badge variant={VARIANTE[situacao.tipo]}>{rotuloDaSituacaoDoTrial(situacao)}</Badge>
        </div>
      </CardHeader>

      <CardContent>
        <Form className="grid gap-4" noValidate onSubmit={handleSubmit}>
          <div className="grid gap-2">
            <Label htmlFor="tenant-trial">Último dia do trial</Label>
            <Input
              aria-describedby={erro ? ERRO_ID : undefined}
              aria-invalid={erro ? true : undefined}
              className="w-full sm:w-64"
              id="tenant-trial"
              onChange={(event) => {
                setDia(event.target.value);
                setErro(null);
              }}
              type="date"
              value={dia}
            />
            <FieldError id={ERRO_ID} message={erro} />
          </div>

          <div>
            <Button disabled={!mudou || !dia} type="submit">
              Alterar fim do trial
            </Button>
          </div>
        </Form>
      </CardContent>

      <MotivoDialog
        confirmLabel="Alterar fim do trial"
        description={`O trial passa a terminar no fim de ${dia ? formatarDiaNoFuso(`${dia}T12:00:00Z`, 'UTC') : '—'}, no fuso do tenant.`}
        onConfirm={aplicar}
        onOpenChange={setDialogoAberto}
        open={dialogoAberto}
        title={`Alterar o fim do trial de ${tenant.nome}?`}
      />
    </Card>
  );
}
