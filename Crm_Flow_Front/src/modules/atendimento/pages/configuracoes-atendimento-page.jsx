/**
 * @file Configurações do Atendimento (`/atendimento/configuracoes/:secao`). Navegação interna por
 * seções, no padrão das Configurações do CRM; cada seção é um esqueleto vazio até a Sprint 1.
 */
import { Settings2 } from 'lucide-react';
import { Link, Navigate, useParams } from 'react-router-dom';

import { PageHeader } from '@/components/page-header';
import { cn } from '@/lib/utils';

import { AtendimentoEmBreve } from '../components/atendimento-em-breve';
import { SecaoBase } from '../components/configuracoes/secao-base';
import { SecaoBot } from '../components/configuracoes/secao-bot';
import {
  buscarSecaoAtendimento,
  caminhoDaSecaoAtendimento,
  SECAO_PADRAO_ATENDIMENTO,
  SECOES_CONFIGURACOES_ATENDIMENTO,
} from '../lib/secoes-configuracoes';

/** Seções já prontas; as outras mostram o aviso "em breve". */
const TELA_DA_SECAO = Object.freeze({ bot: SecaoBot, base: SecaoBase });

export default function ConfiguracoesAtendimentoPage() {
  const { secao } = useParams();
  const atual = buscarSecaoAtendimento(secao);
  const TelaDaSecao = atual ? TELA_DA_SECAO[atual.key] : null;

  if (!atual) {
    return <Navigate to={caminhoDaSecaoAtendimento(SECAO_PADRAO_ATENDIMENTO)} replace />;
  }

  return (
    <>
      <PageHeader eyebrow="Atendimento" title="Configurações do atendimento" />

      <div className="grid gap-6 xl:grid-cols-[15rem_minmax(0,1fr)]">
        <nav aria-label="Seções de configuração do atendimento" className="min-w-0">
          <ul className="flex flex-wrap gap-1.5 xl:grid">
            {SECOES_CONFIGURACOES_ATENDIMENTO.map((item) => {
              const ativa = item.key === atual.key;

              return (
                <li key={item.key}>
                  <Link
                    aria-current={ativa ? 'page' : undefined}
                    className={cn(
                      'flex items-center gap-2 rounded-lg px-3 py-2 text-sm outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring/50',
                      ativa
                        ? 'bg-surface-elevated font-medium text-foreground'
                        : 'text-muted-foreground hover:bg-surface-elevated hover:text-foreground',
                    )}
                    to={caminhoDaSecaoAtendimento(item.key)}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <section aria-labelledby="titulo-secao-atendimento" className="min-w-0">
          <h2
            className="mb-4 text-base font-semibold text-foreground"
            id="titulo-secao-atendimento"
          >
            {atual.label}
          </h2>
          {TelaDaSecao ? <TelaDaSecao /> : <AtendimentoEmBreve icon={Settings2} />}
        </section>
      </div>
    </>
  );
}
