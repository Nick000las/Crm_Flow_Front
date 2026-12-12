/**
 * @file Sessão de suporte (M4) numa aba própria: pega o token pela sessão do painel, renova antes
 * dos 15 min e entrega o mesmo `AuthContext` do tenant, para o app inteiro rodar sem mudanças.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { LifeBuoy, LogIn } from 'lucide-react';

import { ApiErrorAlert } from '@/components/api-error-alert';
import { AppSplashLoader } from '@/components/app-splash-loader';
import { MatizLogo } from '@/components/matiz-brand';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { getResponseUser } from '@/hooks/create-auth-session';
import { useAdminAuth } from '@/hooks/use-admin-auth';
import { AuthContext } from '@/hooks/useAuth';
import { atrasoDaRenovacao, sairDaAbaDeSuporte } from '@/lib/aba-de-suporte';
import { CODIGOS_IMPERSONACAO, ehSessaoEncerrada, mensagemDeBloqueio } from '@/lib/impersonacao';
import api, { ApiError, toApiError } from '@/services/api';

/** Disparado em todo 403 de bloqueio do suporte; o aviso global escuta. */
export const EVENTO_BLOQUEIO_DO_SUPORTE = 'flow-crm:suporte-bloqueio';

function caminhoDoPedido(impersonacaoId, acao) {
  return `/admin/impersonacoes/${encodeURIComponent(impersonacaoId)}/${acao}`;
}

function TelaDaAba({ icone: Icone, titulo, descricao, children }) {
  return (
    <main className="grid min-h-dvh place-items-center bg-background p-4 text-foreground">
      <Card className="w-full max-w-md">
        <CardHeader className="gap-3">
          <MatizLogo className="h-7" layout="horizontal" />
          <CardTitle className="flex items-center gap-2">
            <Icone aria-hidden="true" className="size-5 text-warning" />
            {titulo}
          </CardTitle>
          <CardDescription>{descricao}</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3">{children}</CardContent>
      </Card>
    </main>
  );
}

/**
 * @param {{ impersonacaoId: string, children: import('react').ReactNode }} props
 */
export function SessaoDeSuporteProvider({ impersonacaoId, children }) {
  const admin = useAdminAuth();
  const adminApiRef = useRef(admin.authApi);
  const [fase, setFase] = useState('iniciando');
  const [erro, setErro] = useState(null);
  const [user, setUser] = useState(null);
  const [accessToken, setAccessToken] = useState(null);
  const [tenantNome, setTenantNome] = useState(null);
  const tokenRef = useRef(null);
  const renovacaoRef = useRef(null);
  const timerRef = useRef(0);
  const iniciadaRef = useRef(false);
  // O timer de renovação chama a versão atual de `pedirToken` (que se agenda de novo).
  const pedirTokenRef = useRef(null);

  useEffect(() => {
    adminApiRef.current = admin.authApi;
  }, [admin.authApi]);

  const encerrarLocal = useCallback(() => {
    window.clearTimeout(timerRef.current);
    tokenRef.current = null;
    setAccessToken(null);
    setFase('encerrada');
  }, []);

  /** Um `POST /sessao` por vez; agenda a próxima renovação pelo `exp` do token. */
  const pedirToken = useCallback(() => {
    if (!renovacaoRef.current) {
      renovacaoRef.current = (async () => {
        try {
          const resposta = await adminApiRef.current.post(
            caminhoDoPedido(impersonacaoId, 'sessao'),
          );
          const token = resposta?.accessToken;

          if (typeof token !== 'string' || !token) {
            throw new ApiError('Resposta de sessão de suporte sem token.', { status: 401 });
          }

          tokenRef.current = token;
          setAccessToken(token);
          window.clearTimeout(timerRef.current);

          timerRef.current = window.setTimeout(() => {
            pedirTokenRef.current?.().catch(() => {});
          }, atrasoDaRenovacao(token));

          return token;
        } catch (error) {
          const apiError = toApiError(error);

          // Pedido que já não está aprovado (expirou, foi revogado ou encerrado): a sessão acabou.
          if (
            apiError.code === CODIGOS_IMPERSONACAO.NAO_APROVADA ||
            ehSessaoEncerrada(apiError) ||
            apiError.code === 'RESOURCE_CONFLICT'
          ) {
            encerrarLocal();
          }

          throw apiError;
        } finally {
          renovacaoRef.current = null;
        }
      })();
    }

    return renovacaoRef.current;
  }, [encerrarLocal, impersonacaoId]);

  useEffect(() => {
    pedirTokenRef.current = pedirToken;
  }, [pedirToken]);

  const authApi = useMemo(() => {
    function avisarBloqueio(error) {
      if (mensagemDeBloqueio(error)) {
        window.dispatchEvent(
          new CustomEvent(EVENTO_BLOQUEIO_DO_SUPORTE, { detail: { code: error.code } }),
        );
      }
    }

    async function comToken(invoke) {
      const token = tokenRef.current;

      if (!token) {
        throw new ApiError('A sessão de suporte terminou.', {
          status: 401,
          code: CODIGOS_IMPERSONACAO.ENCERRADA,
        });
      }

      try {
        return await invoke(token);
      } catch (error) {
        if (ehSessaoEncerrada(error)) {
          encerrarLocal();

          throw error;
        }

        avisarBloqueio(error);

        // Sem refresh: um 401 comum renova pelo painel e tenta uma vez.
        if (!(error instanceof ApiError) || error.status !== 401) {
          throw error;
        }

        const novo = await pedirToken();

        try {
          return await invoke(novo);
        } catch (retryError) {
          if (ehSessaoEncerrada(retryError)) {
            encerrarLocal();
          }

          avisarBloqueio(retryError);

          throw retryError;
        }
      }
    }

    return {
      refreshAccessToken: () => pedirToken().catch(() => null),
      get: (path, options = {}) => comToken((t) => api.get(path, { ...options, accessToken: t })),
      post: (path, json, options = {}) =>
        comToken((t) => api.post(path, json, { ...options, accessToken: t })),
      put: (path, json, options = {}) =>
        comToken((t) => api.put(path, json, { ...options, accessToken: t })),
      patch: (path, json, options = {}) =>
        comToken((t) => api.patch(path, json, { ...options, accessToken: t })),
      delete: (path, options = {}) =>
        comToken((t) => api.delete(path, { ...options, accessToken: t })),
      upload: (path, formData, options = {}) =>
        comToken((t) => api.upload(path, formData, { ...options, accessToken: t })),
      download: (path, json, options = {}) =>
        comToken((t) => api.download(path, json, { ...options, accessToken: t })),
    };
  }, [encerrarLocal, pedirToken]);

  const recarregarUsuario = useCallback(async () => {
    try {
      const resposta = await authApi.get('/auth/me', { cache: 'no-store' });
      const proximo = getResponseUser(resposta);

      if (proximo && typeof proximo === 'object') {
        setUser((anterior) =>
          JSON.stringify(anterior) === JSON.stringify(proximo) ? anterior : proximo,
        );
      }

      return proximo ?? null;
    } catch {
      return null;
    }
  }, [authApi]);

  // Abre a sessão quando o painel termina de restaurar (uma vez; o StrictMode monta duas).
  useEffect(() => {
    if (admin.loading || iniciadaRef.current) {
      return;
    }

    // Sem sessão do painel, a fase vira `sem-painel` na renderização (sem setState aqui).
    if (!admin.isAuthenticated) {
      return;
    }

    iniciadaRef.current = true;

    (async () => {
      try {
        await pedirToken();

        const resposta = await authApi.get('/auth/me', { cache: 'no-store' });
        const usuario = getResponseUser(resposta);

        if (!usuario?.impersonacao) {
          throw new ApiError('O token recebido não é de uma sessão de suporte.', { status: 403 });
        }

        setUser(usuario);
        setFase('ativa');

        try {
          const tenant = await adminApiRef.current.get(
            `/admin/tenants/${encodeURIComponent(usuario.tenantId)}`,
          );

          setTenantNome(tenant?.nome ?? null);
        } catch {
          // O nome só enfeita a faixa: sem ele, a faixa fala "a conta do cliente".
        }
      } catch (error) {
        const apiError = toApiError(error);

        if (!ehSessaoEncerrada(apiError) && apiError.code !== CODIGOS_IMPERSONACAO.NAO_APROVADA) {
          setErro(apiError);
          setFase('erro');
        }
      }
    })();
  }, [admin.isAuthenticated, admin.loading, authApi, pedirToken]);

  useEffect(() => () => window.clearTimeout(timerRef.current), []);

  const voltarAoPainel = useCallback(() => {
    const destino = user?.tenantId
      ? `/admin/tenants/${encodeURIComponent(user.tenantId)}?aba=suporte`
      : '/admin';

    sairDaAbaDeSuporte(destino);
  }, [user]);

  /** "Sair" em qualquer lugar do app encerra a sessão de suporte (com o token do painel). */
  const logout = useCallback(async () => {
    try {
      await adminApiRef.current.post(caminhoDoPedido(impersonacaoId, 'encerrar'));
    } catch {
      // Já encerrada ou expirada: descartar o token basta.
    }

    tokenRef.current = null;
    voltarAoPainel();
  }, [impersonacaoId, voltarAoPainel]);

  // Sem sessão do painel não há como pedir o token: a aba pede o login do painel.
  const faseAtual =
    fase === 'iniciando' && !admin.loading && !admin.isAuthenticated ? 'sem-painel' : fase;

  const value = useMemo(
    () => ({
      user,
      accessToken,
      authApi,
      login: async () => {
        throw new ApiError('Login indisponível numa sessão de suporte.', { status: 403 });
      },
      logout,
      loading: faseAtual === 'iniciando',
      sessionError: null,
      retrySession: () => window.location.reload(),
      recarregarUsuario,
      mfaEnabled: false,
      syncMfaEnabled: () => {},
      isAuthenticated: faseAtual === 'ativa' && Boolean(user),
      suporte: { impersonacaoId, tenantNome, encerrar: logout },
    }),
    [accessToken, authApi, faseAtual, impersonacaoId, logout, recarregarUsuario, tenantNome, user],
  );

  if (faseAtual === 'iniciando') {
    return <AppSplashLoader label="Abrindo a conta do cliente…" />;
  }

  if (faseAtual === 'sem-painel') {
    return (
      <TelaDaAba
        descricao="A sessão de suporte usa o seu acesso ao painel master. Entre no painel e abra a conta de novo pela aba Suporte do tenant."
        icone={LogIn}
        titulo="Entre no painel para abrir a conta"
      >
        <Button onClick={() => sairDaAbaDeSuporte('/admin/login')} type="button">
          Ir para o login do painel
        </Button>
      </TelaDaAba>
    );
  }

  if (faseAtual === 'encerrada') {
    return (
      <TelaDaAba
        descricao="O acesso expirou, foi revogado pelo responsável da conta ou foi encerrado. Para continuar, peça um novo acesso pelo painel."
        icone={LifeBuoy}
        titulo="A sessão de suporte terminou"
      >
        <Button onClick={voltarAoPainel} type="button">
          Voltar ao painel
        </Button>
      </TelaDaAba>
    );
  }

  if (faseAtual === 'erro') {
    return (
      <TelaDaAba
        descricao="Não foi possível abrir a conta do cliente."
        icone={LifeBuoy}
        titulo="Sessão de suporte indisponível"
      >
        <ApiErrorAlert error={erro} id="sessao-suporte-erro" />
        <Button onClick={voltarAoPainel} type="button" variant="outline">
          Voltar ao painel
        </Button>
      </TelaDaAba>
    );
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
