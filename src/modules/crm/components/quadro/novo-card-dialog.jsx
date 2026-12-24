/**
 * @file "Adicionar" da coluna: pessoa que já existe ou pessoa nova. Aberto enquanto houver
 * `coluna`.
 */
import { useState } from 'react';
import { Plus, UserCheck, X } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';

import { CampoForm } from '@/components/campo-form';
import { LoadingState } from '@/components/loading-state';
import { AlturaNaTroca } from '@/components/motion/altura-na-troca';
import { Surge } from '@/components/motion/surge';
import { TextoCortado } from '@/components/texto-cortado';
import { Alert } from '@/components/ui/alert';
import { Button, buttonVariants } from '@/components/ui/button';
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
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { focusFirstInvalidField } from '@/lib/form-validation';
import { semChave } from '@/lib/objetos';
import { cn } from '@/lib/utils';
import { toApiError } from '@/services/api';

import { useContextoDoForm } from '../../hooks/use-contexto-do-form';
import { useNavegacaoLeads } from '../../hooks/use-navegacao-leads';
import { useOportunidades } from '../../hooks/use-oportunidades';
import { useBuscaDePessoas, useCriarCard, usePreencherNegocio } from '../../hooks/use-quadro';
import { useUsuarios } from '../../hooks/use-usuarios';
import { montarPayloadCriacao } from '../../lib/form-lead';
import {
  acessoAosDados,
  errosDoDialog,
  negocioParaPreencher,
  payloadDaCriacao,
  validarOportunidade,
  valoresDaOportunidade,
} from '../../lib/oportunidades';
import { caminhoDoPainel } from '../../lib/painel-negocio';
import { camposDaPessoaNova } from '../../lib/quadro';
import { INPUT_CLASS } from '../campos-texto';
import { LeadForm } from '../lead-form';
import { CamposOportunidade } from '../oportunidades/campos-oportunidade';
import { ErrosDoDialog } from '../oportunidades/erros-do-dialog';

const ABA = Object.freeze({ EXISTENTE: 'existente', NOVA: 'nova' });
const CHAVES_DO_FORM = Object.freeze([
  'leadId',
  'titulo',
  'valor',
  'probabilidadeFechamento',
  'dataPrevistaFechamento',
  'responsavelId',
]);
const AVISO_CRIADO = 'Negócio criado.';
const AVISO_PREENCHIDO = 'Negócio preenchido.';

/** Lista de leads: a escolha fica marcada, com `aria-pressed`. */
function ResultadosDaBusca({ termo, escolhida, onEscolher, onCriarNovo }) {
  const busca = useBuscaDePessoas(termo);
  const pessoas = busca.data?.itens ?? [];

  let chave;
  let conteudo;

  if (termo.trim().length < 2) {
    chave = 'dica';

    conteudo = (
      <p className="text-sm text-muted-foreground">Digite ao menos 2 letras para buscar.</p>
    );
  } else if (busca.isPending) {
    chave = 'buscando';
    conteudo = <LoadingState inline label="Buscando leads…" />;
  } else if (pessoas.length === 0) {
    chave = 'vazio';

    conteudo = (
      <div className="flow-aparece flex flex-wrap items-center justify-between gap-2 rounded-lg border border-dashed border-border bg-surface/60 px-3 py-2.5 text-sm">
        <span className="text-muted-foreground">Nenhum lead encontrado.</span>
        {onCriarNovo && (
          <Button
            onClick={() => onCriarNovo(termo.trim())}
            size="xs"
            type="button"
            variant="outline"
          >
            <Plus className="size-3.5" aria-hidden="true" />
            Criar “{termo.trim()}” como novo lead
          </Button>
        )}
      </div>
    );
  } else {
    chave = pessoas.map((pessoa) => pessoa.id).join();

    conteudo = (
      <ul className="flow-aparece grid max-h-40 overflow-y-auto rounded-lg border border-border bg-card">
        {pessoas.map((pessoa) => (
          <li key={pessoa.id}>
            <button
              aria-pressed={escolhida?.id === pessoa.id}
              className={cn(
                'w-full px-3 py-2 text-left text-sm outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring/50',
                escolhida?.id === pessoa.id && 'bg-primary/10 font-medium text-primary',
              )}
              onClick={() => onEscolher(pessoa)}
              type="button"
            >
              {pessoa.nome ?? 'Lead sem nome'}
              {pessoa.email && <span className="text-muted-foreground"> · {pessoa.email}</span>}
            </button>
          </li>
        ))}
      </ul>
    );
  }

  return <AlturaNaTroca chave={chave}>{conteudo}</AlturaNaTroca>;
}

/**
 * O lead já tem um negócio sem dados neste funil (nasce junto com ele): salvar preenche esse, sem
 * deixar um cartão vazio ao lado de um novo.
 */
function AvisoDeNegocioSemDados({ negocio, continuando, onAbrir }) {
  const { search } = useLocation();

  return (
    <Alert className="flex flex-wrap items-center justify-between gap-2" role="status">
      <span>
        {continuando
          ? 'Ao tentar de novo, continuamos no mesmo negócio.'
          : 'Este lead já tem um negócio sem dados neste funil. Vamos preencher esse.'}
      </span>
      <Link
        className={buttonVariants({ size: 'xs', variant: 'outline' })}
        onClick={onAbrir}
        to={caminhoDoPainel(negocio.id, search)}
      >
        Abrir esse negócio
      </Link>
    </Alert>
  );
}

/** Lead que já existe: ganha uma oportunidade neste pipeline, nesta coluna. */
function FormPessoaExistente({ quadroRef, coluna, campos, onFechar, onSalvo, onCriarNovo }) {
  const criar = useCriarCard(quadroRef);
  const { usuarios } = useUsuarios();
  const [termo, setTermo] = useState('');
  const [pessoa, setPessoa] = useState(null);
  const [valores, setValores] = useState(() => valoresDaOportunidade(null));
  const [errosCliente, setErrosCliente] = useState({});
  const acesso = acessoAosDados(campos);
  const preencher = usePreencherNegocio(quadroRef);
  const negociosDoLead = useOportunidades(pessoa?.id);
  // O negócio da primeira tentativa: se ela falhar no meio, a próxima continua nele.
  const [preenchimento, setPreenchimento] = useState(null);
  const iniciado = pessoa && preenchimento?.leadId === pessoa.id ? preenchimento : null;
  // Se a lista não carregar, criar segue funcionando.
  const aPreencher = negocioParaPreencher(negociosDoLead.data, quadroRef, iniciado);
  const erroDoEnvio = criar.error ?? preencher.error;
  const enviando = criar.isPending || preencher.isPending;
  const apiError = erroDoEnvio ? toApiError(erroDoEnvio) : null;
  const { porCampo, outros } = errosDoDialog(apiError, CHAVES_DO_FORM);
  const semCampo = Boolean(apiError) && (Object.keys(porCampo).length === 0 || outros.length > 0);

  function alterar(chave, valor) {
    setValores((atuais) => ({ ...atuais, [chave]: valor }));
    setErrosCliente((atuais) => semChave(atuais, chave));
    criar.reset();
    preencher.reset();
  }

  function escolher(escolhida) {
    setPessoa(escolhida);
    setPreenchimento((atual) => (atual?.leadId === escolhida.id ? atual : null));
    setErrosCliente((atuais) => semChave(atuais, 'leadId'));
    // Oportunidade nova herda o dono da pessoa, como na aba da ficha.
    alterar('responsavelId', escolhida.usuario_responsavel_id ?? '');
  }

  function handleSubmit(event) {
    event.preventDefault();

    const erros = {
      ...validarOportunidade(valores),
      ...(!pessoa && { leadId: 'Escolha o lead' }),
    };

    if (Object.keys(erros).length > 0) {
      setErrosCliente(erros);

      const ids = {
        leadId: 'quadro-busca-pessoa',
        pipelineId: 'oportunidade-pipeline',
        status: 'oportunidade-status-inicial',
        dataPrevistaFechamento: 'oportunidade-data',
        responsavelId: 'oportunidade-responsavel',
      };

      focusFirstInvalidField(
        event.currentTarget,
        Object.keys(erros).map((campo) => ids[campo] ?? `oportunidade-${campo}`),
      );

      return;
    }

    if (aPreencher) {
      const original = iniciado?.original ?? aPreencher;
      const guardar = (atual) => setPreenchimento({ leadId: pessoa.id, original, atual });

      // Antes de enviar: sem resposta, o back pode ter gravado mesmo assim.
      guardar(aPreencher);

      preencher.mutate(
        {
          negocio: aPreencher,
          original,
          leadId: pessoa.id,
          colunaRef: coluna.ref,
          valores,
          campos,
          aoGravar: guardar,
        },
        { onSuccess: () => onSalvo(AVISO_PREENCHIDO) },
      );

      return;
    }

    criar.mutate(
      {
        colunaRef: coluna.ref,
        dados: { leadId: pessoa.id, ...payloadDaCriacao(valores, campos) },
      },
      { onSuccess: () => onSalvo(AVISO_CRIADO) },
    );
  }

  return (
    <Form className="flex flex-col gap-4" noValidate onSubmit={handleSubmit}>
      <CampoForm
        erro={errosCliente.leadId ?? porCampo.leadId}
        id="quadro-busca-pessoa"
        label="Lead"
        obrigatorio
      >
        {(controle) => (
          <Input
            {...controle}
            autoFocus
            className={INPUT_CLASS}
            onChange={(event) => setTermo(event.target.value)}
            placeholder="Digite nome, e-mail ou telefone…"
            type="search"
            value={termo}
          />
        )}
      </CampoForm>
      <AlturaNaTroca chave={pessoa?.id ?? 'busca'}>
        {pessoa ? (
          <div className="flow-aparece flex items-center justify-between gap-2 rounded-lg border border-primary/30 bg-primary/8 px-3 py-2 text-xs">
            <span className="flex min-w-0 items-center gap-2 font-medium text-foreground">
              <UserCheck className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
              <TextoCortado className="truncate">
                Selecionado: {pessoa.nome ?? 'Lead sem nome'}
                {pessoa.email ? ` (${pessoa.email})` : ''}
              </TextoCortado>
            </span>
            <Button
              aria-label="Trocar lead selecionado"
              onClick={() => setPessoa(null)}
              size="icon-xs"
              type="button"
              variant="ghost"
            >
              <X className="size-3.5" aria-hidden="true" />
            </Button>
          </div>
        ) : (
          <ResultadosDaBusca
            escolhida={pessoa}
            onCriarNovo={onCriarNovo}
            onEscolher={escolher}
            termo={termo}
          />
        )}
      </AlturaNaTroca>

      <Surge visivel={Boolean(aPreencher)}>
        {aPreencher && (
          <AvisoDeNegocioSemDados
            continuando={Boolean(iniciado) && !enviando}
            negocio={aPreencher}
            onAbrir={onFechar}
          />
        )}
      </Surge>

      <CamposOportunidade
        acesso={acesso}
        erroDe={(chave) => errosCliente[chave] ?? porCampo[chave]}
        onChange={alterar}
        usuarios={usuarios}
        valores={valores}
      />

      <ErrosDoDialog
        erro={erroDoEnvio}
        id="quadro-novo-card-erro"
        mostrar={semCampo}
        outros={outros}
        titulo="Não foi possível criar o negócio"
      />

      <DialogFooter>
        <DialogClose render={<Button disabled={enviando} type="button" variant="outline" />}>
          Cancelar
        </DialogClose>
        <Button
          aria-busy={enviando}
          disabled={enviando || (Boolean(pessoa) && negociosDoLead.isLoading)}
          type="submit"
          loading={enviando}
          loadingText={aPreencher ? 'Salvando…' : 'Criando…'}
        >
          {aPreencher ? 'Preencher negócio' : 'Criar negócio'}
        </Button>
      </DialogFooter>
    </Form>
  );
}

/**
 * Pessoa nova: o form de Novo lead, com duplicidade e erros por campo. Ela nasce
 * só neste pipeline, e o status é a coluna.
 */
function FormPessoaNova({ quadroRef, coluna, nomeInicial = '', onCancelar, onSalvo }) {
  const criar = useCriarCard(quadroRef);
  const { usuarios } = useUsuarios();
  const { abrirLead } = useNavegacaoLeads();
  const { campos, iniciais, avaliarRegras, comLgpd, distribuicaoLigada, esperando } =
    useContextoDoForm({ criando: true });
  const daPessoa = camposDaPessoaNova(campos);
  const iniciaisComNome = nomeInicial ? { ...iniciais, nome: nomeInicial } : iniciais;

  async function salvar(valores, { ignorarDuplicados = false } = {}) {
    await criar.mutateAsync({
      colunaRef: coluna.ref,
      dados: {
        ...montarPayloadCriacao(daPessoa, valores),
        ...(ignorarDuplicados && { ignorarDuplicados: true }),
      },
    });

    onSalvo(AVISO_CRIADO);
  }

  return (
    // O formulário traz o próprio recuo: o rodapé dele vai até a borda da janela.
    <AlturaNaTroca
      chave={esperando ? 'carregando' : 'form'}
      className="flex flex-col px-0 pb-0"
      sangra
    >
      {esperando ? (
        <LoadingState label="Carregando campos do lead…" />
      ) : (
        <LeadForm
          avaliarRegras={avaliarRegras}
          campos={daPessoa}
          comLgpd={comLgpd}
          comNegocio
          distribuicaoLigada={distribuicaoLigada}
          enviando={criar.isPending}
          iniciais={iniciaisComNome}
          key={nomeInicial || 'novo'}
          modo="criar"
          onAbrirLead={(id) => abrirLead(id)}
          onCancelar={onCancelar}
          onSalvar={salvar}
          usuarios={usuarios}
        />
      )}
    </AlturaNaTroca>
  );
}

export function NovoCardDialog({ coluna, quadroRef, campos, onFechar, onSalvo }) {
  const [aba, setAba] = useState(ABA.EXISTENTE);
  const [nomeInicial, setNomeInicial] = useState('');

  const fechar = () => {
    setAba(ABA.EXISTENTE);
    setNomeInicial('');
    onFechar();
  };

  const salvo = (aviso) => {
    fechar();
    onSalvo(aviso);
  };

  return (
    <Dialog onOpenChange={(aberto) => !aberto && fechar()} open={Boolean(coluna)}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Adicionar negócio em {coluna?.nome}</DialogTitle>
          <DialogDescription>O negócio entra nesta etapa.</DialogDescription>
        </DialogHeader>
        {coluna && (
          <AlturaNaTroca chave={aba} sangra>
            <Tabs className="gap-3" onValueChange={setAba} value={aba}>
              <TabsList variant="line">
                <TabsTrigger value={ABA.EXISTENTE}>Lead existente</TabsTrigger>
                <TabsTrigger value={ABA.NOVA}>Novo lead</TabsTrigger>
              </TabsList>
              <TabsContent value={ABA.EXISTENTE}>
                <FormPessoaExistente
                  campos={campos}
                  coluna={coluna}
                  onCriarNovo={(termo) => {
                    setNomeInicial(termo);
                    setAba(ABA.NOVA);
                  }}
                  onFechar={fechar}
                  onSalvo={salvo}
                  quadroRef={quadroRef}
                />
              </TabsContent>
              <TabsContent value={ABA.NOVA}>
                <FormPessoaNova
                  coluna={coluna}
                  nomeInicial={nomeInicial}
                  onCancelar={fechar}
                  onSalvo={salvo}
                  quadroRef={quadroRef}
                />
              </TabsContent>
            </Tabs>
          </AlturaNaTroca>
        )}
      </DialogContent>
    </Dialog>
  );
}
