/* Gestione di un mese: vendite, costi e investimenti con la loro IVA, prima di imposte e finanziamenti. */
import { numero } from '../../formati.ts';
import { type Alternativa, type ContestoCalcolo, fattore, inizio } from './contesto.ts';
import { annoDi, somma } from './tempo.ts';

interface ConIva {
  importo: number;
  iva: number;
}
const sommaConIva = (voci: readonly ConIva[]): ConIva => ({
  importo: somma(voci, (x) => x.importo),
  iva: somma(voci, (x) => x.iva),
});

/** Unità vendute di ogni linea di ricavo. */
const volumiDelMese = ({ eco, variazioni, apertura, stagionalita }: ContestoCalcolo, mese: number) =>
  eco.linee.map((linea) => {
    if (mese < apertura) return 0;
    const variazioneVolumi = fattore(variazioni.v);
    const variazioneCrescita = fattore(variazioni.g);
    // Con meno volumi scende anche il massimo; con più volumi la capacità non cambia.
    const massimo =
      numero(linea.max) > 0 ? numero(linea.max) * Math.min(1, variazioneVolumi) : Number.POSITIVE_INFINITY;
    // Se le vendite calano già, una crescita "peggiore" le fa calare più in fretta.
    const crescita = numero(linea.g) / 100;
    const crescitaVariata = crescita * (crescita < 0 ? 2 - variazioneCrescita : variazioneCrescita);
    const base = Math.min(
      massimo,
      numero(linea.v) * variazioneVolumi * (1 + crescitaVariata) ** (mese - apertura),
    );
    return Math.max(0, Math.min(massimo, base * stagionalita(mese)));
  });

const eCollegata = (alternativa: Alternativa, tipoLinea: string | undefined, indice: number) => {
  const { collegataA } = alternativa;
  if (collegataA === 'Prodotti') return tipoLinea !== 'Servizio';
  if (collegataA === 'Servizi') return tipoLinea === 'Servizio';
  if (collegataA.startsWith('Linea ')) return collegataA === `Linea ${indice + 1}`;
  return true;
};

const venditeDelMese = ({ eco, variazioni, aliquota }: ContestoCalcolo, volumi: number[], prezzi: number) =>
  sommaConIva(
    eco.linee.map((linea, i) => {
      const importo = (volumi[i] ?? 0) * numero(linea.p) * fattore(variazioni.p) * prezzi;
      return { importo, iva: importo * aliquota(linea.iv) };
    }),
  );

const costiVariabiliDelMese = (contesto: ContestoCalcolo, mese: number, volumi: number[], costi: number) => {
  const { eco, variazioni, aliquota, alternative } = contesto;
  const variazione = fattore(variazioni.cv) * costi;
  const delleLinee = eco.linee.map((linea, i) => {
    const importo = (volumi[i] ?? 0) * numero(linea.cv) * variazione;
    return { importo, iva: importo * aliquota(linea.iq) };
  });
  const delleAlternative = alternative
    .filter((x) => mese >= x.da)
    .map((x) => {
      const unita = somma(
        volumi.filter((_, i) => eCollegata(x, eco.linee[i]?.c, i)),
        (v) => v,
      );
      const importo = unita * x.quantita * x.perUnita * variazione;
      return { importo, iva: importo * x.ivaCorrente };
    });
  return sommaConIva([...delleLinee, ...delleAlternative]);
};

const speseFisseDelMese = (contesto: ContestoCalcolo, mese: number, variazione: number) => {
  const { eco, aliquota, alternative, variazioneInvestimenti } = contesto;
  const spese = eco.fissi
    .filter((x) => mese >= inizio(x))
    .map((x) => ({ importo: numero(x.e) * variazione, aliquota: aliquota(x.iva) }));
  const canoni = alternative
    .filter((x) => mese >= x.da)
    .map((x) => ({ importo: x.fisso * variazione, aliquota: x.ivaCorrente }));
  const attivazioni = alternative
    .filter((x) => x.da === mese)
    .map((x) => ({ importo: x.attivazione * variazioneInvestimenti, aliquota: x.ivaAvvio }));
  return sommaConIva(
    [...spese, ...canoni, ...attivazioni].map((x) => ({ importo: x.importo, iva: x.importo * x.aliquota })),
  );
};

const investimentiDelMese = (
  { eco, aliquota, beni, variazioneInvestimenti }: ContestoCalcolo,
  mese: number,
) => {
  const scorta = mese === 1 ? numero(eco.scorta) * variazioneInvestimenti : 0;
  return sommaConIva([
    ...beni.filter((b) => b.mese === mese).map((b) => ({ importo: b.importo, iva: b.importo * b.aliquota })),
    { importo: scorta, iva: scorta * aliquota(eco.ivaScorta) },
  ]);
};

export const gestioneDelMese = (contesto: ContestoCalcolo, mese: number) => {
  const { eco, variazioni, beni } = contesto;
  const prezzi = fattore(eco.infp) ** annoDi(mese);
  const costi = fattore(eco.infc) ** annoDi(mese);
  const costiDiStruttura = fattore(variazioni.f) * costi;
  const inOrganico = eco.pers.filter((x) => mese >= inizio(x));

  const volumi = volumiDelMese(contesto, mese);
  const vendite = venditeDelMese(contesto, volumi, prezzi);
  const variabili = costiVariabiliDelMese(contesto, mese, volumi, costi);
  const fisse = speseFisseDelMese(contesto, mese, costiDiStruttura);
  const investimenti = investimentiDelMese(contesto, mese);
  const commissioni = (vendite.importo * numero(eco.comm)) / 100;
  const personale =
    somma(inOrganico, (x) => (numero(x.q) * numero(x.l) * fattore(x.o)) / 12) * costiDiStruttura;

  return {
    mese,
    unita: somma(volumi, (v) => v),
    vendite,
    variabili,
    fisse,
    investimenti,
    commissioni,
    personale,
    margineOperativo: vendite.importo - variabili.importo - commissioni - personale - fisse.importo,
    ammortamenti: somma(
      beni.filter((b) => mese >= b.mese && mese < b.mese + b.vita),
      (b) => b.importo / b.vita,
    ),
    oreNecessarie: somma(
      eco.linee.map((linea, i) => (volumi[i] ?? 0) * numero(linea.h)),
      (x) => x,
    ),
    oreDisponibili: somma(inOrganico, (x) => numero(x.h)),
  };
};
export type GestioneMese = ReturnType<typeof gestioneDelMese>;
