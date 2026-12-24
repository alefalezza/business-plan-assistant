/* Domande pronte per il consulente: azioni guidate di ogni passo e approfondimento di una voce. */
import type { Passo } from '../../shared/passi.ts';
import type { SezioneGenerale } from '../../shared/schema/sezioni.ts';

export interface Azione {
  etichetta: string;
  richiesta: string;
  /** Cerca sul web anche se la persona non l'ha chiesto. */
  web?: boolean;
}

export const AZIONI: Record<Passo, Azione[]> = {
  idea: [
    {
      etichetta: 'Intervistami sull’idea',
      richiesta:
        'Intervistami per mettere a fuoco l’idea. Fai una sola domanda alla volta, partendo da ciò che nel piano è vuoto o vago. Quando una mia risposta basta, proponi il testo per il campo corrispondente e passa alla domanda successiva.',
    },
    {
      etichetta: 'Trova i punti deboli',
      richiesta: 'Quali sono i tre punti più deboli dell’idea? Per ognuno spiega perché e cosa potrei fare.',
    },
    {
      etichetta: 'Proponi varianti',
      richiesta:
        'Proponi tre varianti concrete dell’idea adatte a un piccolo business, con vantaggi e svantaggi di ognuna.',
    },
  ],
  mercato: [
    {
      etichetta: 'Prepara le interviste',
      richiesta:
        'Prepara una traccia di sette domande per parlare con i potenziali clienti. Chiedi cosa hanno fatto e speso finora, non se l’idea piace. Poi proponi una prova economica della domanda e la soglia da raggiungere, da fissare prima di iniziare.',
    },
    {
      etichetta: 'Cerca concorrenti',
      richiesta:
        'Cerca sul web concorrenti reali della mia attività, partendo dalla zona indicata nel piano. Per ognuno indica prezzi, punti di forza e punti deboli solo se li trovi, e proponili come concorrenti da aggiungere.',
      web: true,
    },
    {
      etichetta: 'Confrontami con i concorrenti',
      richiesta:
        'Confronta la mia offerta con i concorrenti elencati. Dove sono più debole? Completa le voci dei concorrenti in cui manca il motivo per scegliere me.',
    },
    {
      etichetta: 'Come verifico la domanda?',
      richiesta:
        'Proponi tre verifiche economiche della domanda, fattibili in due settimane, con un risultato misurabile per proseguire e uno per fermarsi, costo, scadenza e spesa che sbloccano. Aggiungile come ipotesi da verificare.',
    },
  ],
  asset: [
    {
      etichetta: 'Trova asset che non vedo',
      richiesta:
        'Aiutami a trovare asset che potrei avere e non ho elencato: competenze, relazioni, strumenti, dati. Fammi prima due o tre domande, poi proponi le voci.',
    },
    {
      etichetta: 'Quali strumenti e competenze servono?',
      richiesta:
        'Quali strumenti e competenze mancano per partire? Proponili come asset da ottenere, dal più importante, dicendo come procurarseli spendendo poco.',
    },
    {
      etichetta: 'Come ottengo ciò che manca?',
      richiesta:
        'Per ogni asset ancora da ottenere proponi il modo più semplice ed economico per averlo e aggiorna la voce.',
    },
  ],
  opportunita: [
    {
      etichetta: 'Trova opportunità',
      richiesta:
        'Proponi cinque opportunità non ancora elencate, collegandole ai miei asset. Dai la priorità a quelle che richiedono poco capitale.',
    },
    {
      etichetta: 'Cerca bandi e tendenze',
      richiesta:
        'Cerca sul web bandi, contributi e tendenze di settore attuali e utili alla mia attività. Indica scadenze e requisiti solo se li trovi.',
      web: true,
    },
    {
      etichetta: 'Come colgo le principali?',
      richiesta:
        'Per le opportunità con priorità più alta proponi un primo passo concreto e completa le voci in cui manca.',
    },
  ],
  rischi: [
    {
      etichetta: 'Trova rischi che mi sfuggono',
      richiesta:
        'Proponi cinque rischi specifici della mia attività non ancora elencati, con impatto, probabilità, una contromisura e un segnale d’allarme misurabile.',
    },
    {
      etichetta: 'Proponi soluzioni',
      richiesta:
        'Per i rischi più pesanti, e per quelli senza contromisura, proponi soluzioni concrete con costo indicativo e, dove manca, un segnale d’allarme misurabile. Aggiorna le voci.',
    },
    {
      etichetta: 'Immagina il fallimento',
      richiesta:
        'Immagina che tra due anni l’attività sia fallita. Racconta le tre cause più probabili guardando il piano e cosa avrei dovuto fare prima.',
    },
  ],
  economico: [
    {
      etichetta: 'Trova costi dimenticati',
      richiesta:
        'Quali costi ho probabilmente dimenticato o sottostimato? Proponili come spese, persone o investimenti da aggiungere e segnala che gli importi sono stime. Indica l’aliquota IVA di ciascuna.',
    },
    {
      etichetta: 'Cerca prezzi e costi tipici',
      richiesta:
        'Cerca sul web prezzi e costi tipici per attività come la mia e confrontali con i miei numeri. Indica le fonti.',
      web: true,
    },
    {
      etichetta: 'Migliora il risultato',
      richiesta:
        'Quali tre leve migliorano di più cassa e utile? Spiega l’effetto usando solo i numeri del piano.',
    },
    {
      etichetta: 'Cosa faccio e cosa compro?',
      richiesta:
        'Quali attività che non sono il cuore del business mi conviene fare in casa e quali affidare a un fornitore? Proponile nella sezione mob con costi stimati per entrambe le opzioni, segnalando che sono stime, e lascia la scelta da decidere.',
    },
  ],
  scenari: [
    {
      etichetta: 'Rendi realistici gli scenari',
      richiesta:
        'Guarda i punti di rottura nei risultati e dimmi quali sono plausibili nel mio settore. Poi valuta se le variazioni di worst e best case sono realistiche per il mio settore e proponi valori diversi dove serve, spiegando perché.',
    },
    {
      etichetta: 'Piano per il worst case',
      richiesta:
        'Prepara un piano d’azione se si avvicina il worst case: tre segnali da controllare nei primi mesi, con una soglia, e cosa fare per ognuno. Tieni conto della perdita massima e della soglia di cassa per fermarsi (sc.fermo), se ci sono. Proponi il testo per il campo sc.piano e aggiungi le scelte come decisioni da prendere.',
    },
  ],
  decisioni: [
    {
      etichetta: 'Cosa devo decidere?',
      richiesta:
        'Quali decisioni importanti devo ancora prendere guardando il piano? Proponile in ordine di urgenza.',
    },
    {
      etichetta: 'Confronta le alternative',
      richiesta:
        'Per la decisione aperta più urgente confronta le alternative con vantaggi, svantaggi e costi. Dimmi quale sceglieresti e perché.',
    },
  ],
  validazione: [
    {
      etichetta: 'Fammi le domande scomode',
      richiesta:
        'Leggi il piano come farebbero una banca, un esperto del settore e uno scettico. Proponi le cinque critiche più difficili come voci della sezione crit, senza scrivere la risposta al posto mio.',
    },
    {
      etichetta: 'Trova ipotesi nascoste',
      richiesta:
        'Quali cose sto dando per scontate? Proponi le ipotesi da verificare da cui dipende il piano, con una prova economica, i risultati per proseguire e per fermarsi, il costo, la scadenza e la spesa che la prova sblocca.',
    },
    {
      etichetta: 'Da dove comincio?',
      richiesta:
        'Metti in ordine i punti aperti e dimmi i primi tre da affrontare questa settimana, con il primo passo di ognuno.',
    },
  ],
  riepilogo: [
    {
      etichetta: 'Scrivi la richiesta',
      richiesta:
        'Proponi una frase per la richiesta: che cosa chiedo, per farne che cosa e che cosa offro in cambio, usando solo i numeri del piano.',
    },
    {
      etichetta: 'Parere da finanziatore',
      richiesta:
        'Leggi tutto il piano come un finanziatore prudente: cosa convince, cosa no, cosa vorresti vedere prima di dare soldi.',
    },
    {
      etichetta: 'Prossime tre mosse',
      richiesta: 'Quali sono le tre mosse più urgenti? Sii concreto.',
    },
  ],
};

export const APPROFONDIMENTI: Record<SezioneGenerale, string> = {
  comp: 'Analizza a fondo questo concorrente: cosa fa meglio di me, dove è vulnerabile e come posso differenziarmi.',
  asset: 'Come posso sfruttare meglio questo asset, o ottenerlo se mi manca? Quali limiti ha?',
  opp: 'Quanto è solida questa opportunità? Cosa serve per coglierla, quanto costa provarci e qual è il primo passo?',
  risk: 'Quali sono le cause, i segnali che lo anticipano e due o tre soluzioni con costo indicativo?',
  dec: 'Confronta le alternative con vantaggi, svantaggi e costi, poi dimmi quale sceglieresti.',
  hyp: 'Come posso verificarla in modo rapido ed economico, e quale risultato la confermerebbe?',
  crit: 'Quanto è fondata questa critica e quale fatto o calcolo mi serve per rispondere?',
};
