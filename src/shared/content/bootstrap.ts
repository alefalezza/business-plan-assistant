/* Consigli per chi parte con poco: ognuno indica le fonti da cui viene. */
import type { Formality, SavingTechnique } from '../schema/bootstrap.ts';
import type { SourceKey } from './sources.ts';

export interface Advice {
  text: string;
  sources: readonly SourceKey[];
}
export interface NamedAdvice extends Advice {
  name: string;
}

export const AFFORDABLE_LOSS_ADVICE: Advice = {
  text: 'Decidi prima quanto puoi perdere, poi impegna poco denaro a ogni passo. La somma è quella che hai scritto qui sopra, in “Perdita massima che accetti”.',
  sources: ['affordableLoss'],
};
export const GRADUAL_START_ADVICE: Advice = {
  text: 'Se puoi, inizia tenendo il lavoro. In uno studio, chi è passato al tempo pieno dopo un periodo con entrambi ha avuto un rischio di chiudere più basso del 33% rispetto a chi si è licenziato subito.',
  sources: ['hybridStart'],
};
export const TEST_FIRST_ADVICE: Advice = {
  text: 'Prima di lasciare il lavoro, prova la domanda nel passo Clienti e mercato. Chi verifica le proprie ipotesi abbandona più spesso quelle che non reggono.',
  sources: ['testing'],
};
export const CASH_RESERVE_ADVICE: Advice = {
  text: 'Taglia i costi, non la riserva di cassa. Partire con poco si associa spesso a margini migliori, ma in parte dei casi a una vita più breve dell’impresa.',
  sources: ['bootstrapSurvival'],
};
export const LEGAL_FORM_ADVICE: Advice = {
  text: 'La ditta individuale è la più semplice da aprire, ma rispondi dei debiti con il tuo patrimonio. In una SRL o SRLS rischi di norma solo il capitale versato.',
  sources: ['legalForms'],
};

export const SAVING_ADVICE: Record<SavingTechnique, NamedAdvice> = {
  fastCollections: {
    name: 'Incassare prima',
    text: 'Chiedi un acconto o il pagamento alla consegna. Poi aggiorna i giorni per incassare nelle impostazioni avanzate.',
    sources: ['bootstrapGrowth'],
  },
  supplierCredit: {
    name: 'Pagare i fornitori più tardi',
    text: 'Concorda una dilazione, poi aggiorna i giorni per pagare i fornitori. È un debito: contalo nella riserva.',
    sources: ['openStax', 'bootstrapSurvival'],
  },
  flexibleStaff: {
    name: 'Collaboratori solo quando servono',
    text: 'Parti con persone a tempo parziale o autonome, prima di un’assunzione a tempo pieno.',
    sources: ['openStax', 'bootstrapGrowth'],
  },
  noPremises: {
    name: 'Nessuna sede propria all’inizio',
    text: 'Lavora da casa o in uno spazio condiviso, se la tua attività lo permette.',
    sources: ['openStax', 'bootstrapGrowth'],
  },
  contractProduction: {
    name: 'Far produrre ad altri',
    text: 'Prima di comprare macchinari usa quelli di un altro produttore. Confronta i costi in “Fare o comprare”.',
    sources: ['openStax'],
  },
  barter: {
    name: 'Scambiare servizi',
    text: 'Offri il tuo lavoro in cambio di ciò che ti serve. Chiedi al commercialista come fatturare lo scambio.',
    sources: ['openStax'],
  },
  wordOfMouth: {
    name: 'Promozione a basso costo',
    text: 'Punta sul passaparola dei primi clienti prima di pagare pubblicità.',
    sources: ['openStax'],
  },
};

export const FORMALITY_ADVICE: Record<Formality, NamedAdvice> = {
  incentives: {
    name: 'Leggere gli incentivi prima di aprire',
    text: 'Gli incentivi Invitalia per l’autoimpiego sono per chi ha meno di 35 anni ed è, per esempio, disoccupato, inattivo o con un lavoro a basso reddito. L’attività deve risultare avviata al massimo nel mese prima della domanda, e ancora inattiva: aprire la partita IVA troppo presto può escluderti.',
    sources: ['southIncentive', 'northIncentive', 'incentiveTiming'],
  },
  employer: {
    name: 'Verificare i limiti del tuo lavoro attuale',
    text: 'Un dipendente non può fare concorrenza al proprio datore di lavoro. Rileggi anche il contratto.',
    sources: ['privateEmployees'],
  },
  requirements: {
    name: 'Controllare requisiti e permessi del settore',
    text: 'Chiedi allo sportello SUAP del Comune che cosa serve. Se basta la SCIA, puoi iniziare appena hai la ricevuta. Se serve un’autorizzazione, devi aspettarla.',
    sources: ['openingProcedures'],
  },
  accountant: {
    name: 'Scegliere regime fiscale e contributi',
    text: 'Parlane con un commercialista prima di aprire. Per la ditta individuale la guida indica circa 4.500 € l’anno di contributi INPS entro il minimale: mettili nelle spese.',
    sources: ['legalForms'],
  },
  registration: {
    name: 'Aprire con la Comunicazione Unica',
    text: 'Una sola pratica telematica al Registro delle Imprese avvia gli adempimenti per registrare un’impresa. Un professionista senza impresa segue un’altra strada: chiedi al commercialista.',
    sources: ['openingProcedures'],
  },
};
/** Per chi lavora nel pubblico i limiti sono più stretti. */
export const PUBLIC_EMPLOYEE_ADVICE: NamedAdvice = {
  name: 'Verificare i limiti del tuo lavoro pubblico',
  text: 'Di norma un dipendente pubblico non può esercitare un’attività d’impresa. Il tempo parziale fino al 50% ha regole diverse, e gli incarichi pagati vanno autorizzati prima. Chiedi al tuo ufficio del personale prima di aprire.',
  sources: ['publicEmployees'],
};
