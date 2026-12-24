/**
 * @file Implementa a integração de main, na área de aplicação, mantendo seus recursos e
 * contratos compartilhados.
 */
import './index.css';

import { StrictMode } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { MotionConfig } from 'motion/react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';

import App from './app.jsx';
import { ThemeProvider } from './components/theme-provider.jsx';
import { AdminAuthProvider } from './hooks/use-admin-auth.js';
import { AuthProvider } from './hooks/useAuth.js';
import { prepararAbaDeSuporte } from './lib/aba-de-suporte.js';
import { ehPaginaPublica, prepararCabecalhoPublico } from './lib/pagina-publica.js';
import { queryClient } from './lib/query-client.js';
import { SessaoDeSuporteProvider } from './modules/suporte/sessao/sessao-de-suporte-provider.jsx';
import PaginaPublicaApp from './pagina-publica-app.jsx';
import { pwaStore } from './pwa/pwa-store.js';

// Os dois providers ficam na raiz, lado a lado. A sessão master não pode ser
// montada só dentro da subárvore `/admin`: sair para qualquer outra rota
// desmontaria o provider e perderia a sessão ao voltar. Aninhados aqui, são
// dois estados independentes que apenas coexistem — nenhum token atravessa.
//
// As páginas públicas (formulário `/f/:token`, status `/status`, descadastro
// dos lembretes `/lembretes/descadastro`, convite `/convite`) são outra árvore: sem sessão, sem
// `/auth/me` e sem redirecionar para o login.
//
// A aba de suporte (M4) é a terceira: a sessão do painel pega o token de
// suporte e o entrega pelo mesmo contexto do tenant. Sem `AuthProvider`, o
// cookie de uma sessão de tenant neste navegador nem é consultado.
const publica = ehPaginaPublica(window.location.pathname);
const abaDeSuporte = publica ? null : prepararAbaDeSuporte();

if (publica) {
  prepararCabecalhoPublico(window.location.pathname);
}

pwaStore.start();

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <MotionConfig reducedMotion="user">
      <ThemeProvider>
        <QueryClientProvider client={queryClient}>
          <BrowserRouter>
            {publica ? (
              <PaginaPublicaApp />
            ) : abaDeSuporte ? (
              <AdminAuthProvider>
                <SessaoDeSuporteProvider impersonacaoId={abaDeSuporte}>
                  <App />
                </SessaoDeSuporteProvider>
              </AdminAuthProvider>
            ) : (
              <AuthProvider>
                <AdminAuthProvider>
                  <App />
                </AdminAuthProvider>
              </AuthProvider>
            )}
          </BrowserRouter>
        </QueryClientProvider>
      </ThemeProvider>
    </MotionConfig>
  </StrictMode>,
);
