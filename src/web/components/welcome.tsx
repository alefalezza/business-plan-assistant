/* Benvenuto del primo accesso, informazioni su privacy e licenza, e piè di pagina da cui rileggerle. */
import { type ReactNode, useLayoutEffect, useRef, useState } from 'react';
import { APP_NAME } from '../../shared/appName.ts';
import { recall, remember } from '../state/browserMemory.ts';
import { Icon, type IconName } from './icons.tsx';
import { Logo } from './logo.tsx';

const KEY = 'bpa-welcome';
const REPOSITORY = 'https://github.com/alefalezza/business-plan-assistant';

const External = ({ href, children }: { href: string; children: ReactNode }) => (
  <a href={href} target="_blank" rel="noopener noreferrer">
    {children}
  </a>
);

const Point = ({ icon, title, children }: { icon: IconName; title: string; children: ReactNode }) => (
  <li>
    <span className="badge">
      <Icon name={icon} />
    </span>
    <div>
      <b>{title}</b>
      {children}
    </div>
  </li>
);

/** Le stesse informazioni nel benvenuto e nell'avviso, scritte una volta sola. */
const About = () => (
  <ul className="about">
    <Point icon="unseen" title="Niente cookie, niente tracciamento">
      <p>
        Questo sito non ti segue in nessun modo. Non registriamo quello che fai, non usiamo cookie,
        statistiche né altri sistemi di tracciamento, ma siamo ugualmente interessati al tuo feedback!
        <br />
        <External href={`${REPOSITORY}/issues/new`}>
          <strong>Lascia un commento</strong> su GitHub
        </External>
        , dicci cosa ne pensi o segnala un problema (serve un account).
      </p>
    </Point>
    <Point icon="lock" title="I tuoi dati restano tuoi">
      <p>
        Restano in questo browser, sul tuo computer: nessun server, nessuno li spia.{' '}
        <strong>Puoi scaricare i tuoi progetti come file</strong>, da aprire altrove, condividere o usare come
        vuoi.
      </p>
      <p className="about-note">
        Unica eccezione: il consulente IA, che però rimane spento finché non lo configuri. Se attivi Claude,
        il tuo piano e le domande contenute nel progetto vanno ad Anthropic, dopo la tua conferma.
      </p>
    </Point>
    <Point icon="install" title="Si installa come un’app">
      <p>
        Questa pagina è anche una{' '}
        <External href="https://it.wikipedia.org/wiki/Progressive_Web_App">PWA</External>: premi l’icona di
        installazione nella barra degli indirizzi o, sullo smartphone, scegli “Installa” o “Aggiungi a
        schermata Home” dal menu del browser. Poi la usi come una{' '}
        <strong>normale applicazione, anche senza rete internet.</strong>
      </p>
    </Point>
    <Point icon="heart" title="Libero e gratuito">
      <p>
        Open source, nato per uso personale, senza nessuna garanzia. Usalo come vuoi, rispettando la{' '}
        <External href={`${REPOSITORY}/blob/master/LICENSE`}>licenza GPL 3</External>.
      </p>
    </Point>
  </ul>
);

/** La persona ha chiesto al sistema di ridurre i movimenti: niente animazioni. */
const prefersCalm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

interface IntroProps {
  takeFocus: boolean;
  closing: boolean;
  onClose: () => void;
  /** L'animazione di chiusura è finita: ora il riquadro si può togliere. */
  onClosed: () => void;
}

/** Cosa fa l'app e come si comincia. */
const Intro = ({ takeFocus, closing, onClose, onClosed }: IntroProps) => {
  const title = useRef<HTMLHeadingElement>(null);
  useLayoutEffect(() => {
    if (takeFocus) title.current?.focus({ preventScroll: true }); // all'inizio dell'animazione è ancora chiuso
  }, [takeFocus]);
  return (
    <section
      className={closing ? 'intro closing' : 'intro'}
      aria-labelledby="intro-title"
      inert={closing}
      onAnimationEnd={closing ? onClosed : undefined}
    >
      {/* Un solo contenitore: è quello che l’animazione di apertura scopre. */}
      <div>
        <h2 id="intro-title" ref={title} tabIndex={-1}>
          Benvenuto in {APP_NAME}
        </h2>
        <p className="intro-lead">
          Ti aiuta a scrivere un business plan e a metterlo alla prova, prima di spenderci tempo e soldi.
        </p>
        <ol>
          <li>
            <b>Crea un progetto</b>
            <p>Oppure apri l’esempio, con dati inventati, per vedere com’è fatto.</p>
          </li>
          <li>
            <b>Compila un passo alla volta</b>
            <p>Idea, clienti, rischi, conti: nell’ordine che preferisci. L’app calcola mentre scrivi.</p>
          </li>
          <li>
            <b>Controlla e valida</b>
            <p>Segui i punti da rivedere e raccogli le prove di ciò che hai ipotizzato.</p>
          </li>
        </ol>
        <span className="badge big">
          <Icon name="gift" />
        </span>
        <h3>
          Zero cookie <Icon name="cookie" />, zero spie, zero euro.
          <br />E i tuoi dati restano tuoi.
        </h3>
        <About />
        <div className="intro-actions">
          <button type="button" className="btn pri" onClick={onClose}>
            Ok, iniziamo
          </button>
        </div>
      </div>
    </section>
  );
};

/**
 * Il benvenuto della dashboard: si apre da sé al primo accesso e resta finché la persona non lo chiude; poi il
 * pulsante lo riapre e lo richiude. Ritorna il pulsante e il riquadro, che stanno in punti diversi della pagina.
 */
export const useIntro = () => {
  const [shown, setShown] = useState<'first' | 'asked' | 'closing' | null>(() =>
    recall(KEY) === 'seen' ? null : 'first',
  );
  const opener = useRef<HTMLButtonElement>(null);
  /** Dove va il fuoco a chiusura finita: prima la pagina si muoverebbe ancora. */
  const next = useRef<HTMLElement | null>(null);
  const isOpen = shown === 'first' || shown === 'asked';

  const finish = () => {
    setShown(null);
    next.current?.focus();
    next.current = null;
  };
  const close = (focusNext: HTMLElement | null = null) => {
    remember(KEY, 'seen');
    next.current = focusNext;
    if (prefersCalm()) finish();
    else setShown('closing');
  };
  /** Chiusura dal riquadro: il pulsante premuto sparisce, e il fuoco va spostato. */
  const dismiss = () =>
    // Al primo accesso il fuoco va al primo passo da fare.
    close(shown === 'asked' ? opener.current : document.getElementById('new'));

  return {
    isOpen,
    button: (
      <button
        type="button"
        className="btn quiet round"
        ref={opener}
        aria-label="Come funziona"
        aria-expanded={isOpen}
        title="Come funziona"
        onClick={() => (isOpen ? close() : setShown('asked'))}
      >
        <Icon name="info" />
      </button>
    ),
    panel: shown && (
      <Intro takeFocus={shown === 'asked'} closing={!isOpen} onClose={dismiss} onClosed={finish} />
    ),
  };
};

/** Porta la pagina sul riquadro e gli dà il fuoco. Lo scorrimento è animato, se la persona non lo esclude. */
const revealDetails = () => {
  document.getElementById('welcome-title')?.focus({ preventScroll: true });
  document.getElementById('welcome')?.scrollIntoView({ behavior: prefersCalm() ? 'auto' : 'smooth' });
};

/** Si apre sotto il piè di pagina, solo su richiesta. */
const Details = ({ onClose }: { onClose: () => void }) => {
  useLayoutEffect(revealDetails, []);
  return (
    <section id="welcome" aria-labelledby="welcome-title">
      <div className="wrap">
        <h2 id="welcome-title" tabIndex={-1}>
          Privacy e informazioni
        </h2>
        <About />
        <div className="welcome-actions">
          <button type="button" className="btn pri" onClick={onClose}>
            Chiudi
          </button>
        </div>
      </div>
    </section>
  );
};

export const SiteFooter = () => {
  const [open, setOpen] = useState(false);
  const opener = useRef<HTMLButtonElement>(null);
  const close = () => {
    setOpen(false);
    opener.current?.focus();
  };
  const show = () => {
    setOpen(true);
    // Se è già aperto non viene ridisegnato da capo: ci si torna da qui.
    revealDetails();
  };
  return (
    <>
      <footer className="site-footer">
        <div className="wrap">
          <Logo symbolOnly />
          <button type="button" className="btn quiet" ref={opener} onClick={show}>
            <Icon name="info" />
            Privacy e informazioni
          </button>
        </div>
      </footer>
      {open && <Details onClose={close} />}
    </>
  );
};
