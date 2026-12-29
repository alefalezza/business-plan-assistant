/* Un progetto: testata, navigazione, passo aperto, punti da rivedere e consulente. */
import { type ComponentType, useLayoutEffect } from 'react';
import { flushSync } from 'react-dom';
import { Link } from 'react-router';
import { SCENARIOS } from '../../shared/domain/levers.ts';
import { verdict } from '../../shared/domain/verdict.ts';
import { euro } from '../../shared/formatting.ts';
import { STEPS, type Step } from '../../shared/steps.ts';
import { AdvisorPanel } from '../advisor/panel.tsx';
import { Button } from '../components/button.tsx';
import { IssueList, NOT_KEPT, SAVE_FAILED } from '../components/common.tsx';
import { ErrorBoundary } from '../components/errorBoundary.tsx';
import { Icon } from '../components/icons.tsx';
import { Logo } from '../components/logo.tsx';
import { downloadProject } from '../importExport.ts';
import { DASHBOARD_PATH, StepLink, stepPath } from '../routes.tsx';
import { useApp } from '../useApp.tsx';
import { AssetsView } from './assets.tsx';
import { DecisionsView } from './decisions.tsx';
import { EconomicsView } from './economics.tsx';
import { AdvisorFailure, StepFailure } from './failures.tsx';
import { IdeaView } from './idea.tsx';
import { MarketView } from './market.tsx';
import { OpportunitiesView } from './opportunities.tsx';
import { RisksView } from './risks.tsx';
import { ScenariosView } from './scenarios.tsx';
import { SummaryView } from './summary.tsx';
import { ValidationView } from './validation.tsx';

const VIEWS: Record<Step, ComponentType> = {
  idea: IdeaView,
  market: MarketView,
  assets: AssetsView,
  opportunities: OpportunitiesView,
  risks: RisksView,
  economics: EconomicsView,
  scenarios: ScenariosView,
  decisions: DecisionsView,
  validation: ValidationView,
  summary: SummaryView,
};
/** Passi che riassumono tutto il piano: mostrano solo i punti critici, di ogni passo. */
const SUMMARY_STEPS: readonly Step[] = ['validation', 'summary'];

const SaveStatus = () => {
  const { store, protection } = useApp();
  const { plan, saveStatus } = store;
  if (saveStatus === 'conflict')
    return (
      <>
        Questo piano è stato modificato in un’altra scheda. Quale copia vuoi tenere?{' '}
        <button type="button" className="btn" onClick={() => store.resolveConflict('local')}>
          Questa
        </button>{' '}
        <button type="button" className="btn" onClick={() => store.resolveConflict('remote')}>
          L’altra
        </button>
      </>
    );
  const example = plan.isExample ? 'Esempio inventato: numeri, clienti e prove non sono reali. ' : '';
  if (!protection.available) return example + NOT_KEPT;
  if (saveStatus === 'error') return example + SAVE_FAILED;
  if (!plan.updatedAt) return `${example}Crea un progetto dalla dashboard per usare i tuoi dati.`;
  return example + (saveStatus === 'saved' ? 'Salvato in questo browser.' : 'Salvataggio in corso.');
};

const Header = () => {
  const app = useApp();
  const { store, conversation } = app;
  const { plan, results } = store;
  const toggleAdvisor = () => {
    // Il pannello deve essere nella pagina prima di portarvi il fuoco.
    flushSync(() => conversation.show(!conversation.isOpen));
    if (conversation.isOpen) document.getElementById('question')?.focus();
  };
  return (
    <header className="band">
      <div className="wrap">
        <div className="top">
          <Logo />
          <div className="tools">
            <Link className="btn quiet" to={DASHBOARD_PATH} title="Dashboard">
              <Icon name="dashboard" />
              <span>Dashboard</span>
            </Link>
            <Button
              icon="download"
              className="quiet"
              id="download-project"
              title="Scarica il progetto"
              onClick={() => downloadProject(app, plan)}
            >
              <span>Scarica il progetto</span>
            </Button>
            <Button
              icon="advisor"
              className="ai"
              id="open-advisor"
              aria-expanded={conversation.isOpen}
              onClick={toggleAdvisor}
            >
              Consulente IA
            </Button>
          </div>
        </div>
        <div className="head">
          <div>
            <h1 id="name">{plan.idea.name || 'Piano senza nome'}</h1>
            <p id="verdict">{verdict(results)}</p>
          </div>
          <div className="figs" id="figs">
            {results.computable &&
              SCENARIOS.map((s) => (
                <div key={s.key}>
                  {s.name}, cassa dopo 36 mesi<strong>{euro(results[s.key].finalCash)}</strong>
                </div>
              ))}
          </div>
        </div>
        <p className="note" id="status" role="status">
          <SaveStatus />
        </p>
      </div>
    </header>
  );
};

const StepStatus = ({ step }: { step: Step }) => {
  const openCount = useApp().store.openIssues(step).length;
  return openCount ? <i title={`${openCount} da rivedere`}>{openCount}</i> : <i className="ok">fatto</i>;
};

const Navigation = () => {
  const { plan, step } = useApp().store;
  return (
    <nav id="nav" aria-label="Passi del piano">
      {STEPS.map(({ key, name }) => (
        <Link key={key} to={stepPath(plan.id, key)} aria-current={key === step ? 'step' : undefined}>
          {key === step && <Icon name="chevron" className="current" />}
          <Icon name={key} />
          <span>{name}</span>
          {key !== 'summary' && <StepStatus step={key} />}
        </Link>
      ))}
    </nav>
  );
};

const ReviewSidebar = () => {
  const { store } = useApp();
  const { step, outcomes } = store;
  const isSummary = SUMMARY_STEPS.includes(step);
  const issues = isSummary
    ? store.openIssues().filter((e) => e.severity === 'critical')
    : store.openIssues(step);
  return (
    <aside id="aside" aria-label="Punti da rivedere">
      <h3>{isSummary ? 'Punti critici' : 'Da rivedere qui'}</h3>
      <ul>{issues.length ? <IssueList issues={issues} /> : <li>Nessun punto aperto in questo passo.</li>}</ul>
      <p className="note">
        {outcomes.filter((e) => e.passed).length} controlli superati su {outcomes.length} in tutto il piano.
        Sono regole pratiche, non una garanzia.
      </p>
    </aside>
  );
};

const AdjacentSteps = ({ step }: { step: Step }) => {
  const index = STEPS.findIndex((p) => p.key === step);
  const previous = STEPS[index - 1];
  const following = STEPS[index + 1];
  return (
    <div className="foot">
      {previous ? (
        <StepLink className="btn" step={previous.key}>
          Indietro: {previous.name}
        </StepLink>
      ) : (
        <span />
      )}
      {following && (
        <StepLink className="btn pri" step={following.key}>
          Avanti: {following.name}
        </StepLink>
      )}
    </div>
  );
};

export const Project = () => {
  const { store, conversation } = useApp();
  const { step } = store;
  const View = VIEWS[step];
  const { isOpen } = conversation;

  // Con il consulente aperto la pagina si stringe per fargli posto.
  useLayoutEffect(() => {
    document.body.classList.toggle('chat', isOpen);
    return () => document.body.classList.remove('chat');
  }, [isOpen]);
  useLayoutEffect(() => {
    scrollTo(0, 0); // tra graffe: in Chrome ritorna una promessa, che React prenderebbe per la pulizia
  }, []);
  // biome-ignore lint/correctness/useExhaustiveDependencies: a ogni cambio di passo si riparte dal suo inizio
  useLayoutEffect(() => {
    const navigation = document.getElementById('nav');
    const current = navigation?.querySelector<HTMLElement>('[aria-current]');
    if (navigation && current) navigation.scrollLeft = current.offsetLeft - 60;
    const layoutTop = document.querySelector<HTMLElement>('.lay')?.offsetTop ?? 0;
    if (scrollY > layoutTop) scrollTo(0, layoutTop);
  }, [step]);

  return (
    <>
      <Header />
      <div className="wrap lay">
        <Navigation />
        <main id="main">
          <ErrorBoundary key={step} fallback={() => <StepFailure />}>
            <View />
          </ErrorBoundary>
          <AdjacentSteps step={step} />
        </main>
        <ReviewSidebar />
      </div>
      <ErrorBoundary fallback={(retry) => <AdvisorFailure retry={retry} />}>
        <AdvisorPanel />
      </ErrorBoundary>
    </>
  );
};
