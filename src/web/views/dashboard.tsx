/* Pagina iniziale: i progetti salvati, l'esempio e la creazione di un progetto. */
import { type FormEvent, type ReactNode, type ToggleEvent, useLayoutEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { useNavigate } from 'react-router';
import { EXAMPLE_ID, examplePlan } from '../../shared/content/example.ts';
import { formatDay } from '../../shared/formatting.ts';
import { BUSINESS_TYPES, type BusinessType, newPlan, type Plan } from '../../shared/schema/plan.ts';
import { Button } from '../components/button.tsx';
import { NOT_KEPT, SAVE_FAILED } from '../components/common.tsx';
import { Icon } from '../components/icons.tsx';
import { Logo } from '../components/logo.tsx';
import { LoadButton } from '../components/planFiles.tsx';
import { useIntro } from '../components/welcome.tsx';
import { downloadAllPlans, downloadProject, savedPlans } from '../importExport.ts';
import { stepPath } from '../routes.tsx';
import { hideExample, isExampleHidden } from '../state/example.ts';
import { useApp } from '../useApp.tsx';

const projectName = (plan: Plan) => plan.idea.name || 'Progetto senza nome';

/** Il menu è sopra la pagina, fuori dalla card: va messo sotto il suo pulsante. */
const placeMenu = (e: ToggleEvent<HTMLElement>) => {
  if (e.newState !== 'open') return;
  const menu = e.currentTarget;
  const button = document.querySelector(`[popovertarget="${menu.id}"]`);
  if (!button) return;
  const { right, bottom } = button.getBoundingClientRect();
  menu.style.left = `${Math.max(8, right + scrollX - menu.offsetWidth)}px`;
  menu.style.top = `${bottom + scrollY + 4}px`;
};

interface CardProps {
  plan: Plan;
  onDelete: () => void;
}

const ProjectMenu = ({ plan, onDelete }: CardProps) => {
  const app = useApp();
  const menu = useRef<HTMLDivElement>(null);
  const id = `menu-${plan.id}`;
  const choose = (action: () => void) => () => {
    menu.current?.hidePopover();
    action();
  };
  return (
    <>
      <button
        type="button"
        className="menu-button"
        popoverTarget={id}
        aria-label={`Altre azioni per ${projectName(plan)}`}
      >
        <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true">
          <path d="M3 5h14M3 10h14M3 15h14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      </button>
      <div className="menu" id={id} ref={menu} popover="auto" onToggle={placeMenu}>
        <button type="button" onClick={choose(() => downloadProject(app, plan))}>
          <Icon name="download" />
          Scarica il progetto
        </button>
        <button type="button" className="danger" onClick={choose(onDelete)}>
          <Icon name="trash" />
          Elimina
        </button>
      </div>
    </>
  );
};

const ProjectCard = ({ plan, onDelete }: CardProps) => {
  const { protection } = useApp();
  const navigate = useNavigate();
  const copiedAt = protection.copiedAt(plan.id);
  return (
    <li className="project">
      <div className="project-top">
        <h2>{projectName(plan)}</h2>
        <ProjectMenu plan={plan} onDelete={onDelete} />
      </div>
      <p className="project-summary">{plan.idea.summary}</p>
      <p className="project-info">
        {plan.isExample ? 'Esempio con dati inventati' : BUSINESS_TYPES[plan.businessType]}
        {plan.updatedAt > 0 && (
          <>
            <br />
            Modificato il {formatDay(plan.updatedAt)}
            <br />
            {copiedAt ? `Copia scaricata il ${formatDay(copiedAt)}` : 'Copia mai scaricata'}
          </>
        )}
      </p>
      <Button
        icon="enter"
        className="pri"
        aria-label={`Accedi a ${projectName(plan)}`}
        onClick={() => navigate(stepPath(plan.id, 'idea'))}
      >
        Accedi
      </Button>
    </li>
  );
};

const NewProject = () => {
  const { store } = useApp();
  const navigate = useNavigate();
  const dialog = useRef<HTMLDialogElement>(null);
  const create = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const plan = newPlan();
    plan.idea.name = String(data.get('name')).trim();
    plan.businessType = data.get('type') as BusinessType;
    dialog.current?.close();
    store.add(plan);
    navigate(stepPath(plan.id, 'idea'));
  };
  return (
    <>
      <button type="button" className="new-project" id="new" onClick={() => dialog.current?.showModal()}>
        <span aria-hidden="true">+</span>Nuovo progetto
      </button>
      <dialog id="new-plan" ref={dialog} aria-labelledby="new-plan-title">
        <h2 id="new-plan-title">Nuovo progetto</h2>
        <form onSubmit={create}>
          <label htmlFor="nn">
            Nome del progetto
            <input id="nn" name="name" required maxLength={80} autoComplete="off" />
          </label>
          <label htmlFor="nt">
            Tipo di attività
            <select id="nt" name="type">
              {Object.entries(BUSINESS_TYPES).map(([key, name]) => (
                <option key={key} value={key}>
                  {name}
                </option>
              ))}
            </select>
          </label>
          <p className="lead" style={{ margin: 0 }}>
            Il tipo cambia i suggerimenti pronti di asset, opportunità e rischi. Puoi modificarlo quando vuoi.
          </p>
          <div className="foot" style={{ margin: 0 }}>
            <button type="button" className="btn" onClick={() => dialog.current?.close()}>
              Annulla
            </button>
            <button type="submit" className="btn pri">
              Crea il progetto
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
};

const StatusText = () => {
  const { store, protection } = useApp();
  if (!protection.available) return NOT_KEPT;
  if (store.saveStatus === 'error') return SAVE_FAILED;
  return 'I progetti sono salvati solo in questo browser.';
};

/** Copie su file: sono l'unica difesa se i dati del browser vengono cancellati. */
const Copies = () => {
  const app = useApp();
  const hasSaved = savedPlans(app).length > 0;
  return (
    <div className="chips copies">
      {hasSaved && (
        <Button icon="download" onClick={() => downloadAllPlans(app)}>
          Scarica tutti i progetti
        </Button>
      )}
      <LoadButton label="Carica da un file" />
      {hasSaved && (
        <p className="note">
          {app.protection.atRisk && (
            <b id="at-risk">
              Il browser può cancellare i progetti se manca spazio o non usi l’app da tempo: scarica una
              copia.
            </b>
          )}{' '}
          Il file non è cifrato e contiene anche le conversazioni con il consulente.
        </p>
      )}
    </div>
  );
};

/** Si richiude scorrendo, ma resta nella pagina: chi usa un lettore di schermo trova sempre il titolo. */
const Fold = ({ folded, children }: { folded: boolean; children: ReactNode }) => (
  <div className={folded ? 'fold folded' : 'fold'}>
    <div>{children}</div>
  </div>
);

export const Dashboard = () => {
  const app = useApp();
  const { store, toasts, protection, redraw } = app;
  const intro = useIntro();
  const [toDelete, setToDelete] = useState<Plan | null>(null);
  const deleteDialog = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    scrollTo(0, 0); // tra graffe: in Chrome ritorna una promessa, che React prenderebbe per la pulizia
  }, []);

  // L'esempio sta in fondo finché non viene eliminato; una volta modificato è un progetto come gli altri.
  const saved = savedPlans(app);
  const example = store.plans.find((p) => p.id === EXAMPLE_ID) ?? examplePlan();
  const exampleSaved = saved.includes(example);
  const cards = exampleSaved || isExampleHidden() ? saved : [...saved, example];

  const askDelete = (plan: Plan) => {
    // Il nome del progetto deve essere nella finestra prima che si apra.
    flushSync(() => setToDelete(plan));
    deleteDialog.current?.showModal();
  };
  const remove = () => {
    deleteDialog.current?.close();
    if (!toDelete) return;
    const plan = toDelete;
    const isExample = plan.id === EXAMPLE_ID;
    if (isExample) hideExample(true);
    const restore = store.remove(plan);
    toasts.show(`“${projectName(plan)}” eliminato.`, () => {
      if (isExample) hideExample(false);
      restore();
    });
    document.getElementById('new')?.focus(); // il pulsante da cui si era partiti non c'è più
  };
  const restoreExample = () => {
    hideExample(false);
    redraw();
  };

  return (
    <>
      <header className="band home">
        <div className="wrap">
          <div className="top">
            <Logo />
          </div>
          <Fold folded={intro.isOpen}>
            <h1>I tuoi progetti</h1>
          </Fold>
          {/* Un avviso sui dati a rischio resta in vista anche con il benvenuto aperto. */}
          <Fold folded={intro.isOpen && protection.available && store.saveStatus !== 'error'}>
            <p className="note" id="status" role="status">
              <StatusText />
            </p>
          </Fold>
        </div>
      </header>
      <main id="main" className="wrap dashboard">
        <div className="intro-toggle">{intro.button}</div>
        {intro.panel}
        <ul className="projects">
          <li>
            <NewProject />
          </li>
          {cards.map((plan) => (
            <ProjectCard key={plan.id} plan={plan} onDelete={() => askDelete(plan)} />
          ))}
        </ul>
        <Copies />
        {isExampleHidden() && !exampleSaved && (
          <Button icon="restore" className="restore-example" onClick={restoreExample}>
            Rimetti l’esempio
          </Button>
        )}
      </main>
      <dialog id="delete-plan" ref={deleteDialog} aria-labelledby="delete-plan-title">
        <h2 id="delete-plan-title">Eliminare “{toDelete && projectName(toDelete)}”?</h2>
        <p className="lead">
          Elimini tutto il progetto, compresa la conversazione con il consulente IA.
          {toDelete?.id === EXAMPLE_ID && ' Potrai rimettere l’esempio originale dalla dashboard.'}
        </p>
        <div className="foot">
          <button type="button" className="btn" onClick={() => deleteDialog.current?.close()}>
            Annulla
          </button>
          <button type="button" className="btn danger" onClick={remove}>
            Elimina
          </button>
        </div>
      </dialog>
    </>
  );
};
