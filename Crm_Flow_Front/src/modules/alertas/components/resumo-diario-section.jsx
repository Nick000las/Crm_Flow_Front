/**
 * @file Cartão "Resumo diário" em Minha conta (Negócio M8.3): DONO e OPERADOR escolhem se recebem o
 * e-mail com o que está em aberto. Salva ao mudar.
 */
import { ApiErrorAlert } from '@/components/api-error-alert';
import { LoadingState } from '@/components/loading-state';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';

import { usePreferenciaDeResumo, useSalvarPreferenciaDeResumo } from '../hooks/use-alertas';

export function ResumoDiarioSection() {
  const preferencia = usePreferenciaDeResumo();
  const salvar = useSalvarPreferenciaDeResumo();
  // Enquanto salva, mostra o que a pessoa escolheu; se falhar, volta ao que está salvo.
  const ligado = salvar.isPending ? salvar.variables : preferencia.data?.resumoDiario;

  return (
    <Card data-tour="settings-resumo-diario">
      <CardHeader>
        <CardTitle>Resumo diário</CardTitle>
        <CardDescription>
          Um e-mail por dia, pela manhã, com o que está em aberto para você. Sem nada em aberto,
          nenhum e-mail é enviado.
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-3">
        {preferencia.data ? (
          <div className="flex items-center gap-2">
            <Switch
              aria-busy={salvar.isPending}
              checked={ligado}
              disabled={salvar.isPending}
              id="resumo-diario"
              onCheckedChange={(valor) => salvar.mutate(valor)}
            />
            <Label htmlFor="resumo-diario">Receber o resumo diário</Label>
          </div>
        ) : preferencia.error ? (
          <div className="grid justify-items-start gap-3">
            <ApiErrorAlert
              error={preferencia.error}
              id="resumo-diario-carregar-erro"
              title="Não foi possível carregar a preferência"
            />
            <Button onClick={() => preferencia.refetch()} size="sm" type="button" variant="outline">
              Tentar novamente
            </Button>
          </div>
        ) : (
          <LoadingState inline label="Carregando preferência…" />
        )}
        <ApiErrorAlert
          error={salvar.error}
          id="resumo-diario-salvar-erro"
          title="Não foi possível salvar"
        />
        {salvar.isSuccess && (
          <p className="text-xs text-success" role="status">
            Preferência salva.
          </p>
        )}
      </CardContent>
    </Card>
  );
}
