/**
 * @file Prévia e ativação do rascunho (M8.1): o texto em português e o exemplo numérico com valores
 * fictícios. Em regra de dinheiro (`sensivel`), o botão de confirmar é o que envia o `previaHash` da
 * prévia que o DONO está vendo; se o rascunho mudou depois dela (409), a prévia recarrega e ele
 * confirma de novo.
 */
import { useState } from 'react';
import { AlertTriangle } from 'lucide-react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { LoadingState } from '@/components/loading-state';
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
import { toApiError } from '@/services/api-error';

import { ativarRegra } from '../api/regras.api';
import { useMutacaoDeRegra, usePrevia } from '../hooks/use-regras';
import { exigeConfirmacao, previaDesatualizada, semRascunho } from '../lib/regras';

const AVISO_DESATUALIZADA =
  'O rascunho mudou depois desta prévia. Confira a prévia atualizada e confirme de novo.';

/** Os erros nos dados da regra (`dados.*`) → a primeira mensagem de cada campo. */
const errosDosDados = (error) =>
  Object.fromEntries(
    Object.entries(toApiError(error).fields)
      .filter(([caminho, mensagens]) => caminho.startsWith('dados.') && mensagens.length > 0)
      .map(([caminho, [mensagem]]) => [caminho, mensagem]),
  );

/** Quando a recusa é de um campo da regra, diz qual é o problema e leva de volta ao formulário. */
function ErroDaRegra({ error, title, onCorrigir }) {
  const erros = errosDosDados(error);
  const mensagens = [...new Set(Object.values(erros))].filter(
    (mensagem) => mensagem !== toApiError(error).message,
  );

  return (
    <div className="grid justify-items-start gap-2">
      <ApiErrorAlert className="w-full" error={error} title={title} />
      {mensagens.map((mensagem) => (
        <p className="text-sm text-destructive" key={mensagem}>
          {mensagem}
        </p>
      ))}
      {onCorrigir && Object.keys(erros).length > 0 && (
        <Button onClick={() => onCorrigir(erros)} size="sm" type="button" variant="outline">
          Corrigir a regra
        </Button>
      )}
    </div>
  );
}

function Conteudo({ regra, tipo, renderExemplo, onAtivada, onCorrigir }) {
  const previa = usePrevia(regra.id);
  const [aviso, setAviso] = useState('');
  const ativar = useMutacaoDeRegra((api, hash) => ativarRegra(api, regra.id, hash));
  const erroDaApi = ativar.error ? toApiError(ativar.error) : null;
  const sensivel = previa.data?.sensivel ?? tipo?.sensivel ?? false;
  const recarregar = previaDesatualizada(erroDaApi) || exigeConfirmacao(erroDaApi);

  function confirmar() {
    setAviso('');

    ativar.mutate(sensivel ? previa.data?.previaHash : undefined, {
      onSuccess: onAtivada,
      onError: (error) => {
        const apiError = toApiError(error);

        if (previaDesatualizada(apiError) || exigeConfirmacao(apiError)) {
          setAviso(AVISO_DESATUALIZADA);
          previa.refetch();
        }
      },
    });
  }

  if (previa.isPending) {
    return <LoadingState label="Carregando a prévia…" />;
  }

  if (previa.error) {
    return (
      <ErroDaRegra
        error={previa.error}
        onCorrigir={onCorrigir}
        title={
          semRascunho(toApiError(previa.error))
            ? 'Não há alteração pendente'
            : 'Não foi possível carregar a prévia'
        }
      />
    );
  }

  return (
    <div className="grid gap-4">
      {sensivel && (
        <p className="flex items-start gap-2 rounded-lg border border-warning/25 bg-warning/15 px-3 py-2 text-sm">
          <AlertTriangle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          Esta regra mexe com dinheiro. Ela vale a partir de agora; o que já passou não é
          recalculado.
        </p>
      )}
      <section aria-labelledby="previa-texto" className="grid gap-1">
        <h3 className="text-sm font-semibold" id="previa-texto">
          O que a regra diz
        </h3>
        <p className="whitespace-pre-line text-sm">{previa.data.texto}</p>
      </section>
      <section aria-labelledby="previa-exemplo" className="grid gap-1">
        <h3 className="text-sm font-semibold" id="previa-exemplo">
          Exemplo com valores fictícios
        </h3>
        {renderExemplo ? (
          renderExemplo(previa.data.exemplo)
        ) : (
          <pre className="max-h-48 overflow-auto rounded-lg bg-muted p-2 text-xs">
            {typeof previa.data.exemplo === 'string'
              ? previa.data.exemplo
              : JSON.stringify(previa.data.exemplo, null, 2)}
          </pre>
        )}
      </section>
      {aviso && (
        <p className="text-sm text-warning-foreground" role="status">
          {aviso}
        </p>
      )}
      {erroDaApi && !recarregar && (
        <ErroDaRegra
          error={erroDaApi}
          onCorrigir={onCorrigir}
          title="Não foi possível ativar a regra"
        />
      )}
      <DialogFooter>
        <DialogClose
          render={<Button disabled={ativar.isPending} type="button" variant="outline" />}
        >
          Voltar
        </DialogClose>
        <Button
          disabled={previa.isFetching}
          loading={ativar.isPending}
          loadingText="Ativando…"
          onClick={confirmar}
          type="button"
        >
          {sensivel ? 'Confirmar e ativar' : 'Ativar'}
        </Button>
      </DialogFooter>
    </div>
  );
}

/**
 * @param {{ regra: object | null, tipo?: object, onClose: () => void, onAtivada: () => void,
 *   renderExemplo?: (exemplo: any) => import('react').ReactNode,
 *   onCorrigir?: (erros: Record<string, string>) => void }} props `renderExemplo`: o módulo dono do
 *   tipo sabe ler o exemplo; sem ele, vai o JSON. `onCorrigir`: abre o formulário com os erros que a
 *   API apontou nos dados
 */
export function PreviaDialog({ regra, tipo, renderExemplo, onClose, onAtivada, onCorrigir }) {
  return (
    <Dialog onOpenChange={(aberto) => !aberto && onClose()} open={Boolean(regra)}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Ativar “{regra?.nome}”</DialogTitle>
          <DialogDescription>Confira como a regra vai valer antes de ativar.</DialogDescription>
        </DialogHeader>
        {regra && (
          <Conteudo
            key={regra.id}
            onAtivada={onAtivada}
            onCorrigir={onCorrigir}
            regra={regra}
            renderExemplo={renderExemplo}
            tipo={tipo}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
