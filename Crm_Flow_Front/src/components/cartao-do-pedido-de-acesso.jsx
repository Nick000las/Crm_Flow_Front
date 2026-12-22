/**
 * @file Cartão de um pedido de acesso do suporte (M4): estado, motivo, quem pediu, modo e duração
 * (pedidos e efetivos) e prazos. As ações vêm do chamador: DONO e MASTER agem diferente.
 */
import { Badge } from '@/components/ui/badge';
import {
  estadoDoPedido,
  MODULOS_SENSIVEIS,
  modulosSensiveisDe,
  rotuloDoModo,
  rotuloDuracao,
} from '@/lib/impersonacao';
import { formatarMomento } from '@/lib/status-plataforma';

function Dado({ rotulo, children }) {
  return (
    <div className="grid gap-0.5">
      <dt className="text-xs text-muted-foreground">{rotulo}</dt>
      <dd className="text-sm">{children}</dd>
    </div>
  );
}

/**
 * @param {{ pedido: object, children?: import('react').ReactNode }} props `children` = ações
 */
export function CartaoDoPedidoDeAcesso({ pedido, children }) {
  const estado = estadoDoPedido(pedido.estado);
  const pedidos = modulosSensiveisDe(pedido.modulosSensiveisPedidos);
  const concedidos = modulosSensiveisDe(pedido.modulosSensiveis);
  const reduziu =
    pedido.modo !== pedido.modoPedido || pedido.duracaoMinutos !== pedido.duracaoPedidaMinutos;
  const rotuloDoPrazo =
    pedido.estado === 'pendente'
      ? 'Responder até'
      : pedido.estado === 'aprovada'
        ? 'Acesso até'
        : 'Prazo';

  return (
    <article className="grid gap-3 rounded-xl border border-border bg-card p-4">
      <header className="flex flex-wrap items-start justify-between gap-2">
        <div className="grid gap-1">
          <p className="text-sm font-medium">{pedido.motivo}</p>
          <p className="text-xs text-muted-foreground">
            Pedido por {pedido.solicitante?.email ?? 'suporte da Matiz'} em{' '}
            {formatarMomento(pedido.criadoEm)}
          </p>
        </div>
        <Badge variant={estado.variante}>{estado.rotulo}</Badge>
      </header>

      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Dado rotulo="Modo">
          {rotuloDoModo(pedido.modo)}
          {reduziu && pedido.modo !== pedido.modoPedido && (
            <span className="block text-xs text-muted-foreground">
              pedido: {rotuloDoModo(pedido.modoPedido).toLowerCase()}
            </span>
          )}
        </Dado>
        <Dado rotulo="Duração">
          {rotuloDuracao(pedido.duracaoMinutos)}
          {reduziu && pedido.duracaoMinutos !== pedido.duracaoPedidaMinutos && (
            <span className="block text-xs text-muted-foreground">
              pedida: {rotuloDuracao(pedido.duracaoPedidaMinutos)}
            </span>
          )}
        </Dado>
        <Dado rotulo={rotuloDoPrazo}>{formatarMomento(pedido.expiraEm)}</Dado>
        {pedidos.length > 0 && (
          <Dado rotulo="Módulos sensíveis">
            {pedidos.map((chave) => MODULOS_SENSIVEIS[chave]).join(', ')}
            {pedido.modulosSensiveis !== null && pedido.modulosSensiveis !== undefined && (
              <span className="block text-xs text-muted-foreground">
                {concedidos.length === 0
                  ? 'não concedido'
                  : concedidos.length === pedidos.length
                    ? 'concedido, só leitura'
                    : `concedido só ${concedidos.map((chave) => MODULOS_SENSIVEIS[chave]).join(', ')}, só leitura`}
              </span>
            )}
          </Dado>
        )}
        {pedido.respondidoEm && (
          <Dado rotulo="Respondido em">{formatarMomento(pedido.respondidoEm)}</Dado>
        )}
      </dl>

      {children && <div className="flex flex-wrap justify-end gap-2">{children}</div>}
    </article>
  );
}
