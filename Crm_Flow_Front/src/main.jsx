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
import { NavegacaoImediata } from './components/navegacao-imediata.jsx';
import { ScreenErrorBoundary } from './components/screen-error-boundary.jsx';
import { Tela } from './components/tela.jsx';
import { ThemeProvider } from './components/theme-provider.jsx';
import { AdminAuthProvider } from './hooks/use-admin-auth.js';
import { AuthProvider } from './hooks/useAuth.js';
import { criarCarregador } from './lib/carregador.js';
import { iniciarMonitoramento } from './lib/monitoramento.js';
import { ehPaginaPublica, prepararCabecalhoPublico } from './lib/pagina-publica.js';
import { queryClient } from './lib/query-client.js';
import { precarregarEndereco } from './lib/telas.jsx';
import { pwaStore } from './pwa/pwa-store.js';

// Os dois providers ficam na raiz, lado a lado. A sessão master não pode ser
// montada só dentro da subárvore `/admin`: sair para qualquer outra rota
// desmontaria o provider e perderia a sessão ao voltar. Aninhados aqui, são
// dois estados independentes que apenas coexistem — nenhum token atravessa.
//
// A página pública do formulário (`/f/:token`) é outra árvore: sem sessão,
// sem `/auth/me` e sem redirecionar para o login.
const publica = ehPaginaPublica(window.location.pathname);

if (publica) {
  prepararCabecalhoPublico();
} else {
  // Enquanto a sessão é conferida, a tela do endereço já vem vindo.
  precarregarEndereco(window.location);
}

// Quem abre um formulário não baixa o app; quem usa o app não baixa as páginas públicas.
const PAGINA_PUBLICA = {
  chave: 'publica',
  carregador: criarCarregador(() => import('./formulario-publico-app.jsx')),
};

iniciarMonitoramento();
pwaStore.start();

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <MotionConfig reducedMotion="user">
      <ThemeProvider>
        <QueryClientProvider client={queryClient}>
          <BrowserRouter useTransitions={false}>
            <NavegacaoImediata>
              {publica ? (
                <ScreenErrorBoundary>
                  <Tela de={PAGINA_PUBLICA} />
                </ScreenErrorBoundary>
              ) : (
                <AuthProvider>
                  <AdminAuthProvider>
                    <App />
                  </AdminAuthProvider>
                </AuthProvider>
              )}
            </NavegacaoImediata>
          </BrowserRouter>
        </QueryClientProvider>
      </ThemeProvider>
    </MotionConfig>
  </StrictMode>,
);
