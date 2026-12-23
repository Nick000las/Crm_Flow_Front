/**
 * @file Painel de edição de uma etapa (nome, cor, probabilidade, dias e texto para o cliente). Salva
 * ao confirmar; ganho e perdido mostram 100% e 0% travados e não têm dias nem texto.
 */
import { ApiErrorAlert } from '@/components/api-error-alert';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Form } from '@/components/ui/form';

import { TIPOS_LISTA } from '../../constants';
import { useAtualizarOpcao } from '../../hooks/use-listas';
import { corpoDaEdicao, ehEtapaFinal, validarEtapa } from '../../lib/etapas-funil';
import { CamposDaEtapa } from './campos-da-etapa';
import { useFormEtapa } from './use-form-etapa';

/**
 * Montado com `key` da etapa e dos valores salvos: cada abertura parte do que está no servidor.
 *
 * @param {{
 *   pipelineId: string,
 *   etapa: import('../../lib/etapas-funil').Etapa,
 *   comDias: boolean,
 *   onFechar: () => void,
 *   onExcluir?: () => void,
 *   onSalva: (etapa: import('../../lib/etapas-funil').Etapa) => void,
 * }} props `onExcluir`: só para etapa aberta e sem negócios
 */
export function EtapaPainel({ pipelineId, etapa, comDias, onExcluir, onFechar, onSalva }) {
  const atualizar = useAtualizarOpcao(pipelineId);
  const { valores, alterar, erroDe, erroSemCampo, setErrosCliente } = useFormEtapa(
    etapa,
    atualizar,
  );
  const final = ehEtapaFinal(etapa);

  function handleSubmit(event) {
    event.preventDefault();

    const erros = validarEtapa(valores, { etapa, comDias });

    if (Object.keys(erros).length > 0) {
      setErrosCliente(erros);

      return;
    }

    const parcial = corpoDaEdicao(valores, etapa, { comDias });

    if (!parcial) {
      onFechar();

      return;
    }

    // `mutateAsync`, não `onSuccess` do `mutate`: o funil relido muda a `key` do painel (nome,
    // probabilidade, dias) e o remonta antes do fim; o callback do `mutate` se perderia e o painel
    // ficaria aberto sem o aviso. O erro continua em `atualizar.error` (o painel não remonta).
    atualizar
      .mutateAsync({ tipo: TIPOS_LISTA.STATUS, id: etapa.id, parcial })
      .then(() => onSalva(etapa))
      .catch(() => {});
  }

  return (
    <Card aria-label={`Editar etapa ${etapa.label}`} layout="plain" className="p-4" as="section">
      <Form className="grid gap-4" noValidate onSubmit={handleSubmit}>
        <h3 className="text-sm font-medium">Editar etapa {etapa.label}</h3>

        <CamposDaEtapa
          comDias={comDias && !final}
          comTextoPublico={!final}
          erroDe={erroDe}
          idBase={`etapa-${etapa.id}`}
          motivoProbabilidadeTravada={
            final
              ? etapa.category === 'ganho'
                ? 'Etapa de ganho: sempre 100%.'
                : 'Etapa de perda: sempre 0%.'
              : null
          }
          onAlterar={alterar}
          valores={valores}
        />

        {erroSemCampo && (
          <ApiErrorAlert
            error={atualizar.error}
            id={`etapa-${etapa.id}-erro`}
            title="Não foi possível salvar"
          />
        )}

        <div className="flex flex-wrap justify-end gap-2">
          {onExcluir && (
            <Button
              className="mr-auto"
              disabled={atualizar.isPending}
              onClick={onExcluir}
              type="button"
              variant="destructive"
            >
              Excluir etapa
            </Button>
          )}
          <Button disabled={atualizar.isPending} onClick={onFechar} type="button" variant="outline">
            Fechar edição
          </Button>
          <Button
            aria-busy={atualizar.isPending}
            disabled={atualizar.isPending}
            loading={atualizar.isPending}
            loadingText="Salvando…"
            type="submit"
          >
            Salvar etapa
          </Button>
        </div>
      </Form>
    </Card>
  );
}
