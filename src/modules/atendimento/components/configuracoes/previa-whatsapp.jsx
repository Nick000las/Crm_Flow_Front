/**
 * @file Prévia aproximada de uma mensagem com botões ou lista, no estilo do WhatsApp (S2-A12): o
 * balão com o texto, os botões ou o botão que abre a lista e os itens. Só leitura (nada aqui é
 * clicável); o cliente só toca nas opções depois que o bot enviar.
 */
import { List } from 'lucide-react';

import { cn } from '@/lib/utils';

import { modeloDaPrevia, TIPOS_DA_INTERATIVA } from '../../lib/interativas';
import { TEXTOS_INTERATIVAS as T } from '../../lib/interativas-textos';

/** Texto da opção ou o aviso de que está sem texto. */
const rotuloDaOpcao = (titulo) => titulo || T.previaOpcaoVazia;

/**
 * @param {{
 *   item: import('../../lib/interativas').InterativaDoFormulario,
 *   indice: number,
 *   className?: string,
 * }} props `indice` começa em 1.
 */
export function PreviaWhatsApp({ item, indice, className }) {
  const previa = modeloDaPrevia(item);
  const botoes = previa.tipo === TIPOS_DA_INTERATIVA.BOTOES;
  const vazia = previa.corpo === '' && previa.opcoes.every((opcao) => opcao.titulo === '');

  return (
    <figure
      aria-label={T.previaRotulo(indice)}
      className={cn('grid gap-2 rounded-xl bg-emerald-50 p-3 dark:bg-emerald-950/30', className)}
    >
      {vazia ? (
        <p className="text-xs text-muted-foreground">{T.previaVazia}</p>
      ) : (
        <>
          <div className="grid max-w-xs overflow-hidden rounded-lg rounded-tl-none border border-border/60 bg-card text-sm text-foreground shadow-xs">
            <p className="px-3 py-2 break-words whitespace-pre-wrap">
              {previa.corpo || T.previaVazia}
            </p>
            {botoes ? (
              <ul
                aria-label={T.opcoesTitulo(previa.tipo)}
                className="grid divide-y divide-border/60 border-t border-border/60"
              >
                {previa.opcoes.map((opcao, posicao) => (
                  <li
                    className="px-3 py-2 text-center font-medium break-words text-sky-700 dark:text-sky-400"
                    key={posicao}
                  >
                    {rotuloDaOpcao(opcao.titulo)}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="flex items-center justify-center gap-1.5 border-t border-border/60 px-3 py-2 text-center font-medium break-words text-sky-700 dark:text-sky-400">
                <List aria-hidden="true" className="size-4 shrink-0" />
                {previa.rotuloDoBotao}
              </p>
            )}
          </div>

          {!botoes && (
            <div className="grid max-w-xs gap-1 rounded-lg border border-border/60 bg-card p-3 text-sm shadow-xs">
              <p className="text-xs text-muted-foreground">
                {T.previaListaAbre} “{previa.rotuloDoBotao}”:
              </p>
              <ul
                aria-label={T.opcoesTitulo(previa.tipo)}
                className="grid divide-y divide-border/60"
              >
                {previa.opcoes.map((opcao, posicao) => (
                  <li className="grid gap-0.5 py-1.5" key={posicao}>
                    <span className="font-medium break-words">{rotuloDaOpcao(opcao.titulo)}</span>
                    {opcao.descricao && (
                      <span className="text-xs break-words text-muted-foreground">
                        {opcao.descricao}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}
      <figcaption className="text-xs text-muted-foreground">{T.previaRespostaDoCliente}</figcaption>
    </figure>
  );
}
