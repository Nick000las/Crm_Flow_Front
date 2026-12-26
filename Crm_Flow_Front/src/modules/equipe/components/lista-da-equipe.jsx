/**
 * @file Lista da equipe (U1): busca, filtro por situação com a contagem, e as ações de cada pessoa.
 */
import { useState } from 'react';
import { Users } from 'lucide-react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { ConfirmationDialog } from '@/components/confirmation-dialog';
import { EmptyState } from '@/components/empty-state';
import { Button } from '@/components/ui/button';
import { useTelaEstreita } from '@/hooks/use-tela-estreita';
import { useAuth } from '@/hooks/useAuth';
import { BuscaDaLista } from '@/modules/assinaturas/components/busca-da-lista';
import { TabelaDaLista } from '@/modules/assinaturas/components/tabela';
import { queryDaLista, TAMANHOS_DA_LISTA } from '@/modules/assinaturas/lib/assinaturas';
import { Paginacao } from '@/modules/crm/components/paginacao';

import { cancelarConvite, reativarPessoa } from '../api/equipe.api';
import { useAcaoDaEquipe, useEquipe } from '../hooks/use-equipe';
import {
  acoesDaPessoa,
  lerFiltroDaEquipe,
  opcoesComContagem,
  podeEditarEquipe,
} from '../lib/equipe';
import { transferenciaPendente } from '../lib/transferencia';
import { DesativarPessoaDialog } from './desativar-pessoa-dialog';
import { EditarPessoaDialog } from './editar-pessoa-dialog';
import { LinhaDaPessoa } from './linha-da-pessoa';

const COLUNAS = ['Pessoa', 'Papel', 'Situação'];

/** @param {{ params: URLSearchParams, onMudar: (mudancas: any) => void, onAviso: (texto: string) => void }} props */
export function ListaDaEquipe({ params, onMudar, onAviso }) {
  const { user } = useAuth();
  const emCartoes = useTelaEstreita();
  const filtro = lerFiltroDaEquipe(params);
  const lista = useEquipe(queryDaLista(filtro));
  const [erro, setErro] = useState(null);
  // A pessoa e a ação do diálogo aberto.
  const [aberto, setAberto] = useState(null);
  const reativar = useAcaoDaEquipe(reativarPessoa);
  const cancelar = useAcaoDaEquipe(cancelarConvite);
  const comAcoes = podeEditarEquipe(user);
  const { itens = [], total = 0, contagem } = lista.data ?? {};
  const filtrando = Boolean(filtro.busca || filtro.situacao);
  const fechar = () => setAberto(null);

  const avisarReativada = ({ nome }) => onAviso(`${nome} já pode entrar de novo.`);

  function agir(acao, pessoa) {
    setErro(null);

    // Reativar no meio da transferência tem consequência: pergunta antes.
    if (acao !== 'reativar' || transferenciaPendente(pessoa)) {
      setAberto({ acao, pessoa });

      return;
    }

    reativar.mutate(pessoa.id, {
      onSuccess: () => avisarReativada(pessoa),
      onError: setErro,
    });
  }

  return (
    <>
      <div className="mb-3 grid gap-3" data-tour="equipe-filtros">
        <BuscaDaLista
          error={lista.error}
          onBuscar={(busca) => onMudar({ busca })}
          rotulo="Buscar por nome ou e-mail"
          valor={filtro.busca}
        />
        <div aria-label="Situação" className="flex flex-wrap gap-2" role="group">
          {opcoesComContagem(contagem).map((opcao) => (
            <Button
              aria-pressed={filtro.situacao === opcao.valor}
              key={opcao.valor || 'todos'}
              onClick={() => onMudar({ situacao: opcao.valor })}
              size="sm"
              type="button"
              variant={filtro.situacao === opcao.valor ? 'secondary' : 'outline'}
            >
              {opcao.rotulo}
              {contagem && (
                <span className="text-muted-foreground tabular-nums">{opcao.total}</span>
              )}
            </Button>
          ))}
        </div>
      </div>
      <div className="grid gap-3" data-tour="equipe-lista">
        <ApiErrorAlert error={erro} />
        <TabelaDaLista
          colunas={comAcoes ? [...COLUNAS, ''] : COLUNAS}
          consulta={lista}
          emCartoes={emCartoes}
          rotulo="Equipe"
          vazio={
            itens.length === 0 ? (
              <EmptyState
                description={
                  filtrando ? 'Mude a busca ou a situação.' : 'Convide alguém para começar.'
                }
                icon={Users}
                title="Ninguém encontrado"
              />
            ) : null
          }
        >
          {itens.map((pessoa) => (
            <LinhaDaPessoa
              acoes={acoesDaPessoa(pessoa, user)}
              comAcoes={comAcoes}
              ehVoce={pessoa.id === user.id}
              emCartao={emCartoes}
              key={pessoa.id}
              onAcao={agir}
              onErro={setErro}
              onReenviado={({ nome }) => onAviso(`Convite reenviado para ${nome}.`)}
              pessoa={pessoa}
              reativando={reativar.isPending ? reativar.variables : null}
            />
          ))}
        </TabelaDaLista>
        {total > 0 && (
          <Paginacao
            onChange={onMudar}
            pagina={filtro.pagina}
            rotuloTamanho="Pessoas por página"
            tamanho={filtro.tamanho}
            tamanhos={TAMANHOS_DA_LISTA}
            total={total}
          />
        )}
      </div>
      {aberto?.acao === 'editar' && (
        <EditarPessoaDialog
          ehVoce={aberto.pessoa.id === user.id}
          onClose={fechar}
          onFeito={({ nome }) => {
            fechar();
            onAviso(`Dados de ${nome} salvos.`);
          }}
          pessoa={aberto.pessoa}
        />
      )}
      {(aberto?.acao === 'desativar' || aberto?.acao === 'transferir') && (
        <DesativarPessoaDialog
          onClose={fechar}
          onFeito={() => {
            fechar();

            onAviso(
              aberto.acao === 'desativar'
                ? `${aberto.pessoa.nome} não tem mais acesso.`
                : 'Transferência iniciada. Acompanhe na lista.',
            );
          }}
          pessoa={aberto.pessoa}
        />
      )}
      {aberto?.acao === 'reativar' && (
        <ConfirmationDialog
          cancelLabel="Voltar"
          confirmLabel="Reativar"
          description="A transferência ainda não terminou, e reativar interrompe. O que já foi transferido não volta. O que falta continua com a pessoa."
          onClose={fechar}
          onConfirm={async () => {
            await reativar.mutateAsync(aberto.pessoa.id);
            avisarReativada(aberto.pessoa);
          }}
          pendingLabel="Reativando…"
          title={`Reativar ${aberto.pessoa.nome}?`}
        />
      )}
      {aberto?.acao === 'cancelar' && (
        <ConfirmationDialog
          cancelLabel="Voltar"
          confirmLabel="Cancelar convite"
          description={`O link enviado para ${aberto.pessoa.email} para de funcionar, e o e-mail fica livre para outro convite.`}
          onClose={fechar}
          onConfirm={async () => {
            await cancelar.mutateAsync(aberto.pessoa.id);
            onAviso('Convite cancelado.');
          }}
          pendingLabel="Cancelando…"
          title={`Cancelar o convite de ${aberto.pessoa.nome}?`}
        />
      )}
    </>
  );
}
