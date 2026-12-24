import { euro, formattaDecimale, numero } from '../../formati.ts';
import { conNome, type Piano } from '../../schema/piano.ts';
import { CREDITO_IVA_RILEVANTE, MARGINE_SUI_CONCORRENTI, MESI_DI_RISERVA } from '../soglie.ts';
import { type ContestoRegole, nomi, type Regola } from './tipi.ts';

const DESCRIZIONE_OFFERTA = {
  '': '',
  Prodotto: 'un prodotto',
  Servizio: 'un servizio',
  Mix: 'prodotti e servizi',
};

const conPrezzo = (piano: Piano) => piano.eco.linee.filter((l) => numero(l.p) > 0);
const inPerdita = (piano: Piano) => conPrezzo(piano).filter((l) => numero(l.p) <= numero(l.cv));
const tipiAttesi = ({ f }: Piano) => (f.vende === 'Mix' ? ['Prodotto', 'Servizio'] : [f.vende]);
const posizioneIvaFinale = ({ risultati }: ContestoRegole) => risultati.base.mesi.at(-1)?.posizioneIva ?? 0;
const mesiSenzaOre = ({ risultati }: ContestoRegole) =>
  risultati.base.mesi.filter((m) => m.oreNecessarie > m.oreDisponibili + 0.01);
const daDecidere = (piano: Piano) => conNome(piano.eco.mob).filter((x) => x.s === 'Da decidere');
const cuoreAffidatoAdAltri = (piano: Piano) =>
  conNome(piano.eco.mob).filter((x) => x.s === 'Esterno' && x.c === 'Sì');
const riservaMinima = ({ risultati }: ContestoRegole) => {
  const primoAnno = risultati.base.anni[0];
  return primoAnno ? ((primoAnno.personale + primoAnno.speseFisse) / 12) * MESI_DI_RISERVA : 0;
};
const prezzoPiuBasso = (piano: Piano) =>
  Math.min(...piano.eco.linee.filter((l) => numero(l.p)).map((l) => numero(l.p)));

const calcolabili = ({ risultati }: ContestoRegole) => risultati.calcolabili;

const REGOLE_SUI_CONTI: Regola[] = [
  {
    id: 'regime-iva',
    passo: 'economico',
    gravita: 'critico',
    titolo: 'IVA da scegliere',
    superata: ({ piano }) => piano.eco.iva !== '',
    consiglio:
      'Questo piano è nato prima del calcolo dell’IVA: finché non scegli il regime, la cassa non la considera. Gli acconti delle imposte sono già inclusi dal secondo anno.',
  },
  {
    id: 'credito-iva',
    passo: 'economico',
    gravita: 'attenzione',
    titolo: 'Credito IVA che non rientra',
    superata: (c) =>
      c.piano.eco.iva === '' ||
      c.piano.eco.iva === 'no' ||
      c.risultati.base.creditoIvaMassimo < CREDITO_IVA_RILEVANTE ||
      posizioneIvaFinale(c) > -CREDITO_IVA_RILEVANTE,
    consiglio: (c) =>
      `Dopo 36 mesi hai ancora ${euro(-posizioneIvaFinale(c))} di IVA a credito. Chiedi al commercialista se puoi compensarla o chiederne il rimborso.`,
  },
  {
    id: 'linee-coerenti',
    passo: 'economico',
    gravita: 'attenzione',
    titolo: 'Le linee di ricavo non corrispondono all’idea',
    superata: ({ piano }) => {
      const tipi = new Set<string>(conPrezzo(piano).map((l) => l.c));
      const attesi = tipiAttesi(piano);
      return piano.f.vende === '' || (attesi.length === tipi.size && attesi.every((t) => tipi.has(t)));
    },
    consiglio: ({ piano }) =>
      `Nell’idea hai scelto ${DESCRIZIONE_OFFERTA[piano.f.vende]}. Controlla il tipo di ogni linea.`,
  },
  {
    id: 'vendita-in-perdita',
    passo: 'economico',
    gravita: 'critico',
    titolo: 'Vendi in perdita',
    superata: ({ piano }) => !inPerdita(piano).length,
    consiglio: ({ piano }) =>
      `Il prezzo non copre il costo variabile: ${inPerdita(piano)
        .map((l) => l.n || 'linea senza nome')
        .join(', ')}.`,
  },
  {
    id: 'costo-variabile',
    passo: 'economico',
    gravita: 'attenzione',
    titolo: 'Costo variabile non indicato',
    superata: ({ piano }) => piano.eco.linee.every((l) => !numero(l.p) || l.cv !== null),
    consiglio: 'Se è davvero zero, scrivi 0.',
  },
  {
    id: 'costo-del-personale',
    passo: 'economico',
    gravita: 'attenzione',
    titolo: 'Nessun costo per il personale',
    superata: ({ piano }) => piano.eco.pers.some((x) => numero(x.l) > 0),
    consiglio: 'Conta anche il tuo compenso, altrimenti il piano sembra migliore di com’è.',
  },
  {
    id: 'spese-fisse',
    passo: 'economico',
    gravita: 'attenzione',
    titolo: 'Nessuna spesa fissa',
    superata: ({ piano }) => piano.eco.fissi.some((x) => numero(x.e) > 0),
    consiglio: 'Controlla sede, utenze, marketing, commercialista e assicurazioni.',
  },
  {
    id: 'ore-di-lavoro',
    passo: 'economico',
    gravita: 'attenzione',
    titolo: 'Mancano ore di lavoro',
    superata: (c) => !mesiSenzaOre(c).length || !c.piano.eco.pers.some((x) => numero(x.h) > 0),
    consiglio: (c) =>
      `Dal mese ${mesiSenzaOre(c)[0]?.mese} servono più ore di quelle disponibili. Aggiungi personale o riduci i volumi: i conti non lo correggono.`,
  },
  {
    id: 'fare-o-comprare',
    passo: 'economico',
    gravita: 'attenzione',
    titolo: 'Fare o comprare: scelta aperta',
    superata: ({ piano }) => !daDecidere(piano).length,
    consiglio: ({ piano }) => `${nomi(daDecidere(piano))}. Finché non scegli, il costo non è nei conti.`,
  },
  {
    id: 'cuore-del-business',
    passo: 'economico',
    gravita: 'attenzione',
    titolo: 'Affidi ad altri il cuore del business',
    superata: ({ piano }) => !cuoreAffidatoAdAltri(piano).length,
    consiglio: ({ piano }) =>
      `${nomi(cuoreAffidatoAdAltri(piano))}. Valuta come mantenere controllo e competenze.`,
  },
  {
    id: 'cassa-nel-caso-base',
    passo: 'economico',
    gravita: 'critico',
    titolo: 'La cassa non basta nel caso base',
    superata: ({ risultati }) => risultati.base.cassaMinima >= 0,
    consiglio: ({ risultati: { base } }) =>
      `Mancano ${euro(base.capitaleMancante)} al mese ${base.meseCassaMinima}.`,
  },
  {
    id: 'utile-entro-36-mesi',
    passo: 'economico',
    gravita: 'critico',
    titolo: 'Nessun utile in 36 mesi',
    superata: ({ risultati }) => risultati.base.primoAnnoInUtile !== null,
    consiglio: 'Rivedi prezzo, margine o costi fissi.',
  },
  {
    id: 'riserva-di-cassa',
    passo: 'economico',
    gravita: 'attenzione',
    titolo: 'Riserva di cassa sottile',
    superata: (c) => c.risultati.base.cassaMinima >= riservaMinima(c),
    consiglio: (c) =>
      `Al minimo restano ${euro(c.risultati.base.cassaMinima)}. Due mesi di spese fisse e personale sono ${euro(riservaMinima(c))}.`,
  },
  {
    id: 'crescita-con-limite',
    passo: 'economico',
    gravita: 'attenzione',
    titolo: 'Crescita senza un limite',
    superata: ({ piano }) => piano.eco.linee.every((l) => !(numero(l.g) > 0) || numero(l.max) > 0),
    consiglio: 'Indica il volume massimo che puoi servire.',
  },
  {
    id: 'prezzo-e-concorrenti',
    passo: 'economico',
    gravita: 'attenzione',
    titolo: 'Prezzo sopra i concorrenti',
    siApplica: ({ piano }) => numero(piano.m.prezzoConc) > 0,
    superata: ({ piano }) => prezzoPiuBasso(piano) <= numero(piano.m.prezzoConc) * MARGINE_SUI_CONCORRENTI,
    consiglio: ({ piano }) =>
      `Il tuo prezzo più basso è ${formattaDecimale(prezzoPiuBasso(piano))} €, il loro ${formattaDecimale(numero(piano.m.prezzoConc))} €. Serve una differenza che lo giustifichi.`,
  },
];

export const REGOLE_ECONOMICO: Regola[] = [
  {
    id: 'prezzo-e-volumi',
    passo: 'economico',
    gravita: 'critico',
    titolo: 'Mancano prezzo o volumi',
    superata: calcolabili,
    consiglio: 'Compila almeno una linea di ricavo.',
  },
  ...REGOLE_SUI_CONTI.map((regola) => ({
    ...regola,
    siApplica: (c: ContestoRegole) => calcolabili(c) && (regola.siApplica?.(c) ?? true),
  })),
];
