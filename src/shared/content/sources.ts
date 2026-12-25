/*
 * Fonti citate accanto ai consigli per chi parte con poco.
 * Autorevolezza e valore pratico sono valutazioni di Claude; la bibliografia completa è nella cartella doc.
 */
export interface Source {
  label: string;
  url: string;
  authority: 'alta' | 'media';
  /** Quanto aiuta chi parte da solo e con pochi soldi. */
  practicalValue: 'alto' | 'medio';
  /** Che cosa la fonte non dimostra, o che cosa va controllato. */
  limit: string;
  /** Vero se è stato letto solo il riassunto. */
  abstractOnly?: true;
}

export const SOURCES = {
  affordableLoss: {
    label: 'Dew e altri, 2009',
    url: 'https://effectuation.org/hubfs/Journal%20Articles/Other%20Unfiled%20Articles/Dew_et_al-2009-Strategic_Entrepreneurship_Journal.pdf?hsLang=en',
    authority: 'alta',
    practicalValue: 'alto',
    limit: 'È una teoria, senza dati nuovi. Seguita alla lettera può portare a investire troppo poco.',
  },
  hybridStart: {
    label: 'Raffiee e Feng, 2014',
    url: 'https://msbfile03.usc.edu/digitalmeasures/joe.raffiee/intellcont/Raffiee_Feng_2014_AMJ-1.pdF',
    authority: 'alta',
    practicalValue: 'alto',
    limit:
      'Dati degli Stati Uniti dal 1994 al 2008. È un’associazione, non la prova di una causa. Misura quanto dura l’attività, non quanto rende.',
  },
  testing: {
    label: 'Camuffo e altri, 2024',
    url: 'https://iris.polito.it/handle/11583/2995828',
    authority: 'alta',
    practicalValue: 'alto',
    limit: 'È scritto per ricercatori: le prove concrete vanno adattate alla tua attività.',
    abstractOnly: true,
  },
  openStax: {
    label: 'OpenStax, paragrafo 9.2',
    url: 'https://biz.libretexts.org/Bookshelves/Business/Entrepreneurship/Entrepreneurship_(OpenStax)/09%3A_Entrepreneurial_Finance_and_Accounting/9.02%3A_Special_Funding_Strategies',
    authority: 'media',
    practicalValue: 'alto',
    limit: 'È un manuale statunitense: descrive le tecniche, non misura quanto funzionano.',
  },
  bootstrapGrowth: {
    label: 'Vanacker e altri, 2010',
    url: 'https://ideas.repec.org/p/rug/rugwps/10-637.html',
    authority: 'media',
    practicalValue: 'alto',
    limit: 'Documento di lavoro su 214 nuove imprese in Belgio: sono associazioni.',
    abstractOnly: true,
  },
  bootstrapSurvival: {
    label: 'Rutherford e altri, 2012',
    url: 'https://digitalcollections.babson.edu/digital/api/collection/ferpapers/id/1714/download',
    authority: 'media',
    practicalValue: 'alto',
    limit:
      'Atti di convegno su 4.928 imprese degli Stati Uniti. Gli effetti cambiano da tecnica a tecnica e i risultati sulla sopravvivenza sono misti.',
  },
  legalForms: {
    label: 'Camera di Commercio Toscana Nord-Ovest',
    url: 'https://sni.unioncamere.it/sites/default/files/approfondimento/documenti/GUIDA%20TNO%20-%20La%20scelta%20della%20forma%20giuridica.pdf',
    authority: 'alta',
    practicalValue: 'alto',
    limit: 'La guida non ha una data: fai confermare gli importi.',
  },
  openingProcedures: {
    label: 'Impresa in un giorno',
    url: 'https://www.impresainungiorno.gov.it/web/l-impresa-e-il-comune/avvio-di-impresa-e-inizio-attivita',
    authority: 'alta',
    practicalValue: 'alto',
    limit: 'Spiega le procedure generali: requisiti e moduli cambiano per settore e per Comune.',
  },
  southIncentive: {
    label: 'Invitalia, Resto al Sud 2.0',
    url: 'https://www.invitalia.it/incentivi-e-strumenti/resto-al-sud-20',
    authority: 'alta',
    practicalValue: 'alto',
    limit: 'Attivo il 24 dicembre 2026, fino a esaurimento dei fondi. Controlla lo stato attuale.',
  },
  northIncentive: {
    label: 'Invitalia, Autoimpiego Centro-Nord',
    url: 'https://www.invitalia.it/incentivi-e-strumenti/autoimpiego-centro-nord',
    authority: 'alta',
    practicalValue: 'alto',
    limit: 'Attivo il 24 dicembre 2026, fino a esaurimento dei fondi. Controlla lo stato attuale.',
  },
  incentiveTiming: {
    label: 'Il Sole 24 Ore, NT+ Fisco',
    url: 'https://ntplusfisco.ilsole24ore.com/art/autoimpiego-centro-nord-e-resto-sud-20-guida-fare-impresa-under-35-AHl6fsRD',
    authority: 'media',
    practicalValue: 'alto',
    limit: 'È una guida giornalistica: per i tempi fa fede il bando di Invitalia.',
  },
  privateEmployees: {
    label: 'Codice civile, articolo 2105',
    url: 'https://brocardi.it/codice-civile/libro-quinto/titolo-ii/capo-i/sezione-iii/art2105.html',
    authority: 'alta',
    practicalValue: 'alto',
    limit: 'Il tuo contratto può aggiungere altri limiti, per esempio l’esclusiva.',
  },
  publicEmployees: {
    label: 'Decreto legislativo 165/2001, articolo 53',
    url: 'https://brocardi.it/testo-unico-sul-pubblico-impiego/titolo-iv/art53.html',
    authority: 'alta',
    practicalValue: 'alto',
    limit: 'Ci sono eccezioni per ruolo e orario: chiedi conferma al tuo ufficio del personale.',
  },
} satisfies Record<string, Source>;

export type SourceKey = keyof typeof SOURCES;
