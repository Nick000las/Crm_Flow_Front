/**
 * @file Diálogo de criação e edição de resposta rápida (S2-G03, INB-05): atalho, título e texto
 * com variáveis do contato, e a prévia do texto com um contato de exemplo (e com o dado faltando,
 * para mostrar o fallback). O erro do back aparece sob o campo.
 */
import { useId, useState } from 'react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { FieldError } from '@/components/field-error';
import { Recolhivel } from '@/components/motion/recolhivel';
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
import { Textarea } from '@/components/ui/textarea';
import { ApiError } from '@/services/api-error';

import {
  useCriarRespostaRapida,
  useEditarRespostaRapida,
} from '../inbox/hooks/use-respostas-rapidas';
import {
  normalizarAtalho,
  preencherVariaveis,
  validarResposta,
} from '../inbox/lib/respostas-rapidas';
import { TEXTOS_RESPOSTAS_RAPIDAS as T } from '../inbox/lib/respostas-rapidas-textos';
import { LIMITES_DAS_RESPOSTAS_RAPIDAS as LIMITES } from '../inbox/respostas-rapidas-constants';

/** O primeiro erro de cada campo vindo do back, e o que sobra como erro geral. */
function errosDoBack(error) {
  if (!error) {
    return { campos: {}, geral: null };
  }

  const campos = error instanceof ApiError ? (error.fields ?? {}) : {};
  const doBack = {
    atalho: campos.atalho?.[0] ?? null,
    titulo: campos.titulo?.[0] ?? null,
    texto: campos.texto?.[0] ?? null,
  };

  return { campos: doBack, geral: Object.values(doBack).some(Boolean) ? null : error };
}

/** Montado só com o diálogo aberto: sempre reabre com os valores da resposta. */
function FormResposta({ resposta, onSalvo, onSalvandoChange }) {
  const prefixo = useId();
  const editando = Boolean(resposta);
  const [atalho, setAtalho] = useState(resposta?.atalho ?? '');
  const [titulo, setTitulo] = useState(resposta?.titulo ?? '');
  const [texto, setTexto] = useState(resposta?.texto ?? '');
  const [errosLocais, setErrosLocais] = useState({});
  const criar = useCriarRespostaRapida();
  const editar = useEditarRespostaRapida();
  const mutacao = editando ? editar : criar;
  const { campos, geral } = errosDoBack(mutacao.error);
  const erro = (campo) => errosLocais[campo] ?? campos[campo] ?? null;
  const id = (campo) => `${prefixo}-${campo}`;

  /** @param {(valor: string) => void} definir @param {string} campo */
  const aoMudar = (definir, campo) => (evento) => {
    definir(evento.target.value);
    setErrosLocais((atuais) => ({ ...atuais, [campo]: undefined }));

    if (mutacao.error) {
      mutacao.reset();
    }
  };

  function aoEnviar(evento) {
    evento.preventDefault();

    const erros = validarResposta({ atalho, titulo, texto });

    if (Object.keys(erros).length > 0) {
      setErrosLocais(erros);

      return;
    }

    const dados = { atalho: normalizarAtalho(atalho), titulo: titulo.trim(), texto: texto.trim() };

    onSalvandoChange(true);

    const concluir = () => {
      onSalvandoChange(false);
      onSalvo(editando ? T.salvaAviso(dados.atalho) : T.criadaAviso(dados.atalho));
    };
    const falhar = () => onSalvandoChange(false);

    if (editando) {
      editar.mutate({ id: resposta.id, parcial: dados }, { onSuccess: concluir, onError: falhar });
    } else {
      criar.mutate(dados, { onSuccess: concluir, onError: falhar });
    }
  }

  return (
    <Form className="flex flex-col gap-4" noValidate onSubmit={aoEnviar}>
      {geral && <ApiErrorAlert error={geral} />}

      <div className="grid gap-1.5">
        <Label htmlFor={id('atalho')}>{T.campoAtalho}</Label>
        <div className="flex items-center gap-2">
          <span aria-hidden="true" className="text-sm text-muted-foreground">
            /
          </span>
          <Input
            aria-describedby={erro('atalho') ? id('atalho-erro') : id('atalho-ajuda')}
            aria-invalid={erro('atalho') ? true : undefined}
            autoComplete="off"
            autoFocus
            id={id('atalho')}
            maxLength={LIMITES.ATALHO_MAXIMO + 1}
            onChange={aoMudar(setAtalho, 'atalho')}
            value={atalho}
          />
        </div>
        <p className="text-xs text-muted-foreground" id={id('atalho-ajuda')}>
          {T.atalhoAjuda(LIMITES.ATALHO_MAXIMO)}
        </p>
        <FieldError id={id('atalho-erro')} message={erro('atalho')} />
      </div>

      <div className="grid gap-1.5">
        <Label htmlFor={id('titulo')}>{T.campoTitulo}</Label>
        <Input
          aria-describedby={erro('titulo') ? id('titulo-erro') : id('titulo-ajuda')}
          aria-invalid={erro('titulo') ? true : undefined}
          autoComplete="off"
          id={id('titulo')}
          maxLength={LIMITES.TITULO_MAXIMO}
          onChange={aoMudar(setTitulo, 'titulo')}
          value={titulo}
        />
        <p className="text-xs text-muted-foreground" id={id('titulo-ajuda')}>
          {T.tituloAjuda}
        </p>
        <FieldError id={id('titulo-erro')} message={erro('titulo')} />
      </div>

      <div className="grid gap-1.5">
        <Label htmlFor={id('texto')}>{T.campoTexto}</Label>
        <Textarea
          aria-describedby={erro('texto') ? id('texto-erro') : id('texto-ajuda')}
          aria-invalid={erro('texto') ? true : undefined}
          className="h-28"
          id={id('texto')}
          maxLength={LIMITES.TEXTO_MAXIMO}
          onChange={aoMudar(setTexto, 'texto')}
          value={texto}
        />
        <p className="text-xs text-muted-foreground" id={id('texto-ajuda')}>
          {T.variaveisAjuda}
        </p>
        <FieldError id={id('texto-erro')} message={erro('texto')} />
      </div>

      <Recolhivel aberto={Boolean(texto.trim())} className="-mt-4">
        <div className="pt-4">
          <div
            className="grid gap-1 rounded-lg border border-border bg-muted/40 p-2.5 text-sm"
            data-previa=""
          >
            <p className="text-xs font-medium text-muted-foreground">{T.previa}</p>
            <p className="whitespace-pre-wrap wrap-anywhere">
              {preencherVariaveis(texto, T.contatoDeExemplo)}
            </p>
          </div>
        </div>
      </Recolhivel>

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
 * Criar ou editar uma resposta rápida.
 *
 * @param {{
 *   open: boolean,
 *   onOpenChange: (open: boolean) => void,
 *   resposta?: import('../inbox/api/respostas-rapidas.api').RespostaRapida | null,
 *   onSalvo: (aviso: string) => void,
 *   abertura: number,
 * }} props
 */
export function RespostaRapidaDialog({ open, onOpenChange, resposta, onSalvo, abertura }) {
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
      <DialogContent className="sm:max-w-lg" showCloseButton={!salvando}>
        <DialogHeader>
          <DialogTitle>{resposta ? T.tituloEditar : T.tituloNova}</DialogTitle>
          <DialogDescription>{T.descricaoDialogo}</DialogDescription>
        </DialogHeader>
        {open && (
          <FormResposta
            key={`${resposta?.id ?? 'nova'}-${abertura}`}
            onSalvandoChange={setSalvando}
            onSalvo={(aviso) => {
              onOpenChange(false);
              onSalvo(aviso);
            }}
            resposta={resposta}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
