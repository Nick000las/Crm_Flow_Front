/**
 * @file Clientes das assinaturas (`/assinaturas/clientes`, M9.1): busca, filtro por dados pendentes e
 * o caminho para a ficha. Não há "novo cliente": cada empresa da plataforma vira um sozinha.
 */
import { useState } from 'react';
import { Building2, Search } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';

import { EmptyState } from '@/components/empty-state';
import { PageHeader } from '@/components/page-header';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { TableCell, TableRow } from '@/components/ui/table';
import { useDebouncedCallback } from '@/hooks/use-debounced-callback';
import { Paginacao } from '@/modules/crm/components/paginacao';
import { SelectSimples } from '@/modules/crm/components/select-simples';

import { SeloDaEmpresa } from '../components/selo-da-empresa';
import { TabelaDaLista } from '../components/tabela';
import { useClientes } from '../hooks/use-assinaturas';
import { ROTAS_ASSINATURAS, TAMANHOS_DA_LISTA } from '../lib/assinaturas';
import {
  lerFiltroDeClientes,
  mascararDocumento,
  queryDosClientes,
  SITUACOES_DO_CLIENTE,
} from '../lib/clientes';

const COLUNAS = ['Cliente', 'CPF ou CNPJ', 'Empresa', 'Dados para faturar'];
const ESPERA_DA_BUSCA_MS = 350;
const SITUACOES = Object.entries(SITUACOES_DO_CLIENTE).map(([valor, rotulo]) => ({
  valor,
  rotulo,
}));

/** O campo é livre enquanto se digita; o que vem da URL (voltar, link) o substitui. */
function Busca({ valor, onBuscar }) {
  const [texto, setTexto] = useState(valor);
  const [daUrl, setDaUrl] = useState(valor);
  const buscar = useDebouncedCallback(onBuscar, ESPERA_DA_BUSCA_MS);

  if (valor !== daUrl) {
    setDaUrl(valor);

    if (valor !== texto.trim()) {
      setTexto(valor);
    }
  }

  return (
    <div className="relative min-w-56 flex-1">
      <Search
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
      />
      <Input
        aria-label="Buscar cliente"
        className="pl-9"
        maxLength={200}
        onChange={(event) => {
          setTexto(event.target.value);
          buscar(event.target.value.trim());
        }}
        placeholder="Buscar cliente"
        type="search"
        value={texto}
      />
    </div>
  );
}

export default function ClientesPage() {
  const [params, setParams] = useSearchParams();
  const filtro = lerFiltroDeClientes(params);
  const lista = useClientes(queryDosClientes(filtro));
  const { itens = [], total = 0 } = lista.data ?? {};
  const filtrando = Boolean(filtro.busca || filtro.situacao);

  function mudarFiltro(mudancas) {
    const proximo = new URLSearchParams(params);

    for (const [chave, valor] of Object.entries({ pagina: 1, ...mudancas })) {
      // O padrão fica fora da URL.
      if (valor && !(chave === 'pagina' && valor === 1)) {
        proximo.set(chave, String(valor));
      } else {
        proximo.delete(chave);
      }
    }

    setParams(proximo, { replace: true });
  }

  return (
    <>
      <PageHeader
        description="Cada empresa da plataforma aparece aqui sozinha. Complete os dados fiscais para poder faturar."
        eyebrow="Assinaturas"
        title="Clientes"
      />
      <div className="mb-3 flex flex-wrap gap-2" data-tour="assinaturas-filtros">
        <Busca onBuscar={(busca) => mudarFiltro({ busca })} valor={filtro.busca} />
        <SelectSimples
          aria-label="Dados para faturar"
          className="w-full sm:w-44"
          onChange={(situacao) => mudarFiltro({ situacao })}
          opcoes={SITUACOES}
          value={filtro.situacao}
          vazio="Todos"
        />
      </div>
      <div data-tour="assinaturas-lista">
        <TabelaDaLista
          colunas={COLUNAS}
          consulta={lista}
          rotulo="Clientes"
          vazio={
            itens.length === 0 ? (
              <EmptyState
                description={
                  filtrando
                    ? 'Mude a busca ou o filtro.'
                    : 'Quando uma empresa for criada na plataforma, ela aparece aqui.'
                }
                icon={Building2}
                title="Nenhum cliente encontrado"
              />
            ) : null
          }
        >
          {itens.map((cliente) => (
            <TableRow key={cliente.id}>
              <TableCell className="min-w-48">
                <Link
                  className="rounded-sm font-medium outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring/50"
                  to={`${ROTAS_ASSINATURAS.CLIENTES}/${encodeURIComponent(cliente.id)}`}
                >
                  {cliente.nome}
                </Link>
                {cliente.razaoSocial && (
                  <span className="block text-xs text-muted-foreground">{cliente.razaoSocial}</span>
                )}
              </TableCell>
              <TableCell className="tabular-nums">
                {mascararDocumento(cliente.documento) || '—'}
              </TableCell>
              <TableCell>
                <SeloDaEmpresa empresa={cliente.empresa} />
              </TableCell>
              <TableCell>
                {cliente.faltando.length > 0 ? (
                  <Badge variant="warning">Dados incompletos</Badge>
                ) : (
                  <Badge variant="success">Completo</Badge>
                )}
              </TableCell>
            </TableRow>
          ))}
        </TabelaDaLista>
        {total > 0 && (
          <Paginacao
            onChange={mudarFiltro}
            pagina={filtro.pagina}
            rotuloTamanho="Clientes por página"
            tamanho={filtro.tamanho}
            tamanhos={TAMANHOS_DA_LISTA}
            total={total}
          />
        )}
      </div>
    </>
  );
}
