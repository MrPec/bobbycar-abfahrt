// Die Strecke als reine Mathematik: Wo liegt der Weg, wie hoch ist der Boden?
// Gefahren wird in Richtung -Z. „d“ ist die zurückgelegte Strecke, also d = -z.
// Welche Strecke gilt, legt setBahn() fest – die Werte dazu stehen in level.js.

import { smoothstep, lerp } from './util.js';

export const HALF_W = 4.2; // halbe Wegbreite
export const D_MIN = -60;
export let LEN = 1500; // Meter vom Start bis ins Ziel
export let D_MAX = LEN + 400;

// Brücken: Das Gelände fällt unter ihnen zu einer Schlucht mit ebenem Grund ab, auf dem ein Bach steht.
export const BRUECKE = {
  lang: 40, // Länge der Brücke
  ufer: 10, // so lang ist die Böschung auf jeder Seite
  auflager: 2, // so weit liegt die Brücke an beiden Enden noch auf festem Boden
  tiefe: 5.5, // Tiefe der Schlucht unter der Brückenmitte
  wasser: 0.7, // Wasserstand über dem Grund
};
export let BRUECKEN = []; // { mitte, von, bis, boden, wasser }

// Besondere Abschnitte der Strecke (Liste „abschnitte“ im Level):
//   klippe   – auf einer Seite (seite: 1 = rechts) fällt das Gelände tief ab, auf der anderen steht eine Felswand
//   schlucht – Felswände auf beiden Seiten, dazwischen schwingt der Weg in einer engen Kurve (kurve = Ausschlag in m)
//   steil    – der Weg fällt auf dieser Länge zusätzlich um „hoch“ Meter
export const WAND = { ab: HALF_W + 0.9, bis: HALF_W + 7, hoch: 9 }; // Felswand: von … bis (Abstand zur Wegmitte), Höhe
export const KANTE = { ab: HALF_W + 1.1, bis: HALF_W + 11, tiefe: 26, tal: 100 }; // Abgrund; tal = Breite des Tals unten
const BLENDE = 22; // auf so vielen Metern wachsen Wand und Abgrund am Anfang und Ende eines Abschnitts
export let ABSCHNITTE = []; // { art, von, bis, lang, links, rechts, tiefe, hoch, kurve }

// Serpentinen (Liste „serpentinen“ im Level): Der Weg wendet in engen Kehren und läuft am Hang hin und her –
// von jedem Schenkel aus sieht man die anderen über und unter sich.
//   bei = Anteil der Strecke, an dem die erste Kehre beginnt · kehren = Anzahl (gerade, damit es danach wieder
//   in die alte Richtung geht) · lang = Meter zwischen zwei Kehren · radius · seite: 1 = die erste Kehre geht nach rechts
//   gefaelle / kehrGefaelle = wie steil die Schenkel und die Kehren sind
// Gerechnet wird weiter auf der geraden Strecke (x quer, d = -z längs). Erst beim Zeichnen biegt der Shader die
// Welt um die Kehren (siehe toon.js); ort() liefert dieselbe Abbildung für Kamera, Licht und den Berghang.
// Rund um die Kehren ist der Boden der Strecke nur ein schmales Band – den Berg dazwischen baut welt.js aus hangBei().
export let SERPENTINEN = []; // { von, bis, boegen: [{ von, bis, k }], oben, unten, eng0, eng1, … }
export const BAND_ENG = HALF_W + 2.2; // so breit ist das Band in den Serpentinen (halbe Breite)
const BAND_WEIT = 95; // … und so breit davor und dahinter, solange man den Hang schon sieht
const RAMPE = 60; // auf so vielen Metern wird das Band schmal
const SICHT_VOR = 330; // so weit vor den Serpentinen endet das Band schon in einer Kante statt im Nichts …
const SICHT_NACH = 230; // … und so weit dahinter

/** Das Rückgrat der Strecke in der Welt: Geraden und Kreisbögen. Diese Werte bekommt auch der Shader. */
const BOGEN_MAX = 16;
export const BIEGUNG = { n: { value: 0 }, a: { value: new Float32Array(BOGEN_MAX * 4) }, k: { value: new Float32Array(BOGEN_MAX) } };
let SEG = [{ d0: 0, x0: 0, z0: 0, psi0: 0, k: 0 }];
const _o = { x: 0, z: 0, psi: 0 };

let B = {
  len: 1500,
  gefaelle: 0.16,
  kurven: [[9, 38, 0.6], [5, 17, 1.9], [3.5, 71, 4.0]],
  wellen: [[2.6, 45, 1.0], [1.1, 17, 2.2]],
};

/** Schaltet auf eine andere Strecke um. Danach müssen Welt und Hindernisse neu gebaut werden. */
export function setBahn(bahn) {
  B = bahn;
  LEN = bahn.len;
  D_MAX = LEN + 400;
  // Serpentinen zuerst: Sie bestimmen, wo der Weg gerade läuft und wie steil er ist
  SERPENTINEN = (bahn.serpentinen || []).map((s) => {
    const Z = { art: 'kehren', kehren: 2, lang: 90, radius: 30, seite: 1, gefaelle: 0.22, kehrGefaelle: 0.13, ...s };
    const bogen = Math.PI * Z.radius;
    Z.von = s.bei * LEN;
    Z.boegen = Array.from({ length: Z.kehren }, (_, i) => {
      const von = Z.von + i * (bogen + Z.lang);
      return { von, bis: von + bogen, k: ((i % 2 ? -1 : 1) * Z.seite) / Z.radius };
    });
    Z.bis = Z.boegen[Z.kehren - 1].bis;
    Z.oben = Z.von - Z.lang; // der letzte gerade Schenkel vor der ersten Kehre …
    Z.unten = Z.bis + Z.lang; // … und der erste nach der letzten
    Z.eng0 = Z.oben - Z.radius - 30; // von hier bis eng1 ist das Band schmal
    Z.eng1 = Z.unten + Z.radius + 30;
    return Z;
  });
  rueckgrat();
  for (const Z of SERPENTINEN) hubTabelle(Z);
  ABSCHNITTE = (bahn.abschnitte || []).map((a) => {
    const von = a.bei * LEN;
    const rand = (seite) => (a.art === 'schlucht' ? 'wand' : a.art === 'klippe' ? (a.seite === seite ? 'abgrund' : 'wand') : null);
    return { tiefe: KANTE.tiefe, hoch: 0, kurve: 0, ...a, von, bis: von + a.lang, links: rand(-1), rechts: rand(1) };
  });
  const halb = BRUECKE.lang / 2;
  BRUECKEN = (bahn.bruecken || []).map((anteil) => {
    // an die geradeste Stelle in der Nähe, damit die Brücke nicht um die Kurve muss
    const krumm = (t) => Math.abs(dcx(t - halb)) + Math.abs(dcx(t)) + Math.abs(dcx(t + halb));
    let mitte = anteil * LEN - 30;
    for (let t = mitte; t <= anteil * LEN + 30; t += 1) if (krumm(t) < krumm(mitte)) mitte = t;
    // Der Grund liegt tiefer als das untere Ufer – sonst liefe der Bach den Hang hinunter
    const boden = Math.min(base(mitte) - BRUECKE.tiefe, base(mitte + halb - BRUECKE.auflager) - 2.2);
    return { mitte, von: mitte - halb, bis: mitte + halb, boden, wasser: boden + BRUECKE.wasser };
  });
  for (const Z of SERPENTINEN) {
    stuetzen(Z);
    raender(Z);
  }
}

// ---------- Serpentinen ----------

/** Legt Geraden und Bögen aneinander und schreibt sie in die Werte für den Shader. */
function rueckgrat() {
  SEG = [{ d0: 0, x0: 0, z0: 0, psi0: 0, k: 0 }];
  const weiter = (d, k) => {
    const p = ort(0, -d, _o);
    SEG.push({ d0: d, x0: p.x, z0: p.z, psi0: p.psi, k });
  };
  for (const Z of SERPENTINEN)
    for (const K of Z.boegen) {
      weiter(K.von, K.k);
      weiter(K.bis, 0);
    }
  if (SEG.length > BOGEN_MAX) throw new Error('Zu viele Kehren für den Shader');
  SEG.forEach((S, i) => {
    BIEGUNG.a.value.set([S.d0, S.x0, S.z0, S.psi0], i * 4);
    BIEGUNG.k.value[i] = S.k;
  });
  BIEGUNG.n.value = SEG.length > 1 ? SEG.length : 0;
}

function segBei(d) {
  let S = SEG[0];
  for (let i = 1; i < SEG.length && d >= SEG[i].d0; i++) S = SEG[i];
  return S;
}

/**
 * Wo ein Punkt der geraden Strecke (x quer, z = -d) in der Welt liegt: { x, z, psi }.
 * psi ist die Fahrtrichtung dort (0 = nach -Z, wächst im Uhrzeigersinn von oben gesehen).
 */
export function ort(x, z, ziel = {}) {
  if (SEG.length === 1) {
    ziel.x = x;
    ziel.z = z;
    ziel.psi = 0;
    return ziel;
  }
  const S = segBei(-z);
  const s = -z - S.d0;
  let psi = S.psi0;
  let mx;
  let mz;
  if (S.k === 0) {
    mx = S.x0 + s * Math.sin(psi);
    mz = S.z0 - s * Math.cos(psi);
  } else {
    psi += S.k * s;
    mx = S.x0 + (Math.cos(S.psi0) - Math.cos(psi)) / S.k;
    mz = S.z0 + (Math.sin(S.psi0) - Math.sin(psi)) / S.k;
  }
  ziel.x = mx + x * Math.cos(psi);
  ziel.z = mz + x * Math.sin(psi);
  ziel.psi = psi;
  return ziel;
}

/** Krümmung der Strecke bei d (1/Radius; positiv = Rechtskehre) – so stark muss man gegenlenken. */
export function kruemmung(d) {
  return SEG.length > 1 ? segBei(d).k : 0;
}

/** In den Serpentinen sieht man auch, was auf den anderen Schenkeln steht – egal wie weit es der Strecke nach weg ist. */
export function imBlick(d, spielerD) {
  for (const Z of SERPENTINEN) if (spielerD > Z.eng0 - 150 && spielerD < Z.eng1 + 100 && d > Z.eng0 - RAMPE && d < Z.eng1 + RAMPE) return true;
  return false;
}

/** Wie breit das Band des Bodens bei d ist (halbe Breite) – außerhalb der Serpentinen unbegrenzt. */
export function bandBreite(d) {
  for (const Z of SERPENTINEN) {
    if (d <= Z.eng0 - SICHT_VOR || d >= Z.eng1 + SICHT_NACH) continue;
    return lerp(BAND_WEIT, BAND_ENG, smoothstep(Z.eng0 - RAMPE, Z.eng0, d) * (1 - smoothstep(Z.eng1, Z.eng1 + RAMPE, d)));
  }
  return Infinity;
}

/** Die Serpentinen, deren Hang bei d neben dem Weg liegt (oder nichts). */
function hangZone(d) {
  for (const Z of SERPENTINEN) if (d > Z.eng0 - RAMPE && d < Z.eng1 + RAMPE) return Z;
  return null;
}

/** In den Serpentinen läuft der Weg gerade: 1 = ganz gerade, 0 = die Kurven des Levels gelten voll. */
function gerade(d) {
  let g = 0;
  for (const Z of SERPENTINEN) g = Math.max(g, smoothstep(Z.eng0 - 180, Z.eng0 - RAMPE, d) * (1 - smoothstep(Z.eng1 + RAMPE, Z.eng1 + 180, d)));
  return g;
}

/** Schenkel und Kehren sind flacher als der Rest der Strecke: Tabelle, um wie viel der Weg dadurch höher liegt. */
function hubTabelle(Z) {
  const h0 = Z.oben - 40;
  const n = Math.ceil(Z.unten + 40 - h0) + 1;
  const hub = new Float32Array(n);
  let s = 0;
  for (let i = 1; i < n; i++) {
    const d = h0 + i - 0.5;
    const schenkel = smoothstep(Z.oben - 40, Z.oben, d) * (1 - smoothstep(Z.unten, Z.unten + 40, d));
    let kehre = 0;
    for (const K of Z.boegen) kehre = Math.max(kehre, smoothstep(K.von - 15, K.von + 5, d) * (1 - smoothstep(K.bis - 5, K.bis + 15, d)));
    s += B.gefaelle - lerp(lerp(B.gefaelle, Z.gefaelle, schenkel), Z.kehrGefaelle, kehre);
    hub[i] = s;
  }
  Z.h0 = h0;
  Z.hub = hub;
}

/**
 * Stützpunkte für den Berghang, in der Welt: Lage und Höhe des Wegs alle zwei Meter – und dort, wo das Band der
 * Strecke noch breit ist, auch seine Außenkanten. So schließt der Hang an die Talwände an, statt darunter wegzulaufen.
 */
function stuetzen(Z) {
  const von = Math.max(D_MIN, Z.eng0 - SICHT_VOR - 100);
  const nWeg = Math.floor((Math.min(D_MAX, Z.eng1 + SICHT_NACH + 200) - von) / 2) + 1;
  const kanten = [];
  for (let d = Z.eng0 - SICHT_VOR + 2; d < Z.eng1 + SICHT_NACH; d += 4) {
    const lim = bandBreite(d);
    if (lim < 14 || lim > 1e6) continue;
    for (const seite of [-1, 1]) kanten.push([d, seite * lim]);
  }
  const n = nWeg + kanten.length;
  const S = { n, nWeg, von, x: new Float32Array(n), z: new Float32Array(n), h: new Float32Array(n) };
  for (let i = 0; i < n; i++) {
    const [d, lat] = i < nWeg ? [von + i * 2, 0] : kanten[i - nWeg];
    const x = cx(d) + lat;
    const p = ort(x, -d, _o);
    S.x[i] = p.x;
    S.z[i] = p.z;
    S.h[i] = lat ? height(x, -d, true) - 2.5 : base(d);
  }
  Z.st = S;
  // Lage des Hangs: Die Schenkel liegen nebeneinander, talwärts geht es zur Seite „seite“
  const a = ort(0, -Z.von, _o);
  Z.xOben = a.x;
  Z.breit = 2 * Z.radius * Z.kehren;
  Z.zLo = a.z - Z.radius;
  Z.zHi = a.z + Z.lang + Z.radius;
}

/** Was hangBei() nebenbei gefunden hat: Abstand zum nächsten Stück Weg und dessen Strecke d. */
export const HANG = { nah: 0, d: 0 };

/**
 * Höhe des Berghangs an einer Stelle der Welt. Der Hang verbindet die Schenkel: Jeder Punkt liegt umso näher
 * an der Höhe eines Wegstücks, je näher er ihm ist. Direkt am Weg liegt er knapp darunter.
 */
export function hangBei(Z, x, z) {
  const S = Z.st;
  let sw = 0;
  let sh = 0;
  let tw = 0;
  let th = 0;
  let best = 1e12; // der nächste Punkt überhaupt …
  let weg = 1e12; // … und das nächste Stück Weg
  let bi = 0;
  for (let i = 0; i < S.n; i++) {
    const dx = x - S.x[i];
    const dz = z - S.z[i];
    const q = dx * dx + dz * dz;
    if (q < best) best = q;
    if (q < weg && i < S.nWeg) {
      weg = q;
      bi = i;
    }
    const w = 1 / (q + 4);
    sw += w;
    sh += w * S.h[i];
    const w3 = w * w * w; // nur die allernächsten Punkte: die Höhe des Wegs gleich nebenan
    tw += w3;
    th += w3 * S.h[i];
  }
  const nah = Math.sqrt(best);
  HANG.nah = Math.sqrt(weg);
  HANG.d = S.von + bi * 2;
  // oberhalb des obersten Schenkels steigt der Berg weiter an, unterhalb des untersten fällt er weiter ab
  const quer = (x - Z.xOben) * Z.seite;
  const fenster = smoothstep(Z.zLo - 200, Z.zLo - 60, z) * (1 - smoothstep(Z.zHi + 60, Z.zHi + 200, z));
  const berg = fenster * (0.9 * Math.max(0, -quer - 5) - 1.2 * Math.max(0, quer - Z.breit - 6));
  const fern = sh / sw + berg - 1.2 - 3 * smoothstep(8, 40, nah);
  return lerp(th / tw - 1.2, fern, smoothstep(5.5, 10.5, nah));
}

/** Was am Rand liegt, ergibt sich aus dem Hang: talseitig ein Abgrund, bergseitig und in den Kehren eine Leitplanke. */
function raender(Z) {
  const n = Math.ceil(Z.eng1 - Z.eng0) + 1;
  const glatt = (roh) => {
    const aus = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      let s = 0;
      let m = 0;
      for (let j = Math.max(0, i - 8); j <= Math.min(n - 1, i + 8); j++, m++) s += roh[j];
      aus[i] = s / m;
    }
    return aus;
  };
  Z.rand = [-1, 1].map((seite) => {
    const p = new Float32Array(n);
    const a = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const d = Z.eng0 + i;
      if (Z.boegen.some((K) => d > K.von - 8 && d < K.bis + 8)) {
        p[i] = 1;
        continue;
      }
      // gemessen wird 20 m neben dem Weg: Direkt am Rand beginnt jeder Hang erst sanft
      const o = ort(cx(d) + seite * 20, -d, _o);
      const dh = hangBei(Z, o.x, o.z) - base(d);
      p[i] = smoothstep(3, 6, dh);
      a[i] = smoothstep(4, 8, -dh);
    }
    return { planke: glatt(glatt(p)), abgrund: glatt(glatt(a)) };
  });
}

/** Die Brücke, die bei Strecke d über die Schlucht führt (oder nichts). */
export function brueckeBei(d) {
  for (const b of BRUECKEN) if (d > b.von && d < b.bis) return b;
  return null;
}

/** Der besondere Abschnitt bei Strecke d (oder nichts) – auf Wunsch nur einer bestimmten Art. */
export function abschnittBei(d, art) {
  for (const A of ABSCHNITTE) if (d > A.von && d < A.bis && (!art || A.art === art)) return A;
  for (const Z of SERPENTINEN) if (d > Z.oben - 15 && d < Z.unten && (!art || art === 'kehren')) return Z;
  return null;
}

/** Wie ausgeprägt Wand und Abgrund an dieser Stelle sind: 0 an den Enden des Abschnitts, 1 in der Mitte. */
const staerke = (A, d) => smoothstep(A.von, A.von + BLENDE, d) * (1 - smoothstep(A.bis - BLENDE, A.bis, d));

/** Rand eines besonderen Abschnitts – der formt auch das Gelände. */
function randAbschnitt(d, seite) {
  for (const A of ABSCHNITTE) {
    const art = seite > 0 ? A.rechts : A.links;
    if (art && d > A.von && d < A.bis) return { art, w: staerke(A, d), A };
  }
  return null;
}

/**
 * Was bei Strecke d am Wegrand liegt (seite: 1 = rechts): { art: 'wand' | 'abgrund', w, A } oder nichts.
 * In den Serpentinen ist die „Wand“ eine Leitplanke (planke: true).
 */
export function randBei(d, seite) {
  const r = randAbschnitt(d, seite);
  if (r) return r;
  for (const Z of SERPENTINEN) {
    if (d <= Z.eng0 || d >= Z.eng1) continue;
    const R = Z.rand[seite > 0 ? 1 : 0];
    const i = Math.round(d - Z.eng0);
    const p = R.planke[i];
    const a = R.abgrund[i];
    if (p > 0.03 && p >= a) return { art: 'wand', w: p, planke: true, A: Z };
    if (a > 0.03) return { art: 'abgrund', w: a, A: Z };
    return null;
  }
  return null;
}

/** Wie felsig der Boden hier ist (0 … 1): an Felswänden und am Hang des Abgrunds. */
export function felsBei(x, z) {
  const d = -z;
  const dx = x - cx(d);
  const r = randAbschnitt(d, dx);
  if (!r) return 0;
  const q = Math.abs(dx) / Math.hypot(1, dcx(d));
  if (r.art === 'wand') return r.w * smoothstep(WAND.ab - 0.4, WAND.ab + 1, q) * (1 - smoothstep(WAND.bis + 3, WAND.bis + 12, q));
  return r.w * smoothstep(KANTE.ab - 0.2, KANTE.ab + 1.2, q) * (1 - smoothstep(KANTE.bis + 1, KANTE.bis + 9, q));
}

const summe = (teile, d) => {
  let s = 0;
  for (const [a, l, v] of teile) s += a * Math.sin(d / l + v);
  return s;
};

/** Seitliche Lage der Wegmitte bei Strecke d. */
export function cx(d) {
  let c = smoothstep(0, 140, d) * summe(B.kurven, d); // der Start ist gerade
  if (SERPENTINEN.length) c *= 1 - gerade(d);
  for (const A of ABSCHNITTE) {
    if (!A.kurve || d <= A.von || d >= A.bis) continue;
    // enge S-Kurve: erst zur einen Seite, dann zur anderen – an den Enden läuft sie weich aus
    const u = (d - A.von) / A.lang;
    c += A.kurve * Math.sin(2 * Math.PI * u) * Math.sin(Math.PI * u) ** 2;
  }
  return c;
}

export function dcx(d) {
  return (cx(d + 0.25) - cx(d - 0.25)) * 2;
}

/** Höhe des Wegs. Hinter dem Ziel läuft der Hang flach aus. */
export function base(d) {
  const g = d < LEN ? d : LEN + 50 * (1 - Math.exp(-(d - LEN) / 50));
  const w = d < LEN ? 1 : Math.exp(-(d - LEN) / 40);
  let wellen = w * summe(B.wellen, d);
  // in den Serpentinen fast keine Kuppen und Senken: Sonst bliebe man in einer Kehre beinahe stehen
  for (const Z of SERPENTINEN) wellen *= 1 - 0.85 * smoothstep(Z.oben - 60, Z.oben, d) * (1 - smoothstep(Z.unten, Z.unten + 60, d));
  let h = -B.gefaelle * g + wellen;
  for (const A of ABSCHNITTE) if (A.hoch) h -= A.hoch * smoothstep(A.von, A.bis, d); // Steilstück
  for (const Z of SERPENTINEN) {
    if (d <= Z.h0) continue;
    const i = Math.min(d - Z.h0, Z.hub.length - 1);
    const j = Math.min(Math.floor(i), Z.hub.length - 2);
    h += lerp(Z.hub[j], Z.hub[j + 1], i - j);
  }
  return h;
}

/** Gefälle in Fahrtrichtung (positiv = bergab). */
export function slopeAt(d) {
  return base(d - 0.5) - base(d + 0.5);
}

/**
 * Bodenhöhe an beliebiger Stelle: Weg eben, daneben Hügel, außen die Talhänge, unter Brücken die Schlucht.
 * In den Serpentinen liegt neben dem schmalen Band der Berghang – „nurBand“ lässt ihn weg (für das Netz des Bandes).
 */
export function height(x, z, nurBand = false) {
  const d = -z;
  const dx = x - cx(d);
  const off = Math.abs(dx);
  const t = smoothstep(HALF_W + 2, HALF_W + 16, off);
  // Felswand oder Abgrund am Wegrand – gemessen wird quer zum Weg, damit beides auch in Kurven am Rand bleibt
  let rand = 0;
  let tal = 0;
  const r = ABSCHNITTE.length ? randAbschnitt(d, dx) : null;
  if (r) {
    const q = off / Math.hypot(1, dcx(d));
    if (r.art === 'wand') rand = r.w * (r.A.wand ?? WAND.hoch) * smoothstep(WAND.ab, WAND.bis, q);
    else {
      rand = -r.w * r.A.tiefe * smoothstep(KANTE.ab, KANTE.bis, q);
      tal = r.w * KANTE.tal; // unten liegt ein Tal: der Gegenhang beginnt erst dahinter
    }
  }
  const hills =
    1.5 * Math.sin(x * 0.11 + d * 0.043) * Math.cos(d * 0.071 + x * 0.05) +
    0.7 * Math.sin(x * 0.23 + 1.7) * Math.sin(d * 0.19);
  const m = Math.max(0, off - 9 - tal);
  const wall = (0.3 * m * m) / (m + 15);
  let h = base(d) + t * hills + wall + rand;
  for (const b of BRUECKEN) {
    const rand = BRUECKE.lang / 2 - BRUECKE.auflager;
    const u = Math.abs(d - b.mitte);
    if (u >= rand) continue;
    // weit draußen läuft die Schlucht in den Talhängen aus
    const k = (1 - smoothstep(rand - BRUECKE.ufer, rand, u)) * (1 - smoothstep(50, 95, off));
    h += (b.boden - h) * k;
  }
  const Z = !nurBand && SERPENTINEN.length ? hangZone(d) : null;
  if (Z) {
    const o = ort(x, z, _o);
    const hang = hangBei(Z, o.x, o.z);
    const lim = bandBreite(d);
    h = lerp(Math.max(h, hang), hang, smoothstep(lim, lim + 1.5, off));
  }
  return h;
}

/** Wegmitte, Steigung der Kurve und Drehwinkel für Dinge, die am Weg stehen. */
export function frame(d) {
  const c = cx(d);
  const s = dcx(d);
  const n = 1 / Math.hypot(1, s);
  return { c, s, n, yaw: Math.atan2(-s, 1) };
}

/** Punkt bei Strecke d, „lat“ Meter rechts (+) oder links (−) der Wegmitte. */
export function posAt(d, lat) {
  const f = frame(d);
  return { x: f.c + lat * f.n, z: -d + lat * f.s * f.n, yaw: f.yaw };
}
