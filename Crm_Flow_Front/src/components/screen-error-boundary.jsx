/**
 * @file Captura erros inesperados de renderização de uma tela e mostra uma recuperação no lugar
 * dela, mantendo menu e navegação. Reinicia sozinho ao trocar de rota (`resetKey`).
 */
import { Component } from 'react';
import { RefreshCw, TriangleAlert } from 'lucide-react';

import { EmptyState } from '@/components/empty-state';
import { Button } from '@/components/ui/button';
import { relatarErro } from '@/lib/monitoramento';

export class ScreenErrorBoundary extends Component {
  state = { error: null, resetKey: this.props.resetKey };

  static getDerivedStateFromError(error) {
    return { error };
  }

  static getDerivedStateFromProps(props, state) {
    // Navegar para outra tela limpa o erro: a tela nova merece outra chance.
    if (props.resetKey !== state.resetKey) {
      return { error: null, resetKey: props.resetKey };
    }

    return null;
  }

  componentDidCatch(error, info) {
    relatarErro(error);
    console.error('Erro ao renderizar a tela', error, info?.componentStack);
  }

  render() {
    if (!this.state.error) {
      return this.props.children;
    }

    return (
      <EmptyState
        icon={TriangleAlert}
        title="Esta tela não carregou"
        description="Algo inesperado aconteceu. Tente de novo; se continuar, avise o administrador."
        action={
          <Button type="button" onClick={() => this.setState({ error: null })}>
            <RefreshCw aria-hidden="true" />
            Tentar de novo
          </Button>
        }
        className="my-auto"
      />
    );
  }
}
