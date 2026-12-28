/* Circoscrive un errore imprevisto alla parte di pagina in cui avviene. Nulla viene segnalato fuori dal browser. */
import { Component, type ReactNode } from 'react';

interface Props {
  /** Ciò che si mostra al posto della parte che non funziona. */
  fallback: (retry: () => void) => ReactNode;
  children: ReactNode;
}

// React permette di intercettare gli errori solo con una classe.
export class ErrorBoundary extends Component<Props, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError = () => ({ failed: true });
  retry = () => this.setState({ failed: false });
  override render() {
    return this.state.failed ? this.props.fallback(this.retry) : this.props.children;
  }
}
