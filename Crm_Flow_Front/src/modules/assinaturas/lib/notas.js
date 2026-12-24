/**
 * @file Notas de serviço na Matiz (M9.5): o que cada estado quer dizer, o filtro da lista e o aviso depois
 * de emitir ou cancelar. O que dá para fazer com cada nota vem da API (`podeEmitir`, `podeCancelar`). Puro.
 */
import { lerPaginaDaUrl, ROTAS_ASSINATURAS } from './assinaturas.js';

const ERRO = 'erro';
const PENDENTE = 'pendente';

const comNumero = (rotulo, numero) => (numero ? `${rotulo} nº ${numero}` : rotulo);

/** `rotulo`: no filtro; `descrever`: na lista, quando depende dos dados. */
const ESTADOS = Object.freeze({
  [PENDENTE]: {
    rotulo: 'Pendente',
    variante: 'secondary',
    descrever({ faltando }) {
      // A cobrança não traz `faltando`: não dá para dizer qual das duas é.
      if (!faltando) {
        return { rotulo: 'Na fila ou esperando dados do cliente' };
      }

      return faltando.length > 0
        ? { rotulo: 'Faltam dados do cliente', variante: 'warning' }
        : { rotulo: 'Na fila' };
    },
  },
  processando: {
    rotulo: 'Esperando a prefeitura',
    variante: 'info',
    descrever: ({ falha, cancelamentoPedido }) => ({
      ...(falha && { rotulo: 'Agendada no Asaas', detalhe: falha }),
      ...(cancelamentoPedido && { aviso: 'Será cancelada assim que sair.' }),
    }),
  },
  emitida: {
    rotulo: 'Emitida',
    variante: 'success',
    descrever: ({ falha }) => falha && { detalhe: `O cancelamento foi negado: ${falha}` },
  },
  [ERRO]: {
    rotulo: 'Não emitida',
    variante: 'destructive',
    descrever: ({ falha }) => ({ detalhe: falha }),
  },
  cancelando: { rotulo: 'Cancelamento em andamento', variante: 'info' },
  cancelada: { rotulo: 'Cancelada', variante: 'outline' },
  cancelamento_negado: {
    rotulo: 'Cancelamento negado',
    variante: 'destructive',
    descrever: ({ falha }) => ({
      detalhe: falha,
      aviso: 'O dinheiro voltou, e a nota continua valendo. Fale com o contador.',
      grave: true,
    }),
  },
  dispensada: {
    rotulo: 'Dispensada',
    variante: 'outline',
    descrever: () => ({
      detalhe: 'Não emitida: o pagamento voltou ou a emissão foi cancelada.',
    }),
  },
  teste: {
    rotulo: 'Nota de teste',
    variante: 'outline',
    descrever: () => ({ detalhe: 'Foi feita no ambiente de testes e não vale.' }),
  },
});

export const OPCOES_DE_ESTADO = Object.freeze(
  Object.entries(ESTADOS).map(([valor, { rotulo }]) => ({ valor, rotulo })),
);

/**
 * @param {any} nota da lista ou da cobrança (que traz menos campos)
 * @returns {{ rotulo: string, variante: string, detalhe: string | null, aviso: string | null, grave: boolean }}
 */
export function descreverNota(nota) {
  const estado = Object.hasOwn(ESTADOS, nota.estado) ? ESTADOS[nota.estado] : null;

  return {
    rotulo: estado?.rotulo ?? nota.estado,
    variante: estado?.variante ?? 'outline',
    detalhe: null,
    aviso: null,
    grave: false,
    ...estado?.descrever?.(nota),
  };
}

/** "Nota fiscal nº 1021", ou sem o número enquanto ela não sai. */
export const tituloDaNota = ({ numero }) => comNumero('Nota fiscal', numero);

/** Tentar a que não saiu, ou fazer outra no lugar da que não vale mais. */
export const rotuloDeEmitir = ({ estado }) =>
  estado === ERRO ? 'Tentar de novo' : 'Emitir de novo';

/** A que deu erro só é repetida; as outras viram um documento novo. */
export const criaOutra = ({ estado }) => estado !== ERRO;

/** O aviso depois de emitir ou cancelar: a prefeitura costuma demorar. @param {any} nota a da resposta */
export function avisoDaNota(nota) {
  const { rotulo, detalhe } = descreverNota(nota);

  if (nota.estado === 'processando' || nota.estado === 'cancelando') {
    return `${rotulo}. Pode demorar: atualize a lista daqui a pouco.`;
  }

  return [rotulo, detalhe].filter(Boolean).join('. ').replace(/\.*$/, '.');
}

/** @param {number} marcadas */
export function avisoDasMarcadas(marcadas) {
  if (marcadas === 0) {
    return 'Nenhuma nota com erro para tentar de novo.';
  }

  return marcadas === 1
    ? '1 nota será tentada de novo em até uma hora.'
    : `${marcadas.toLocaleString('pt-BR')} notas serão tentadas de novo em até uma hora.`;
}

/** Filtro da URL; estado desconhecido cai fora. @param {URLSearchParams} params */
export function lerFiltroDeNotas(params) {
  const estado = params.get('estado') ?? '';

  return {
    estado: Object.hasOwn(ESTADOS, estado) ? estado : '',
    clienteId: params.get('clienteId') ?? '',
    ...lerPaginaDaUrl(params),
  };
}

/** @param {string} clienteId */
export const rotaDasNotasDoCliente = (clienteId) =>
  `${ROTAS_ASSINATURAS.NOTAS}?clienteId=${encodeURIComponent(clienteId)}`;
