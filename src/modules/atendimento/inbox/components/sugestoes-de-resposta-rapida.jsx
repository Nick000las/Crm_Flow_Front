/**
 * @file Lista de sugestões do "/" no campo de resposta (S2-G03, INB-05): as respostas rápidas da
 * empresa que casam com o que a pessoa digitou. Escolher põe o texto no campo, para revisar e
 * editar antes de enviar. Quem gerencia as respostas (DONO) ganha o atalho para o cadastro.
 */
import { Zap } from 'lucide-react';
import { Link } from 'react-router-dom';

import { Recolhivel } from '@/components/motion/recolhivel';
import { TextoCortado } from '@/components/texto-cortado';
import { useAuth } from '@/hooks/useAuth';
import { cn } from '@/lib/utils';

import { ROTAS_ATENDIMENTO } from '../../constants';
import { TEXTOS_RESPOSTAS_RAPIDAS as T } from '../lib/respostas-rapidas-textos';
import { PAPEIS_QUE_GERENCIAM_RESPOSTAS } from '../respostas-rapidas-constants';

/**
 * @param {{
 *   sugestoes: ReturnType<typeof import('../hooks/use-respostas-rapidas').useRespostasRapidasNoCampo>,
 * }} props  Não desenha nada com a lista fechada.
 */
export function SugestoesDeRespostaRapida({ sugestoes }) {
  const { user } = useAuth();
  const podeGerenciar = PAPEIS_QUE_GERENCIAM_RESPOSTAS.includes(user?.role);
  const { aberta, itens, indice, listaId, carregando, erro, catalogoVazio, consulta } = sugestoes;

  let aviso = null;

  if (carregando) {
    aviso = T.carregando;
  } else if (erro) {
    aviso = T.erroCarregar;
  } else if (catalogoVazio) {
    aviso = podeGerenciar ? T.semRespostasDono : T.semRespostas;
  } else if (itens.length === 0) {
    aviso = T.nenhumaEncontrada;
  }

  // O vão do compositor vai dentro: margem não acompanha a altura.
  return (
    <Recolhivel aberto={aberta} className="-mt-2">
      <div className="pt-2">
        <div
          className="overflow-hidden rounded-xl border border-border bg-popover text-popover-foreground shadow-md"
          data-sugestoes-de-resposta=""
        >
          {aviso ? (
            <p
              className="flex flex-wrap items-center gap-x-2 px-3 py-2 text-xs text-muted-foreground"
              role="status"
            >
              {aviso}
              {catalogoVazio && podeGerenciar && (
                <Link
                  className="font-medium text-primary underline"
                  to={ROTAS_ATENDIMENTO.RESPOSTAS_RAPIDAS}
                >
                  {T.abrirCadastro}
                </Link>
              )}
            </p>
          ) : (
            <ul
              aria-label={T.listaAria}
              className="grid max-h-56 overflow-y-auto py-1"
              id={listaId}
              role="listbox"
            >
              {itens.map((resposta, posicao) => (
                <li
                  key={resposta.id}
                  aria-label={T.opcaoAria(resposta.atalho, resposta.titulo)}
                  aria-selected={posicao === indice}
                  className={cn(
                    'grid cursor-pointer gap-0.5 px-3 py-1.5 text-sm',
                    posicao === indice ? 'bg-accent text-accent-foreground' : 'hover:bg-accent/60',
                  )}
                  data-atalho={resposta.atalho}
                  id={`${listaId}-${posicao}`}
                  // `mousedown` e não `click`: o campo não perde o foco antes de receber o texto.
                  onMouseDown={(evento) => {
                    evento.preventDefault();
                    sugestoes.escolher(resposta);
                  }}
                  role="option"
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <Zap aria-hidden="true" className="size-3.5 shrink-0 text-muted-foreground" />
                    <span className="font-medium">/{resposta.atalho}</span>
                    <TextoCortado className="truncate text-muted-foreground">
                      {resposta.titulo}
                    </TextoCortado>
                  </span>
                  <TextoCortado className="line-clamp-1 pl-5.5 text-xs text-muted-foreground">
                    {resposta.texto}
                  </TextoCortado>
                </li>
              ))}
            </ul>
          )}
          <span className="sr-only" data-consulta={consulta} />
        </div>
      </div>
    </Recolhivel>
  );
}
