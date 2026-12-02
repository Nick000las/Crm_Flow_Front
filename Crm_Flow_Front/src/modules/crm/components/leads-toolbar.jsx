/**
 * @file Busca, filtros, views e colunas da lista. Tudo que muda a consulta passa por
 * `atualizar` (URL) e volta para a primeira página.
 */
import { Flame, SlidersHorizontal, UserCheck, UserX } from 'lucide-react';
import { Link } from 'react-router-dom';

import { Button, buttonVariants } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { temFeature } from '@/lib/acesso';

import { CRM_FEATURES } from '../constants';
import { caminhoDaSecao } from '../lib/secoes-configuracoes';
import { estadoDaVisao, visaoDoEstado } from '../lib/url-state';
import { BuscaLeads } from './busca-leads';
import { ConstrutorFiltro } from './construtor-filtro';
import { SeletorColunas } from './seletor-colunas';
import { ViewsMenu } from './views-menu';

const totalFormatter = new Intl.NumberFormat('pt-BR');

/**
 * Busca, filtros, views e colunas da lista. Tudo que muda a consulta passa
 * por `atualizar` (URL) e volta para a primeira página.
 *
 * @param {{
 *   estado: import('../lib/url-state').EstadoLista,
 *   atualizar: (mudancas: Partial<import('../lib/url-state').EstadoLista>) => void,
 *   campos: import('../types').Campo[],
 *   usuarios: { id: string, nome: string }[],
 *   colunas: import('../lib/colunas').Coluna[],
 *   colunasSelecionadas: string[],
 *   onAlternarColuna: (id: string) => void,
 *   chavesComErro: Set<string>,
 *   comValor: boolean,
 *   comDataConversao: boolean,
 *   total: number | undefined,
 *   placeholderBusca: string,
 * }} props
 */
export function LeadsToolbar({
  estado,
  atualizar,
  campos,
  usuarios,
  colunas,
  colunasSelecionadas,
  onAlternarColuna,
  chavesComErro,
  comValor,
  comDataConversao,
  total,
  placeholderBusca,
}) {
  const { user } = useAuth();
  const comInatividade = temFeature(user, CRM_FEATURES.INATIVIDADE);
  const comLayout = temFeature(user, CRM_FEATURES.LAYOUT);
  const filtroAtual = estado.filtro;
  const meusAtivo = Boolean(user?.id && filtroAtual.usuarioResponsavelId === user.id);
  const semDonoAtivo = Boolean(filtroAtual.semResponsavel);
  const esfriandoAtivo = Boolean(filtroAtual.esfriando);

  function alternarMeusLeads() {
    if (!user?.id) {
      return;
    }

    const proximo = { ...filtroAtual };

    if (meusAtivo) {
      delete proximo.usuarioResponsavelId;
    } else {
      proximo.usuarioResponsavelId = user.id;
      delete proximo.semResponsavel;
    }

    atualizar({ filtro: proximo, pagina: 1 });
  }

  function alternarSemResponsavel() {
    const proximo = { ...filtroAtual };

    if (semDonoAtivo) {
      delete proximo.semResponsavel;
    } else {
      proximo.semResponsavel = true;
      delete proximo.usuarioResponsavelId;
    }

    atualizar({ filtro: proximo, pagina: 1 });
  }

  function alternarEsfriando() {
    const proximo = { ...filtroAtual };

    if (esfriandoAtivo) {
      delete proximo.esfriando;
    } else {
      proximo.esfriando = true;
    }

    atualizar({ filtro: proximo, pagina: 1 });
  }

  return (
    <div data-tour="crm-leads-toolbar" className="mb-3 space-y-2">
      <div className="theme-data-toolbar flex flex-wrap items-center gap-2">
        <BuscaLeads
          busca={estado.busca}
          onBuscaChange={(busca) => atualizar({ busca, pagina: 1 })}
          placeholder={placeholderBusca}
        />
        <ConstrutorFiltro
          campos={campos}
          chavesComErro={chavesComErro}
          comCiclo
          comDataConversao={comDataConversao}
          comValor={comValor}
          filtro={estado.filtro}
          onAplicar={(filtro) => atualizar({ filtro, pagina: 1 })}
          usuarios={usuarios}
        />
        {/* A view grava e reabre também a situação (Arquivados, Lixeira). */}
        <ViewsMenu
          onAplicar={(filtros) => atualizar(estadoDaVisao(filtros))}
          visaoAtual={visaoDoEstado(estado)}
        />
        <SeletorColunas
          colunas={colunas}
          onAlternar={onAlternarColuna}
          selecionadas={colunasSelecionadas}
        />
        {comLayout && (
          <Link
            className={buttonVariants({ variant: 'outline', size: 'sm' })}
            title="Personalizar layout da ficha e destaques do lead"
            to={caminhoDaSecao('layout')}
          >
            <SlidersHorizontal aria-hidden="true" />
            Layout
          </Link>
        )}
        {total !== undefined && (
          <p className="ml-auto text-xs text-muted-foreground tabular-nums">
            {totalFormatter.format(total)} {total === 1 ? 'lead' : 'leads'}
          </p>
        )}
      </div>

      {/* Filtros rápidos de 1 clique */}
      <div
        className="flex flex-wrap items-center gap-1.5"
        role="group"
        aria-label="Filtros rápidos"
      >
        {user?.id && (
          <Button
            aria-pressed={meusAtivo}
            className={meusAtivo ? 'border-primary/40 bg-primary/10 text-primary' : undefined}
            onClick={alternarMeusLeads}
            size="xs"
            type="button"
            variant={meusAtivo ? 'secondary' : 'outline'}
          >
            <UserCheck className="size-3.5" aria-hidden="true" />
            Meus leads
          </Button>
        )}
        <Button
          aria-pressed={semDonoAtivo}
          className={semDonoAtivo ? 'border-primary/40 bg-primary/10 text-primary' : undefined}
          onClick={alternarSemResponsavel}
          size="xs"
          type="button"
          variant={semDonoAtivo ? 'secondary' : 'outline'}
        >
          <UserX className="size-3.5" aria-hidden="true" />
          Sem responsável
        </Button>
        {comInatividade && (
          <Button
            aria-pressed={esfriandoAtivo}
            className={
              esfriandoAtivo
                ? 'border-warning/40 bg-warning/10 text-warning-foreground dark:text-warning'
                : undefined
            }
            onClick={alternarEsfriando}
            size="xs"
            type="button"
            variant={esfriandoAtivo ? 'secondary' : 'outline'}
          >
            <Flame className="size-3.5" aria-hidden="true" />
            Esfriando
          </Button>
        )}
      </div>
    </div>
  );
}
