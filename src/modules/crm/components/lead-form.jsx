/**
 * @file Formulário dinâmico do lead: itera `/crm/leads/fields` sem saber a camada de cada
 * campo.
 */
import { useEffect, useState } from 'react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { ItemRecolhivel, ListaRecolhivel } from '@/components/motion/recolhivel';
import { Surge } from '@/components/motion/surge';
import { Button } from '@/components/ui/button';
import { Form } from '@/components/ui/form';
import { semChave } from '@/lib/objetos';
import { isAbortError, toApiError } from '@/services/api';

import { ROTULO_SEM_RESPONSAVEL, TIPOS_CAMPO } from '../constants';
import { useChecarDuplicados } from '../hooks/use-duplicidade';
import {
  checaDuplicidade,
  consultaDeDuplicados,
  descreverCandidato,
  ehErroDeDuplicidade,
} from '../lib/duplicidade';
import {
  camposDaCriacao,
  camposDaEdicao,
  camposDoStatus,
  CHAVE_OPT_OUT,
  CHAVE_RESPONSAVEL,
  errosDoServidor,
  idNoForm,
  podeEditarCampo,
  validarNoCliente,
} from '../lib/form-lead';
import { camposComRegras } from '../lib/regras';
import { ROTAS_CRM } from '../rotas';
import { CampoDinamico } from './campo-dinamico';
import { CampoOptOut } from './campo-opt-out';
import { CampoResponsavel } from './campo-responsavel';
import { DuplicadosDialog } from './duplicados-dialog';
import { LupaCnpj } from './lupa-cnpj';

const PREFIXO_ID = 'lead-form-';
const ERRO_GERAL_ID = 'lead-form-erro';

const SEM_REGRAS = Object.freeze({ obrigatorios: [], ocultos: [] });

const htmlId = (idCampo) => `${PREFIXO_ID}${idCampo.replaceAll('.', '-')}`;

/**
 * Parecidos achados ao sair de e-mail, telefone, CNPJ ou CPF. O link abre em
 * nova aba: o form continua aqui, sem perder o que foi digitado.
 */
function ParecidosAoVivo({ candidatos }) {
  return (
    // A região viva fica montada, sem caixa (`contents`), para o aviso ser anunciado.
    <div className="contents" role="status">
      <Surge visivel={candidatos.length > 0}>
        <div className="rounded-lg border border-border bg-surface px-3 py-2 text-sm">
          <p className="font-medium">
            Parecido com {candidatos.length === 1 ? 'um lead' : 'leads'} que já existe:
          </p>
          <ul className="mt-1 grid gap-0.5">
            {candidatos.map((candidato) => (
              <li key={candidato.id}>
                <a
                  className="underline underline-offset-2 outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
                  href={ROTAS_CRM.lead(candidato.id)}
                  rel="noopener"
                  target="_blank"
                >
                  {candidato.nome}
                  <span className="sr-only"> (abre em nova aba)</span>
                </a>{' '}
                <span className="text-muted-foreground">— {descreverCandidato(candidato)}</span>
              </li>
            ))}
          </ul>
        </div>
      </Surge>
    </div>
  );
}

/** O que muda entre criar e editar — além disso o form é o mesmo. */
const POR_MODO = Object.freeze({
  criar: {
    rotuloEnviar: 'Criar lead',
    // Sem escolha, o back atribui o lead a quem está criando.
    responsavelVazio: 'Eu (quem está criando)',
  },
  editar: {
    rotuloEnviar: 'Salvar alterações',
    responsavelVazio: ROTULO_SEM_RESPONSAVEL,
  },
});

/** Criando pelo quadro, o que nasce é o negócio (com o lead junto). */
const ROTULO_CRIAR_NEGOCIO = 'Criar negócio';

/** Distribuição ligada (`crm.distribuicao`): sem escolha, o back distribui pelas regras. */
const RESPONSAVEL_AUTOMATICO = Object.freeze({
  rotulo: 'Automático',
  ajuda: 'A distribuição escolhe o responsável ao salvar.',
});

/**
 * Formulário dinâmico do lead: itera `/crm/leads/fields` sem saber a camada
 * de cada campo. Valida só para UX; o back é quem valida de verdade, e seus
 * erros de campo voltam inline. O payload não é decidido aqui: `onSalvar`
 * recebe os valores e quem chama monta criação ou diff.
 *
 * Duplicidade: ao sair de e-mail/telefone/CNPJ/CPF, checa sem salvar
 * (lista vazia sem `crm.duplicidade`, então o form não conhece a flag). Um
 * 409 de duplicidade abre o `DuplicadosDialog` — no aviso, "Salvar mesmo
 * assim" reenvia com `ignorarDuplicados`.
 *
 * Regras de campo (`crm.regras`): `avaliarRegras` é refeito a cada render
 * (a cada mudança) e esconde campos ou põe o asterisco. Só UX — o 400 do
 * back é a palavra final. Esconder não limpa valor: o payload usa `campos`.
 *
 * @param {{
 *   campos: import('../types').Campo[],
 *   iniciais: Record<string, unknown>,
 *   modo: keyof typeof POR_MODO,
 *   usuarios: { id: string, nome: string }[],
 *   enviando: boolean,
 *   onSalvar: (valores: Record<string, unknown>, opcoes?: { ignorarDuplicados?: boolean }) => Promise<unknown>,
 *   onCancelar: () => void,
 *   leadId?: string,
 *   avaliarRegras?: (valores: Record<string, unknown>) => { obrigatorios: string[], ocultos: string[] },
 *   distribuicaoLigada?: boolean,
 *   comLgpd?: boolean,
 *   comNegocio?: boolean,
 *   optOutDesde?: string | null,
 * }} props `distribuicaoLigada`: na criação, o responsável vazio vira "Automático";
 *   `comNegocio`: criando pelo quadro, valor, probabilidade e previsão do negócio também aparecem;
 *   `comLgpd`: mostra o opt-out de marketing (`optOutDesde` = a data já gravada)
 */
export function LeadForm({
  campos,
  iniciais,
  modo,
  usuarios,
  enviando,
  onSalvar,
  onCancelar,
  onDirtyChange,
  leadId,
  avaliarRegras,
  distribuicaoLigada = false,
  comLgpd = false,
  comNegocio = false,
  optOutDesde = null,
}) {
  const { rotuloEnviar, responsavelVazio } = POR_MODO[modo];
  const automatico = modo === 'criar' && distribuicaoLigada;
  const [valores, setValores] = useState(iniciais);
  const [erros, setErros] = useState({});
  const [erroGeral, setErroGeral] = useState(null);
  const [duplicidade, setDuplicidade] = useState(null);
  const sujo = JSON.stringify(valores) !== JSON.stringify(iniciais);

  useEffect(() => {
    onDirtyChange?.(sujo);

    return () => onDirtyChange?.(false);
  }, [sujo, onDirtyChange]);

  const comRegras = camposComRegras(
    camposDoStatus(campos, valores),
    avaliarRegras?.(valores) ?? SEM_REGRAS,
  );
  const camposVisiveis =
    modo === 'criar'
      ? camposDaCriacao(comRegras, { comNegocio, erros })
      : camposDaEdicao(comRegras, { erros });
  const checar = useChecarDuplicados();
  const parecidos = checar.data?.duplicados ?? [];

  function checarDuplicados() {
    const consulta = consultaDeDuplicados(campos, valores, leadId);

    if (consulta) {
      checar.mutate(consulta);
    } else {
      checar.reset();
    }
  }

  function alterar(id, valor) {
    setValores((atuais) => ({ ...atuais, [id]: valor }));
    // Mexer no campo dispensa o erro dele; os outros continuam visíveis.
    setErros((atuais) => semChave(atuais, id));
  }

  function mostrarErros(porCampo) {
    setErros(porCampo);

    const primeiro = Object.keys(porCampo)[0];

    if (primeiro) {
      document.getElementById(htmlId(primeiro))?.focus();
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setErroGeral(null);

    const errosCliente = validarNoCliente(camposVisiveis, valores);

    if (Object.keys(errosCliente).length > 0) {
      mostrarErros(errosCliente);

      return;
    }

    await enviar({});
  }

  async function enviar(opcoes) {
    try {
      await onSalvar(valores, opcoes);
      setDuplicidade(null);
    } catch (error) {
      if (isAbortError(error)) {
        return;
      }

      const apiError = toApiError(error);

      if (ehErroDeDuplicidade(apiError)) {
        setDuplicidade(apiError);

        return;
      }

      setDuplicidade(null);

      const { porCampo, gerais } = errosDoServidor(apiError.fields, campos);

      mostrarErros(porCampo);

      // Sem campo onde mostrar (ou com mensagens gerais), o alerta do topo explica.
      if (gerais.length > 0 || Object.keys(porCampo).length === 0) {
        setErroGeral(apiError);
      }
    }
  }

  const campoDoForm = (campo) => {
    const id = idNoForm(campo);
    const controle = (
      <CampoDinamico
        campo={campo}
        erro={erros[id]}
        id={htmlId(id)}
        key={id}
        onBlur={checaDuplicidade(campo) ? checarDuplicados : undefined}
        onChange={(valor) => alterar(id, valor)}
        value={valores[id]}
      />
    );

    // Lupa da Receita (`crm.cnpj`) logo abaixo de cada campo de CNPJ que o usuário edita.
    if (campo.tipo !== TIPOS_CAMPO.CNPJ || !podeEditarCampo(campo)) {
      return controle;
    }

    return (
      <div className="grid gap-2" key={id}>
        {controle}
        <LupaCnpj
          campos={campos}
          cnpj={String(valores[id] ?? '')}
          idBase={`${htmlId(id)}-receita`}
          onAplicar={setValores}
          onErroNoCampo={(mensagem) => setErros((atuais) => ({ ...atuais, [id]: mensagem }))}
          valores={valores}
        />
      </div>
    );
  };

  return (
    <Form
      aria-describedby={erroGeral ? ERRO_GERAL_ID : undefined}
      className="flex min-h-0 flex-1 flex-col"
      noValidate
      onSubmit={handleSubmit}
    >
      <div className="flex flex-col flex-1 content-start gap-4 overflow-y-auto px-6 py-5 [@media(max-height:500px)]:flex-none">
        <Surge visivel={Boolean(erroGeral)}>
          <ApiErrorAlert error={erroGeral} id={ERRO_GERAL_ID} title="Não foi possível salvar" />
        </Surge>
        <ParecidosAoVivo candidatos={parecidos} />

        {/* Campo que uma regra mostra ou esconde abre e fecha; o espaço vai dentro de cada um. */}
        <div className="-mb-4 min-w-0">
          <ListaRecolhivel ids={camposVisiveis.map(idNoForm)}>
            {camposVisiveis.map((campo) => (
              <ItemRecolhivel key={idNoForm(campo)}>
                <div className="pb-4">{campoDoForm(campo)}</div>
              </ItemRecolhivel>
            ))}
          </ListaRecolhivel>
        </div>

        {usuarios.length > 0 && (
          <CampoResponsavel
            ajuda={automatico ? RESPONSAVEL_AUTOMATICO.ajuda : undefined}
            erro={erros[CHAVE_RESPONSAVEL]}
            id={htmlId(CHAVE_RESPONSAVEL)}
            onChange={(valor) => alterar(CHAVE_RESPONSAVEL, valor)}
            rotuloVazio={automatico ? RESPONSAVEL_AUTOMATICO.rotulo : responsavelVazio}
            usuarios={usuarios}
            value={valores[CHAVE_RESPONSAVEL]}
          />
        )}
        {comLgpd && (
          <CampoOptOut
            desde={optOutDesde}
            erro={erros[CHAVE_OPT_OUT]}
            id={htmlId(CHAVE_OPT_OUT)}
            onChange={(valor) => alterar(CHAVE_OPT_OUT, valor)}
            value={Boolean(valores[CHAVE_OPT_OUT])}
          />
        )}
      </div>

      <DuplicadosDialog
        erro={duplicidade}
        onFechar={() => setDuplicidade(null)}
        onSalvarMesmoAssim={() => enviar({ ignorarDuplicados: true })}
        salvando={enviando}
      />

      <footer className="flex shrink-0 items-center justify-end gap-2 border-t border-border bg-surface/60 px-6 py-3.5">
        <Button disabled={enviando} onClick={onCancelar} type="button" variant="outline">
          Cancelar
        </Button>
        <Button
          aria-busy={enviando}
          disabled={enviando}
          type="submit"
          loading={enviando}
          loadingText="Salvando…"
        >
          {comNegocio && modo === 'criar' ? ROTULO_CRIAR_NEGOCIO : rotuloEnviar}
        </Button>
      </footer>
    </Form>
  );
}
