/*
 * Inserisce nel piano una proposta accettata. L'annullamento riporta indietro solo ciò che la proposta
 * ha cambiato, e solo se nel frattempo la persona non l'ha riscritto.
 */
import { leggiPercorso, type Piano, scriviPercorso, vociDi } from '../../shared/schema/piano.ts';
import type { Proposta, PropostaCampo, PropostaVoce } from '../../shared/schema/proposte.ts';
import { leggiVoce, type Voce } from '../../shared/schema/sezioni.ts';

type Annulla = () => void;
type Riga = Record<string, unknown>;

const segnaIa = (oggetto: Riga, chiave: string, segnato: boolean) => {
  if (segnato) oggetto[chiave] = true;
  else delete oggetto[chiave];
};

const applicaCampo = (piano: Piano, { riferimento, voce }: PropostaCampo): Annulla => {
  const prima = leggiPercorso(piano, riferimento);
  const giaSegnato = !!piano.ia[riferimento];
  scriviPercorso(piano, riferimento, voce.valore);
  piano.ia[riferimento] = true;
  return () => {
    if (leggiPercorso(piano, riferimento) !== voce.valore) return;
    scriviPercorso(piano, riferimento, prima);
    segnaIa(piano.ia, riferimento, giaSegnato);
  };
};

/** Registro e critiche hanno già la loro etichetta; le altre voci restano segnate finché non si verificano. */
const daSegnare = ({ sezione }: PropostaVoce) => sezione !== 'hyp' && sezione !== 'crit';

const aggiungiVoce = (piano: Piano, proposta: PropostaVoce): Annulla => {
  const elenco = vociDi(piano, proposta.sezione) as Voce[];
  const indiceVuota = elenco.findIndex((x) => !x.n.trim());
  const [vuota] = indiceVuota >= 0 ? elenco.splice(indiceVuota, 1) : [];
  const nuova = leggiVoce(proposta.sezione, { ...proposta.voce, ia: daSegnare(proposta) }) as Voce;
  elenco.push(nuova);
  return () => {
    // L'elenco può essere stato sostituito: si cerca di nuovo.
    const attuale = vociDi(piano, proposta.sezione) as Voce[];
    const indice = attuale.indexOf(nuova);
    if (indice < 0) return;
    attuale.splice(indice, 1);
    if (vuota) attuale.splice(indiceVuota, 0, vuota);
  };
};

const modificaVoce = (piano: Piano, proposta: PropostaVoce): Annulla | null => {
  const nome = proposta.riferimento.trim().toLowerCase();
  const voce = (vociDi(piano, proposta.sezione) as Voce[]).find((x) => x.n.trim().toLowerCase() === nome);
  if (!voce) return null;
  const riga = voce as unknown as Riga;
  const prima = { ...riga };
  Object.assign(riga, leggiVoce(proposta.sezione, { ...riga, ...proposta.voce }));
  if (daSegnare(proposta)) riga.ia = true;
  const dopo = { ...riga };
  return () => {
    for (const chiave of Object.keys(proposta.voce))
      if (riga[chiave] === dopo[chiave]) riga[chiave] = prima[chiave];
    segnaIa(riga, 'ia', !!prima.ia);
  };
};

/** Ritorna la funzione per annullare, oppure null se la voce da aggiornare non esiste più. */
export const applicaProposta = (piano: Piano, proposta: Proposta): Annulla | null => {
  if (proposta.sezione === 'campo') return applicaCampo(piano, proposta);
  return proposta.azione === 'aggiungi' ? aggiungiVoce(piano, proposta) : modificaVoce(piano, proposta);
};
