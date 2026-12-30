/* Spiegazioni del piano economico per chi non ha mai fatto un conto economico. */
import type { Year } from '../domain/model/types.ts';
import type { EconomicSection, SECTIONS } from '../schema/sections.ts';

type FieldKey<S extends EconomicSection> = Exclude<keyof (typeof SECTIONS)[S]['fields'], 'name'>;

/** Una spiegazione per ogni campo: aggiungendone uno in `sections.ts`, i tipi chiedono di spiegarlo qui. */
export const FIELD_HELP: { [S in EconomicSection]: Record<FieldKey<S>, string> } = {
  revenueLines: {
    type: 'Prodotto se consegni qualcosa, servizio se vendi il tuo tempo o una prestazione.',
    price:
      'Quanto incassi per una vendita, tolta l’IVA. Se al cliente chiedi 12,20 € con IVA al 22%, scrivi 10. Se non applichi l’IVA, scrivi il prezzo pieno. Non lo sai ancora? Parti dal prezzo dei concorrenti.',
    variableCost:
      'Ciò che spendi solo se vendi: materie prime, confezione, spedizione. Affitto e stipendi non vanno qui, perché li paghi comunque. Esempio: una torta venduta a 20 € con 6 € di ingredienti e scatola costa 6. Se non spendi nulla, scrivi 0.',
    initialUnits:
      'Quante vendite pensi di fare nel primo mese di apertura. Un’unità è ciò che ha il prezzo scritto qui: un pezzo, un’ora, un abbonamento. Resta basso: all’inizio pochi ti conoscono.',
    growth:
      'Di quanto aumentano le vendite ogni mese. Con 100 vendite e il 5%, il mese dopo sono 105 e dopo un anno circa 180. Lo zero di partenza è la scelta prudente: alzalo solo se sai da dove arriveranno i nuovi clienti.',
    maxUnits:
      'Il massimo che riesci a produrre o servire in un mese con le persone e gli spazi che hai. Serve a fermare la crescita: senza, i conti continuano a salire all’infinito.',
    hoursPerUnit:
      'Quanto lavoro richiede una vendita. Mezz’ora si scrive 0,5. Serve solo a controllare che le ore bastino: non cambia i costi.',
    salesVat:
      'L’aliquota che applichi ai clienti. Quella ordinaria è 22; alcuni alimenti hanno 4 o 10. Confermala con il commercialista.',
    purchaseVat: 'L’aliquota che paghi ai fornitori per materiali e servizi legati alla vendita.',
  },
  staff: {
    timeShare: '1 è una persona a tempo pieno, 0,5 una a metà tempo. Per due persone uguali scrivi 2.',
    grossSalary:
      'Lo stipendio lordo di un anno intero, come se lavorasse a tempo pieno: la quota di tempo la applica l’app. Metti anche te: se il piano sta in piedi solo perché lavori gratis, non sta in piedi.',
    socialCharges:
      'Contributi, TFR e assicurazioni che si aggiungono al lordo. Per un dipendente 38 è una stima; per il titolare di solito è meno, circa 24. Chiedi conferma al commercialista.',
    startMonth: 'Il mese del piano da cui la paghi: 1 è il primo. Assumere più tardi alleggerisce la cassa.',
    monthlyHours:
      'Le ore davvero dedicate a produrre o servire i clienti, esclusi amministrazione e tempi morti. Per un tempo pieno sono spesso 100-130. Se lo lasci vuoto per tutti, l’app non controlla le ore.',
  },
  fixedCosts: {
    amount:
      'Ciò che paghi ogni mese anche se non vendi nulla, senza IVA. Una spesa annuale va divisa per 12: 1.200 € l’anno sono 100 al mese.',
    startMonth:
      'Il mese del piano da cui la paghi: 1 è il primo. L’affitto spesso parte prima delle vendite.',
    vat: 'Di solito 22. Scrivi 0 per le spese senza IVA, come le assicurazioni.',
  },
  investments: {
    amount:
      'Quanto spendi una volta sola, senza IVA: macchinari, arredi, sito, pratiche di apertura. Se paghi ogni mese, è una spesa fissa.',
    vat: 'Di solito 22. Scrivi 0 se la fattura è senza IVA.',
    month: 'Il mese del piano in cui paghi: 1 è il primo. Ciò che puoi rimandare, rimandalo.',
    usefulYears:
      'Per quanti anni lo userai. Il costo viene diviso su questi anni nel calcolo dell’utile, ma i soldi escono tutti subito. Se non lo sai, lascia 5.',
  },
  makeOrBuy: {
    isCore:
      'È il motivo per cui i clienti scelgono te? Se sì, di solito conviene tenerlo in casa. Le consegne di una pasticceria non lo sono, le torte sì.',
    startMonth: 'Il mese del piano da cui ti serve questa attività.',
    choice: 'Nei conti entra solo l’opzione scelta. Finché resta da decidere, il costo non viene contato.',
    linkedTo:
      'Quali vendite la fanno costare. Esempio: le consegne riguardano solo i prodotti. La linea 1 è la prima voce di «Cosa vendi».',
    quantityPerUnit:
      'Quante volte serve per ogni vendita. 1 vuol dire una volta a vendita. Scrivi 0 se il costo non dipende dalle vendite, come per la contabilità.',
    makeInvestment: 'Quanto spendi all’inizio per poterlo fare da te, per esempio un furgone.',
    usefulYears: 'Per quanti anni userai ciò che compri per farlo da te. Se non lo sai, lascia 5.',
    makeFixedCost: 'Quanto ti costa ogni mese farlo da te, anche senza vendite.',
    makeUnitCost: 'Quanto ti costa farlo da te ogni volta, per esempio il carburante di una consegna.',
    buySetupCost: 'Quanto chiede il fornitore per iniziare, una volta sola.',
    buyFixedCost: 'Quanto chiede il fornitore ogni mese, anche senza vendite.',
    buyUnitCost: 'Quanto chiede il fornitore ogni volta, per esempio per una spedizione.',
    makeRunningVat: 'L’IVA sulle spese di ogni mese se lo fai da te. Di solito 22; sugli stipendi è 0.',
    investmentAndBuyVat: 'L’IVA su ciò che compri all’inizio e sulle fatture del fornitore. Di solito 22.',
    notes: 'Ciò che il costo non dice: qualità, controllo, che cosa succede se il fornitore smette.',
  },
};

/** Campi con un valore iniziale già utilizzabile, o facoltativi: stanno dietro «Altri dettagli». */
export const OPTIONAL_FIELDS: { [S in EconomicSection]?: readonly FieldKey<S>[] } = {
  revenueLines: ['hoursPerUnit', 'salesVat', 'purchaseVat'],
  investments: ['vat', 'usefulYears'],
  makeOrBuy: ['linkedTo', 'quantityPerUnit', 'usefulYears', 'makeRunningVat', 'investmentAndBuyVat', 'notes'],
};

export const SETTINGS_HELP = {
  equity:
    'I soldi che tu e gli eventuali soci mettete nell’impresa e che non vanno restituiti. Non contare i risparmi che ti servono per vivere. Se la cassa va sotto zero, qui sotto vedi quanto manca.',
  loan: 'Il prestito che pensi di chiedere, per esempio alla banca. Va restituito anche se l’attività va male. Lascia vuoto se non ne prevedi.',
  interestRate:
    'Quanto costa il prestito in un anno. Il 6% di partenza è una stima prudente: sostituiscilo con quello del preventivo della banca.',
  loanMonths: 'In quanto tempo lo restituisci. 60 mesi sono cinque anni. Più è lungo, più la rata è bassa.',
  interestOnlyMonths:
    'Mesi iniziali in cui paghi solo gli interessi e non restituisci ancora il prestito, detti anche preammortamento. Lascia 0 se la banca non te li offre.',
  startMonth:
    'Il mese in cui cominci a spendere, non quello in cui apri. Tutti i «mese 1», «mese 2» del piano si contano da qui.',
  salesStartMonth:
    'Dopo quanti mesi arrivano le prime vendite. 3 vuol dire due mesi di preparazione, con spese e senza incassi: è il valore di partenza. Scrivi 1 se vendi da subito.',
  vatRegime:
    'L’IVA che incassi dai clienti non è tua: la versi allo Stato, tolta quella che hai pagato ai fornitori. Il versamento ogni tre mesi è comune tra le piccole attività. In regime forfettario non la applichi. Se non lo sai, lascia il valore proposto.',
  collectionDays:
    'Quanto aspetti in media i soldi dopo una vendita, da 0 a 90. In un negozio 0; se vendi ad altre aziende spesso 30 o 60.',
  paymentDays:
    'Quanto tempo ti danno i fornitori per pagare, da 0 a 90. All’inizio spesso chiedono di pagare subito: 0 è prudente.',
  salesCommission:
    'La parte di ogni vendita che va a chi ti fa vendere o incassare: POS, marketplace, agenti. Per le sole carte è spesso tra 1 e 3.',
  initialStock: 'La merce che devi comprare prima di aprire. Lascia 0 se vendi servizi o produci su ordine.',
  stockVat: 'L’aliquota che paghi sulla merce iniziale.',
  priceInflation: 'Di quanto alzi i prezzi ogni anno. 2 è una stima prudente.',
  costInflation: 'Di quanto aumentano le tue spese ogni anno. Tienilo almeno uguale all’aumento dei prezzi.',
  taxRegime:
    'SRL e altre società di capitali pagano IRES e IRAP. Per ditta individuale, professionisti e forfettari scegli l’aliquota unica, una semplificazione.',
  ires: 'L’imposta sull’utile delle società. L’aliquota ordinaria è 24.',
  irap: 'Un’imposta regionale sull’attività. Di solito 3,9; varia per regione e settore.',
  flatTaxRate:
    'La parte di utile che va in imposte. 30 è solo un punto di partenza: chiedi al commercialista quella adatta a te.',
  taxAdvance:
    'Dal secondo anno lo Stato chiede in anticipo le imposte dell’anno in corso. Di solito 100: lascialo così se non hai indicazioni diverse.',
};

export const FIGURES_HELP = {
  breakEven:
    'Quanto devi vendere in un anno, senza IVA, per coprire tutte le spese. Sotto questa cifra perdi, sopra guadagni. Si chiama anche punto di pareggio.',
  firstProfit:
    'Il primo anno da cui l’attività guadagna, tolte spese e imposte, senza tornare in perdita. Un primo anno in perdita è frequente.',
  minimumCash:
    'Il punto più basso dei soldi sul conto. Se è sotto zero non riesci a pagare le spese di quel mese, anche se l’attività guadagna.',
};

export const STATEMENT_HELP: Partial<Record<keyof Year, string>> = {
  revenue: 'Tutto ciò che vendi in un anno, senza IVA.',
  variableCosts: 'Le spese che crescono con le vendite, come ingredienti e spedizioni.',
  operatingMargin:
    'Ciò che resta delle vendite dopo aver pagato fornitori, persone e spese fisse. Si chiama anche EBITDA. Se resta negativo, il modello non funziona ancora.',
  depreciation:
    'Il costo degli investimenti diviso sugli anni in cui li usi. Abbassa l’utile, ma non fa uscire soldi: quelli sono usciti all’acquisto.',
  netProfit: 'Ciò che l’attività guadagna davvero nell’anno, dopo interessi e imposte.',
  loanRepayment:
    'La parte di prestito che restituisci. Esce dal conto, ma non è un costo: per questo sta sotto l’utile.',
  vatPaid: 'L’IVA incassata dai clienti meno quella pagata ai fornitori. Passa dal tuo conto, ma non è tua.',
  cash: 'I soldi sul conto a fine anno. Può scendere anche con un utile, se paghi prima di incassare.',
};
