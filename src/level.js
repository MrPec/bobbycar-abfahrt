// Die Level: Verlauf der Strecke, Aussehen der Welt und was auf dem Weg liegt.
// Ein neues Level ist ein weiterer Eintrag in LEVEL – mehr braucht es nicht.

export const LEVEL = [
  {
    id: 'wiese',
    name: 'Sommerwiese',
    symbol: '🌼',
    saat: 20261206, // Startwert für den Zufall: gleiche Zahl = gleiche Strecke
    bahn: {
      len: 1500, // Meter bis ins Ziel
      gefaelle: 0.16,
      kurven: [[9, 38, 0.6], [5, 17, 1.9], [3.5, 71, 4.0]], // Ausschlag (m), Länge, Versatz
      wellen: [[2.6, 45, 1.0], [1.1, 17, 2.2]], // Kuppen und Senken
      bruecken: [0.51], // Anteil der Strecke, an dem eine Brücke über eine Schlucht führt
    },
    schanzen: [0.18, 0.4, 0.62, 0.84], // Anteil der Strecke
    // Was wie oft vorkommt
    arten: { stein: 2.6, stamm: 2.4, igel: 2, schaf: 2, pfuetze: 2, oel: 3.2, matsch: 1.5, maulwurf: 2, turbo: 2.2 },
    luecke: [46, 34], // Abstand zwischen Hindernissen am Start und kurz vor dem Ziel
    wertung: { drei: 82, zwei: 105 }, // Sekunden für drei bzw. zwei Sterne
    abseits: 'Zurück auf den Weg – auf der Wiese bist du langsam!',
    thema: {
      deko: 'sommer',
      himmel: ['#3b97f5', '#9dd6ff', '#cfeeff'],
      nebel: 0xcfeeff,
      nebelWeit: [90, 400],
      licht: { oben: 0xffffff, unten: 0xb9e29a, hell: 1.9, sonne: 0xfff1d6, sonneHell: 1.9 },
      boden: { grund: '#7ccf5c', streifen: '#88d968', halme: ['#63b84b', '#9ce57c'], fern: [0.6, 0.84, 0.86] },
      weg: { grund: '#efd7a2', flecken: ['#dcc086', '#f8e8bd'], kiesel: '#c9b592', rand: '#c59a5e', kante: '#a97d47' },
      baumTon: [0xffffff, 0xf0ffd6, 0xd8f5e2, 0xfff6c8],
      blumenTon: [0xffffff, 0xfff27a, 0xff9ecb, 0xffb347, 0xc9a7ff, 0xff7a7a],
      berge: 0x8fb4ec,
      wasser: { farbe: '#4fb4f2', wellen: '#b4e6ff', eis: false }, // der Bach unter der Brücke
      bruecke: { planken: [0xc48a52, 0xb57b45, 0xd29a61], gelaender: 0xe0563f, balken: 0x8a5c3a, schnee: false },
      kappe: 0.24, // so weit reicht der Schnee an den Bergen herunter
      // Was durch die Luft schwebt: im Sommer ein paar Pusteblumen-Flöckchen
      flocken: { n: 70, farbe: 0xfffbe6, groesse: 0.1, fall: 0.25, wind: 0.9 },
      staub: { weg: [0xe6cf9c], abseits: [0x7ccf5c, 0x7ccf5c, 0x9b6b43] },
      muetze: false,
      musik: 'sommer',
    },
  },
  {
    id: 'schnee',
    name: 'Schneeberg',
    symbol: '⛄',
    saat: 20261224,
    bahn: {
      len: 1800,
      gefaelle: 0.18,
      kurven: [[10, 41, 2.1], [6, 16.5, 0.4], [4, 83, 1.2]],
      wellen: [[3.0, 52, 0.3], [1.3, 21, 1.4]],
      bruecken: [0.57],
    },
    schanzen: [0.13, 0.3, 0.48, 0.66, 0.84],
    arten: { schneeball: 2.6, schneestamm: 2.4, pinguin: 2.2, schneemann: 2.2, eis: 3.6, turbo: 2.2 },
    luecke: [42, 30],
    wertung: { drei: 94, zwei: 120 },
    abseits: 'Zurück auf die Bahn – im Tiefschnee bist du langsam!',
    thema: {
      deko: 'winter',
      himmel: ['#4d86cf', '#b4d5f3', '#e9f4fd'],
      nebel: 0xe9f4fd,
      nebelWeit: [70, 340],
      licht: { oben: 0xffffff, unten: 0xc9ddff, hell: 2.0, sonne: 0xfff3dc, sonneHell: 1.7 },
      boden: { grund: '#f5faff', streifen: '#e7f1fc', halme: ['#d2e3f6', '#ffffff'], fern: [0.72, 0.82, 0.96] },
      weg: { grund: '#bcd9ee', flecken: ['#a9cbe5', '#d6eaf8'], kiesel: '#97bcd9', rand: '#7fa8c9', kante: '#5f8cb1' },
      baumTon: [0xffffff, 0xeef7ff, 0xe3f0f6, 0xf7fbff],
      blumenTon: [0xffffff, 0xe8f3ff, 0xd9eaff],
      berge: 0xa7c0e6,
      wasser: { farbe: '#a9d8f3', wellen: '#ffffff', eis: true }, // zugefroren
      bruecke: { planken: [0xb98a5e, 0xa97b50, 0xc79a6c], gelaender: 0xd24b3a, balken: 0x7a5236, schnee: true },
      kappe: 0.45,
      flocken: { n: 650, farbe: 0xffffff, groesse: 0.17, fall: 2.4, wind: 1.6 },
      staub: { weg: [0xffffff, 0xdcefff], abseits: [0xffffff, 0xeaf4ff] },
      muetze: true,
      musik: 'winter',
    },
  },
];
