/**
 * @file Diz como a cobrança chega ao cliente (M9.3): por e-mail, com o link do Asaas, ou à mão.
 */
import { useCliente } from '../hooks/use-assinaturas';
import { textoDoEnvio } from '../lib/asaas';

/** @param {{ clienteId: string }} props */
export function TextoDoEnvio({ clienteId }) {
  const { data: cliente } = useCliente(clienteId);

  // Sem saber como ele é cobrado, não diz nada.
  return cliente && <p className="text-xs text-muted-foreground">{textoDoEnvio(cliente)}</p>;
}
