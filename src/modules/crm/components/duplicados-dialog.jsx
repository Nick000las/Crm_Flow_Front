/**
 * @file 409 de duplicidade ao salvar: lista os parecidos abrindo cada um em nova aba para
 * preservar o rascunho atual. No aviso há "Salvar mesmo assim"; no bloqueio, não.
 */
import { ExternalLink } from 'lucide-react';

import { TextoCortado } from '@/components/texto-cortado';
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button, buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils';

import { candidatosDoErro, descreverCandidato, ehBloqueio } from '../lib/duplicidade';
import { ROTAS_CRM } from '../rotas';

const TEXTO = Object.freeze({
  aviso: {
    titulo: 'Já existe um lead parecido',
    descricao: 'Confira em uma nova aba se não é o mesmo lead. O que você preencheu continua aqui.',
  },
  bloqueio: {
    titulo: 'Já existe um lead com esses dados',
    descricao:
      'As regras de duplicidade da empresa não deixam salvar. Abra o lead existente em uma nova aba para conferir.',
  },
});

/**
 * 409 de duplicidade ao salvar: os parecidos abrem em nova aba para não perder
 * o rascunho em edição. No aviso há "Salvar mesmo assim" (reenvia com
 * `ignorarDuplicados`); no bloqueio, não.
 *
 * @param {{
 *   erro: import('@/services/api-error').ApiError | null,
 *   salvando: boolean,
 *   onFechar: () => void,
 *   onSalvarMesmoAssim: () => void,
 * }} props aberto enquanto houver `erro`
 */
export function DuplicadosDialog({ erro, salvando, onFechar, onSalvarMesmoAssim }) {
  const bloqueio = ehBloqueio(erro);
  const { titulo, descricao } = bloqueio ? TEXTO.bloqueio : TEXTO.aviso;
  const candidatos = candidatosDoErro(erro);

  return (
    <AlertDialog onOpenChange={(aberto) => !aberto && !salvando && onFechar()} open={Boolean(erro)}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{titulo}</AlertDialogTitle>
          <AlertDialogDescription>{descricao}</AlertDialogDescription>
        </AlertDialogHeader>

        {candidatos.length > 0 && (
          <ul className="rounded-lg border border-border">
            {candidatos.map((candidato) => (
              <li
                className="flex items-center justify-between gap-3 border-b border-border px-3 py-2 last:border-b-0"
                key={candidato.id}
              >
                <div className="grid min-w-0 text-sm">
                  <TextoCortado className="truncate font-medium">{candidato.nome}</TextoCortado>
                  <span className="text-xs text-muted-foreground">
                    {descreverCandidato(candidato)}
                  </span>
                </div>
                <a
                  aria-disabled={salvando || undefined}
                  aria-label={`Abrir ${candidato.nome} em nova aba`}
                  className={cn(
                    buttonVariants({ size: 'sm', variant: 'outline' }),
                    'shrink-0',
                    salvando && 'pointer-events-none opacity-50',
                  )}
                  href={ROTAS_CRM.lead(candidato.id)}
                  rel="noopener noreferrer"
                  tabIndex={salvando ? -1 : undefined}
                  target="_blank"
                >
                  {bloqueio ? 'Abrir existente' : 'Abrir'}
                  <ExternalLink aria-hidden="true" className="size-3.5" />
                </a>
              </li>
            ))}
          </ul>
        )}

        <AlertDialogFooter>
          <AlertDialogCancel disabled={salvando}>Voltar ao formulário</AlertDialogCancel>
          {!bloqueio && (
            <Button
              aria-busy={salvando}
              disabled={salvando}
              onClick={onSalvarMesmoAssim}
              loading={salvando}
              loadingText="Salvando…"
            >
              {'Salvar mesmo assim'}
            </Button>
          )}
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
