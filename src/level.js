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
      // Bauten am Wegrand: [Art, Anteil der Strecke, Seite, Abstand vom Weg, Größe, Drehung]
      marken: [
        ['muehle', 0.06, 1, 15], ['heu', 0.1, -1, 9], ['scheune', 0.22, -1, 18], ['heu', 0.235, -1, 30, 1, 1.2],
        ['muehle', 0.36, -1, 16, 1.1], ['heu', 0.45, 1, 10], ['scheune', 0.66, 1, 17], ['heu', 0.68, 1, 28, 0.9, 0.7],
        ['muehle', 0.8, 1, 15], ['heu', 0.92, -1, 9],
      ],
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
      marken: [
        ['blockhaus', 0.05, -1, 14], ['iglu', 0.12, 1, 11], ['iglu', 0.26, -1, 11], ['blockhaus', 0.36, 1, 15],
        ['iglu', 0.44, 1, 10, 1.15], ['blockhaus', 0.68, -1, 14, 1, 0.3], ['iglu', 0.76, 1, 11], ['iglu', 0.77, 1, 19, 0.8],
        ['blockhaus', 0.9, 1, 15],
      ],
    },
  },
  {
    id: 'wueste',
    name: 'Pyramidental',
    symbol: '🐪',
    saat: 20270115,
    bahn: {
      len: 1650,
      gefaelle: 0.165,
      kurven: [[11, 44, 3.3], [5, 19, 1.1], [3, 67, 0.2]],
      wellen: [[3.4, 58, 2.0], [1.2, 19, 0.6]],
      bruecken: [0.44],
    },
    schanzen: [0.15, 0.33, 0.6, 0.8],
    arten: { fels: 2.4, saeule: 2.4, skorpion: 2, kaktus: 2, kamel: 1.6, erdmann: 2, treibsand: 2.4, oel: 2, turbo: 2.2 },
    luecke: [44, 32],
    wertung: { drei: 87, zwei: 110 },
    abseits: 'Zurück auf den Weg – im tiefen Sand bist du langsam!',
    thema: {
      deko: 'wueste',
      dichte: 0.14, // wie viel am Wegrand wächst – in der Wüste wenig
      laubAnteil: 0.45, // Palmen gegenüber Kakteen
      buesche: 0.12,
      himmel: ['#2f8fe8', '#8fd0f5', '#fbe9bf'],
      nebel: 0xfbe9bf,
      nebelWeit: [100, 430],
      licht: { oben: 0xffffff, unten: 0xf2c98a, hell: 2.0, sonne: 0xfff0cc, sonneHell: 2.1 },
      boden: { grund: '#f0cf85', streifen: '#f6d994', halme: ['#e0b96a', '#fbe6ab'], fern: [1.0, 0.93, 0.8] },
      weg: { grund: '#d98f5a', flecken: ['#c97d4a', '#e6a672'], kiesel: '#b56a3c', rand: '#a85a30', kante: '#8a4524' },
      baumTon: [0xffffff, 0xf4ffd9, 0xe6f5d0, 0xfff2c4],
      blumenTon: [0xffffff, 0xf2e6a0, 0xd9e68a],
      berge: 0xe0a070,
      kulisse: 'pyramiden', // was zusätzlich am Horizont steht
      wasser: { farbe: '#38c6d9', wellen: '#c9f6ff', eis: false }, // ein Fluss durch die Wüste
      bruecke: { planken: [0xd9b47a, 0xc9a268, 0xe6c48c], gelaender: 0x2fa3b5, balken: 0x9b7244, schnee: false },
      kappe: 0,
      flocken: { n: 160, farbe: 0xf6dfa6, groesse: 0.07, fall: 0.5, wind: 3.2 }, // Sandkörner im Wind
      staub: { weg: [0xe6a672, 0xd98f5a], abseits: [0xf0cf85, 0xe0b96a] },
      muetze: false,
      musik: 'wueste',
      marken: [
        ['zelt', 0.022, -1, 12], ['zelt', 0.03, -1, 19, 0.8, 0.5], ['pyramide', 0.075, 1, 78], ['obelisk', 0.1, -1, 9],
        ['saeulen', 0.17, 1, 13], ['sphinx', 0.235, -1, 34], ['pyramide', 0.27, -1, 92, 1.25], ['obelisk', 0.36, 1, 10],
        ['stufen', 0.385, 1, 70], ['zelt', 0.5, 1, 14], ['saeulen', 0.56, -1, 12, 1, 0.4], ['pyramide', 0.63, 1, 84, 0.9],
        ['sphinx', 0.7, 1, 30], ['obelisk', 0.76, -1, 9], ['obelisk', 0.765, 1, 9], ['pyramide', 0.86, -1, 80, 1.1],
        ['stufen', 0.93, 1, 66, 0.8], ['zelt', 0.975, -1, 13],
      ],
    },
  },
  {
    id: 'tropen',
    name: 'Vulkaninsel',
    symbol: '🌋',
    saat: 20270214,
    bahn: {
      len: 1750,
      gefaelle: 0.17,
      kurven: [[10, 36, 1.4], [6, 15, 2.6], [4, 90, 0.7]],
      wellen: [[2.8, 40, 0.5], [1.2, 15, 1.9]],
      bruecken: [0.3, 0.7], // zwei Brücken über Lavaströme
    },
    schanzen: [0.12, 0.45, 0.58, 0.86],
    arten: { kokos: 2.4, palmstamm: 2.4, krabbe: 2.2, tiki: 2, schildi: 2, banane: 2.6, lava: 2, pfuetze: 1.5, turbo: 2.2 },
    luecke: [42, 30],
    wertung: { drei: 96, zwei: 121 },
    abseits: 'Zurück auf den Weg – im Dschungel bist du langsam!',
    thema: {
      deko: 'tropen',
      dichte: 0.5,
      laubAnteil: 0.62,
      buesche: 0.3,
      himmel: ['#1f8fe0', '#7fd6f2', '#d9f7ee'],
      nebel: 0xd9f7ee,
      nebelWeit: [85, 380],
      licht: { oben: 0xffffff, unten: 0x9fe0a0, hell: 1.9, sonne: 0xfff0d0, sonneHell: 2.0 },
      boden: { grund: '#3fb85a', streifen: '#4cc468', halme: ['#2fa34a', '#7fe08a'], fern: [0.72, 0.95, 0.9] },
      weg: { grund: '#f5e3b0', flecken: ['#e6d09a', '#fff2cc'], kiesel: '#d9c08a', rand: '#c9a86a', kante: '#a98850' },
      baumTon: [0xffffff, 0xeaffd9, 0xd9f7e2, 0xfff6c8],
      blumenTon: [0xffffff, 0xff9ab4, 0xffc470, 0xff8fdc, 0xfff27a],
      berge: 0x4fae8f,
      kulisse: 'vulkan',
      wasser: { farbe: '#ff7a1f', wellen: '#ffe066', eis: false, lava: true }, // Lava statt Wasser
      bruecke: { planken: [0xd9c27a, 0xc9b068, 0xe6d08c], gelaender: 0x8a5c3a, balken: 0x6e4a2a, schnee: false },
      kappe: 0,
      flocken: { n: 110, farbe: 0xffa02e, groesse: 0.09, fall: -0.6, wind: 0.8 }, // Glutfunken steigen auf
      staub: { weg: [0xf5e3b0, 0xe6d09a], abseits: [0x3fb85a, 0x3fb85a, 0x7a5230] },
      muetze: false,
      musik: 'tropen',
      marken: [
        ['huette', 0.025, 1, 12], ['totem', 0.04, -1, 8], ['vulkan', 0.11, -1, 72], ['totem', 0.2, 1, 8.5],
        ['huette', 0.24, -1, 13, 1, 0.3], ['vulkan', 0.42, 1, 68, 1.2], ['huette', 0.5, 1, 12], ['huette', 0.515, 1, 20, 0.85, -0.4],
        ['totem', 0.52, -1, 8], ['vulkan', 0.6, -1, 76, 0.9], ['totem', 0.78, 1, 8], ['totem', 0.785, -1, 8],
        ['vulkan', 0.88, 1, 70, 1.1], ['huette', 0.95, -1, 12],
      ],
    },
  },
];
