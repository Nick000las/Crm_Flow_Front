/**
 * @file Troca de status do tenant (`PUT /admin/tenants/:id/status`), com motivo obrigatório.
 * O seletor não oferece o status atual, que o backend recusa com 409.
 */
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Form } from '@/components/ui/form';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { toApiError } from '@/services/api';

import { formatarDataHora } from '../lib/alteracoes';
import { getTenantStatusLabel, opcoesDeNovoStatus } from '../lib/tenant-status';
import { MotivoDialog } from './motivo-dialog';
import { TenantStatusBadge } from './tenant-status-badge';

const STATUS_RESTRITIVOS = new Set(['suspenso', 'cancelado']);

/** Texto do diálogo de motivo para cada destino. */
function textoDoDialogo(status, nome) {
  if (status === 'cancelado') {
    return {
      description: `Todos os usuários de ${nome} perdem o acesso à plataforma até o status ser reativado.`,
      confirmLabel: 'Cancelar tenant',
    };
  }

  if (status === 'suspenso') {
    return {
      description: `O acesso de todos os usuários de ${nome} será bloqueado. Os dados serão preservados.`,
      confirmLabel: 'Suspender tenant',
    };
  }

  return { description: undefined, confirmLabel: 'Aplicar status' };
}

/** `PUT /admin/tenants/:id/status` */
export function TenantStatusSection({ tenant, adminApi, onSaved }) {
  const [status, setStatus] = useState('');
  const [dialogoAberto, setDialogoAberto] = useState(false);

  const opcoes = opcoesDeNovoStatus(tenant.status);
  // Depois de salvar, o status escolhido vira o atual e sai da lista.
  const escolhido = opcoes.includes(status) ? status : '';
  const restritivo = STATUS_RESTRITIVOS.has(escolhido);
  const { description, confirmLabel } = textoDoDialogo(escolhido, tenant.nome);

  async function aplicarStatus(motivo) {
    try {
      await adminApi.put(`/admin/tenants/${tenant.id}/status`, { status: escolhido, motivo });
    } catch (error) {
      // Outro MASTER já deixou o tenant nesse status: só atualiza a tela.
      if (toApiError(error).code !== 'RESOURCE_CONFLICT') {
        throw error;
      }
    }

    setDialogoAberto(false);
    setStatus('');
    await onSaved();
  }

  function handleSubmit(event) {
    event.preventDefault();

    if (escolhido) {
      setDialogoAberto(true);
    }
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-start justify-between gap-6">
          <div className="grid gap-1">
            <CardTitle>Status</CardTitle>
            <CardDescription>
              Suspenso e cancelado bloqueiam o acesso do tenant sem apagar nada.
              {tenant.statusAlteradoEm &&
                ` Última troca em ${formatarDataHora(tenant.statusAlteradoEm)}.`}
            </CardDescription>
          </div>
          <TenantStatusBadge status={tenant.status} />
        </div>
      </CardHeader>

      <CardContent>
        <Form className="grid gap-4" noValidate onSubmit={handleSubmit}>
          <div className="grid gap-2">
            <Label htmlFor="tenant-status">Novo status</Label>
            <Select onValueChange={(valor) => setStatus(valor ?? '')} value={escolhido || null}>
              <SelectTrigger size="lg" className="w-full sm:w-64" id="tenant-status">
                <SelectValue placeholder="Escolha o novo status">
                  {(valor) => (valor ? getTenantStatusLabel(valor) : 'Escolha o novo status')}
                </SelectValue>
              </SelectTrigger>
              <SelectContent>
                {opcoes.map((opcao) => (
                  <SelectItem key={opcao} value={opcao}>
                    {getTenantStatusLabel(opcao)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Button
              disabled={!escolhido}
              type="submit"
              variant={restritivo ? 'destructive' : 'default'}
            >
              Alterar status
            </Button>
          </div>
        </Form>
      </CardContent>

      <MotivoDialog
        confirmLabel={confirmLabel}
        description={description}
        destructive={restritivo}
        onConfirm={aplicarStatus}
        onOpenChange={setDialogoAberto}
        open={dialogoAberto}
        title={`Alterar status de ${tenant.nome} para ${getTenantStatusLabel(escolhido)}?`}
      />
    </Card>
  );
}
