/**
 * @file O resumo da pessoa no painel do negócio (S2-013): contato, responsável, origem e última
 * interação, com a edição rápida de nome, telefone e e-mail. Reaproveita o `LeadForm`, o
 * contexto do formulário e a mutação da ficha: a mesma validação, as mesmas regras e o mesmo
 * payload, só com menos campos. O resto é na ficha completa.
 */
import { useState } from 'react';
import { Pencil } from 'lucide-react';

import { AlturaNaTroca } from '@/components/motion/altura-na-troca';
import { TrocaDeConteudo } from '@/components/motion/troca-de-conteudo';
import { Button } from '@/components/ui/button';
import { useEsperou } from '@/hooks/use-esperou';
import { textoDaOrigem } from '@/lib/origem-whatsapp';
import { cn } from '@/lib/utils';
import { toApiError } from '@/services/api';

import { ROTULO_SEM_RESPONSAVEL, ROTULO_USUARIO_REMOVIDO } from '../../constants';
import { useContextoDoForm } from '../../hooks/use-contexto-do-form';
import { useAtualizarLead } from '../../hooks/use-lead-mutations';
import { montarPayloadEdicao, payloadVazio, versaoDoLead } from '../../lib/form-lead';
import { formatarInstante, formatarTelefone } from '../../lib/formatadores';
import { versaoDoConflito } from '../../lib/oportunidades';
import { camposDaEdicaoRapida } from '../../lib/painel-negocio';
import { AcoesDoTelefone } from '../acoes-do-telefone';
import { LeadForm } from '../lead-form';

const TRACO = '—';

/** @param {{ rotulo: string, children: import('react').ReactNode }} props */
function Linha({ rotulo, children }) {
  return (
    <div className="grid grid-cols-[7.5rem_minmax(0,1fr)] gap-2 text-sm">
      <dt className="text-muted-foreground">{rotulo}</dt>
      <dd className="min-w-0 break-words text-foreground">{children}</dd>
    </div>
  );
}

/** @param {{ pessoa: import('../../types').Lead, nomePorId: Map<string, string>, responsavelDoNegocio: string | null }} props */
function LeituraDaPessoa({ pessoa, nomePorId, responsavelDoNegocio }) {
  const responsavelId = pessoa.usuario_responsavel_id;
  // O do negócio já aparece no topo do painel: aqui, só quando é outra pessoa.
  const mesmoResponsavel = (responsavelId ?? null) === responsavelDoNegocio;
  const responsavel = responsavelId
    ? (nomePorId.get(responsavelId) ?? ROTULO_USUARIO_REMOVIDO)
    : ROTULO_SEM_RESPONSAVEL;
  const origem = textoDaOrigem(pessoa.origem_codigo, pessoa.origem_detalhe);

  return (
    <dl className="grid gap-2">
      {'nome' in pessoa && <Linha rotulo="Nome">{pessoa.nome || TRACO}</Linha>}
      {'telefone' in pessoa && (
        <Linha rotulo="Telefone">
          <span className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
            {formatarTelefone(pessoa.telefone) || TRACO}
            <AcoesDoTelefone telefone={pessoa.telefone} />
          </span>
        </Linha>
      )}
      {'email' in pessoa && <Linha rotulo="E-mail">{pessoa.email || TRACO}</Linha>}
      {!mesmoResponsavel && <Linha rotulo="Responsável">{responsavel}</Linha>}
      {origem && <Linha rotulo="Origem">{origem}</Linha>}
      <Linha rotulo="Última interação">
        {formatarInstante(pessoa.ultima_interacao_em) ?? 'Sem interação'}
      </Linha>
    </dl>
  );
}

/**
 * A sangria fica fora do recorte da animação, senão as bordas do formulário somem enquanto a altura
 * muda.
 *
 * @param {{ chave: string, children: import('react').ReactNode }} props
 */
function Moldura({ chave, children }) {
  return (
    <div className="-mx-6">
      <AlturaNaTroca chave={chave} className="px-6">
        {children}
      </AlturaNaTroca>
    </div>
  );
}

/** Montado só com a edição aberta: cada abertura parte dos dados atuais. */
function EdicaoRapida({ pessoa, usuarios, onFechar, onSalvo, onSujo }) {
  const { campos, iniciais, avaliarRegras, esperando } = useContextoDoForm({
    criando: false,
    lead: pessoa,
  });
  const atualizar = useAtualizarLead(pessoa.id);
  const esperou = useEsperou(esperando);

  if (esperando) {
    return (
      <Moldura chave="carregando">
        <p aria-busy="true" className="text-sm text-muted-foreground">
          Carregando campos…
        </p>
      </Moldura>
    );
  }

  const rapidos = camposDaEdicaoRapida(campos);

  async function salvar(valores) {
    const payload = montarPayloadEdicao(rapidos, iniciais, valores);

    if (!payloadVazio(payload)) {
      try {
        await atualizar.mutateAsync({ ...payload, expectedUpdatedAt: versaoDoLead(pessoa) });
      } catch (error) {
        if (versaoDoConflito(toApiError(error))) {
          // Outra pessoa mexeu antes: o painel recarrega e a mensagem do back explica.
          await onSalvo(null);
        }

        throw error;
      }
    }

    await onSalvo(payloadVazio(payload) ? null : 'Dados do lead salvos.');
    onFechar();
  }

  return (
    <Moldura chave="pronto">
      <div
        className={cn('-mx-6 overflow-hidden border-y border-border', esperou && 'flow-aparece')}
      >
        <LeadForm
          avaliarRegras={avaliarRegras}
          campos={rapidos}
          enviando={atualizar.isPending}
          iniciais={iniciais}
          leadId={pessoa.id}
          modo="editar"
          onCancelar={onFechar}
          onDirtyChange={onSujo}
          onSalvar={salvar}
          usuarios={usuarios}
        />
      </div>
    </Moldura>
  );
}

/**
 * @param {{
 *   pessoa: import('../../types').Lead,
 *   nomePorId: Map<string, string>,
 *   usuarios: { id: string, nome: string }[],
 *   editando: boolean,
 *   onEditar: () => void,
 *   onFecharEdicao: () => void,
 *   onSalvo: (aviso: string | null) => Promise<unknown> | void,
 *   onSujo: (sujo: boolean) => void,
 *   responsavelDoNegocio?: string | null,
 * }} props
 */
export function ResumoDaPessoa({
  pessoa,
  nomePorId,
  usuarios,
  editando,
  onEditar,
  onFecharEdicao,
  onSalvo,
  onSujo,
  responsavelDoNegocio = null,
}) {
  const [versao, setVersao] = useState(0);

  return (
    <section aria-labelledby="painel-pessoa" className="grid gap-3">
      <div className="flex min-h-8 items-center justify-between gap-2">
        <h3 className="text-sm font-semibold" id="painel-pessoa">
          Lead
        </h3>
        {!editando && !pessoa.anonimizado_em && (
          <Button onClick={onEditar} size="sm" type="button" variant="outline">
            <Pencil aria-hidden="true" />
            Editar lead
          </Button>
        )}
      </div>
      <Moldura chave={String(editando)}>
        <TrocaDeConteudo chave={editando}>
          {editando ? (
            <EdicaoRapida
              key={versao}
              onFechar={() => {
                setVersao((atual) => atual + 1);
                onFecharEdicao();
              }}
              onSalvo={onSalvo}
              onSujo={onSujo}
              pessoa={pessoa}
              usuarios={usuarios}
            />
          ) : (
            <LeituraDaPessoa
              nomePorId={nomePorId}
              pessoa={pessoa}
              responsavelDoNegocio={responsavelDoNegocio}
            />
          )}
        </TrocaDeConteudo>
      </Moldura>
    </section>
  );
}
