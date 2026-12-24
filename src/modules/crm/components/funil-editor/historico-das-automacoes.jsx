/**
 * @file Histórico das automações do funil (S2-F01): as últimas ações dos gatilhos de etapa, com o
 * estado ("Feita", "Não feita" e o porquê, "Aguardando sua aprovação") e, para o DONO, aprovar ou
 * descartar a ação pendente. É a auditoria: tudo que o gatilho fez, ou deixou de fazer, aparece.
 */
import { useState } from 'react';
import { Link } from 'react-router-dom';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { AlturaNaTroca } from '@/components/motion/altura-na-troca';
import { ListaQueAbre } from '@/components/motion/lista-que-abre';
import { ItemRecolhivel } from '@/components/motion/recolhivel';
import { Surge } from '@/components/motion/surge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

import { useDecidirExecucao, useExecucoesDoFunil } from '../../hooks/use-automacoes';
import {
  ESTADOS_DA_EXECUCAO,
  rotuloDoEstado,
  textoDaExecucao,
  VARIANTE_DO_ESTADO,
} from '../../lib/automacoes-do-funil';
import { ROTAS_CRM } from '../../rotas';
import { CLASSE_LINK } from './link-de-configuracao';

const FORMATO_DA_DATA = new Intl.DateTimeFormat('pt-BR', {
  dateStyle: 'short',
  timeStyle: 'short',
});

/** @param {string | null} valor */
const quando = (valor) => (valor ? FORMATO_DA_DATA.format(new Date(valor)) : '');

/**
 * @param {{
 *   pipelineId: string,
 *   podeDecidir: boolean,
 *   etapas: { chave: string, nome: string }[],
 *   templates: { id: string, nome: string }[],
 * }} props
 */
export function HistoricoDasAutomacoes({ pipelineId, podeDecidir, etapas, templates }) {
  const consulta = useExecucoesDoFunil(pipelineId);
  const decidir = useDecidirExecucao();
  const nomes = {
    nomeDaEtapa: new Map(etapas.map((etapa) => [etapa.chave, etapa.nome])),
    nomeDoTemplate: new Map(templates.map((template) => [template.id, template.nome])),
  };
  const itens = consulta.data?.itens ?? [];
  const [esperou] = useState(!consulta.data);

  let conteudo;

  if (consulta.error) {
    conteudo = <ApiErrorAlert error={consulta.error} id={`historico-${pipelineId}-erro`} />;
  } else if (!consulta.data) {
    conteudo = <Skeleton aria-busy="true" className="h-16" />;
  } else if (itens.length === 0) {
    conteudo = (
      <p className="text-sm text-muted-foreground">
        Nenhuma ação ainda. Elas aparecem aqui quando um gatilho dispara.
      </p>
    );
  } else {
    conteudo = (
      <ListaQueAbre
        className={cn('-mb-2', esperou && 'flow-aparece')}
        ordem={itens.map((execucao) => execucao.id)}
      >
        {itens.map((execucao) => {
          const { titulo, detalhe } = textoDaExecucao(execucao, nomes);
          const pendente = execucao.estado === ESTADOS_DA_EXECUCAO.AGUARDANDO_APROVACAO;

          return (
            <ItemRecolhivel
              as="li"
              className="pb-2"
              data-item-animado={execucao.id}
              key={execucao.id}
            >
              <div className="flex flex-col gap-1 rounded-md border border-border p-3 text-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant={VARIANTE_DO_ESTADO[execucao.estado] ?? 'outline'}>
                    {rotuloDoEstado(execucao.estado)}
                  </Badge>
                  <span className="font-medium">{titulo}</span>
                </div>
                <Surge gap={1} visivel={Boolean(detalhe)}>
                  <p className="text-muted-foreground">{detalhe}</p>
                </Surge>
                <p className="text-xs text-muted-foreground">
                  {quando(execucao.criadaEm)}
                  {execucao.estado === ESTADOS_DA_EXECUCAO.AGENDADA &&
                    execucao.executarEm &&
                    ` · sai em ${quando(execucao.executarEm)}`}
                  {pendente && execucao.venceEm && ` · vence em ${quando(execucao.venceEm)}`}
                  {execucao.pessoaId && (
                    <>
                      {' · '}
                      <Link className={CLASSE_LINK} to={ROTAS_CRM.lead(execucao.pessoaId)}>
                        Ver lead
                      </Link>
                    </>
                  )}
                </p>
                <Surge gap={1} visivel={pendente && podeDecidir}>
                  <div className="flex flex-wrap gap-2 pt-1">
                    <Button
                      disabled={decidir.isPending}
                      onClick={() => decidir.mutate({ id: execucao.id, decisao: 'aprovar' })}
                      size="sm"
                      type="button"
                    >
                      Aprovar e fazer agora
                    </Button>
                    <Button
                      disabled={decidir.isPending}
                      onClick={() => decidir.mutate({ id: execucao.id, decisao: 'descartar' })}
                      size="sm"
                      type="button"
                      variant="outline"
                    >
                      Descartar
                    </Button>
                  </div>
                </Surge>
              </div>
            </ItemRecolhivel>
          );
        })}
      </ListaQueAbre>
    );
  }

  return (
    <section className="flex flex-col gap-2">
      <h3 className="meta-label text-muted-foreground">Últimas ações dos gatilhos</h3>
      <Surge gap={2} visivel={Boolean(decidir.error)}>
        <ApiErrorAlert
          error={decidir.error}
          id={`historico-${pipelineId}-decisao`}
          title="Não foi possível decidir"
        />
      </Surge>
      <AlturaNaTroca
        chave={consulta.error ? 'erro' : !consulta.data ? 'carregando' : itens.length === 0}
      >
        {conteudo}
      </AlturaNaTroca>
    </section>
  );
}
