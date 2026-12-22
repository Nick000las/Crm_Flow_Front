/**
 * @file Aba Cadastros das comissões (M7.4): quem recebe (com ou sem login), especialidades e
 * convênios. Nada é apagado, só arquivado; nome ou usuário repetido dá 409, mostrado no campo.
 */
import { useState } from 'react';
import { Pencil, Plus } from 'lucide-react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { TableSkeleton } from '@/components/loading-skeletons';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Form } from '@/components/ui/form';
import { Switch } from '@/components/ui/switch';
import { useUsuarios } from '@/modules/crm/hooks/use-usuarios';
import { toApiError } from '@/services/api-error';

import {
  atualizarClassificacao,
  atualizarProfissional,
  criarClassificacao,
  criarProfissional,
} from '../../api/financeiro.api';
import {
  useClassificacoes,
  useMutacaoFinanceira,
  useProfissionais,
} from '../../hooks/use-financeiro';
import { mudancasDoProfissional, NOME_MAX, opcoesDoCadastro } from '../../lib/comissao';
import { erroDoCampo } from '../../lib/formulario';
import { CampoDeSelect, CampoDeTexto } from '../campos';

const GRUPOS = Object.freeze({
  profissional: {
    titulo: 'Quem recebe comissão',
    ajuda: 'Pessoas com login ou não: vendedor, dentista, parceiro.',
    novo: 'Nova pessoa',
    vazio: 'Ninguém cadastrado.',
  },
  especialidade: {
    titulo: 'Especialidades',
    ajuda: 'Opcional. Agrupa pessoas, para uma regra valer para todas elas.',
    novo: 'Nova especialidade',
    vazio: 'Nenhuma especialidade.',
  },
  convenio: {
    titulo: 'Convênios',
    ajuda: 'Opcional. Marcado na conta, para uma regra valer só para ele.',
    novo: 'Novo convênio',
    vazio: 'Nenhum convênio.',
  },
});

function FormDoCadastro({ grupo, item, especialidades, onSalvo }) {
  const pessoa = grupo === 'profissional';
  const [valores, setValores] = useState({
    nome: item?.nome ?? '',
    usuarioId: item?.usuarioId ?? '',
    especialidadeId: item?.especialidade?.id ?? '',
  });
  const [erroLocal, setErroLocal] = useState(null);
  const { usuarios, error: erroDosUsuarios, isSuccess: temUsuarios } = useUsuarios();
  const salvar = useMutacaoFinanceira((api, corpo) => {
    if (pessoa) {
      return item ? atualizarProfissional(api, item.id, corpo) : criarProfissional(api, corpo);
    }

    return item
      ? atualizarClassificacao(api, item.id, corpo)
      : criarClassificacao(api, { tipo: grupo, ...corpo });
  });
  const erroDaApi = salvar.error ? toApiError(salvar.error) : null;
  const conflito = erroDaApi?.code === 'RESOURCE_CONFLICT' ? erroDaApi.message : null;
  const erro = erroDoCampo(
    { ...(conflito && { nome: conflito }), ...(erroLocal && { nome: erroLocal }) },
    erroDaApi,
  );
  const alterar = (parcial) => setValores((atuais) => ({ ...atuais, ...parcial }));
  const opcoesDeUsuario = usuarios.map(({ id, nome }) => ({ valor: id, rotulo: nome }));

  // Usuário desativado que já estava ligado continua aparecendo.
  if (temUsuarios && item?.usuarioId && !usuarios.some(({ id }) => id === item.usuarioId)) {
    opcoesDeUsuario.push({ valor: item.usuarioId, rotulo: 'Usuário atual (inativo)' });
  }

  function enviar(event) {
    event.preventDefault();

    const nome = valores.nome.trim();

    if (!nome) {
      setErroLocal('Informe o nome.');

      return;
    }

    setErroLocal(null);

    const corpo = pessoa
      ? mudancasDoProfissional(item, valores)
      : nome === item?.nome
        ? {}
        : { nome };

    if (Object.keys(corpo).length === 0) {
      onSalvo();

      return;
    }

    salvar.mutate(corpo, { onSuccess: onSalvo });
  }

  return (
    <Form className="grid gap-4" noValidate onSubmit={enviar}>
      <CampoDeTexto
        erro={erro('nome')}
        id="cadastro-nome"
        maxLength={NOME_MAX}
        onChange={(nome) => alterar({ nome })}
        rotulo="Nome"
        value={valores.nome}
      />
      {pessoa && (
        <>
          <CampoDeSelect
            erro={erro('especialidadeId')}
            id="cadastro-especialidade"
            onChange={(especialidadeId) => alterar({ especialidadeId })}
            opcoes={opcoesDoCadastro(especialidades, item?.especialidade)}
            rotulo="Especialidade"
            value={valores.especialidadeId}
            vazio="Nenhuma"
          />
          <CampoDeSelect
            ajuda="Só se a pessoa tem login. Cada usuário pode estar em uma pessoa só."
            disabled={!temUsuarios}
            erro={erro('usuarioId')}
            id="cadastro-usuario"
            onChange={(usuarioId) => alterar({ usuarioId })}
            opcoes={opcoesDeUsuario}
            rotulo="Usuário do sistema"
            value={valores.usuarioId}
            vazio="Sem login"
          />
          <ApiErrorAlert error={erroDosUsuarios} title="Não foi possível carregar os usuários" />
        </>
      )}
      {erroDaApi && !conflito && (
        <ApiErrorAlert error={erroDaApi} title="Não foi possível salvar" />
      )}
      <DialogFooter>
        <DialogClose
          render={<Button disabled={salvar.isPending} type="button" variant="outline" />}
        >
          Cancelar
        </DialogClose>
        <Button loading={salvar.isPending} loadingText="Salvando…" type="submit">
          Salvar
        </Button>
      </DialogFooter>
    </Form>
  );
}

function Lista({ grupo, itens, somenteLeitura, ocupado, onNovo, onEditar, onArquivar }) {
  const { titulo, ajuda, novo, vazio } = GRUPOS[grupo];

  return (
    <section aria-labelledby={`cadastros-${grupo}`} className="grid content-start gap-2">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold" id={`cadastros-${grupo}`}>
            {titulo}
          </h2>
          <p className="text-xs text-muted-foreground">{ajuda}</p>
        </div>
        {!somenteLeitura && (
          <Button onClick={onNovo} size="sm" type="button" variant="outline">
            <Plus aria-hidden="true" />
            {novo}
          </Button>
        )}
      </div>
      {itens.length === 0 ? (
        <p className="text-sm text-muted-foreground">{vazio}</p>
      ) : (
        <ul className="divide-y divide-border rounded-xl border border-border">
          {itens.map((item) => {
            const arquivado = Boolean(item.arquivado ?? item.arquivada);

            return (
              <li
                className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-3 py-2"
                key={item.id}
              >
                <span className="flex min-w-0 flex-wrap items-center gap-2 text-sm">
                  <span className="break-words">{item.nome}</span>
                  {item.especialidade && <Badge variant="outline">{item.especialidade.nome}</Badge>}
                  {arquivado && <Badge variant="secondary">Arquivado</Badge>}
                </span>
                {!somenteLeitura && (
                  <span className="flex shrink-0 gap-1">
                    <Button onClick={() => onEditar(item)} size="sm" type="button" variant="ghost">
                      <Pencil aria-hidden="true" />
                      Editar
                      <span className="sr-only"> {item.nome}</span>
                    </Button>
                    <Button
                      disabled={ocupado}
                      onClick={() => onArquivar(item, !arquivado)}
                      size="sm"
                      type="button"
                      variant="ghost"
                    >
                      {arquivado ? 'Desarquivar' : 'Arquivar'}
                      <span className="sr-only"> {item.nome}</span>
                    </Button>
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

/** @param {{ somenteLeitura: boolean }} props */
export function CadastrosDaComissao({ somenteLeitura }) {
  const profissionaisQuery = useProfissionais();
  const classificacoesQuery = useClassificacoes();
  const [mostrarArquivados, setMostrarArquivados] = useState(false);
  const [dialogo, setDialogo] = useState(null);
  const arquivar = useMutacaoFinanceira((api, { grupo, id, valor }) =>
    grupo === 'profissional'
      ? atualizarProfissional(api, id, { arquivado: valor })
      : atualizarClassificacao(api, id, { arquivada: valor }),
  );
  const erro = profissionaisQuery.error ?? classificacoesQuery.error;
  const classificacoes = classificacoesQuery.data ?? [];
  const visiveis = (itens) =>
    itens.filter((item) => mostrarArquivados || !(item.arquivado ?? item.arquivada));
  const doTipo = (tipo) => classificacoes.filter((item) => item.tipo === tipo);
  const itensDo = {
    profissional: profissionaisQuery.data ?? [],
    especialidade: doTipo('especialidade'),
    convenio: doTipo('convenio'),
  };

  if (erro) {
    return <ApiErrorAlert error={erro} title="Não foi possível carregar os cadastros" />;
  }

  if (profissionaisQuery.isPending || classificacoesQuery.isPending) {
    return <TableSkeleton columns={2} label="Carregando cadastros…" rows={6} />;
  }

  return (
    <div className="grid gap-4">
      <label className="flex items-center gap-2 text-sm" htmlFor="cadastros-arquivados">
        <Switch
          checked={mostrarArquivados}
          id="cadastros-arquivados"
          onCheckedChange={setMostrarArquivados}
        />
        Mostrar arquivados
      </label>
      <ApiErrorAlert error={arquivar.error} title="Não foi possível arquivar" />
      <div className="grid gap-6 lg:grid-cols-2">
        {Object.keys(GRUPOS).map((grupo) => (
          <Lista
            grupo={grupo}
            itens={visiveis(itensDo[grupo])}
            key={grupo}
            ocupado={arquivar.isPending}
            onArquivar={(item, valor) => arquivar.mutate({ grupo, id: item.id, valor })}
            onEditar={(item) => setDialogo({ grupo, item })}
            onNovo={() => setDialogo({ grupo })}
            somenteLeitura={somenteLeitura}
          />
        ))}
      </div>

      <Dialog onOpenChange={(aberto) => !aberto && setDialogo(null)} open={Boolean(dialogo)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {dialogo?.item
                ? `Editar ${dialogo.item.nome}`
                : dialogo && GRUPOS[dialogo.grupo].novo}
            </DialogTitle>
            <DialogDescription>{dialogo && GRUPOS[dialogo.grupo].ajuda}</DialogDescription>
          </DialogHeader>
          {dialogo && (
            <FormDoCadastro
              especialidades={itensDo.especialidade}
              grupo={dialogo.grupo}
              item={dialogo.item}
              key={`${dialogo.grupo}-${dialogo.item?.id ?? 'novo'}`}
              onSalvo={() => setDialogo(null)}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
