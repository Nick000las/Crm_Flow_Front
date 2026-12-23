/**
 * @file Hook que relê `/me` ao abrir telas de configuração ou acesso indisponível para sincronizar flags do backend.
 */
import { useEffect, useRef } from 'react';

import { useAuth } from '@/hooks/useAuth';

const NENHUMA = Symbol('nenhuma');

/**
 * Relê `/me` ao abrir a tela (e quando `chave` muda, como a seção das
 * Configurações do CRM): o back guarda as flags em cache por 30 s, e as telas
 * de configuração e o estado de acesso indisponível precisam do estado de
 * agora. Flag que saiu tira a entrada do menu, e o `RequireRole` da rota
 * manda para fora.
 *
 * @param {unknown} [chave]
 */
export function useRecarregarSessaoAoAbrir(chave = null) {
  const { recarregarUsuario } = useAuth();
  // Ref e não só dependência: o StrictMode roda o efeito duas vezes em dev,
  // e a troca de usuário que a própria leitura causa não deve repetir a leitura.
  const ultimaRef = useRef(NENHUMA);

  useEffect(() => {
    if (Object.is(ultimaRef.current, chave)) {
      return;
    }

    ultimaRef.current = chave;
    recarregarUsuario?.();
  }, [chave, recarregarUsuario]);
}
