/**
 * @file Construtor de filtro em Popover. Edita um rascunho preservado ao fechar acidentalmente
 * e só aplica no botão "Aplicar" (ou ao limpar tudo).
 */
import { useState } from 'react';
import { ListFilter, Plus } from 'lucide-react';

import { AlturaNaTroca } from '@/components/motion/altura-na-troca';
import { ListaAnimada } from '@/components/motion/lista-animada';
import { Button, buttonVariants } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from '@/components/ui/popover';
import { Separator } from '@/components/ui/separator';
import { useEsperou } from '@/hooks/use-esperou';
import { cn } from '@/lib/utils';

import { BUSCA_LEADS } from '../constants';
import {
  contarFiltros,
  filtroDoRascunho,
  novaLinha,
  rascunhoDoFiltro,
  rascunhoVazio,
} from '../lib/filtro';
import { FiltrosFixos } from './filtros-fixos';
import { LinhaFiltro } from './linha-filtro';

/**
 * Construtor de filtro em Popover. Edita um rascunho e só aplica no botão
 * "Aplicar" — cada aplicação é uma busca. Abrir de novo recomeça do filtro
 * aplicado, descartando o que não foi aplicado.
 *
 * @param {{
 *   filtro: import('../lib/filtro').FiltroAplicado,
 *   campos: import('../types').Campo[],
 *   usuarios: { id: string, nome: string }[],
 *   chavesComErro: Set<string>,
 *   comValor: boolean,
 *   comCiclo?: boolean,
 *   comDataConversao?: boolean,
 *   onAplicar: (filtro: import('../lib/filtro').FiltroAplicado) => void,
 *   titulo?: string,
 * }} props
 */
export function ConstrutorFiltro({
  filtro,
  campos,
  usuarios,
  chavesComErro,
  comValor,
  comCiclo = false,
  comDataConversao = true,
  onAplicar,
  titulo = 'Filtrar leads',
}) {
  const [aberto, setAberto] = useState(false);
  const [rascunho, setRascunho] = useState(rascunhoVazio);
  const [rascunhoPendente, setRascunhoPendente] = useState(false);
  const [chaveDoFiltroBase, setChaveDoFiltroBase] = useState(() => JSON.stringify(filtro));
  const [erros, setErros] = useState({});
  // A primeira linha monta a lista; reabrir o painel com linhas não anima.
  const adicionou = useEsperou(aberto && rascunho.linhas.length === 0);
  const total = contarFiltros(filtro);
  const limiteAtingido = rascunho.linhas.length >= BUSCA_LEADS.MAX_FILTROS;
  const chaveAtual = JSON.stringify(filtro);

  function handleOpenChange(proximo) {
    if (proximo) {
      // Preserva o rascunho se o usuário fechou sem aplicar e o filtro aplicado não mudou fora daqui.
      if (!rascunhoPendente || chaveAtual !== chaveDoFiltroBase) {
        setRascunho(rascunhoDoFiltro(filtro, campos));
        setChaveDoFiltroBase(chaveAtual);
        setRascunhoPendente(false);
        setErros({});
      }
    }

    setAberto(proximo);
  }

  function atualizarRascunho(transformar) {
    setRascunho(transformar);
    setRascunhoPendente(true);
  }

  function alterarLinhas(transformar) {
    atualizarRascunho((atual) => ({ ...atual, linhas: transformar(atual.linhas) }));
  }

  function aplicar(proximoRascunho) {
    const resultado = filtroDoRascunho(proximoRascunho, campos);

    if ('erros' in resultado) {
      setErros(resultado.erros);

      return;
    }

    setErros({});
    setRascunhoPendente(false);
    setChaveDoFiltroBase(JSON.stringify(resultado.filtro));
    onAplicar(resultado.filtro);
    setAberto(false);
  }

  function limparTudo() {
    const vazio = rascunhoVazio();

    setRascunho(vazio);
    aplicar(vazio);
  }

  function descartarRascunho() {
    setRascunho(rascunhoDoFiltro(filtro, campos));
    setChaveDoFiltroBase(chaveAtual);
    setRascunhoPendente(false);
    setErros({});
  }

  return (
    <Popover onOpenChange={handleOpenChange} open={aberto}>
      <PopoverTrigger
        className={cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'h-8 shrink-0')}
      >
        <ListFilter aria-hidden="true" />
        Filtros
        {total > 0 && <span className="text-xs tabular-nums">({total})</span>}
        {rascunhoPendente && (
          <>
            <span
              aria-hidden="true"
              className="size-1.5 rounded-full bg-warning"
              title="Alterações não aplicadas"
            />
            <span className="sr-only">(há alterações não aplicadas)</span>
          </>
        )}
      </PopoverTrigger>

      <PopoverContent
        align="start"
        className="w-[min(44rem,calc(100vw-2rem))] gap-3 p-3 ring-border"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <PopoverTitle className="text-sm font-medium">{titulo}</PopoverTitle>
          {rascunhoPendente && (
            <span className="flow-aparece text-xs text-muted-foreground" role="status">
              Alterações não aplicadas
            </span>
          )}
        </div>

        <AlturaNaTroca chave={rascunho.linhas.length}>
          {rascunho.linhas.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nenhum filtro adicionado.</p>
          ) : (
            <ListaAnimada
              className={cn('grid gap-2', adicionou && 'flow-aparece')}
              ordem={rascunho.linhas.map((linha) => linha.id)}
              subir={false}
            >
              {rascunho.linhas.map((linha) => (
                <LinhaFiltro
                  campos={campos}
                  erro={erros[linha.id]}
                  erroDoServidor={chavesComErro.has(linha.chave)}
                  key={linha.id}
                  linha={linha}
                  onChange={(proxima) =>
                    alterarLinhas((linhas) =>
                      linhas.map((atual) => (atual.id === linha.id ? proxima : atual)),
                    )
                  }
                  onRemover={() =>
                    alterarLinhas((linhas) => linhas.filter((atual) => atual.id !== linha.id))
                  }
                />
              ))}
            </ListaAnimada>
          )}
        </AlturaNaTroca>

        <Button
          className="w-fit"
          disabled={campos.length === 0 || limiteAtingido}
          onClick={() => alterarLinhas((linhas) => [...linhas, novaLinha(campos[0])])}
          size="sm"
          type="button"
          variant="outline"
        >
          <Plus aria-hidden="true" />
          Adicionar filtro
        </Button>

        <Separator />

        <FiltrosFixos
          comCiclo={comCiclo}
          comDataConversao={comDataConversao}
          comValor={comValor}
          erros={erros}
          fixos={rascunho.fixos}
          onChange={(chave, valor) =>
            atualizarRascunho((atual) => ({ ...atual, fixos: { ...atual.fixos, [chave]: valor } }))
          }
          usuarios={usuarios}
        />

        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
          <div>
            {rascunhoPendente && (
              <Button
                className="flow-aparece"
                onClick={descartarRascunho}
                size="sm"
                type="button"
                variant="ghost"
              >
                Descartar alterações
              </Button>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Button onClick={limparTudo} type="button" variant="ghost">
              Limpar tudo
            </Button>
            <Button onClick={() => aplicar(rascunho)} type="button">
              Aplicar
            </Button>
          </div>
        </footer>
      </PopoverContent>
    </Popover>
  );
}
