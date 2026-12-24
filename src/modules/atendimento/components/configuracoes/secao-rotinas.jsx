/**
 * @file Seção "Rotinas" das Configurações do Atendimento (S2-A02, RESP-05): lista das rotinas do bot
 * e o assistente em passos para criar e editar. Só DONO com a flag `atendimento.ia`.
 */
import { useCallback, useState } from 'react';
import { CircleAlert } from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';

import { AcessoIndisponivel } from '@/components/acesso-indisponivel';
import { ApiErrorAlert } from '@/components/api-error-alert';
import { AsyncContent } from '@/components/loading-skeletons';
import { TrocaDeConteudo } from '@/components/motion/troca-de-conteudo';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/hooks/useAuth';
import { isAccessError } from '@/services/api-error';

import { PAPEIS_GESTAO_BOT } from '../../constants';
import { useFerramentasDoBot, useModelosDeRotina, useRotinas } from '../../hooks/use-rotinas';
import { caminhoDoFluxo, valoresDoModelo } from '../../lib/rotinas';
import { TEXTOS_ROTINAS as T } from '../../lib/rotinas-textos';
import { AssistenteDeRotina } from './assistente-de-rotina';
import { AvisoComDesfazer } from './aviso-com-desfazer';
import { ListaDeRotinas } from './lista-de-rotinas';

/**
 * O que o endereço pede (S2-A14): editar uma rotina, criar uma nova ou ver os exemplos. Rotina que
 * não existe (apagada, outro endereço) cai na lista, sem erro.
 *
 * @param {URLSearchParams} params
 * @param {{ id: string }[] | undefined} rotinas
 */
function atalhoDaUrl(params, rotinas) {
  const idParaEditar = params.get('editar');
  const rotina = idParaEditar ? rotinas?.find((item) => item.id === idParaEditar) : null;

  if (rotina) {
    return { assistente: { rotina, valoresIniciais: null, modelo: null }, exemplos: false };
  }

  if (params.get('nova') === '1') {
    return { assistente: { rotina: null, valoresIniciais: null, modelo: null }, exemplos: false };
  }

  return { assistente: null, exemplos: params.get('exemplos') === '1' };
}

function RotinasSkeleton() {
  return (
    <div aria-busy="true" className="grid gap-3" role="status">
      <span className="sr-only">{T.carregando}</span>
      <Skeleton className="h-16 w-full rounded-xl" />
      <Skeleton className="h-24 w-full rounded-xl" />
      <Skeleton className="h-24 w-full rounded-xl" />
    </div>
  );
}

/** Erro de carregar a lista, com explicação e "Tentar de novo". */
function ErroDaLista({ error, onTentarDeNovo }) {
  if (isAccessError(error)) {
    return <AcessoIndisponivel error={error} />;
  }

  return (
    <div className="grid gap-3">
      <ApiErrorAlert error={error} title={T.erroCarregarTitulo} />
      <p className="text-sm text-muted-foreground">{T.erroCarregarAjuda}</p>
      <Button className="w-fit" onClick={onTentarDeNovo} size="sm" type="button" variant="outline">
        {T.tentarDeNovo}
      </Button>
    </div>
  );
}

/**
 * @param {{ onSujoChange?: (sujo: boolean) => void }} props avisa a página quando o assistente tem
 * texto não salvo.
 */
export function SecaoRotinas({ onSujoChange }) {
  const { user } = useAuth();
  const rotinas = useRotinas();
  const ferramentas = useFerramentasDoBot();
  const modelos = useModelosDeRotina();
  // `null` = lista; senão o assistente: `{ rotina, valoresIniciais, modelo }`.
  const [assistente, setAssistente] = useState(null);
  // Links abrem direto: `?editar=<id>`, `?nova=1` ou `?exemplos=1` (S2-A14).
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const daUrl = atalhoDaUrl(params, rotinas.data?.itens);
  const [aviso, setAviso] = useState(null);
  const [erroDaLista, setErroDaLista] = useState(null);
  const dispensarAviso = useCallback(() => setAviso(null), []);

  if (!PAPEIS_GESTAO_BOT.includes(user?.role)) {
    return (
      <p className="text-sm text-muted-foreground" role="note">
        {T.soDono}
      </p>
    );
  }

  const catalogo = ferramentas.data?.itens ?? [];
  const nomeDaFerramenta = (nome) => catalogo.find((item) => item.nome === nome)?.titulo || nome;

  /** Tira do endereço só o atalho; o passo da configuração guiada (`?guia=`) fica. */
  function limparAtalho() {
    const restantes = new URLSearchParams(params);

    ['editar', 'nova', 'exemplos'].forEach((chave) => restantes.delete(chave));

    if (restantes.size !== params.size) {
      setParams(restantes, { replace: true });
    }
  }

  /** O texto é o caminho padrão; o desenho tem o próprio item no menu da rotina. */
  const editar = (rotina) => setAssistente({ rotina, valoresIniciais: null, modelo: null });

  function sair() {
    setAssistente(null);
    limparAtalho();
    onSujoChange?.(false);
  }

  function concluir(salva, { nova, erroAoAtivar }) {
    setAssistente(null);
    limparAtalho();

    if (erroAoAtivar) {
      setErroDaLista({ geral: T.salvaSemAtivar(salva.titulo, erroAoAtivar) });

      return;
    }

    setErroDaLista(null);

    const textoDaNova = salva.ativa ? T.salvaEAtiva : T.salvaNova;

    setAviso({ texto: (nova ? textoDaNova : T.salvaEditada)(salva.titulo) });
  }

  let conteudo = null;

  if (rotinas.error) {
    conteudo = <ErroDaLista error={rotinas.error} onTentarDeNovo={() => rotinas.refetch()} />;
  } else if ((assistente ?? daUrl.assistente) && rotinas.data) {
    const atual = assistente ?? daUrl.assistente;

    conteudo = (
      <AssistenteDeRotina
        catalogo={ferramentas}
        limites={rotinas.data.limites}
        onConcluir={concluir}
        onSair={sair}
        onSujoChange={onSujoChange}
        modelo={atual.modelo}
        rotina={atual.rotina}
        valoresIniciais={atual.valoresIniciais}
      />
    );
  } else if (rotinas.data) {
    conteudo = (
      <div className="grid gap-4">
        <p className="text-sm text-muted-foreground">{T.descricao}</p>

        {erroDaLista?.geral && (
          <Alert icon={CircleAlert} variant="destructive">
            <p className="text-sm">{erroDaLista.geral}</p>
          </Alert>
        )}

        <ListaDeRotinas
          exemplosAbertos={daUrl.exemplos}
          limites={rotinas.data.limites}
          modelos={modelos}
          nomeDasFerramentas={nomeDaFerramenta}
          onAviso={setAviso}
          onEditar={editar}
          onEditarDesenho={(rotina) => navigate(caminhoDoFluxo(rotina.id))}
          onErro={setErroDaLista}
          onNova={() => setAssistente({ rotina: null, valoresIniciais: null, modelo: null })}
          onUsarExemplo={(modelo) =>
            setAssistente({ rotina: null, valoresIniciais: valoresDoModelo(modelo), modelo })
          }
          rotinas={rotinas.data.itens}
        />
      </div>
    );
  }

  return (
    <>
      <AvisoComDesfazer aviso={aviso} onDispensar={dispensarAviso} />
      <AsyncContent loading={rotinas.isPending && !rotinas.error} skeleton={<RotinasSkeleton />}>
        <TrocaDeConteudo chave={(assistente ?? daUrl.assistente) ? 'assistente' : 'lista'}>
          {conteudo}
        </TrocaDeConteudo>
      </AsyncContent>
    </>
  );
}
