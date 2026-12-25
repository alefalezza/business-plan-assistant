/* Domande pronte per il consulente: azioni guidate di ogni passo e approfondimento di una voce. */

import type { GeneralSection } from '../../shared/schema/sections.ts';
import type { Step } from '../../shared/steps.ts';

export interface PromptAction {
  label: string;
  request: string;
  /** Cerca sul web anche se la persona non l'ha chiesto. */
  web?: boolean;
}

export const ACTIONS: Record<Step, PromptAction[]> = {
  idea: [
    {
      label: 'Intervistami sull’idea',
      request:
        'Intervistami per mettere a fuoco l’idea. Fai una sola domanda alla volta, partendo da ciò che nel piano è vuoto o vago. Quando una mia risposta basta, proponi il testo per il campo corrispondente e passa alla domanda successiva.',
    },
    {
      label: 'Trova i punti deboli',
      request: 'Quali sono i tre punti più deboli dell’idea? Per ognuno spiega perché e cosa potrei fare.',
    },
    {
      label: 'Proponi varianti',
      request:
        'Proponi tre varianti concrete dell’idea adatte a un piccolo business, con vantaggi e svantaggi di ognuna.',
    },
    {
      label: 'Come parto con poco?',
      request:
        'Aiutami a partire con il minor capitale possibile. Dimmi qual è la versione più piccola con cui posso iniziare a vendere, che cosa posso rinviare e come passare al tempo pieno per gradi. Non intaccare la riserva di cassa e resta entro la perdita massima. Se manca un dato essenziale, fammi prima una domanda.',
    },
  ],
  market: [
    {
      label: 'Prepara le interviste',
      request:
        'Prepara una traccia di sette domande per parlare con i potenziali clienti. Chiedi cosa hanno fatto e speso finora, non se l’idea piace. Poi proponi una prova economica della domanda e la soglia da raggiungere, da fissare prima di iniziare.',
    },
    {
      label: 'Cerca concorrenti',
      request:
        'Cerca sul web concorrenti reali della mia attività, partendo dalla zona indicata nel piano. Per ognuno indica prezzi, punti di forza e punti deboli solo se li trovi, e proponili come concorrenti da aggiungere.',
      web: true,
    },
    {
      label: 'Confrontami con i concorrenti',
      request:
        'Confronta la mia offerta con i concorrenti elencati. Dove sono più debole? Completa le voci dei concorrenti in cui manca il motivo per scegliere me.',
    },
    {
      label: 'Come verifico la domanda?',
      request:
        'Proponi tre verifiche economiche della domanda, fattibili in due settimane, con un risultato misurabile per proseguire e uno per fermarsi, costo, scadenza e spesa che sbloccano. Aggiungile come ipotesi da verificare.',
    },
  ],
  assets: [
    {
      label: 'Trova asset che non vedo',
      request:
        'Aiutami a trovare asset che potrei avere e non ho elencato: competenze, relazioni, strumenti, dati. Fammi prima due o tre domande, poi proponi le voci.',
    },
    {
      label: 'Quali strumenti e competenze servono?',
      request:
        'Quali strumenti e competenze mancano per partire? Proponili come asset da ottenere, dal più importante, dicendo come procurarseli spendendo poco.',
    },
    {
      label: 'Come ottengo ciò che manca?',
      request:
        'Per ogni asset ancora da ottenere proponi il modo più semplice ed economico per averlo e aggiorna la voce.',
    },
  ],
  opportunities: [
    {
      label: 'Trova opportunità',
      request:
        'Proponi cinque opportunità non ancora elencate, collegandole ai miei asset. Dai la priorità a quelle che richiedono poco capitale.',
    },
    {
      label: 'Cerca bandi e tendenze',
      request:
        'Cerca sul web bandi, contributi e tendenze di settore attuali e utili alla mia attività. Indica scadenze e requisiti solo se li trovi.',
      web: true,
    },
    {
      label: 'Come colgo le principali?',
      request:
        'Per le opportunità con priorità più alta proponi un primo passo concreto e completa le voci in cui manca.',
    },
  ],
  risks: [
    {
      label: 'Trova rischi che mi sfuggono',
      request:
        'Proponi cinque rischi specifici della mia attività non ancora elencati, con impatto, probabilità, una contromisura e un segnale d’allarme misurabile.',
    },
    {
      label: 'Proponi soluzioni',
      request:
        'Per i rischi più pesanti, e per quelli senza contromisura, proponi soluzioni concrete con costo indicativo e, dove manca, un segnale d’allarme misurabile. Aggiorna le voci.',
    },
    {
      label: 'Immagina il fallimento',
      request:
        'Immagina che tra due anni l’attività sia fallita. Racconta le tre cause più probabili guardando il piano e cosa avrei dovuto fare prima.',
    },
  ],
  economics: [
    {
      label: 'Trova costi dimenticati',
      request:
        'Quali costi ho probabilmente dimenticato o sottostimato? Proponili come spese, persone o investimenti da aggiungere e segnala che gli importi sono stime. Indica l’aliquota IVA di ciascuna.',
    },
    {
      label: 'Cerca prezzi e costi tipici',
      request:
        'Cerca sul web prezzi e costi tipici per attività come la mia e confrontali con i miei numeri. Indica le fonti.',
      web: true,
    },
    {
      label: 'Migliora il risultato',
      request:
        'Quali tre leve migliorano di più cassa e utile? Spiega l’effetto usando solo i numeri del piano.',
    },
    {
      label: 'Cosa faccio e cosa compro?',
      request:
        'Quali attività che non sono il cuore del business mi conviene fare in casa e quali affidare a un fornitore? Proponile nella sezione makeOrBuy con costi stimati per entrambe le opzioni, segnalando che sono stime, e lascia la scelta da decidere.',
    },
  ],
  scenarios: [
    {
      label: 'Rendi realistici gli scenari',
      request:
        'Guarda i punti di rottura nei risultati e dimmi quali sono plausibili nel mio settore. Poi valuta se le variazioni di worst e best case sono realistiche per il mio settore e proponi valori diversi dove serve, spiegando perché.',
    },
    {
      label: 'Piano per il worst case',
      request:
        'Prepara un piano d’azione se si avvicina il worst case: tre segnali da controllare nei primi mesi, con una soglia, e cosa fare per ognuno. Tieni conto della perdita massima e della soglia di cassa per fermarsi (scenarios.stopCash), se ci sono. Proponi il testo per il campo scenarios.contingencyPlan e aggiungi le scelte come decisioni da prendere.',
    },
  ],
  decisions: [
    {
      label: 'Cosa devo decidere?',
      request:
        'Quali decisioni importanti devo ancora prendere guardando il piano? Proponile in ordine di urgenza.',
    },
    {
      label: 'Confronta le alternative',
      request:
        'Per la decisione aperta più urgente confronta le alternative con vantaggi, svantaggi e costi. Dimmi quale sceglieresti e perché.',
    },
    {
      label: 'Quali adempimenti mi servono?',
      request:
        'Cerca sul web, su siti ufficiali italiani, gli adempimenti, i permessi e gli incentivi attuali per aprire la mia attività, partendo dalla zona indicata nel piano. Mettili in ordine, con la fonte e la data. Segnala ciò che va controllato prima di aprire la partita IVA e ciò che va confermato da un commercialista.',
      web: true,
    },
  ],
  validation: [
    {
      label: 'Fammi le domande scomode',
      request:
        'Leggi il piano come farebbero una banca, un esperto del settore e uno scettico. Proponi le cinque critiche più difficili come voci della sezione objections, senza scrivere la risposta al posto mio.',
    },
    {
      label: 'Trova ipotesi nascoste',
      request:
        'Quali cose sto dando per scontate? Proponi le ipotesi da verificare da cui dipende il piano, con una prova economica, i risultati per proseguire e per fermarsi, il costo, la scadenza e la spesa che la prova sblocca.',
    },
    {
      label: 'Da dove comincio?',
      request:
        'Metti in ordine i punti aperti e dimmi i primi tre da affrontare questa settimana, con il primo passo di ognuno.',
    },
  ],
  summary: [
    {
      label: 'Scrivi la richiesta',
      request:
        'Proponi una frase per la richiesta: che cosa chiedo, per farne che cosa e che cosa offro in cambio, usando solo i numeri del piano.',
    },
    {
      label: 'Parere da finanziatore',
      request:
        'Leggi tutto il piano come un finanziatore prudente: cosa convince, cosa no, cosa vorresti vedere prima di dare soldi.',
    },
    {
      label: 'Prossime tre mosse',
      request: 'Quali sono le tre mosse più urgenti? Sii concreto.',
    },
  ],
};

export const DEEP_DIVES: Record<GeneralSection, string> = {
  competitors:
    'Analizza a fondo questo concorrente: cosa fa meglio di me, dove è vulnerabile e come posso differenziarmi.',
  assets: 'Come posso sfruttare meglio questo asset, o ottenerlo se mi manca? Quali limiti ha?',
  opportunities:
    'Quanto è solida questa opportunità? Cosa serve per coglierla, quanto costa provarci e qual è il primo passo?',
  risks: 'Quali sono le cause, i segnali che lo anticipano e due o tre soluzioni con costo indicativo?',
  decisions: 'Confronta le alternative con vantaggi, svantaggi e costi, poi dimmi quale sceglieresti.',
  hypotheses: 'Come posso verificarla in modo rapido ed economico, e quale risultato la confermerebbe?',
  objections: 'Quanto è fondata questa critica e quale fatto o calcolo mi serve per rispondere?',
};
