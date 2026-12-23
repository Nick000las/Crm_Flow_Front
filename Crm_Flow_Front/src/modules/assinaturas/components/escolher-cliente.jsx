/**
 * @file Escolha do cliente de uma assinatura nova (M9.2): busca pelo nome e escolhe na lista.
 */
import { useState } from 'react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { FieldError } from '@/components/field-error';
import { LoadingState } from '@/components/loading-state';
import { Button } from '@/components/ui/button';

import { useCliente, useClientes } from '../hooks/use-assinaturas';
import { queryDaLista } from '../lib/assinaturas';
import { BuscaDaLista } from './busca-da-lista';
import { SeloDaEmpresa } from './selo-da-empresa';

const POR_BUSCA = 10;

function Resultados({ busca, onEscolher }) {
  const clientes = useClientes(queryDaLista({ pagina: 1, tamanho: POR_BUSCA, busca }));

  if (clientes.isPending) {
    return <LoadingState inline label="Carregando clientes…" />;
  }

  if (clientes.error) {
    return <ApiErrorAlert error={clientes.error} title="Não foi possível buscar os clientes" />;
  }

  const { itens, total } = clientes.data;

  if (itens.length === 0) {
    return <p className="text-sm text-muted-foreground">Nenhum cliente encontrado.</p>;
  }

  return (
    <>
      <ul
        aria-busy={clientes.isFetching}
        aria-label="Clientes encontrados"
        className="grid max-h-64 overflow-y-auto rounded-xl border border-border"
      >
        {itens.map((cliente) => (
          <li className="border-b border-border last:border-b-0" key={cliente.id}>
            <button
              className="flex w-full items-center justify-between gap-3 px-3 py-2 text-left text-sm outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-inset"
              onClick={() => onEscolher(cliente.id)}
              type="button"
            >
              <span className="min-w-0 break-words">{cliente.nome}</span>
              <SeloDaEmpresa empresa={cliente.empresa} />
            </button>
          </li>
        ))}
      </ul>
      {total > itens.length && (
        <p className="text-xs text-muted-foreground">
          Mostrando {itens.length} de {total.toLocaleString('pt-BR')}. Busque pelo nome para achar
          os outros.
        </p>
      )}
    </>
  );
}

function Escolhido({ clienteId, onTrocar }) {
  const cliente = useCliente(clienteId);

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border px-3 py-2">
      {cliente.data ? (
        <span className="flex min-w-0 flex-wrap items-center gap-2 text-sm font-medium">
          {cliente.data.nome}
          <SeloDaEmpresa empresa={cliente.data.empresa} />
        </span>
      ) : cliente.error ? (
        <ApiErrorAlert error={cliente.error} title="Não foi possível carregar o cliente" />
      ) : (
        <LoadingState inline label="Carregando o cliente…" />
      )}
      <Button onClick={onTrocar} size="sm" type="button" variant="outline">
        Escolher outro
      </Button>
    </div>
  );
}

/** @param {{ clienteId: string, erro: string | null, onMudar: (clienteId: string) => void }} props */
export function EscolherCliente({ clienteId, erro, onMudar }) {
  const [busca, setBusca] = useState('');

  return (
    <fieldset className="grid gap-2">
      <legend className="mb-2 text-sm font-medium">Cliente</legend>
      {clienteId ? (
        <Escolhido clienteId={clienteId} onTrocar={() => onMudar('')} />
      ) : (
        <>
          <BuscaDaLista
            aria-describedby={erro ? 'assinatura-cliente-erro' : undefined}
            aria-invalid={erro ? true : undefined}
            onBuscar={setBusca}
            rotulo="Buscar cliente"
            valor={busca}
          />
          <Resultados busca={busca} onEscolher={onMudar} />
        </>
      )}
      <FieldError id="assinatura-cliente-erro" message={erro} />
    </fieldset>
  );
}
