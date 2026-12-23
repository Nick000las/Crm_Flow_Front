/**
 * @file Pré-carregado (`node --import`) em cada processo do back durante os testes: conexão de saída
 * só para esta máquina. Um serviço externo sem dublê (IA, Meta, Neon) falha aqui, sem sair pacote.
 */
import { Socket } from 'node:net';

const LOCAIS = new Set(['localhost', '127.0.0.1', '::1', '[::1]']);
const conectar = Socket.prototype.connect;

/** `connect(opções)`, `connect(porta, host)`, `connect(caminho)` ou a lista já normalizada do Node. */
function destino(argumentos) {
  const [primeiro, segundo] = Array.isArray(argumentos[0]) ? argumentos[0] : argumentos;

  if (primeiro && typeof primeiro === 'object') {
    return primeiro.path ? 'localhost' : (primeiro.host ?? 'localhost');
  }

  return typeof segundo === 'string' ? segundo : 'localhost';
}

Socket.prototype.connect = function connect(...argumentos) {
  const host = destino(argumentos);

  if (!LOCAIS.has(host)) {
    console.error(`REDE BLOQUEADA NO TESTE: ${host}`);

    throw new Error(`Conexão externa bloqueada no teste: ${host}`);
  }

  return conectar.apply(this, argumentos);
};
