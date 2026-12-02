/**
 * @file Busca, filtros, views e colunas da lista. Tudo que muda a consulta passa por
 * `atualizar` (URL) e volta para a primeira página.
 */
import { Flame, SlidersHorizontal, UserCheck, UserX } from 'lucide-react';
import { Link } from 'react-router-dom';

import { Button, buttonVariants } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { temFeature } from '@/lib/acesso';
import { cn } from '@/lib/utils';

import { CRM_FEATURES } from '../constants';
import { caminhoDaSecao } from '../lib/secoes-configuracoes';
import { estadoDaVisao, visaoDoEstado } from '../lib/url-state';
import { BuscaLeads } from './busca-leads';
import { ConstrutorFiltro } from './construtor-filtro';
import { SeletorColunas } from './seletor-colunas';
import { ViewsMenu } from './views-menu';

const totalFormatter = new Intl.NumberFormat('pt-BR');
const ATALHO_ATIVO = 'border-primary/40 bg-primary/10 text-primary hover:bg-primary/15';

function Atalho({ ativo, icon: Icon, onClick, tom = ATALHO_ATIVO, children }) {
  return (
    <Button
      aria-pressed={ativo}
      className={cn('h-8 rounded-full px-3 font-normal', ativo && tom)}
      onClick={onClick}
      size="sm"
      type="button"
      variant="outline"
    >
      <Icon className="size-3.5" aria-hidden="true" />
      {children}
    </Button>
  );
}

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
    <div
      data-tour="crm-leads-toolbar"
      className="theme-data-toolbar mb-3 flex flex-wrap items-center gap-2"
    >
      <BuscaLeads
        busca={estado.busca}
        onBuscaChange={(busca) => atualizar({ busca, pagina: 1 })}
        placeholder={placeholderBusca}
      />

      {/* Filtros rápidos de 1 clique, no mesmo formato dos atalhos do Kanban. */}
      <div
        className="flex flex-wrap items-center gap-1.5"
        role="group"
        aria-label="Filtros rápidos"
      >
        {user?.id && (
          <Atalho ativo={meusAtivo} icon={UserCheck} onClick={alternarMeusLeads}>
            Meus leads
          </Atalho>
        )}
        <Atalho ativo={semDonoAtivo} icon={UserX} onClick={alternarSemResponsavel}>
          Sem responsável
        </Atalho>
        {comInatividade && (
          <Atalho
            ativo={esfriandoAtivo}
            icon={Flame}
            onClick={alternarEsfriando}
            tom="border-warning/40 bg-warning/10 text-warning-foreground hover:bg-warning/15 dark:text-warning"
          >
            Esfriando
          </Atalho>
        )}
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
      </div>

      <div className="ml-auto flex flex-wrap items-center gap-1 text-xs text-muted-foreground">
        {total !== undefined && (
          <p className="px-1 tabular-nums">
            {totalFormatter.format(total)} {total === 1 ? 'lead' : 'leads'}
          </p>
        )}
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
            className={cn(
              buttonVariants({ variant: 'ghost', size: 'xs' }),
              'gap-1.5 text-muted-foreground hover:text-foreground',
            )}
            title="Personalizar layout da ficha e destaques do lead"
            to={caminhoDaSecao('layout')}
          >
            <SlidersHorizontal aria-hidden="true" />
            Layout
          </Link>
        )}
      </div>
    </div>
  );
}
