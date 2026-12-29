import { useRef } from 'react';
import { StepHeader } from '../components/common.tsx';
import { LoadButton } from '../components/planFiles.tsx';
import { accountsToCsv, download, downloadPlans } from '../importExport.ts';
import { useApp } from '../useApp.tsx';
import { PlanDocument } from './planDocument.tsx';

export const SummaryView = () => {
  const app = useApp();
  const { store, toasts } = app;
  const { plan } = store;
  const withChat = useRef<HTMLInputElement>(null);

  const copyText = async () => {
    const report = document.getElementById('report');
    // Di un grafico resterebbero solo numeri sparsi: si nasconde il tempo di leggere il testo.
    report?.classList.add('text-only');
    // biome-ignore lint/performance/useDomNodeTextContent: innerText conserva gli a capo del documento
    const text = report?.innerText ?? '';
    report?.classList.remove('text-only');
    try {
      await navigator.clipboard.writeText(text);
      toasts.show('Testo copiato.');
    } catch {
      toasts.show('Il browser non permette la copia: seleziona il testo a mano.');
    }
  };
  /** Il file contiene anche la conversazione, salvo richiesta diversa. */
  const downloadCopy = () => downloadPlans(app, plan.idea.name, [plan], withChat.current?.checked);

  return (
    <>
      <StepHeader title="Il piano in una pagina">
        Si aggiorna da solo con quello che scrivi nei passi precedenti.
      </StepHeader>
      <div className="chips" style={{ marginBottom: 28 }}>
        <button type="button" className="btn pri" onClick={() => print()}>
          Stampa o salva in PDF
        </button>
        <button
          type="button"
          className="btn"
          onClick={() => download(plan.idea.name, 'csv', 'text/csv', accountsToCsv(store.results))}
        >
          Scarica i conti mensili
        </button>
        <button type="button" className="btn" onClick={downloadCopy}>
          Scarica una copia del piano
        </button>
        <button type="button" className="btn" onClick={copyText}>
          Copia il testo
        </button>
        <LoadButton label="Carica una copia" />
        <label className="check" htmlFor="with-chat">
          <input type="checkbox" id="with-chat" ref={withChat} defaultChecked />
          Nella copia includi la conversazione con il consulente
        </label>
        <p className="note">La copia non è cifrata: chi ha il file può leggere il piano.</p>
      </div>
      <div className="document">
        <PlanDocument />
      </div>
    </>
  );
};
