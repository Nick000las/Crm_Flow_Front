/**
 * @file 👍/👎 de uma resposta do bot (S2-A17): a pessoa marca a resposta como boa ou ruim, com um
 * comentário curto opcional, e a avaliação fica salva por empresa. Uma resposta ruim pode virar um
 * caso de teste: abre o formulário já preenchido, sem salvar. Botões com rótulo de texto e foco
 * por teclado; a nota não depende de cor.
 */
import { useId, useState } from 'react';
import { FilePlus, ThumbsDown, ThumbsUp } from 'lucide-react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { Presenca } from '@/components/motion/presenca';
import { Recolhivel } from '@/components/motion/recolhivel';
import { Button } from '@/components/ui/button';
import { Form } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';

import { useRegistrarAvaliacao } from '../../hooks/use-testes-do-bot';
import { corpoDaAvaliacao, LIMITES_DOS_TESTES } from '../../lib/testes-do-bot';
import { TEXTOS_TESTES as T } from '../../lib/testes-do-bot-textos';

const BOA = 'boa';
const RUIM = 'ruim';

/**
 * @param {{
 *   origem: 'simulador' | 'caso',
 *   trechoDaResposta: string,
 *   casoReferencia?: string | null,
 *   execucaoId?: string | null,
 *   onCriarCaso?: () => void,
 * }} props
 */
export function AvaliacaoDaResposta({
  origem,
  trechoDaResposta,
  casoReferencia = null,
  execucaoId = null,
  onCriarCaso,
}) {
  const id = useId();
  const registrar = useRegistrarAvaliacao();
  const [nota, setNota] = useState(null);
  const [comentario, setComentario] = useState('');
  const [salva, setSalva] = useState(null);

  function escolher(valor) {
    setNota(valor);
    setSalva(null);
  }

  function salvar(event) {
    event.preventDefault();

    if (!nota || registrar.isPending) {
      return;
    }

    registrar.mutate(
      corpoDaAvaliacao({
        origem,
        avaliacao: nota,
        comentario,
        trechoDaResposta,
        casoReferencia,
        execucaoId,
      }),
      { onSuccess: () => setSalva(nota) },
    );
  }

  return (
    <div className="min-w-0">
      <div
        aria-label={T.avaliarGrupo}
        className={cn('flex flex-wrap items-center gap-2', origem === 'simulador' && 'justify-end')}
        role="group"
      >
        <Button
          aria-label={T.marcarBoa}
          aria-pressed={nota === BOA}
          onClick={() => escolher(BOA)}
          size="xs"
          variant={nota === BOA ? 'default' : 'outline'}
        >
          <ThumbsUp aria-hidden="true" />
          {T.avaliacaoBoa}
        </Button>
        <Button
          aria-label={T.marcarRuim}
          aria-pressed={nota === RUIM}
          onClick={() => escolher(RUIM)}
          size="xs"
          variant={nota === RUIM ? 'destructive' : 'outline'}
        >
          <ThumbsDown aria-hidden="true" />
          {T.avaliacaoRuim}
        </Button>
        {salva && (
          <span className="flow-aparece text-xs text-muted-foreground" role="status">
            {T.avaliacaoMarcada(salva === BOA ? T.avaliacaoBoa : T.avaliacaoRuim)}
          </span>
        )}
      </div>

      <Recolhivel aberto={Boolean(nota)}>
        <Form className="grid min-w-0 pt-2" noValidate onSubmit={salvar}>
          <Label className="pb-1.5" htmlFor={`${id}-comentario`}>
            {T.comentarioRotulo}
          </Label>
          <Input
            aria-describedby={`${id}-ajuda`}
            id={`${id}-comentario`}
            maxLength={LIMITES_DOS_TESTES.comentarioDaAvaliacao}
            onChange={(event) => setComentario(event.target.value)}
            value={comentario}
          />
          <p className="pt-1.5 text-xs text-muted-foreground" id={`${id}-ajuda`}>
            {T.comentarioAjuda(LIMITES_DOS_TESTES.comentarioDaAvaliacao)}
          </p>
          <div className="flex flex-wrap items-center gap-2 pt-2">
            <Button
              loading={registrar.isPending}
              loadingText={T.salvandoAvaliacao}
              size="xs"
              type="submit"
            >
              {T.salvarAvaliacao}
            </Button>
            <Presenca deslocar={false} visivel={nota === RUIM && Boolean(onCriarCaso)}>
              <Button onClick={onCriarCaso} size="xs" type="button" variant="outline">
                <FilePlus aria-hidden="true" />
                {T.criarCasoDaResposta}
              </Button>
            </Presenca>
          </div>
          <Recolhivel aberto={nota === RUIM && Boolean(onCriarCaso)}>
            <p className="pt-2 text-xs text-muted-foreground">{T.criarCasoAjuda}</p>
          </Recolhivel>
          <Recolhivel aberto={Boolean(registrar.error)}>
            <div className="pt-2">
              <ApiErrorAlert error={registrar.error} title={T.avaliacaoFalhou} />
            </div>
          </Recolhivel>
        </Form>
      </Recolhivel>
    </div>
  );
}
