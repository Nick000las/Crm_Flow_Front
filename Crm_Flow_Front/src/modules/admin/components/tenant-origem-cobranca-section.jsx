/**
 * @file Origem da cobrança do tenant (`manual` | `asaas`) e a troca com motivo
 * (`PUT /admin/tenants/:id/origem-cobranca`), gravada no histórico.
 */
import { useState } from 'react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

import { getOrigemCobrancaLabel, outraOrigem } from '../lib/origem-cobranca';
import { MotivoDialog } from './motivo-dialog';

/** `PUT /admin/tenants/:id/origem-cobranca` */
export function TenantOrigemCobrancaSection({ tenant, adminApi, onSaved }) {
  const [dialogoAberto, setDialogoAberto] = useState(false);
  const destino = outraOrigem(tenant.origemCobranca);
  const labelDestino = getOrigemCobrancaLabel(destino);

  async function aplicarOrigem(motivo) {
    await adminApi.put(`/admin/tenants/${tenant.id}/origem-cobranca`, {
      origemCobranca: destino,
      motivo,
    });

    setDialogoAberto(false);
    await onSaved();
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-start justify-between gap-6">
          <div className="grid gap-1">
            <CardTitle>Origem da cobrança</CardTitle>
            <CardDescription>
              Manual: o MASTER lança os pagamentos. Asaas: cobrança automática.
            </CardDescription>
          </div>
          <Badge variant="outline">{getOrigemCobrancaLabel(tenant.origemCobranca)}</Badge>
        </div>
      </CardHeader>

      <CardContent>
        <Button onClick={() => setDialogoAberto(true)} type="button" variant="outline">
          Alterar para {labelDestino}
        </Button>
      </CardContent>

      <MotivoDialog
        confirmLabel={`Alterar para ${labelDestino}`}
        onConfirm={aplicarOrigem}
        onOpenChange={setDialogoAberto}
        open={dialogoAberto}
        title={`Alterar a origem da cobrança de ${tenant.nome} para ${labelDestino}?`}
      />
    </Card>
  );
}
