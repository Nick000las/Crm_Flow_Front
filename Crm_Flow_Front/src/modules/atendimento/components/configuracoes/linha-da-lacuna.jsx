/**
 * @file Uma pergunta sem resposta (S2-C06): a pergunta representativa (já sem dado pessoal), os
 * números e as ações do dono, todas por teclado. O texto do cliente é mostrado como texto puro.
 */
import { BookPlus, CheckCheck, EyeOff, FilePlus2, Undo2 } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

import { acoesDaLacuna, detalhesDaLacuna } from '../../lib/lacunas';
import { TEXTOS_LACUNAS as T } from '../../lib/lacunas-textos';

const ICONES = Object.freeze({
  adicionar: BookPlus,
  resolver: CheckCheck,
  ignorar: EyeOff,
  reabrir: Undo2,
});

const ROTULOS = Object.freeze({
  adicionar: T.adicionar,
  resolver: T.resolver,
  ignorar: T.ignorar,
  reabrir: T.reabrir,
});

const NOMES_ACESSIVEIS = Object.freeze({
  adicionar: T.adicionarDe,
  resolver: T.resolverDe,
  ignorar: T.ignorarDe,
  reabrir: T.reabrirDe,
});

const AJUDAS = Object.freeze({
  adicionar: T.adicionarAjuda,
  resolver: T.resolverAjuda,
  ignorar: T.ignorarAjuda,
});

/**
 * @param {{
 *   item: import('../../api/lacunas.api').LacunaDaBase,
 *   ocupada: boolean,
 *   faqCheia: boolean,
 *   onAdicionar: (item: object) => void,
 *   onDecidir: (item: object, acao: string) => void,
 *   onDocumento: (item: object) => void,
 * }} props
 */
export function LinhaDaLacuna({ item, ocupada, faqCheia, onAdicionar, onDecidir, onDocumento }) {
  const detalhes = detalhesDaLacuna(item);

  return (
    <li className="grid gap-2.5 px-5 py-3.5">
      <div className="grid min-w-0 gap-1">
        <p className="text-sm font-medium break-words text-foreground">
          <span className="sr-only">Pergunta: </span>
          {item.pergunta}
        </p>
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
          {detalhes.join(' · ')}
          {item.reaberta && item.situacao === 'aberta' && (
            <Badge variant="warning">{T.reaberta}</Badge>
          )}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        {acoesDaLacuna(item).map(({ chave, acao }) => {
          const Icone = ICONES[chave];
          const adicionar = chave === 'adicionar';

          return (
            <Button
              aria-label={NOMES_ACESSIVEIS[chave](item.pergunta)}
              disabled={ocupada || (adicionar && faqCheia)}
              key={chave}
              onClick={() => (adicionar ? onAdicionar(item) : onDecidir(item, acao))}
              size="sm"
              title={AJUDAS[chave]}
              type="button"
              variant={adicionar ? 'default' : chave === 'ignorar' ? 'ghost' : 'outline'}
            >
              <Icone aria-hidden="true" data-icon="inline-start" />
              {ROTULOS[chave]}
            </Button>
          );
        })}
        {item.situacao === 'aberta' && (
          <Button
            aria-label={T.documento.botaoDe(item.pergunta)}
            disabled={ocupada}
            onClick={() => onDocumento(item)}
            size="sm"
            type="button"
            variant="outline"
          >
            <FilePlus2 aria-hidden="true" data-icon="inline-start" />
            {T.documento.botao}
          </Button>
        )}
      </div>
    </li>
  );
}
