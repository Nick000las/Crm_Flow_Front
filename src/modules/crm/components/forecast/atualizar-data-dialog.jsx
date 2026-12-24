/**
 * @file "Atualizar data prevista" (FC2): a mesma data nas oportunidades abertas marcadas na
 * lista do forecast. Cada uma passa pela edição normal; as que falham voltam em `ignoradas`,
 * com o motivo em texto.
 */
import { useState } from 'react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { CampoForm } from '@/components/campo-form';
import { FieldError } from '@/components/field-error';
import { AlturaNaTroca } from '@/components/motion/altura-na-troca';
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
import { focusFirstInvalidField } from '@/lib/form-validation';
import { getFieldError } from '@/services/api';

import { useAtualizarDataPrevista } from '../../hooks/use-forecast';
import { resumoDaAcao } from '../../lib/forecast';
import { TEXTOS_FORECAST } from '../../lib/forecast-textos';

const CAMPO_DATA = 'dataPrevistaFechamento';
const CAMPO_IDS = 'oportunidadeIds';
const DATA_OBRIGATORIA = 'Escolha a data prevista';

/** "Mesma data prevista em N oportunidades". @param {{ total: number }} props */
function Descricao({ total }) {
  return (
    <DialogDescription>
      Mesma data prevista{' '}
      {total === 1 ? (
        'no negócio selecionado'
      ) : (
        <>
          em <span className="tabular-nums">{total}</span> oportunidades
        </>
      )}
      .
    </DialogDescription>
  );
}

/** Depois do pedido: quantas mudaram e, uma por uma, as que ficaram de fora. */
function Resultado({ resumo, onFechar }) {
  return (
    <div className="flow-aparece flex flex-col gap-4">
      <p
        className="rounded-lg border border-border bg-surface px-3 py-2 text-xs tabular-nums"
        role="status"
      >
        {resumo.texto}
      </p>
      {resumo.ignoradas.length > 0 && (
        <div className="grid gap-1.5">
          <p className="text-sm font-medium">
            Não atualizadas{' '}
            <span className="text-xs text-muted-foreground tabular-nums">
              ({resumo.ignoradas.length})
            </span>
          </p>
          <ul className="max-h-60 divide-y divide-border overflow-y-auto rounded-xl border border-border">
            {resumo.ignoradas.map((ignorada) => (
              <li className="grid gap-0.5 px-3 py-2 text-sm" key={ignorada.id}>
                <span className="font-medium">{ignorada.nome}</span>
                <span className="text-xs text-destructive">{ignorada.motivo}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      <DialogFooter>
        <Button onClick={onFechar}>Fechar</Button>
      </DialogFooter>
    </div>
  );
}

/**
 * Montado só com o dialog aberto: cada abertura começa sem data e sem
 * resultado. Os itens são os da abertura: a página limpa a seleção em
 * `onConcluido`, e o resultado ainda precisa dos nomes e da contagem.
 */
function FormData({ selecionados, onConcluido, onFechar }) {
  const [enviados] = useState(selecionados);
  const [data, setData] = useState('');
  const [erroCliente, setErroCliente] = useState(null);
  const [resumo, setResumo] = useState(null);
  const atualizar = useAtualizarDataPrevista();
  const ocupado = atualizar.isPending;
  const total = enviados.length;

  const erroDaData =
    erroCliente ?? (atualizar.error ? getFieldError(atualizar.error, CAMPO_DATA) : null);
  const erroDosIds = atualizar.error ? getFieldError(atualizar.error, CAMPO_IDS) : null;
  const erroSemCampo = atualizar.error && !erroDaData && !erroDosIds;

  function alterar(valor) {
    setData(valor);
    setErroCliente(null);

    if (atualizar.error) {
      atualizar.reset();
    }
  }

  function handleSubmit(event) {
    event.preventDefault();

    if (!data) {
      setErroCliente(DATA_OBRIGATORIA);
      focusFirstInvalidField(event.currentTarget, ['forecast-data-prevista']);

      return;
    }

    atualizar.mutate(
      { oportunidadeIds: enviados.map((item) => item.id), dataPrevistaFechamento: data },
      {
        onSuccess: (resposta) => {
          const proximo = resumoDaAcao(resposta, enviados);

          setResumo(proximo);
          onConcluido?.(proximo);
        },
      },
    );
  }

  // Um só contêiner nos dois estados: a janela cresce ou encolhe junto na troca.
  return (
    <AlturaNaTroca chave={resumo ? 'resultado' : 'form'} sangra>
      {resumo ? (
        <Resultado onFechar={onFechar} resumo={resumo} />
      ) : (
        <Form className="flex flex-col gap-4" noValidate onSubmit={handleSubmit}>
          <Descricao total={total} />
          <CampoForm
            erro={erroDaData}
            id="forecast-data-prevista"
            label="Data prevista"
            obrigatorio
          >
            {(controle) => (
              <Input
                {...controle}
                autoFocus
                className="w-44 tabular-nums"
                disabled={ocupado}
                onChange={(event) => alterar(event.target.value)}
                required
                type="date"
                value={data}
              />
            )}
          </CampoForm>

          <Surge visivel={Boolean(erroDosIds)}>
            <FieldError className="text-sm" message={erroDosIds} />
          </Surge>
          <Surge visivel={Boolean(erroSemCampo)}>
            <ApiErrorAlert
              error={atualizar.error}
              id="forecast-data-erro"
              title="Não foi possível atualizar"
            />
          </Surge>

          <DialogFooter>
            <DialogClose render={<Button disabled={ocupado} type="button" variant="outline" />}>
              Cancelar
            </DialogClose>
            <Button
              aria-busy={ocupado}
              disabled={ocupado || total === 0}
              type="submit"
              loading={ocupado}
              loadingText="Atualizando…"
            >
              {TEXTOS_FORECAST.atualizarData}
            </Button>
          </DialogFooter>
        </Form>
      )}
    </AlturaNaTroca>
  );
}

/**
 * "Atualizar data prevista" (FC2): a mesma data nas oportunidades abertas
 * marcadas na lista do forecast. Cada uma passa pela edição normal; as que
 * falham voltam em `ignoradas`, com o motivo em texto.
 *
 * @param {{
 *   open: boolean,
 *   onOpenChange: (open: boolean) => void,
 *   selecionados: import('../../api/forecast.api').ItemForecast[],
 *   onConcluido?: (resumo: ReturnType<typeof resumoDaAcao>) => void,
 * }} props `onConcluido` chega uma vez, assim que o back responde 200
 */
export function AtualizarDataDialog({ open, onOpenChange, selecionados, onConcluido }) {
  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{TEXTOS_FORECAST.atualizarData}</DialogTitle>
        </DialogHeader>
        {open && (
          <FormData
            onConcluido={onConcluido}
            onFechar={() => onOpenChange(false)}
            selecionados={selecionados}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
