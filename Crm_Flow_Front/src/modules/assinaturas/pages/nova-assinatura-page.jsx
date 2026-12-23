/**
 * @file Nova assinatura (`/assinaturas/assinaturas/nova?clienteId=`, M9.2): cliente, plano, ciclo,
 * add-ons e cupom, com a prévia antes de contratar. Só o DONO.
 */
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { FormSkeleton } from '@/components/loading-skeletons';
import { PageHeader } from '@/components/page-header';

import { previaDaContratacao } from '../api/assinaturas.api';
import { CampoDeCupom } from '../components/campo-de-cupom';
import { CamposDaConfiguracao } from '../components/campos-da-configuracao';
import { EscolherCliente } from '../components/escolher-cliente';
import { FormularioComPrevia } from '../components/formulario-com-previa';
import { useContratacao, useItens, useOpcoes } from '../hooks/use-assinaturas';
import { rotaDaAssinatura, ROTAS_ASSINATURAS } from '../lib/assinaturas';
import { ADDONS, PLANOS } from '../lib/catalogo';
import { lerContratacao, linhasDeAddons, valoresDaContratacao } from '../lib/contratacao';

const TRILHA = [{ label: 'Assinaturas', to: ROTAS_ASSINATURAS.ASSINATURAS }];
const CAMPOS = ['clienteId', 'planoId', 'ciclo', 'addons', 'cupomId'];

function Conteudo() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const opcoes = useOpcoes();
  const planos = useItens(PLANOS, false);
  const addons = useItens(ADDONS, false);
  const gravacao = useContratacao();
  const erroAoCarregar = [opcoes, planos, addons].find(({ data, error }) => error && !data)?.error;

  if (erroAoCarregar) {
    return (
      <ApiErrorAlert error={erroAoCarregar} title="Não foi possível carregar os planos e add-ons" />
    );
  }

  if (!opcoes.data || !planos.data || !addons.data) {
    return <FormSkeleton fields={5} label="Carregando planos e add-ons…" />;
  }

  if (!opcoes.permissoes.editarAssinatura) {
    return <Navigate replace to={ROTAS_ASSINATURAS.ASSINATURAS} />;
  }

  const catalogo = { planos: planos.data, linhas: linhasDeAddons(addons.data) };

  return (
    <FormularioComPrevia
      calcular={previaDaContratacao}
      campos={CAMPOS}
      confirmando="Contratando…"
      confirmar="Contratar"
      gravacao={gravacao}
      iniciais={valoresDaContratacao(params.get('clienteId') ?? '')}
      ler={(valores) => lerContratacao(valores, catalogo)}
      onFeito={({ id }) => navigate(rotaDaAssinatura(id), { replace: true })}
    >
      {({ valores, mudar, erro }) => (
        <>
          <EscolherCliente
            clienteId={valores.clienteId}
            erro={erro('clienteId')}
            onMudar={(clienteId) => mudar({ clienteId })}
          />
          <CamposDaConfiguracao
            ajudaDoPlano="O teste grátis do plano entra no lugar da avaliação da empresa. Um plano sem teste encerra a avaliação e já cobra."
            ciclos={opcoes.data.ciclos}
            erro={erro}
            linhas={catalogo.linhas}
            onMudar={mudar}
            planos={catalogo.planos}
            valores={valores}
          />
          <CampoDeCupom
            ajuda="Conta um uso do cupom quando a assinatura for contratada."
            erro={erro('cupomId')}
            onChange={(cupomId) => mudar({ cupomId })}
            rotulo="Cupom (opcional)"
            value={valores.cupomId}
            vazio="Sem cupom"
          />
        </>
      )}
    </FormularioComPrevia>
  );
}

export default function NovaAssinaturaPage() {
  return (
    <div className="mx-auto w-full max-w-2xl">
      <PageHeader
        description={
          <>
            Você vê quanto vai ser cobrado antes de confirmar. Se a empresa já paga por fora, use{' '}
            <Link className="text-primary hover:underline" to={ROTAS_ASSINATURAS.MIGRACAO}>
              A migrar
            </Link>
            : contratar cobra hoje.
          </>
        }
        title="Nova assinatura"
        trail={TRILHA}
      />
      <div data-tour="assinatura-formulario">
        <Conteudo />
      </div>
    </div>
  );
}
