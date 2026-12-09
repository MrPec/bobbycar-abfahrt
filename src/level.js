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
      // Besondere Abschnitte: bei = Anteil der Strecke, lang = Meter.
      //   steil: fällt zusätzlich um „hoch“ Meter · schlucht: Felswände beidseits, enge Kurve mit Ausschlag „kurve“
      //   klippe: Abgrund auf einer Seite (seite: 1 = rechts), „tiefe“ Meter tief
      abschnitte: [
        { art: 'steil', bei: 0.2267, lang: 60, hoch: 11 },
        { art: 'schlucht', bei: 0.32, lang: 110, kurve: 8 },
        { art: 'klippe', bei: 0.7033, lang: 120, seite: 1, tiefe: 18 },
      ],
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
      fels: 0xa9a297, // Farbe der Felswände
      retter: 'wolke', // wer einen aus dem Abgrund zurück auf den Weg hebt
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
      abschnitte: [
        { art: 'klippe', bei: 0.0556, lang: 130, seite: -1, tiefe: 24 },
        { art: 'schlucht', bei: 0.2044, lang: 110, kurve: 10 },
        { art: 'klippe', bei: 0.3417, lang: 170, seite: 1, tiefe: 30 },
        { art: 'steil', bei: 0.6944, lang: 75, hoch: 22 },
      ],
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
      fels: 0x8296b3,
      retter: 'wolke',
      fahrzeug: 'schlitten', // im Schnee wird gerodelt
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
      abschnitte: [
        { art: 'schlucht', bei: 0.1879, lang: 150, kurve: 12 },
        { art: 'klippe', bei: 0.4958, lang: 160, seite: -1, tiefe: 28 },
        { art: 'steil', bei: 0.6727, lang: 70, hoch: 20 },
      ],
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
      fels: 0xc47f4a,
      retter: 'teppich',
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
      bruecken: [0.3, 0.7], // zwei Brücken über Lavaströme,
      abschnitte: [
        { art: 'klippe', bei: 0.1714, lang: 170, seite: 1, tiefe: 28 },
        { art: 'steil', bei: 0.34, lang: 75, hoch: 22 },
        { art: 'schlucht', bei: 0.7189, lang: 120, kurve: 11 },
      ],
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
      fels: 0x6f5d54,
      retter: 'wolke',
      marken: [
        ['huette', 0.025, 1, 12], ['totem', 0.04, -1, 8], ['vulkan', 0.11, -1, 72], ['totem', 0.2, 1, 8.5],
        ['huette', 0.24, -1, 13, 1, 0.3], ['vulkan', 0.42, 1, 68, 1.2], ['huette', 0.5, 1, 12], ['huette', 0.515, 1, 20, 0.85, -0.4],
        ['totem', 0.52, -1, 8], ['vulkan', 0.6, -1, 76, 0.9], ['totem', 0.78, 1, 8], ['totem', 0.785, -1, 8],
        ['vulkan', 0.88, 1, 70, 1.1], ['huette', 0.95, -1, 12],
      ],
    },
  },
  {
    id: 'mond',
    name: 'Mondfahrt',
    symbol: '🚀',
    saat: 20270321,
    schwerkraft: 0.7, // auf dem Mond springt man höher und weiter
    bahn: {
      len: 1700,
      gefaelle: 0.165,
      kurven: [[10, 47, 0.9], [5.5, 18, 2.8], [3.5, 77, 1.6]],
      wellen: [[3.2, 61, 1.3], [1.0, 23, 0.4]],
      bruecken: [0.52],
      abschnitte: [
        { art: 'klippe', bei: 0.1894, lang: 170, seite: -1, tiefe: 30 },
        { art: 'steil', bei: 0.4118, lang: 80, hoch: 24 },
        { art: 'schlucht', bei: 0.7235, lang: 120, kurve: 11 },
      ],
    },
    schanzen: [0.14, 0.34, 0.68, 0.86],
    arten: { mondstein: 2.4, rohr: 2.2, rover: 2, alien: 2, satellit: 1.6, wurm: 2, krater: 2.4, schleim: 2.2, turbo: 2.2 },
    luecke: [50, 38], // mehr Abstand: die Sprünge sind länger
    wertung: { drei: 89, zwei: 113 },
    abseits: 'Zurück auf die Piste – im Mondstaub bist du langsam!',
    thema: {
      deko: 'mond',
      dichte: 0.16,
      laubAnteil: 0.6,
      buesche: 0.2,
      pilze: 0.1,
      himmel: ['#05060f', '#0b0d22', '#1a1c3a'],
      nebel: 0x15172e,
      nebelWeit: [110, 430],
      licht: { oben: 0xffffff, unten: 0x9a9fc4, hell: 1.7, sonne: 0xfffaf0, sonneHell: 1.9 },
      boden: { grund: '#b3b7c6', streifen: '#bcc0ce', halme: ['#8f93a3', '#d5d9e4'], fern: [0.62, 0.64, 0.8], muster: 'krater' },
      weg: { grund: '#d2d6e4', flecken: ['#c2c6d6', '#e3e6f0'], kiesel: '#a9adbe', rand: '#ff8a3a', kante: '#c9601e' },
      baumTon: [0xffffff, 0xe6f6ff, 0xf0e6ff, 0xe6fff6],
      blumenTon: [0x7fe9ff, 0xc79bff, 0xfff27a, 0x9fffd0],
      berge: 0x8c90a8,
      kulisse: 'weltall',
      wolken: false,
      gestirn: { farbe: 0xfffbe0, hof: 0xfff6c9, gross: 0.8 },
      // im Tal unter der Brücke fließt leuchtender Schleim
      wasser: { farbe: '#6fe04a', wellen: '#d6ff9a', eis: false, leuchtet: true, ruf: 'Igitt – Schleim!', spritzer: [0x7fe04a, 0xc9ff8a, 0x2f9a2f] },
      bruecke: { planken: [0xc9ced9, 0xb9bfcc, 0xd9dde6], gelaender: 0xff8a3a, balken: 0x6f7386, schnee: false },
      kappe: 0,
      flocken: { n: 90, farbe: 0xffffff, groesse: 0.06, fall: 0.05, wind: 0.3 }, // Sternenstaub
      staub: { weg: [0xe3e6ef, 0xc9ced9], abseits: [0xb3b7c6, 0x8f93a3] },
      muetze: false,
      helm: 0xf3f5fa, // Raumfahrerhelm
      musik: 'mond',
      fels: 0x7f8398,
      retter: 'ufo',
      marken: [
        ['flagge', 0.02, 1, 8], ['station', 0.05, -1, 17], ['rakete', 0.1, 1, 20], ['mondkrater', 0.13, -1, 22], ['schuessel', 0.19, -1, 10],
        ['ufo', 0.25, 1, 15], ['mondkrater', 0.29, 1, 30, 1.3], ['rakete', 0.37, -1, 22, 1.2], ['schuessel', 0.42, 1, 10], ['station', 0.47, 1, 20, 1, 0.3],
        ['ufo', 0.58, -1, 16, 1.2], ['mondkrater', 0.62, 1, 20], ['flagge', 0.64, -1, 8], ['rakete', 0.72, 1, 19], ['schuessel', 0.77, -1, 10, 1.2],
        ['mondkrater', 0.8, -1, 26, 1.2], ['ufo', 0.9, 1, 15], ['station', 0.95, -1, 17], ['flagge', 0.985, 1, 8],
      ],
    },
  },
  {
    id: 'riff',
    name: 'Korallenriff',
    symbol: '🐙',
    saat: 20270418,
    bahn: {
      len: 1600,
      gefaelle: 0.16,
      kurven: [[9.5, 40, 2.4], [5.5, 16, 0.9], [4, 69, 3.1]],
      wellen: [[2.9, 49, 2.6], [1.1, 18, 1.0]],
      bruecken: [0.48],
      abschnitte: [
        { art: 'schlucht', bei: 0.2281, lang: 120, kurve: 10 },
        { art: 'steil', bei: 0.5363, lang: 65, hoch: 18 },
        { art: 'klippe', bei: 0.6825, lang: 160, seite: 1, tiefe: 30 },
      ],
    },
    schanzen: [0.16, 0.36, 0.63, 0.83],
    arten: { seeigel: 2.4, mast: 2.3, kugelfisch: 2.1, krake: 1.8, qualle: 2, aal: 2, algen: 2.3, tinte: 2.2, blubber: 1.8, turbo: 2.2 },
    luecke: [44, 32],
    wertung: { drei: 86, zwei: 109 },
    abseits: 'Zurück auf den Weg – im Seegras bist du langsam!',
    thema: {
      deko: 'meer',
      dichte: 0.4,
      laubAnteil: 0.5,
      buesche: 0.3,
      pilze: 0.08,
      himmel: ['#9fe8f5', '#3fb0e0', '#1f8fcf'],
      nebel: 0x1f8fcf,
      nebelWeit: [45, 270],
      licht: { oben: 0xe6fdff, unten: 0x4fa8d0, hell: 2.0, sonne: 0xe0f8ff, sonneHell: 1.5 },
      boden: { grund: '#ecdca6', streifen: '#f2e4b4', halme: ['#d6c388', '#fff3cc'], fern: [0.6, 0.86, 1.0], muster: 'rippel' },
      weg: { grund: '#fdf4d6', flecken: ['#f0e4bc', '#ffffff'], kiesel: '#e0cfa0', rand: '#ff8f7a', kante: '#d9665a' },
      baumTon: [0xffffff, 0xffe6f0, 0xe6f6ff, 0xfff0d6],
      blumenTon: [0xff8a5a, 0xff6f9a, 0xffc93c, 0xc79bff, 0xff5a4a],
      berge: 0x1a78b4,
      kulisse: 'meer',
      wolken: false,
      gestirn: false,
      // im Graben unter der Brücke wuchert Seegras
      wasser: { farbe: '#2f9a5a', wellen: '#7fd68a', eis: false, ruf: 'Seegras – das bremst!', spritzer: [0x3fa85a, 0x7fd68a, 0x1f6a3a] },
      bruecke: { planken: [0xc9a878, 0xb99868, 0xd9b888], gelaender: 0xff8f7a, balken: 0x8a6a48, schnee: false },
      kappe: 0,
      flocken: { n: 240, farbe: 0xe6fbff, groesse: 0.11, fall: -1.3, wind: 0.5 }, // Luftblasen steigen auf
      staub: { weg: [0xffffff, 0xdff8ff], abseits: [0xecdca6, 0xffffff, 0x3fa85a] },
      muetze: false,
      helm: 0xe0a83a, // Taucherglocke
      musik: 'riff',
      fels: 0xcf8296,
      retter: 'blase',
      fahrzeug: 'delfin', // unter Wasser reitet man auf einem Delfin
      marken: [
        ['truhe', 0.025, -1, 9], ['riesenmuschel', 0.04, 1, 9], ['wrack', 0.085, 1, 24], ['fische', 0.12, -1, 9], ['anker', 0.17, -1, 9],
        ['uboot', 0.22, 1, 14], ['ruine', 0.27, -1, 13], ['fische', 0.31, 1, 10], ['riesenmuschel', 0.4, -1, 9, 1.2], ['truhe', 0.43, 1, 9],
        ['wrack', 0.56, -1, 25, 1.1, 0.2], ['anker', 0.6, 1, 9], ['fische', 0.66, 1, 9, 1.2], ['ruine', 0.7, 1, 13, 1, -0.3], ['uboot', 0.76, -1, 14],
        ['riesenmuschel', 0.8, 1, 9], ['fische', 0.87, -1, 9], ['truhe', 0.9, 1, 9], ['wrack', 0.95, 1, 24], ['anker', 0.98, -1, 9],
      ],
    },
  },
  {
    id: 'nacht',
    name: 'Geisterwald',
    symbol: '👻',
    saat: 20271031,
    bahn: {
      len: 1650,
      gefaelle: 0.165,
      kurven: [[10.5, 43, 1.7], [6, 17.5, 3.4], [3.5, 80, 0.5]],
      wellen: [[2.7, 47, 1.9], [1.2, 20, 0.2]],
      bruecken: [0.4],
      abschnitte: [
        { art: 'schlucht', bei: 0.1952, lang: 120, kurve: 11 },
        { art: 'klippe', bei: 0.4194, lang: 160, seite: -1, tiefe: 28 },
        { art: 'steil', bei: 0.6436, lang: 75, hoch: 22 },
      ],
    },
    schanzen: [0.13, 0.3, 0.6, 0.82],
    arten: { kuerbis: 2.5, zaun: 2.3, katze: 2.1, gespenst: 2, scheuche: 1.7, geistlein: 2, laub: 2.6, netz: 2.2, pfuetze: 1.5, turbo: 2.2 },
    luecke: [45, 33],
    wertung: { drei: 87, zwei: 109 },
    abseits: 'Zurück auf den Weg – im dunklen Wald bist du langsam!',
    thema: {
      deko: 'nacht',
      dichte: 0.44,
      laubAnteil: 0.5,
      buesche: 0.22,
      pilze: 0.14, // Kürbislaternen am Wegrand
      himmel: ['#080a24', '#1a1c4a', '#3a3270'],
      nebel: 0x2a2a5c,
      nebelWeit: [55, 300],
      licht: { oben: 0xb9c4ff, unten: 0x5a5a9a, hell: 1.5, sonne: 0xcfd8ff, sonneHell: 1.2 },
      boden: { grund: '#3f7a5e', streifen: '#46846a', halme: ['#2f6a4e', '#5f9a7a'], fern: [0.6, 0.62, 0.9] },
      weg: { grund: '#b9aed6', flecken: ['#a79bc8', '#cfc6e6'], kiesel: '#8f84b0', rand: '#6a5f96', kante: '#4a4070' },
      baumTon: [0xffffff, 0xe6e0ff, 0xd6f0e6, 0xfff0d6],
      blumenTon: [0x7fffd0, 0xa0c8ff, 0xd0a0ff, 0xfff0a0],
      berge: 0x3a3a78,
      kulisse: 'nacht',
      wolken: 0x4a4a8a,
      gestirn: { farbe: 0xfff6d0, hof: 0xdfe6ff, gross: 1.5, ort: [-300, 255, -1150], flecken: [[-18, 14, 13], [16, -10, 9], [8, 26, 6], [-22, -22, 7]] }, // Vollmond
      wasser: { farbe: '#3f5fa8', wellen: '#c9d6ff', eis: false },
      bruecke: { planken: [0xa98a6a, 0x997a5a, 0xb99a7a], gelaender: 0x7a4fa8, balken: 0x5a4a66, schnee: false },
      kappe: 0,
      flocken: { n: 130, farbe: 0xe6ff7a, groesse: 0.12, fall: 0.05, wind: 0.25 }, // Glühwürmchen
      staub: { weg: [0xcfc6e6, 0xb9aed6], abseits: [0x3f7a5e, 0x3f7a5e, 0x5a4a66] },
      muetze: false,
      lampe: 14, // Helligkeit der Laterne am Auto
      musik: 'nacht',
      fels: 0x55517f,
      retter: 'geist',
      marken: [
        ['laterne', 0.012, 1, 6.5], ['laterne', 0.012, -1, 6.5], ['kuerbisse', 0.04, -1, 9], ['spukhaus', 0.08, 1, 17], ['eulenbaum', 0.13, -1, 9],
        ['laterne', 0.17, 1, 6.5], ['kuerbisse', 0.21, 1, 9, 1.2], ['laterne', 0.26, -1, 6.5], ['eulenbaum', 0.33, 1, 10, 1.1], ['spukhaus', 0.36, -1, 18, 1.1],
        ['laterne', 0.45, 1, 6.5], ['kuerbisse', 0.5, -1, 9], ['laterne', 0.55, -1, 6.5], ['eulenbaum', 0.64, -1, 9], ['spukhaus', 0.68, 1, 17, 1, -0.3],
        ['laterne', 0.73, 1, 6.5], ['kuerbisse', 0.77, 1, 9], ['laterne', 0.84, -1, 6.5], ['eulenbaum', 0.88, 1, 9, 1.2], ['spukhaus', 0.93, -1, 17],
        ['kuerbisse', 0.965, 1, 8, 0.9], ['laterne', 0.99, 1, 6.5], ['laterne', 0.99, -1, 6.5],
      ],
    },
  },
];
