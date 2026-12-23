/**
 * @file Aba Regras das comissões (M7.4): o assistente, a lista com o estado de cada regra e o ciclo
 * rascunho → prévia → ativação → versões → arquivar. Salvar nunca ativa: depois de salvar, a prévia
 * abre, e só a confirmação dela põe a regra para valer.
 */
import { useState } from 'react';
import { HandCoins, Plus } from 'lucide-react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { ConfirmationDialog } from '@/components/confirmation-dialog';
import { EmptyState } from '@/components/empty-state';
import { TableSkeleton } from '@/components/loading-skeletons';
import { Button } from '@/components/ui/button';
import { AssistenteCard } from '@/modules/crm/components/config-lembretes/assistente-card';
import { ReceberProposta } from '@/modules/crm/components/config-lembretes/receber-proposta';
import { useAssistenteConfiguracao } from '@/modules/crm/hooks/use-assistente-configuracao';
import { ALVO_COMISSAO, idDaProposta } from '@/modules/crm/lib/assistente-configuracao';
import { arquivarRegra } from '@/modules/regras/api/regras.api';
import { LinhaDaRegra } from '@/modules/regras/components/linha-da-regra';
import { PreviaDialog } from '@/modules/regras/components/previa-dialog';
import { VersoesDialog } from '@/modules/regras/components/versoes-dialog';
import { regrasKeys, useMutacaoDeRegra, useRegras } from '@/modules/regras/hooks/use-regras';

import { useCategorias, useClassificacoes, useProfissionais } from '../../hooks/use-financeiro';
import {
  descreverRegra,
  NOME_MAX,
  nomesPorId,
  TIPO_COMISSAO,
  TIPO_DA_REGRA,
} from '../../lib/comissao';
import { CampoDeTexto } from '../campos';
import { ExemploDaComissao, PropostaDeComissao } from './previa-da-comissao';
import { RegraDeComissaoDialog } from './regra-de-comissao-dialog';

const renderExemplo = (exemplo) => <ExemploDaComissao exemplo={exemplo} />;

/** @param {{ somenteLeitura: boolean, onAviso: (texto: string | null) => void }} props */
export function RegrasDeComissao({ somenteLeitura, onAviso }) {
  const regrasQuery = useRegras(TIPO_DA_REGRA);
  const profissionaisQuery = useProfissionais();
  const classificacoesQuery = useClassificacoes();
  const categoriasQuery = useCategorias({ incluirArquivadas: true });
  const [formulario, setFormulario] = useState(null);
  const [previa, setPrevia] = useState(null);
  const [versoes, setVersoes] = useState(null);
  const [arquivando, setArquivando] = useState(null);
  // O nome que o DONO trocou na proposta de agora.
  const [nomeEditado, setNomeEditado] = useState(null);
  const arquivar = useMutacaoDeRegra((api, regraId) => arquivarRegra(api, regraId));
  const assistente = useAssistenteConfiguracao({
    alvo: ALVO_COMISSAO,
    chaveDosDados: regrasKeys.all(),
    onAviso,
    onSalvo: setPrevia,
  });

  const cadastros = {
    profissionais: profissionaisQuery.data,
    classificacoes: classificacoesQuery.data,
    categorias: categoriasQuery.data,
  };
  const erroDosCadastros =
    profissionaisQuery.error ?? classificacoesQuery.error ?? categoriasQuery.error;
  const carregando = [regrasQuery, profissionaisQuery, classificacoesQuery, categoriasQuery].some(
    (query) => query.isPending,
  );
  const nomes = nomesPorId(cadastros.profissionais, cadastros.classificacoes, cadastros.categorias);
  const descrever = (dados) => descreverRegra(dados, nomes);
  const regras = regrasQuery.data ?? [];

  const { proposta } = assistente;
  const nomeProposto = proposta?.dados.nome;
  const nome = nomeEditado?.proposta === proposta ? nomeEditado?.nome : nomeProposto;
  const nomeValido = nomeProposto === undefined || Boolean(nome?.trim());

  function ajustar(aAjustar) {
    const id = idDaProposta(aAjustar);
    const regra = id ? regras.find((item) => item.id === id) : undefined;

    if (id && !regra) {
      onAviso('Esta regra não existe mais. Comece uma conversa nova.');
      regrasQuery.refetch();

      return;
    }

    setFormulario({
      regra,
      proposta: aAjustar,
    });
  }

  function aoSalvar(regra) {
    // Salva pelo formulário: a conversa que gerou a proposta acabou.
    if (formulario?.proposta) {
      assistente.recomecar();
    }

    setFormulario(null);
    setPrevia(regra);
  }

  if (regrasQuery.error && !regrasQuery.data) {
    return <ApiErrorAlert error={regrasQuery.error} title="Não foi possível carregar as regras" />;
  }

  if (erroDosCadastros) {
    return (
      <ApiErrorAlert error={erroDosCadastros} title="Não foi possível carregar os cadastros" />
    );
  }

  if (carregando) {
    return <TableSkeleton columns={2} label="Carregando regras…" rows={4} />;
  }

  return (
    <div className="grid gap-4">
      <ReceberProposta alvo={ALVO_COMISSAO} onProposta={ajustar} />
      {assistente.visivel && (
        <AssistenteCard
          assistente={assistente}
          exemplo="Ex.: a Ana recebe 40% do que o cliente paga, no dia 5 do mês seguinte"
          extras={
            nomeProposto !== undefined && (
              <div className="max-w-md">
                <CampoDeTexto
                  ajuda="Sugestão do assistente. Mude se quiser."
                  erro={nomeValido ? null : 'Informe o nome.'}
                  id="assistente-nome-da-regra"
                  maxLength={NOME_MAX}
                  onChange={(valor) => setNomeEditado({ proposta, nome: valor })}
                  rotulo="Nome da regra"
                  value={nome}
                />
              </div>
            )
          }
          onAjustar={(atual) =>
            ajustar({ ...atual, dados: { ...atual.dados, ...(nome && { nome }) } })
          }
          onConfirmar={() =>
            assistente.confirmar(nomeProposto === undefined ? {} : { nome: nome.trim() })
          }
          podeConfirmar={nomeValido}
          renderPrevia={(atual) => <PropostaDeComissao proposta={atual} />}
          rotuloConfirmar="Salvar e ver prévia"
        />
      )}

      <div className="flex flex-wrap items-start justify-between gap-3">
        <p className="max-w-2xl text-sm text-muted-foreground">
          Quando o cliente paga, cada pessoa marcada na conta recebe por uma regra só. Se mais de
          uma servir, vale a primeira nesta ordem: pessoa, especialidade, convênio, categoria e, por
          último, a geral. Mudar ou arquivar uma regra só vale para os próximos pagamentos.
        </p>
        {!somenteLeitura && (
          <Button onClick={() => setFormulario({})} type="button">
            <Plus aria-hidden="true" />
            Nova regra
          </Button>
        )}
      </div>

      {regras.length === 0 ? (
        <EmptyState
          description="Sem regra, marcar alguém numa conta não gera comissão."
          icon={HandCoins}
          title="Nenhuma regra de comissão"
        />
      ) : (
        <ul className="grid gap-3">
          {regras.map((regra) => (
            <LinhaDaRegra
              descrever={descrever}
              key={regra.id}
              onArquivar={() => setArquivando(regra)}
              onAtivar={() => setPrevia(regra)}
              onEditar={() => setFormulario({ regra })}
              onVersoes={() => setVersoes(regra)}
              regra={regra}
              somenteLeitura={somenteLeitura}
            />
          ))}
        </ul>
      )}

      <RegraDeComissaoDialog
        aberto={formulario}
        cadastros={cadastros}
        onClose={() => setFormulario(null)}
        onSalva={aoSalvar}
      />
      <PreviaDialog
        onAtivada={() => {
          setPrevia(null);
          onAviso('Regra ativada. Vale para os próximos pagamentos.');
        }}
        onClose={() => {
          setPrevia(null);
          onAviso('A regra ficou como rascunho, sem efeito até você ativar.');
        }}
        regra={previa}
        renderExemplo={renderExemplo}
        tipo={TIPO_COMISSAO}
      />
      <VersoesDialog
        descrever={descrever}
        onClose={() => setVersoes(null)}
        onRestaurada={(regra) => {
          setVersoes(null);
          setPrevia(regra);
        }}
        regra={versoes}
        somenteLeitura={somenteLeitura}
        tipo={TIPO_COMISSAO}
      />
      {arquivando && (
        <ConfirmationDialog
          confirmLabel="Arquivar"
          description="Ela deixa de gerar comissão nos próximos pagamentos. As comissões já geradas não mudam."
          onClose={() => setArquivando(null)}
          onConfirm={async () => {
            await arquivar.mutateAsync(arquivando.id);
            onAviso('Regra arquivada.');
          }}
          pendingLabel="Arquivando…"
          title={`Arquivar “${arquivando.nome}”?`}
        />
      )}
    </div>
  );
}
