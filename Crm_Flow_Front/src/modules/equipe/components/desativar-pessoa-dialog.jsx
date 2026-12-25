/**
 * @file Desativa alguém e escolhe quem assume o que está aberto com essa pessoa (U2). Para quem já
 * saiu e ainda tem algo aberto, o mesmo diálogo só transfere.
 */
import { useState } from 'react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { FieldError } from '@/components/field-error';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Radio } from '@/components/ui/radio';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/hooks/useAuth';
import { FormularioEmDialogo } from '@/modules/assinaturas/components/formulario-em-dialogo';
import { erroPorCampo } from '@/modules/assinaturas/lib/assinaturas';
import { SelectSimples } from '@/modules/crm/components/select-simples';

import { desativarPessoa } from '../api/equipe.api';
import { useAcaoDaEquipe, useEmAbertoAgora, usePessoas } from '../hooks/use-equipe';
import { ESCOLHA, lerEscolha, opcoesDeQuemAssume } from '../lib/transferencia';

const TEXTOS = {
  desativar: {
    titulo: (nome) => `Desativar ${nome}?`,
    descricao: (nome) =>
      `${nome} sai na hora, em todos os aparelhos, e só volta a entrar se você reativar o acesso.`,
    confirmar: 'Desativar',
    confirmando: 'Desativando…',
  },
  transferir: {
    titulo: (nome) => `Transferir o que ficou com ${nome}`,
    descricao: () => 'O acesso continua desativado. Escolha quem assume o que ainda está aberto.',
    confirmar: 'Transferir',
    confirmando: 'Transferindo…',
  },
};

function Opcao({ id, rotulo, ...radio }) {
  return (
    <div className="flex items-center gap-2">
      <Radio {...radio} id={id} name="equipe-quem-assume" />
      <Label className="cursor-pointer" htmlFor={id}>
        {rotulo}
      </Label>
    </div>
  );
}

/** Uma leitura que falhou, sem a qual não dá para escolher. */
function FalhaAoLer({ consulta, titulo }) {
  return (
    <div className="grid justify-items-start gap-2">
      <ApiErrorAlert className="w-full" error={consulta.error} title={titulo} />
      <Button
        loading={consulta.isFetching}
        loadingText="Carregando…"
        onClick={() => void consulta.refetch()}
        size="sm"
        type="button"
        variant="outline"
      >
        Tentar de novo
      </Button>
    </div>
  );
}

function EmAberto({ itens }) {
  return (
    <div className="grid gap-1.5">
      <p className="text-sm font-medium" id="equipe-em-aberto">
        O que está aberto
      </p>
      <ul aria-labelledby="equipe-em-aberto" className="flex flex-wrap gap-2">
        {itens.map(({ modulo, tipo, nome, total }) => (
          <li
            className="rounded-md border border-border px-2 py-1 text-sm tabular-nums"
            key={`${modulo}/${tipo}`}
          >
            {total.toLocaleString('pt-BR')} {nome}
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * Monte ao abrir.
 *
 * @param {{ pessoa: import('../api/equipe.api').Pessoa, onClose: () => void,
 *   onFeito: (pessoa: import('../api/equipe.api').Pessoa) => void }} props
 */
export function DesativarPessoaDialog({ pessoa, onClose, onFeito }) {
  const { user } = useAuth();
  const [escolha, setEscolha] = useState(null);
  const [paraId, setParaId] = useState('');
  const [erros, setErros] = useState({});
  const emAberto = useEmAbertoAgora(pessoa.id);
  const total = emAberto.data?.total;
  const pessoas = usePessoas('ativo', { enabled: total > 0 });
  const gravacao = useAcaoDaEquipe((api, corpo) => desativarPessoa(api, pessoa.id, corpo));
  const erro = erroPorCampo(erros, gravacao.error);
  const opcoes = opcoesDeQuemAssume(pessoas.data ?? [], pessoa.id, user.id);
  const jaSaiu = pessoa.situacao === 'desativado';
  const textos = jaSaiu ? TEXTOS.transferir : TEXTOS.desativar;

  function mudar(aplicar) {
    aplicar();
    setErros({});
    gravacao.reset();
  }

  const radio = (valor) => ({
    checked: escolha === valor,
    disabled: gravacao.isPending,
    onChange: () => mudar(() => setEscolha(valor)),
    'aria-invalid': erro('escolha') ? true : undefined,
    'aria-describedby': erro('escolha') ? 'equipe-escolha-erro' : undefined,
  });

  return (
    <FormularioEmDialogo
      // Sem a conta, não dá para saber se há o que perguntar.
      bloqueado={total === undefined || (jaSaiu && total === 0)}
      campos={['paraUsuarioId']}
      confirmando={textos.confirmando}
      confirmar={textos.confirmar}
      descricao={textos.descricao(pessoa.nome)}
      gravacao={gravacao}
      ler={() => lerEscolha({ total, escolha, paraId, opcoes })}
      onClose={onClose}
      onErros={setErros}
      onFeito={onFeito}
      perigo={!jaSaiu}
      titulo={textos.titulo(pessoa.nome)}
    >
      {emAberto.isPending && (
        <div aria-label="Contando o que está aberto…" className="grid gap-2" role="status">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-8 w-full" />
        </div>
      )}
      {emAberto.error && total === undefined && (
        <FalhaAoLer
          consulta={emAberto}
          titulo="Não foi possível contar o que está aberto com essa pessoa"
        />
      )}
      {total === 0 && (
        <p className="text-sm text-muted-foreground">Não há nada aberto com {pessoa.nome}.</p>
      )}
      {total > 0 && (
        <>
          <EmAberto itens={emAberto.data.itens} />
          <fieldset className="grid gap-3">
            <legend className="mb-2 text-sm font-medium">Quem assume?</legend>
            <Opcao
              {...radio(ESCOLHA.PASSAR)}
              id="equipe-passar"
              rotulo="Passar tudo para uma pessoa"
            />
            {escolha === ESCOLHA.PASSAR && (
              <div className="grid gap-1.5 pl-6">
                {pessoas.error && !pessoas.data ? (
                  <FalhaAoLer consulta={pessoas} titulo="Não foi possível carregar a equipe" />
                ) : (
                  <SelectSimples
                    aria-describedby={erro('paraUsuarioId') ? 'equipe-assume-erro' : undefined}
                    aria-invalid={Boolean(erro('paraUsuarioId'))}
                    aria-label="Passar tudo para"
                    disabled={gravacao.isPending || pessoas.isPending}
                    onChange={(valor) => mudar(() => setParaId(valor))}
                    opcoes={opcoes}
                    placeholder={pessoas.isPending ? 'Carregando…' : 'Escolha a pessoa'}
                    value={paraId}
                  />
                )}
                <FieldError id="equipe-assume-erro" message={erro('paraUsuarioId')} />
              </div>
            )}
            <Opcao
              {...radio(ESCOLHA.SEM_RESPONSAVEL)}
              id="equipe-sem-responsavel"
              rotulo="Deixar sem responsável"
            />
            <FieldError id="equipe-escolha-erro" message={erro('escolha')} />
          </fieldset>
          <p className="text-xs text-muted-foreground">
            O que já foi concluído continua no nome de {pessoa.nome}. Quem assumir entra nos quadros
            dos cards que receber.
          </p>
        </>
      )}
    </FormularioEmDialogo>
  );
}
