// Alle Geräusche und die kleine Melodie entstehen direkt im Browser – keine Tondateien.

let ctx = null;
let master = null;
let muted = false;
let roll = null;
let wind = null;
let rosa = null; // vier Sekunden Rauschen – für den Fahrtwind und alles, was vorbeirauscht
let musikTimer = null;

/** Muss nach einem Klick oder Tastendruck aufgerufen werden, sonst bleibt der Browser stumm. */
export function start() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.6;
  master.connect(ctx.destination);

  // Rollgeräusch der Plastikräder: Rauschen durch einen Filter
  const len = ctx.sampleRate * 2;
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const ch = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    last = (last + 0.05 * (Math.random() * 2 - 1)) / 1.05;
    ch[i] = last * 5;
  }
  const src = ctx.createBufferSource();
  src.buffer = buf;
  src.loop = true;
  const filt = ctx.createBiquadFilter();
  filt.type = 'bandpass';
  filt.frequency.value = 300;
  filt.Q.value = 0.7;
  const g = ctx.createGain();
  g.gain.value = 0;
  src.connect(filt).connect(g).connect(master);
  src.start();
  roll = { filt, g };

  rosa = rosaRauschen(ctx, 4);
  wind = baueWind(ctx, master, rosa);
}

/**
 * Rosa Rauschen: tiefe Töne kräftig, hohe leise – klingt nach Luft statt nach Fernseher ohne Sender.
 * Anfang und Ende sind ineinander geblendet, damit die Schleife nicht knackt.
 */
export function rosaRauschen(c, sek) {
  const n = Math.floor(c.sampleRate * sek);
  const blende = Math.floor(c.sampleRate * 0.25);
  const roh = new Float32Array(n + blende);
  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  let summe = 0;
  for (let i = 0; i < roh.length; i++) {
    const w = Math.random() * 2 - 1;
    b0 = 0.99765 * b0 + w * 0.099046;
    b1 = 0.963 * b1 + w * 0.2965164;
    b2 = 0.57 * b2 + w * 1.0526913;
    roh[i] = b0 + b1 + b2 + w * 0.1848;
    summe += roh[i] * roh[i];
  }
  const mass = 0.3 / Math.sqrt(summe / roh.length);
  const buf = c.createBuffer(1, n, c.sampleRate);
  const ch = buf.getChannelData(0);
  for (let i = 0; i < n; i++) {
    const u = i < blende ? i / blende : 1;
    ch[i] = (roh[i] * u + (i < blende ? roh[n + i] * (1 - u) : 0)) * mass;
  }
  return buf;
}

// Fahrtwind zum Abstimmen: Lautstärke, Tonhöhen (Hz) und wie stark die Böen schwanken
export const WIND_TON = {
  laut: 0.3, // bei vollem Tempo
  schubLaut: 0.1, // kommt im Turbo und im Windschatten dazu
  brausen: [240, 22], // dumpfes Brausen: Grenze = [0] + Tempo × [1]
  pfeifen: [320, 19], // hohles Pfeifen darüber
  pfeifLaut: 1.6,
  pfeifScharf: 5, // je höher, desto deutlicher der Pfeifton
  schubHoch: 380, // so viel höher heult er im Schub
  // Böen: [Schwingungen je Sekunde, Lautstärke ±, Tonhöhe ± in Hundertstel-Halbtönen]
  boeen: [
    [0.17, 0.14, 260],
    [0.43, 0.09, -170],
    [1.1, 0.05, 70],
  ],
};

/**
 * Fahrtwind: ein dumpfes Brausen und darüber ein hohles Pfeifen, beide schwanken langsam wie Böen.
 * Gleichmäßiges helles Rauschen klingt nach Bildschirmschnee, erst das Schwanken macht daraus Wind.
 */
export function baueWind(c, ziel, puffer) {
  const quelle = (tempo, ab) => {
    const s = c.createBufferSource();
    s.buffer = puffer;
    s.loop = true;
    s.playbackRate.value = tempo;
    s.start(0, ab);
    return s;
  };
  const brausen = c.createBiquadFilter();
  brausen.type = 'lowpass';
  brausen.Q.value = 1;
  const pfeifen = c.createBiquadFilter();
  pfeifen.type = 'bandpass';
  pfeifen.Q.value = WIND_TON.pfeifScharf;
  const pfeifLaut = c.createGain();
  pfeifLaut.gain.value = WIND_TON.pfeifLaut;
  const boe = c.createGain();
  const g = c.createGain();
  g.gain.value = 0;
  quelle(1, 0).connect(brausen).connect(boe);
  quelle(0.83, 1.7).connect(pfeifen).connect(pfeifLaut).connect(boe);
  boe.connect(g).connect(ziel);
  for (const [hz, laut, cent] of WIND_TON.boeen) {
    const o = c.createOscillator();
    o.frequency.value = hz;
    const a = c.createGain();
    a.gain.value = laut;
    o.connect(a).connect(boe.gain);
    const b = c.createGain();
    b.gain.value = cent;
    o.connect(b);
    b.connect(pfeifen.detune);
    const d = c.createGain();
    d.gain.value = cent * 0.5;
    o.connect(d);
    d.connect(brausen.detune);
    o.start();
  }
  return {
    /** speed in m/s, schub 0 … 1, t = Zeitpunkt im Audio-Takt */
    setze(speed, schub, t) {
      const w = Math.min(1, Math.max(0, (speed - 6) / 30));
      g.gain.setTargetAtTime(Math.pow(w, 1.6) * WIND_TON.laut + schub * WIND_TON.schubLaut * Math.min(1, speed / 10), t, 0.12);
      brausen.frequency.setTargetAtTime(WIND_TON.brausen[0] + speed * WIND_TON.brausen[1] + schub * WIND_TON.schubHoch * 0.6, t, 0.12);
      pfeifen.frequency.setTargetAtTime(WIND_TON.pfeifen[0] + speed * WIND_TON.pfeifen[1] + schub * WIND_TON.schubHoch, t, 0.12);
    },
  };
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.6;
  return muted;
}

function ton(f1, f2, dur, { type = 'sine', vol = 0.25, delay = 0 } = {}) {
  if (!ctx) return;
  const t = ctx.currentTime + delay;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f1, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master);
  o.start(t);
  o.stop(t + dur + 0.05);
}

function rausch(dur, freq, vol, delay = 0) {
  if (!ctx) return;
  const t = ctx.currentTime + delay;
  const n = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, n, ctx.sampleRate);
  const ch = buf.getChannelData(0);
  for (let i = 0; i < n; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const f = ctx.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.value = freq;
  f.Q.value = 0.8;
  const g = ctx.createGain();
  g.gain.value = vol;
  src.connect(f).connect(g).connect(master);
  src.start(t);
}

/** Etwas rauscht vorbei: Das Rauschen schwillt an, wird heller und fällt wieder ab. */
function wusch(vol, tief, hoch, dur) {
  if (!ctx) return;
  const t = ctx.currentTime;
  const src = ctx.createBufferSource();
  src.buffer = rosa;
  src.loop = true;
  const f = ctx.createBiquadFilter();
  f.type = 'bandpass';
  f.Q.value = 1.3;
  f.frequency.setValueAtTime(tief, t);
  f.frequency.exponentialRampToValueAtTime(hoch, t + dur * 0.4);
  f.frequency.exponentialRampToValueAtTime(tief * 0.8, t + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + dur * 0.35);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f).connect(g).connect(master);
  src.start(t, Math.random() * 1.5);
  src.stop(t + dur + 0.05);
}

function maeh() {
  if (!ctx) return;
  const t = ctx.currentTime;
  const o = ctx.createOscillator();
  const lfo = ctx.createOscillator();
  const lg = ctx.createGain();
  const f = ctx.createBiquadFilter();
  const g = ctx.createGain();
  o.type = 'sawtooth';
  o.frequency.setValueAtTime(430, t);
  o.frequency.linearRampToValueAtTime(370, t + 0.5);
  lfo.frequency.value = 11;
  lg.gain.value = 28;
  lfo.connect(lg).connect(o.frequency);
  f.type = 'bandpass';
  f.frequency.value = 1100;
  f.Q.value = 1.2;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.3, t + 0.04);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);
  o.connect(f).connect(g).connect(master);
  o.start(t);
  lfo.start(t);
  o.stop(t + 0.6);
  lfo.stop(t + 0.6);
}

export const sfx = {
  sprung: () => ton(260, 620, 0.22, { type: 'triangle', vol: 0.22 }),
  landung: () => rausch(0.12, 220, 0.35),
  schanze: () => {
    ton(300, 900, 0.35, { type: 'triangle', vol: 0.22 });
    ton(600, 1500, 0.35, { vol: 0.1, delay: 0.05 });
  },
  stern: (n = 0) => {
    const f = 880 * Math.pow(2, Math.min(n, 9) / 12);
    ton(f, 0, 0.12, { type: 'triangle', vol: 0.18 });
    ton(f * 1.5, 0, 0.2, { type: 'triangle', vol: 0.16, delay: 0.07 });
  },
  rempler: (kind) => {
    ton(180, 60, 0.25, { type: 'square', vol: 0.16 });
    rausch(0.2, 400, 0.4);
    if (kind === 'schaf' || kind === 'kamel') maeh();
    else if (['igel', 'maulwurf', 'pinguin', 'skorpion', 'erdmann', 'krabbe', 'schildi'].includes(kind)) ton(1300, 1800, 0.14, { vol: 0.14, delay: 0.05 });
    else if (kind === 'kaktus') ton(1700, 900, 0.1, { type: 'triangle', vol: 0.16, delay: 0.04 }); // pieks
    else if (kind === 'tiki' || kind === 'kokos') ton(240, 120, 0.18, { type: 'square', vol: 0.12, delay: 0.03 }); // hohles Holz
    else if (kind === 'schneemann' || kind === 'schneeball') rausch(0.35, 160, 0.5, 0.03); // dumpfes „Pflumpf“
    else if (['alien', 'wurm', 'aal', 'kugelfisch', 'krake', 'qualle', 'seeigel', 'geistlein'].includes(kind)) ton(1300, 1800, 0.14, { vol: 0.14, delay: 0.05 });
    else if (kind === 'katze') {
      // Miau!
      ton(650, 1050, 0.12, { type: 'triangle', vol: 0.16, delay: 0.04 });
      ton(1050, 520, 0.28, { type: 'triangle', vol: 0.16, delay: 0.16 });
    } else if (kind === 'gespenst') ton(420, 300, 0.6, { vol: 0.16, delay: 0.04 }); // Huuuh
    else if (['rover', 'satellit', 'rohr'].includes(kind)) {
      // Blech scheppert
      ton(900, 420, 0.09, { type: 'square', vol: 0.1, delay: 0.03 });
      ton(1400, 700, 0.12, { type: 'square', vol: 0.07, delay: 0.09 });
    } else if (kind === 'kuerbis' || kind === 'scheuche') rausch(0.3, 200, 0.45, 0.03);
  },
  platsch: (matsch) => {
    rausch(0.35, matsch ? 500 : 1400, 0.4);
    ton(matsch ? 220 : 500, matsch ? 90 : 180, 0.2, { vol: 0.1 });
  },
  rutsch: () => {
    // Pfeifen, das auf und ab eiert
    ton(900, 500, 0.3, { vol: 0.12 });
    ton(600, 1000, 0.3, { vol: 0.12, delay: 0.3 });
    ton(950, 420, 0.5, { vol: 0.12, delay: 0.6 });
    rausch(0.9, 2600, 0.12);
  },
  turbo: () => {
    // Düse: Rauschen und ein Ton, der hochzieht
    rausch(0.7, 1800, 0.3);
    ton(180, 1100, 0.55, { type: 'sawtooth', vol: 0.1 });
    ton(360, 1700, 0.5, { type: 'triangle', vol: 0.12, delay: 0.06 });
  },
  juhu: () => {
    ton(700, 1250, 0.18, { type: 'triangle', vol: 0.16 });
    ton(1250, 1050, 0.22, { type: 'triangle', vol: 0.16, delay: 0.18 });
  },
  zisch: () => {
    // heiße Lava
    rausch(0.45, 3200, 0.35);
    ton(900, 250, 0.3, { vol: 0.1 });
  },
  blubb: () => [300, 420, 560, 760].forEach((f, i) => ton(f, f * 1.6, 0.12, { vol: 0.14, delay: i * 0.07 })), // Blasen steigen auf
  fall: () => ton(1100, 220, 0.75, { type: 'triangle', vol: 0.16 }), // pfeifend in die Tiefe
  rettung: () => [392, 523, 659, 784].forEach((f, i) => ton(f, f * 1.02, 0.17, { type: 'triangle', vol: 0.17, delay: i * 0.09 })),
  schramm: () => rausch(0.14, 600 + Math.random() * 300, 0.3), // an der Felswand entlang
  hallo: () => [523, 784].forEach((f, i) => ton(f, f * 1.12, 0.16, { type: 'triangle', vol: 0.18, delay: i * 0.11 })), // eine Figur winkt
  planke: () => ton(150 + Math.random() * 50, 70, 0.07, { type: 'square', vol: 0.07 }), // Räder auf Holzplanken
  schild: () => [660, 880, 1320].forEach((f, i) => ton(f, 0, 0.32, { type: 'triangle', vol: 0.16, delay: i * 0.07 })),
  plopp: () => {
    // die Schutzblase zerplatzt
    ton(520, 140, 0.16, { vol: 0.22 });
    rausch(0.12, 1200, 0.25);
  },
  // Driften: Die Reifen quietschen, und wenn der Schub geladen ist, klingelt es – beim großen Schub höher
  drift: () => {
    rausch(0.3, 2600, 0.2);
    ton(900, 620, 0.25, { vol: 0.08 });
  },
  quietsch: () => rausch(0.22, 2300 + Math.random() * 500, 0.09),
  bremse: () => rausch(0.18, 520 + Math.random() * 260, 0.12), // die Füße schleifen über den Boden
  driftStufe: (n) => [0, 1].forEach((i) => ton(660 * n * (1 + i * 0.5), 0, 0.14, { type: 'triangle', vol: 0.16, delay: i * 0.07 })),
  stups: () => ton(210, 110, 0.12, { type: 'square', vol: 0.12 }), // zwei Autos berühren sich
  vorbei: (stark = 1) => wusch(0.3 * stark, 500, 2000, 0.3), // knapp an einem Hindernis oder einem anderen Fahrer vorbei
  tor: () => wusch(0.26, 220, 760, 0.42), // unter einer Wimpelkette hindurch
  // kleiner Schub fürs knappe Vorbeifahren: ein Zischen und ein heller Ton, der mit der Kette höher klettert
  knapp: (n = 1) => {
    wusch(0.22, 900, 3200, 0.22);
    ton(660 * Math.pow(2, (n - 1) / 12), 990 * Math.pow(2, (n - 1) / 12), 0.12, { type: 'triangle', vol: 0.13 });
  },
  piep: (hoch) => ton(hoch ? 1040 : 520, 0, hoch ? 0.5 : 0.22, { type: 'triangle', vol: 0.25 }),
  fanfare: () => {
    [523, 659, 784, 1047, 784, 1047].forEach((f, i) => ton(f, 0, i === 5 ? 0.7 : 0.18, { type: 'triangle', vol: 0.22, delay: i * 0.14 }));
  },
};

/** Rollgeräusch und Fahrtwind an Tempo und Untergrund anpassen; schub (0 … 1) lässt den Wind aufheulen. */
export function rollen(speed, aufWeg, amBoden, schub = 0) {
  if (!roll) return;
  const t = ctx.currentTime;
  wind.setze(speed, schub, t);
  const v = amBoden ? Math.min(1, speed / 28) : 0;
  roll.g.gain.setTargetAtTime(v * (aufWeg ? 0.3 : 0.2), t, 0.08);
  roll.filt.frequency.setTargetAtTime((aufWeg ? 260 : 130) + speed * (aufWeg ? 26 : 8), t, 0.1);
}

// ---------- Melodie ----------
// Halbtonschritte über C4; null = Pause. 32 Achtel pro Durchlauf.
const LIEDER = {
  sommer: {
    melodie: [16, 19, 21, 19, 16, 12, 14, 16, 19, 16, 14, 12, 14, null, 7, null, 16, 19, 21, 24, 21, 19, 16, 19, 14, 16, 14, 12, 12, null, null, null],
    bass: [0, 7, 9, 4, 5, 0, 7, 0],
  },
  // Winter: ruhiger, mit Glöckchen
  winter: {
    melodie: [12, 16, 19, 16, 12, 16, 19, null, 14, 17, 21, 17, 14, 17, 21, null, 16, 19, 24, 19, 17, 21, 24, 21, 19, 16, 14, 16, 12, null, null, null],
    bass: [0, 0, 2, 2, 0, 5, 7, 0],
    gloeckchen: true,
  },
};
// Wüste: eine Tonleiter, die nach Karawane klingt
LIEDER.wueste = {
  melodie: [12, 13, 16, 13, 12, 10, 8, 7, 8, 10, 12, null, 13, 12, 10, 8, 7, 8, 7, 5, 4, 5, 7, null, 12, 13, 16, 17, 16, 13, 12, null],
  bass: [0, 0, 1, 0, 5, 5, 1, 0],
};
// Tropen: beschwingt und hüpfend
LIEDER.tropen = {
  melodie: [12, null, 16, 19, null, 16, 12, null, 14, null, 17, 21, null, 17, 14, null, 16, 19, 24, null, 21, 19, 16, null, 17, 16, 14, 12, 14, null, 12, null],
  bass: [0, 0, 5, 5, 0, 9, 5, 7],
};
// Mond: weite Sprünge, schwebend
LIEDER.mond = {
  melodie: [12, null, 19, null, 24, 19, 26, null, 24, null, 19, 16, 14, null, 12, null, 10, null, 17, null, 22, 17, 24, null, 22, 19, 17, 14, 12, null, null, null],
  bass: [0, 0, 7, 7, 10, 10, 5, 7],
  gloeckchen: true,
};
// Riff: Dreiklänge, die auf- und abperlen wie Luftblasen
LIEDER.riff = {
  melodie: [12, 16, 19, 24, 19, 16, 12, null, 9, 12, 16, 21, 16, 12, 9, null, 5, 9, 12, 17, 12, 9, 5, null, 7, 11, 14, 19, 17, 14, 11, null],
  bass: [0, 0, 9, 9, 5, 5, 7, 7],
};
// Geisterwald: in Moll, ein bisschen schaurig
LIEDER.nacht = {
  melodie: [12, null, 15, 12, 19, null, 18, null, 12, null, 15, 12, 20, null, 19, null, 12, 15, 19, 24, 23, 19, 15, 12, 14, null, 11, null, 12, null, null, null],
  bass: [0, 0, 8, 7, 0, 0, 5, 7],
};
const ACHTEL = 0.21;

export function musik(an, stil = 'sommer') {
  const { melodie: MELODIE, bass: BASS, gloeckchen } = LIEDER[stil] || LIEDER.sommer;
  if (musikTimer) {
    clearInterval(musikTimer);
    musikTimer = null;
  }
  if (!an || !ctx) return;
  let schritt = 0;
  let naechste = ctx.currentTime + 0.1;
  const freq = (halb, oktave) => 261.63 * Math.pow(2, halb / 12 + oktave);
  musikTimer = setInterval(() => {
    while (naechste < ctx.currentTime + 0.3) {
      const delay = Math.max(0, naechste - ctx.currentTime);
      const m = MELODIE[schritt % 32];
      if (m !== null) ton(freq(m, 0), 0, ACHTEL * 0.9, { type: 'triangle', vol: 0.05, delay });
      if (schritt % 4 === 0) ton(freq(BASS[(schritt / 4) % 8], -2), 0, ACHTEL * 1.8, { type: 'sine', vol: 0.09, delay });
      if (schritt % 2 === 1) rausch(0.03, 6000, 0.03, delay);
      if (gloeckchen && schritt % 2 === 0) {
        rausch(0.05, 9500, 0.035, delay);
        if (m !== null && schritt % 4 === 0) ton(freq(m, 2), 0, ACHTEL * 1.6, { vol: 0.025, delay });
      }
      schritt++;
      naechste += ACHTEL;
    }
  }, 80);
}
