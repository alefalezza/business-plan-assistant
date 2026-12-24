/* Imposte sul reddito: competenza per anno, saldo l'anno dopo e due acconti in corso d'anno. */
import { numero } from '../../formati.ts';
import { annoDi, MESI_ANNO, mesiDellAnno, somma, TUTTI_GLI_ANNI, TUTTI_I_MESI } from './tempo.ts';
import type { DatiEconomici } from './tipi.ts';

const QUOTA_PRIMA_RATA = 0.5;
const MESE_SECONDA_RATA = 11;
const MESE_SALDO_PREDEFINITO = 6;

interface RisultatoMese {
  utileLordo: number;
  margineOperativo: number;
  ammortamenti: number;
}

/** Imposta di ogni anno. Le perdite riducono gli utili successivi. */
export const impostePerAnno = (eco: DatiEconomici, mesi: readonly RisultatoMese[]) => {
  let perdite = 0;
  return TUTTI_GLI_ANNI.map((anno) => {
    const delPeriodo = mesiDellAnno(mesi, anno);
    const utile = somma(delPeriodo, (x) => x.utileLordo);
    const utileOperativo = somma(delPeriodo, (x) => x.margineOperativo - x.ammortamenti);
    const imponibile = Math.max(0, utile - perdite);
    perdite = Math.max(0, perdite - utile);
    return eco.regime === 'unica'
      ? (imponibile * numero(eco.unica)) / 100
      : (imponibile * numero(eco.ires) + Math.max(0, utileOperativo) * numero(eco.irap)) / 100;
  });
};

/** Imposte pagate in ogni mese. Gli acconti partono dal secondo anno. */
export const calendarioImposte = (eco: DatiEconomici, imposte: readonly number[]) => {
  const imposta = (anno: number) => imposte[anno] ?? 0;
  const acconto = (anno: number) =>
    anno > 0 ? (numero(eco.acc) / 100) * Math.min(imposta(anno - 1), imposta(anno)) : 0;
  const meseSaldo = numero(eco.mtax) || MESE_SALDO_PREDEFINITO;
  return TUTTI_I_MESI.map((mese) => {
    const anno = annoDi(mese);
    const meseDellAnno = mese - anno * MESI_ANNO;
    if (anno === 0) return 0;
    let pagate = 0;
    if (meseDellAnno === meseSaldo)
      pagate += imposta(anno - 1) - acconto(anno - 1) + acconto(anno) * QUOTA_PRIMA_RATA;
    if (meseDellAnno === MESE_SECONDA_RATA) pagate += acconto(anno) * (1 - QUOTA_PRIMA_RATA);
    return pagate;
  });
};
