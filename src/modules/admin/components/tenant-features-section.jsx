/**
 * @file `PUT /admin/tenants/:id/features` substitui o conjunto inteiro de flags ligadas — lista
 * vazia desliga tudo (kill switch).
 */
import { useState } from 'react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { LoadingState } from '@/components/loading-state';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Form } from '@/components/ui/form';
import { Label } from '@/components/ui/label';
import { Surge } from '@/modules/crm/components/surge';
import { isAbortError, toApiError } from '@/services/api';

import { useFeatureCatalog } from '../hooks/use-feature-catalog';
import { agruparFeaturesPorModulo, mesmoConjunto } from '../lib/features';
import { rotuloDoModulo, rotuloDoRecurso } from '../lib/modulos';

const SUBMIT_ERROR_ID = 'tenant-features-error';

/**
 * `PUT /admin/tenants/:id/features` substitui o conjunto inteiro de flags
 * ligadas — lista vazia desliga tudo (kill switch).
 *
 * Flag é rollout gradual de funcionalidade nova, não plano pago: ligar aqui
 * libera a funcionalidade para este tenant antes dos demais. Flag de módulo
 * não contratado pode ser ligada (prepara o rollout), mas não tem efeito
 * até o módulo ser contratado — por isso aparece marcada como tal.
 */
export function TenantFeaturesSection({ tenant, adminApi, onSaved }) {
  const ligadas = Array.isArray(tenant.features) ? tenant.features : [];
  const contratados = Array.isArray(tenant.modulosContratados) ? tenant.modulosContratados : [];
  const [selecionadas, setSelecionadas] = useState(ligadas);
  const [submitError, setSubmitError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { catalogo, carregando, erro: erroCatalogo } = useFeatureCatalog(adminApi);

  const grupos = agruparFeaturesPorModulo(catalogo);

  function alternar(featureKey, marcado) {
    setSubmitError(null);

    setSelecionadas((atual) =>
      marcado ? [...atual, featureKey] : atual.filter((chave) => chave !== featureKey),
    );
  }

  function definirGrupo(features, ligar) {
    setSubmitError(null);

    setSelecionadas((atual) => {
      if (ligar) {
        return Array.from(new Set([...atual, ...features]));
      }

      const remover = new Set(features);

      return atual.filter((chave) => !remover.has(chave));
    });
  }

  async function handleSubmit(event) {
    event.preventDefault();

    setSubmitError(null);
    setIsSubmitting(true);

    try {
      await adminApi.put(`/admin/tenants/${tenant.id}/features`, {
        features: selecionadas,
      });

      await onSaved();
    } catch (error) {
      if (!isAbortError(error)) {
        setSubmitError(toApiError(error));
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Recursos</CardTitle>
        <CardDescription>Ligue ou desligue recursos desta empresa. Vale na hora.</CardDescription>
      </CardHeader>

      <CardContent>
        <Form className="grid gap-6" noValidate onSubmit={handleSubmit}>
          {erroCatalogo ? (
            <ApiErrorAlert
              error={erroCatalogo}
              title="Não foi possível carregar o catálogo de recursos"
            />
          ) : carregando ? (
            <LoadingState label="Carregando recursos…" />
          ) : grupos.length === 0 ? (
            <p className="flow-aparece text-sm text-muted-foreground">Nenhum recurso para ligar.</p>
          ) : (
            grupos.map(({ moduleKey, features }) => {
              const todasLigadas = features.every((chave) => selecionadas.includes(chave));

              return (
                <fieldset className="flow-aparece grid gap-3" key={moduleKey}>
                  <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
                    <legend className="meta-label text-muted-foreground">
                      {rotuloDoModulo(moduleKey)}
                      {!contratados.includes(moduleKey) && ' · não contratado'}
                    </legend>
                    {features.length > 1 && (
                      <Button
                        disabled={isSubmitting}
                        onClick={() => definirGrupo(features, !todasLigadas)}
                        size="xs"
                        type="button"
                        variant="ghost"
                      >
                        {todasLigadas ? 'Desativar todos' : 'Ativar todos'}
                      </Button>
                    )}
                  </div>

                  <div className="grid gap-2.5 sm:grid-cols-2">
                    {features.map((featureKey) => {
                      const id = `tenant-feature-${tenant.id}-${featureKey}`;

                      return (
                        <div className="flex items-center gap-2.5" key={featureKey}>
                          <Checkbox
                            checked={selecionadas.includes(featureKey)}
                            disabled={isSubmitting}
                            id={id}
                            onCheckedChange={(marcado) => alternar(featureKey, marcado)}
                          />
                          <Label className="text-xs font-normal" htmlFor={id}>
                            {rotuloDoRecurso(featureKey)}
                          </Label>
                        </div>
                      );
                    })}
                  </div>
                </fieldset>
              );
            })
          )}

          <Surge gap={6} visivel={Boolean(submitError)}>
            <ApiErrorAlert error={submitError} id={SUBMIT_ERROR_ID} />
          </Surge>

          {grupos.length > 0 && (
            <div className="flow-aparece">
              <Button
                aria-busy={isSubmitting}
                disabled={isSubmitting || mesmoConjunto(selecionadas, ligadas)}
                type="submit"
              >
                {isSubmitting ? 'Salvando...' : 'Salvar recursos'}
              </Button>
            </div>
          )}
        </Form>
      </CardContent>
    </Card>
  );
}
