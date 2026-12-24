/**
 * @file O serviço da regra "Nota fiscal" (M9.5): busca na lista da prefeitura ou, se ela não tem lista,
 * código e nome digitados.
 */
import { useState } from 'react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { LoadingState } from '@/components/loading-state';
import { Button } from '@/components/ui/button';
import { CampoDeTexto } from '@/modules/financeiro/components/campos';

import { useServicosDaPrefeitura } from '../hooks/use-assinaturas';
import { BuscaDaLista } from './busca-da-lista';

function Resultados({ busca, onEscolher }) {
  const servicos = useServicosDaPrefeitura(busca);

  if (!busca) {
    return null;
  }

  if (servicos.isPending) {
    return <LoadingState inline label="Buscando serviços…" />;
  }

  if (servicos.error) {
    return <ApiErrorAlert error={servicos.error} title="Não foi possível buscar os serviços" />;
  }

  if (servicos.data.length === 0) {
    return (
      <p className="text-sm text-muted-foreground" role="status">
        Nenhum serviço encontrado. Mude a busca ou preencha o código e o nome abaixo.
      </p>
    );
  }

  return (
    <ul
      aria-label="Serviços encontrados"
      className="grid max-h-56 overflow-y-auto rounded-xl border border-border"
    >
      {servicos.data.map((servico) => (
        <li className="border-b border-border last:border-b-0" key={servico.id}>
          <button
            className="w-full px-3 py-2 text-left text-sm break-words outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-inset"
            onClick={() => onEscolher(servico)}
            type="button"
          >
            {servico.nome}
          </button>
        </li>
      ))}
    </ul>
  );
}

/**
 * @param {{ servico: { id: string | null, codigo: string, nome: string },
 *   erro: (caminho: string) => string | null, onMudar: (mudancas: object) => void }} props
 */
export function ServicoDaNota({ servico, erro, onMudar }) {
  const [busca, setBusca] = useState('');

  if (servico.id) {
    return (
      <fieldset className="grid gap-2">
        <legend className="mb-2 text-sm font-medium">Serviço</legend>
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border px-3 py-2 text-sm">
          <span className="min-w-0 flex-1 basis-48 break-words">
            {[servico.codigo, servico.nome].filter(Boolean).join(' - ')}
            <span className="block text-xs text-muted-foreground">Da lista da prefeitura</span>
          </span>
          <Button onClick={() => onMudar({ id: null })} size="sm" type="button" variant="outline">
            Mudar serviço
          </Button>
        </div>
        {erro('dados.servico') && (
          <p className="text-sm text-destructive">{erro('dados.servico')}</p>
        )}
      </fieldset>
    );
  }

  return (
    <fieldset className="grid gap-3">
      <legend className="mb-2 text-sm font-medium">Serviço</legend>
      <BuscaDaLista onBuscar={setBusca} rotulo="Buscar na lista da prefeitura" valor={busca} />
      <Resultados
        busca={busca}
        onEscolher={({ id, nome }) => {
          setBusca('');
          // O código de antes era de outro serviço.
          onMudar({ id, nome, codigo: '' });
        }}
      />
      <p className="text-xs text-muted-foreground">
        Se a prefeitura não tem lista, preencha à mão:
      </p>
      <div className="grid gap-3 sm:grid-cols-[8rem_1fr]">
        <CampoDeTexto
          autoComplete="off"
          erro={erro('dados.servico.codigo')}
          id="regra-nota-codigo"
          maxLength={60}
          onChange={(codigo) => onMudar({ codigo })}
          rotulo="Código"
          value={servico.codigo}
        />
        <CampoDeTexto
          autoComplete="off"
          erro={erro('dados.servico.nome')}
          id="regra-nota-servico"
          maxLength={500}
          onChange={(nome) => onMudar({ nome })}
          rotulo="Nome do serviço"
          value={servico.nome}
        />
      </div>
    </fieldset>
  );
}
