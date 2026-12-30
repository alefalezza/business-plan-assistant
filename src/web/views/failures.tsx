/* Ciò che si vede quando una parte dell'interfaccia non riesce a mostrarsi. */
import { Link } from 'react-router';
import { downloadAllPlans, savedPlans } from '../importExport.ts';
import { DASHBOARD_PATH } from '../routes.tsx';
import { useApp } from '../useApp.tsx';

const ReloadButton = () => (
  <button type="button" className="btn pri" onClick={() => location.reload()}>
    Ricarica la pagina
  </button>
);

export const StepFailure = () => (
  <div className="box" id="step-failure" role="alert">
    <h2>Questo passo non riesce a mostrarsi</h2>
    <p className="lead">
      C’è un errore nell’app, non nei tuoi dati: ciò che hai scritto è ancora nel progetto. Puoi continuare
      negli altri passi, tornare alla dashboard o ricaricare la pagina.
    </p>
    <ReloadButton />
  </div>
);

/** Il codice del progetto non si è scaricato, per esempio perché manca la rete: la dashboard funziona. */
export const ProjectLoadFailure = () => (
  <main className="wrap" id="project-failure" style={{ paddingBlock: 40 }}>
    <div role="alert">
      <h1>Il progetto non si apre</h1>
      <p className="lead">
        Una parte dell’app non si è scaricata. I tuoi dati sono al sicuro in questo browser: controlla la
        connessione e ricarica la pagina.
      </p>
    </div>
    <div className="chips">
      <ReloadButton />
      <Link className="btn" to={DASHBOARD_PATH}>
        Torna alla dashboard
      </Link>
    </div>
  </main>
);

export const AdvisorFailure = ({ retry }: { retry: () => void }) => {
  const { conversation } = useApp();
  if (!conversation.isOpen) return null;
  return (
    <section id="advisor" aria-label="Consulente IA">
      <div className="panel-head">
        <h2>Consulente IA</h2>
        <button type="button" className="btn" id="close-advisor" onClick={() => conversation.show(false)}>
          Chiudi
        </button>
      </div>
      <div id="conversation" role="alert">
        <p>Il consulente non riesce a mostrarsi. Il progetto resta modificabile.</p>
        <button type="button" className="btn pri" onClick={retry}>
          Riprova
        </button>
      </div>
    </section>
  );
};

/** Usa solo ciò che serve a mettere in salvo i progetti, perché il resto può essere la causa dell'errore. */
export const AppFailure = () => {
  const app = useApp();
  return (
    <main className="wrap" id="app-failure" style={{ paddingBlock: 40 }}>
      <div role="alert">
        <h1>L’app non riesce a mostrarsi</h1>
        <p className="lead">
          C’è un errore nell’app, non nei tuoi progetti. Prova a ricaricare la pagina; per sicurezza scarica
          prima una copia.
        </p>
      </div>
      <div className="chips">
        <ReloadButton />
        {savedPlans(app).length > 0 && (
          <button type="button" className="btn" onClick={() => downloadAllPlans(app)}>
            Scarica tutti i progetti
          </button>
        )}
        {app.update && (
          <button type="button" className="btn" onClick={app.update}>
            Installa la nuova versione
          </button>
        )}
      </div>
    </main>
  );
};
