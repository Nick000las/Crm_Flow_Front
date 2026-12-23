# Exemplo canônico: Camada `.api.js` pura + hook TanStack Query

Arquivos `*.api.js` nunca importam React, componentes, páginas ou hooks (regra garantida por
ESLint). Recebem `authApi` como primeiro argumento.

```js
/**
 * @file Transporte HTTP para o recurso de exemplo do CRM.
 */

/** @param {import('@/hooks/create-auth-session').AuthApi} authApi */
export function listarExemplos(authApi, params) {
  return authApi.get('/crm/exemplos', { params });
}

/** @param {import('@/hooks/create-auth-session').AuthApi} authApi */
export function criarExemplo(authApi, payload) {
  return authApi.post('/crm/exemplos', payload);
}
```

Hook correspondente em `src/modules/crm/hooks/`:

```js
/**
 * @file Hook React Query para listagem e criação do recurso de exemplo.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuth } from '@/hooks/useAuth';

import { criarExemplo, listarExemplos } from '../api/exemplo.api';
import { crmKeys } from '../query-keys';

export function useExemplos() {
  const { authApi } = useAuth();

  return useQuery({
    queryKey: crmKeys.exemplos(),
    queryFn: () => listarExemplos(authApi),
  });
}

export function useCriarExemplo() {
  const { authApi } = useAuth();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload) => criarExemplo(authApi, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: crmKeys.exemplos() });
    },
  });
}
```
