/**
 * @file Diálogo de criação e edição de etiqueta de conversa (S2-A07, INB-20): nome (até 30,
 * sem repetir) e cor da paleta fixa, com prévia do selo e o erro do back sob o campo.
 */
import { useId, useState } from 'react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { FieldError } from '@/components/field-error';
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
import { Radio } from '@/components/ui/radio';
import { cn } from '@/lib/utils';
import { ApiError } from '@/services/api-error';

import { EtiquetaChip } from '../inbox/components/etiqueta-chip';
import { COR_PADRAO_DA_ETIQUETA, LIMITES_DAS_ETIQUETAS } from '../inbox/constants';
import { useCriarEtiqueta, useEditarEtiqueta } from '../inbox/hooks/use-etiquetas';
import {
  classesDaCor,
  coresDaPaleta,
  mudancaDaEtiqueta,
  validarNomeDaEtiqueta,
} from '../inbox/lib/etiquetas';
import { TEXTOS_ETIQUETAS as T } from '../inbox/lib/etiquetas-textos';

/** O erro do nome vindo do back (409 repetido, 400 catálogo cheio) ou um erro geral. */
function erroDoBack(error) {
  if (!error) {
    return { nome: null, geral: null };
  }

  const nome = error instanceof ApiError ? error.fields?.nome?.[0] : null;

  return { nome: nome ?? null, geral: nome ? null : error };
}

/** Montado só com o diálogo aberto: sempre reabre com os valores da etiqueta. */
function FormEtiqueta({ etiqueta, catalogo, onSalvo, onSalvandoChange }) {
  const prefixo = useId();
  const editando = Boolean(etiqueta);
  const [nome, setNome] = useState(etiqueta?.nome ?? '');
  const [cor, setCor] = useState(etiqueta?.cor ?? COR_PADRAO_DA_ETIQUETA);
  const [erroLocal, setErroLocal] = useState(null);
  const criar = useCriarEtiqueta();
  const editar = useEditarEtiqueta();
  const mutacao = editando ? editar : criar;
  const { nome: erroDoNome, geral } = erroDoBack(mutacao.error);
  const erro = erroLocal ?? erroDoNome;
  const nomeId = `${prefixo}-nome`;
  const erroId = `${prefixo}-erro`;

  function aoEnviar(evento) {
    evento.preventDefault();

    const problema = validarNomeDaEtiqueta(nome, catalogo, etiqueta?.id ?? null);

    if (problema) {
      setErroLocal(problema);

      return;
    }

    onSalvandoChange(true);

    const concluir = (aviso) => () => {
      onSalvandoChange(false);
      onSalvo(aviso);
    };
    const falhar = () => onSalvandoChange(false);

    if (editando) {
      const mudanca = mudancaDaEtiqueta({ nome, cor }, etiqueta);

      if (!mudanca) {
        onSalvandoChange(false);
        onSalvo(null);

        return;
      }

      editar.mutate(
        { id: etiqueta.id, parcial: mudanca },
        { onSuccess: concluir(T.salvaAviso(nome.trim())), onError: falhar },
      );
    } else {
      criar.mutate(
        { nome: nome.trim(), cor },
        { onSuccess: concluir(T.criadaAviso(nome.trim())), onError: falhar },
      );
    }
  }

  return (
    <Form className="grid gap-4" noValidate onSubmit={aoEnviar}>
      {geral && <ApiErrorAlert error={geral} />}

      <div className="grid gap-1.5">
        <Label htmlFor={nomeId}>{T.campoNome}</Label>
        <Input
          aria-describedby={erro ? erroId : `${nomeId}-ajuda`}
          aria-invalid={erro ? true : undefined}
          autoComplete="off"
          autoFocus
          id={nomeId}
          maxLength={LIMITES_DAS_ETIQUETAS.NOME_MAXIMO}
          onChange={(evento) => {
            setNome(evento.target.value);
            setErroLocal(null);

            if (mutacao.error) {
              mutacao.reset();
            }
          }}
          value={nome}
        />
        <p className="text-xs text-muted-foreground" id={`${nomeId}-ajuda`}>
          {T.nomeAjuda(LIMITES_DAS_ETIQUETAS.NOME_MAXIMO)}
        </p>
        <FieldError id={erroId} message={erro} />
      </div>

      <fieldset className="grid gap-2">
        <legend className="text-sm font-medium">{T.campoCor}</legend>
        <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4" role="radiogroup">
          {coresDaPaleta().map((opcao) => (
            <label
              key={opcao.cor}
              className={cn(
                'flex min-h-9 cursor-pointer items-center gap-2 rounded-lg border border-border px-2 text-sm transition-colors hover:bg-accent/60',
                cor === opcao.cor && 'border-primary/50 bg-primary/10',
              )}
            >
              <Radio
                checked={cor === opcao.cor}
                name={`${prefixo}-cor`}
                onChange={() => setCor(opcao.cor)}
                value={opcao.cor}
              />
              <span
                aria-hidden="true"
                className={cn('size-3 shrink-0 rounded-full', classesDaCor(opcao.cor).ponto)}
              />
              {opcao.nome}
            </label>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">{T.corAjuda}</p>
      </fieldset>

      <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
        <span>{T.previa}:</span>
        <EtiquetaChip etiqueta={{ id: 'previa', nome: nome.trim() || '…', cor }} />
      </div>

      <DialogFooter>
        <DialogClose
          render={<Button disabled={mutacao.isPending} type="button" variant="outline" />}
        >
          {T.cancelar}
        </DialogClose>
        <Button loading={mutacao.isPending} loadingText={T.salvando} type="submit">
          {T.salvar}
        </Button>
      </DialogFooter>
    </Form>
  );
}

/**
 * Criar ou editar uma etiqueta.
 *
 * @param {{
 *   open: boolean,
 *   onOpenChange: (open: boolean) => void,
 *   etiqueta?: { id: string, nome: string, cor: string } | null,
 *   catalogo: { id: string, nome: string }[],
 *   onSalvo: (aviso: string | null) => void,
 *   abertura: number,
 * }} props `onSalvo(null)` = nada mudou
 */
export function EtiquetaDialog({ open, onOpenChange, etiqueta, catalogo, onSalvo, abertura }) {
  const [salvando, setSalvando] = useState(false);

  return (
    <Dialog
      onOpenChange={(proximo) => {
        if (!salvando) {
          onOpenChange(proximo);
        }
      }}
      open={open}
    >
      <DialogContent className="sm:max-w-md" showCloseButton={!salvando}>
        <DialogHeader>
          <DialogTitle>{etiqueta ? T.tituloEditar : T.tituloNovo}</DialogTitle>
          <DialogDescription>{T.descricaoDialogo}</DialogDescription>
        </DialogHeader>
        {open && (
          <FormEtiqueta
            key={`${etiqueta?.id ?? 'nova'}-${abertura}`}
            catalogo={catalogo}
            etiqueta={etiqueta}
            onSalvandoChange={setSalvando}
            onSalvo={(aviso) => {
              onOpenChange(false);
              onSalvo(aviso);
            }}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
