/**
 * @file Nota interna na linha do tempo da conversa (S2-G03, INB-06): um cartão em tom de aviso,
 * claramente diferente de mensagem, que diz que só a equipe vê. Os "@colegas" aparecem em
 * destaque.
 */
import { Fragment, useState } from 'react';
import { Lock } from 'lucide-react';

import { useMontadoAteSair } from '@/components/motion/use-montado-ate-sair';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

import { horaDaMensagem } from '../lib/inbox';
import { pedacosDaNota } from '../lib/notas';
import { TEXTOS_NOTAS as T } from '../lib/notas-textos';
import { NotaInternaDialog } from './nota-interna-dialog';
import { VersoesDaNota } from './versoes-da-nota';

/** O botão e o diálogo de edição: só na nota do próprio autor. */
function EditarNota({ nota }) {
  const [aberto, setAberto] = useState(false);
  const montado = useMontadoAteSair(aberto);

  return (
    <>
      <Button
        aria-label={T.editarAria}
        onClick={() => setAberto(true)}
        size="xs"
        type="button"
        variant="ghost"
      >
        {T.editar}
      </Button>
      {montado && (
        <NotaInternaDialog
          conversaId={nota.conversaId}
          nota={nota}
          onOpenChange={setAberto}
          open={aberto}
        />
      )}
    </>
  );
}

/**
 * @param {{
 *   nota: import('../api/notas.api').NotaInterna,
 *   usuarioLogadoId?: string,
 *   itemAnimado?: string,
 * }} props  Os nomes em `nota.mencionados` ganham destaque no texto. `itemAnimado`: a chave do item
 *   na `ListaAnimada`.
 */
export function NotaDaConversa({ nota, usuarioLogadoId, itemAnimado }) {
  const autor = nota.autor?.nome ?? T.autorDesconhecido;
  const minha = Boolean(usuarioLogadoId) && nota.autor?.id === usuarioLogadoId;

  return (
    <li
      className={cn(
        'mx-auto grid w-full max-w-[85%] gap-1 rounded-xl border border-warning/40 bg-warning/10 px-3 py-2 text-sm',
        minha && 'ml-auto mr-0',
      )}
      data-item-animado={itemAnimado}
      data-nota-interna={nota.id}
    >
      <p className="flex flex-wrap items-center gap-x-1.5 text-2xs text-muted-foreground">
        <Lock aria-hidden="true" className="size-3 shrink-0" />
        <span className="font-medium text-foreground">{T.rotulo}</span>
        <span>· {T.soEquipe}</span>
        <span className="sr-only">{T.notaDe(autor)}</span>
      </p>
      <p className="whitespace-pre-wrap wrap-anywhere text-foreground">
        {pedacosDaNota(
          nota.texto,
          (nota.mencionados ?? []).map((colega) => colega.nome),
        ).map((pedaco, posicao) =>
          pedaco.mencao ? (
            <strong key={posicao} className="font-semibold text-primary">
              {pedaco.texto}
            </strong>
          ) : (
            <Fragment key={posicao}>{pedaco.texto}</Fragment>
          ),
        )}
      </p>
      <div className="flex flex-wrap items-center gap-x-2 text-2xs text-muted-foreground">
        <p>
          {autor} · <span className="tabular-nums">{horaDaMensagem(nota.criadaEm)}</span>
          {nota.editadaEm && ` · ${T.editada}`}
        </p>
        {nota.editadaEm && <VersoesDaNota nota={nota} />}
        {minha && <EditarNota nota={nota} />}
      </div>
    </li>
  );
}
