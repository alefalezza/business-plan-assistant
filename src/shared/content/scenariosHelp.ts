/* Spiegazioni di worst e best case: che cosa vuol dire ogni variazione e che cosa fare se pesa troppo. */
import type { LeverKey } from '../domain/levers.ts';

export const LEVER_HELP: Record<LeverKey, { meaning: string; remedy: string }> = {
  price: {
    meaning:
      'Quanto cambia il prezzo a cui riesci a vendere. In negativo se fai sconti o se un concorrente ti costringe ad abbassarlo: -5 vuol dire vendere a 95 ciò che volevi vendere a 100.',
    remedy: 'prova il prezzo vero con alcuni clienti prima di partire e decidi fin dove puoi scontare.',
  },
  volume: {
    meaning:
      'Quante vendite in più o in meno rispetto al previsto. -20 vuol dire 80 clienti invece di 100. È la previsione che si sbaglia più facilmente.',
    remedy: 'raccogli prenotazioni prima di spendere, e parti con spese che reggono anche meno vendite.',
  },
  growth: {
    meaning:
      'Quanto cambia il ritmo di crescita, non le vendite. È una parte della crescita prevista: con una crescita del 10% al mese, -30 la porta al 7%, non a -20%.',
    remedy: 'rimanda assunzioni e spese a quando le vendite sono arrivate davvero.',
  },
  variableCosts: {
    meaning:
      'Quanto cambia ciò che spendi per ogni vendita, come materie prime e spedizioni. In positivo se i costi salgono.',
    remedy: 'chiedi almeno due preventivi e prova a bloccare i prezzi con il fornitore.',
  },
  fixedCosts: {
    meaning:
      'Quanto cambiano affitto, utenze, stipendi e le altre spese di ogni mese. In positivo se spendi più del previsto.',
    remedy: 'preferisci contratti brevi o disdicibili, e aggiungi le spese che potresti aver dimenticato.',
  },
  investments: {
    meaning:
      'Quanto cambia la spesa iniziale. In positivo se lavori, attrezzature o pratiche costano più del preventivo.',
    remedy: 'chiedi preventivi scritti e valuta usato, noleggio o acquisti rimandati.',
  },
  delay: {
    meaning:
      'Quanti mesi più tardi inizi a vendere, per permessi, lavori o consegne. Intanto le spese corrono: per questo pesa molto.',
    remedy: 'fai partire affitto e stipendi solo quando permessi e lavori sono certi.',
  },
  collectionDays: {
    meaning:
      'Quanti giorni in più aspetti i soldi dei clienti, oltre a quelli già previsti. Se ti pagano subito alla cassa, scrivi 0.',
    remedy: 'chiedi un acconto o il pagamento alla consegna.',
  },
};

export const COMPARISON_HELP: Record<string, string> = {
  'Ricavi di pareggio anno 3': 'Quanto devi vendere nel terzo anno per coprire tutte le spese.',
  'Cassa minima': 'Il punto più basso dei soldi sul conto in 36 mesi. Sotto zero non riesci a pagare.',
  'Capitale che manca': 'Quanti soldi in più ti servirebbero per non andare mai sotto zero.',
};
