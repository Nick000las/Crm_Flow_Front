/**
 * @file Aba "O que o bot pode fazer" das Configurações do Atendimento (S2-A08/S2-A10, S3-A07): o nível de
 * cada ação e assunto num lugar só, por grupo (Conversa, Agenda, Orçamento e preço, CRM), com o aviso
 * de quando falta liberar a ação no CRM, o teto de desconto, o modo observação e as últimas mudanças.
 * Só o DONO altera (flag `atendimento.ia`); atualização otimista, com volta se o back recusar.
 */
import { useId, useState } from 'react';
import { EyeOff, ListChecks } from 'lucide-react';

import { AcessoIndisponivel } from '@/components/acesso-indisponivel';
import { ApiErrorAlert } from '@/components/api-error-alert';
import { EmptyState } from '@/components/empty-state';
import { AsyncContent } from '@/components/loading-skeletons';
import { StatusToast } from '@/components/status-toast';
import { Alert } from '@/components/ui/alert';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/hooks/useAuth';
import { podeVer } from '@/lib/acesso';
import { CRM_FEATURES } from '@/modules/crm/constants';
import {
  useAcoesDoAssistente,
  useSalvarAcoesDoAssistente,
} from '@/modules/crm/hooks/use-assistente';
import { isAccessError } from '@/services/api-error';

import { PAPEIS_GESTAO_BOT, PAPEIS_PERSONA } from '../../constants';
import {
  useAutonomia,
  useDefinirAutonomia,
  useDefinirObservacao,
  useMetricasDeAprovacao,
} from '../../hooks/use-autonomia';
import { metricaDaAcao } from '../../lib/aprovacoes';
import {
  acessoDaAcaoAoCrm,
  agruparAcoes,
  ehConsulta,
  rotuloDoNivel,
  rotuloDoNivelDaAcao,
} from '../../lib/autonomia';
import { TEXTOS_AUTONOMIA as T } from '../../lib/autonomia-textos';
import { ChaveComAjuda } from './chave-com-ajuda';
import { HistoricoDeAutonomia } from './historico-de-autonomia';
import { LinhaDeAcaoAutonomia } from './linha-de-acao-autonomia';
import { TetoDeDesconto } from './teto-de-desconto';

function AutonomiaSkeleton() {
  return (
    <div aria-busy="true" className="grid gap-4" role="status">
      <span className="sr-only">{T.carregando}</span>
      <Skeleton className="h-20 w-full rounded-xl" />
      <Skeleton className="h-32 w-full rounded-xl" />
      <Skeleton className="h-32 w-full rounded-xl" />
    </div>
  );
}

export function SecaoAutonomia() {
  const { user } = useAuth();
  const { data, isPending, error } = useAutonomia();
  const nivel = useDefinirAutonomia();
  const observacao = useDefinirObservacao();
  const metricas = useMetricasDeAprovacao();
  const [aviso, setAviso] = useState('');
  const [liberandoAcao, setLiberandoAcao] = useState(null);
  const acoesDoCrm = useAcoesDoAssistente();
  const salvarNoCrm = useSalvarAcoesDoAssistente();
  const idTitulo = useId();
  const idTeto = useId();
  const podeLer = PAPEIS_PERSONA.includes(user?.role);
  const somenteLeitura = !PAPEIS_GESTAO_BOT.includes(user?.role);

  if (!podeLer) {
    return (
      <p className="text-sm text-muted-foreground" role="note">
        {T.soDono}
      </p>
    );
  }

  const falhou = (erro) => setAviso(erro?.message || T.erroSalvar);

  function escolherNivel(nome, autonomia, anterior) {
    if (autonomia === anterior) {
      return;
    }

    const titulo = data?.itens.find((item) => item.nome === nome)?.titulo ?? nome;

    setAviso('');

    nivel.mutate(
      { nome, autonomia, anterior },
      {
        onError: falhou,
        onSuccess: () => setAviso(T.nivelSalvo(titulo, rotuloDoNivelDaAcao(nome, autonomia))),
      },
    );
  }

  function alterarObservacao(ligado) {
    setAviso('');

    observacao.mutate(
      { ligado, anterior: !ligado },
      { onError: falhou, onSuccess: () => setAviso(T.observacaoSalva(ligado)) },
    );
  }

  /** Só com o clique do dono: a ação passa a valer também na chave do CRM. */
  function liberarNoCrm(item) {
    setAviso('');
    setLiberandoAcao(item.nome);

    salvarNoCrm.mutate(
      { [item.acaoC2]: true },
      {
        onError: (erro) => setAviso(erro?.message || T.erroSalvar),
        onSuccess: () => setAviso(T.crmLiberada(item.titulo)),
        onSettled: () => setLiberandoAcao(null),
      },
    );
  }

  function irParaOTeto() {
    const campo = document.getElementById(idTeto);

    campo?.scrollIntoView({ block: 'center' });
    campo?.focus();
  }

  let conteudo = null;

  if (error) {
    conteudo = isAccessError(error) ? (
      <AcessoIndisponivel error={error} />
    ) : (
      <ApiErrorAlert error={error} title={T.erroCarregarTitulo} />
    );
  } else if (data) {
    const temAcessoAoCrm = podeVer({ moduleKey: 'crm', feature: CRM_FEATURES.ASSISTENTE }, user);
    const linha = (item) => (
      <LinhaDeAcaoAutonomia
        acessoAoCrm={acessoDaAcaoAoCrm(item, {
          temAcesso: temAcessoAoCrm,
          acoes: acoesDoCrm.data?.liberaveis,
        })}
        item={item}
        key={item.nome}
        liberando={liberandoAcao === item.nome}
        metrica={metricaDaAcao(metricas.data, item.nome)}
        onEscolher={escolherNivel}
        onIrParaTeto={irParaOTeto}
        onLiberarNoCrm={liberarNoCrm}
        somenteLeitura={somenteLeitura}
      />
    );

    conteudo = (
      <div className="grid min-w-0 gap-6">
        <div className="grid gap-1 text-sm text-muted-foreground">
          <p>{T.descricao}</p>
          {somenteLeitura && <p role="note">{T.soDono}</p>}
        </div>

        {data.observacao.ligado && (
          <Alert icon={EyeOff} variant="warning">
            <p className="text-sm font-medium">{T.observacaoSelo}</p>
            <p className="text-xs">{T.observacaoSeloDescricao}</p>
          </Alert>
        )}

        <details className="surface-subtle px-4 py-3 text-sm">
          <summary className="w-fit cursor-pointer font-medium">{T.niveisTitulo}</summary>
          <ul className="mt-2 grid gap-1 text-muted-foreground">
            {T.niveisExplicados
              .filter(
                ({ nivel: valor }) =>
                  valor !== 'autonomo' || data.itens.some((item) => ehConsulta(item.nome)),
              )
              .map(({ nivel: valor, texto }) => (
                <li key={valor}>
                  <span className="font-medium text-foreground">{rotuloDoNivel(valor)}:</span>{' '}
                  {texto}
                </li>
              ))}
          </ul>
        </details>

        {data.itens.length === 0 && (
          <EmptyState description={T.vazioDescricao} icon={ListChecks} title={T.vazioTitulo} />
        )}

        {agruparAcoes(data.itens).map((grupo) => (
          <section
            aria-labelledby={`${idTitulo}-${grupo.chave}`}
            className="grid gap-3"
            key={grupo.chave}
          >
            <h3 className="text-sm font-semibold" id={`${idTitulo}-${grupo.chave}`}>
              {T.grupos[grupo.chave]}
            </h3>
            <Card as="ul" className="divide-y divide-border p-0" layout="plain">
              {grupo.itens.map(linha)}
            </Card>
          </section>
        ))}

        <TetoDeDesconto
          idDoCampo={idTeto}
          somenteLeitura={somenteLeitura}
          teto={data.tetoDeDesconto}
        />

        <Card className="p-5" layout="plain">
          <ChaveComAjuda
            ajuda={T.observacaoAjuda}
            aoMudar={alterarObservacao}
            desabilitado={somenteLeitura}
            id={`${idTitulo}-observacao`}
            ligado={data.observacao.ligado}
            rotulo={T.observacaoTitulo}
          />
        </Card>

        <HistoricoDeAutonomia itens={data.itens} />
      </div>
    );
  }

  return (
    <>
      <AsyncContent loading={isPending && !error} skeleton={<AutonomiaSkeleton />}>
        {conteudo}
      </AsyncContent>
      <StatusToast message={aviso} onDismiss={() => setAviso('')} />
    </>
  );
}
