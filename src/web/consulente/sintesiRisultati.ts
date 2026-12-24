/* Risultati del piano nella forma, con nomi espliciti, inviata al modello. */
import type { Risultati } from '../../shared/dominio/analisi.ts';
import type { Leva } from '../../shared/dominio/leve.ts';
import type { EsitoScenario } from '../../shared/dominio/modello/tipi.ts';
import { conSegno } from '../../shared/formati.ts';

const scenario = (s: EsitoScenario) => ({
  ricaviAnnui: s.anni.map((a) => Math.round(a.ricavi)),
  utileNettoAnnuo: s.anni.map((a) => Math.round(a.utileNetto)),
  cassaMinima: Math.round(s.cassaMinima),
  meseCassaMinima: s.meseCassaMinima,
  primoAnnoInUtile: s.primoAnnoInUtile,
  cassaDopo36Mesi: Math.round(s.cassaFinale),
  creditoIvaMassimo: Math.round(s.creditoIvaMassimo),
  perditaPossibile: Math.round(s.perditaMassima),
});

const perLeva = <T extends { leva: Leva }>(elenco: T[], valore: (x: T) => string | number) =>
  Object.fromEntries(elenco.map((x) => [x.leva.nome, valore(x)]));

export const sintesiRisultati = (risultati: Risultati) =>
  risultati.calcolabili
    ? {
        worst: scenario(risultati.worst),
        base: scenario(risultati.base),
        best: scenario(risultati.best),
        puntiDiRottura: perLeva(risultati.rotture, ({ leva, valore }) =>
          valore === null ? 'nessuno' : conSegno(valore) + leva.unita,
        ),
        cassaMinimaPersaSePeggioraDel10: perLeva(risultati.pesi, (x) => Math.round(x.cassaPersa)),
        cassaMinimaConUnSoloImprevisto: perLeva(risultati.imprevisti, (x) => Math.round(x.cassaMinima)),
      }
    : null;
