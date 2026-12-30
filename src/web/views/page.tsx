/* La pagina: l'indirizzo decide se mostrare la dashboard o un passo di un progetto. */
import { lazy, Suspense, useEffect, useLayoutEffect } from 'react';
import { HashRouter, Navigate, Route, Routes, useParams } from 'react-router';
import { isStep } from '../../shared/steps.ts';
import { ImportDialog } from '../components/planFiles.tsx';
import { SiteFooter } from '../components/welcome.tsx';
import { DASHBOARD_PATH, STEP_ROUTE, stepPath } from '../routes.tsx';
import { findPlan } from '../state/example.ts';
import { useApp } from '../useApp.tsx';
import { Dashboard } from './dashboard.tsx';
import { ProjectLoadFailure } from './failures.tsx';

// Tutto il progetto è un blocco solo, scaricato dopo la dashboard: tra un passo e l'altro non si aspetta mai.
const loadProject = () => import('./project.tsx');
const Project = lazy(() =>
  loadProject().then(
    (module) => ({ default: module.Project }),
    () => ({ default: ProjectLoadFailure }), // resta usabile la dashboard
  ),
);

const Toast = () => {
  const { toasts } = useApp();
  const { current } = toasts;
  const undo = () => {
    current?.undo?.();
    toasts.close();
  };
  return (
    <div id="toast" role="status" hidden={!current}>
      <span>{current?.text}</span>
      {current?.undo && (
        <button type="button" onClick={undo}>
          Annulla
        </button>
      )}
    </div>
  );
};

/** Resta visibile finché la persona non sceglie: aggiornare ricarica la pagina. */
const UpdateNotice = () => {
  const { update } = useApp();
  if (!update) return null;
  return (
    <div id="update" role="status">
      <span>È pronta una nuova versione dell’app.</span>
      <button type="button" className="btn" onClick={update}>
        Aggiorna ora
      </button>
    </div>
  );
};

const MissingProject = () => {
  const { toasts } = useApp();
  useEffect(() => {
    // Se è appena stato eliminato, il messaggio con Annulla lo spiega già.
    if (!toasts.current?.undo) toasts.show('Questo progetto non è in questo browser.');
  }, [toasts]);
  return <Navigate to={DASHBOARD_PATH} replace />;
};

/** Porta nello stato il progetto e il passo indicati dall'indirizzo. */
const ProjectRoute = () => {
  const { planId = '', step = '' } = useParams();
  const { store } = useApp();
  const plan = findPlan(store.plans, planId);
  // Senza dipendenze: il piano si confronta a ogni disegno, perché può essere stato sostituito o eliminato.
  useLayoutEffect(() => {
    if (!plan || !isStep(step)) return;
    if (store.plan !== plan || !store.hasOpenPlan) store.open(plan);
    if (store.step !== step) store.goTo(step);
  });
  if (!plan) return <MissingProject />;
  if (!isStep(step)) return <Navigate to={stepPath(plan.id, 'idea')} replace />;
  return (
    store.plan === plan && (
      <Suspense fallback={<p className="wrap lead">Apro il progetto…</p>}>
        <Project key={plan.id} />
      </Suspense>
    )
  );
};

export const Page = () => {
  // In anticipo, mentre si guarda la dashboard. Un errore si vede solo aprendo un progetto.
  useEffect(() => {
    loadProject().catch(() => undefined);
  }, []);
  return (
    // I piani cambiano sul posto: un aggiornamento rimandato a più tardi mostrerebbe dati a metà.
    <HashRouter useTransitions={false}>
      <UpdateNotice />
      <Routes>
        <Route path={DASHBOARD_PATH} element={<Dashboard />} />
        <Route path={STEP_ROUTE} element={<ProjectRoute />} />
        <Route path="*" element={<Navigate to={DASHBOARD_PATH} replace />} />
      </Routes>
      <SiteFooter />
      <ImportDialog />
      <Toast />
    </HashRouter>
  );
};
