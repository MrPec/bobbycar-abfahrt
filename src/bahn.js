// Die Strecke als reine Mathematik: Wo liegt der Weg, wie hoch ist der Boden?
// Gefahren wird in Richtung -Z. „d“ ist die zurückgelegte Strecke, also d = -z.
// Welche Strecke gilt, legt setBahn() fest – die Werte dazu stehen in level.js.

import { smoothstep } from './util.js';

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
}

/** Die Brücke, die bei Strecke d über die Schlucht führt (oder nichts). */
export function brueckeBei(d) {
  for (const b of BRUECKEN) if (d > b.von && d < b.bis) return b;
  return null;
}

/** Der besondere Abschnitt bei Strecke d (oder nichts) – auf Wunsch nur einer bestimmten Art. */
export function abschnittBei(d, art) {
  for (const A of ABSCHNITTE) if (d > A.von && d < A.bis && (!art || A.art === art)) return A;
  return null;
}

/** Wie ausgeprägt Wand und Abgrund an dieser Stelle sind: 0 an den Enden des Abschnitts, 1 in der Mitte. */
const staerke = (A, d) => smoothstep(A.von, A.von + BLENDE, d) * (1 - smoothstep(A.bis - BLENDE, A.bis, d));

/** Was bei Strecke d am Wegrand liegt (seite: 1 = rechts): { art: 'wand' | 'abgrund', w, A } oder nichts. */
export function randBei(d, seite) {
  for (const A of ABSCHNITTE) {
    const art = seite > 0 ? A.rechts : A.links;
    if (art && d > A.von && d < A.bis) return { art, w: staerke(A, d), A };
  }
  return null;
}

/** Wie felsig der Boden hier ist (0 … 1): an Felswänden und am Hang des Abgrunds. */
export function felsBei(x, z) {
  const d = -z;
  const dx = x - cx(d);
  const r = randBei(d, dx);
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
  let h = -B.gefaelle * g + w * summe(B.wellen, d);
  for (const A of ABSCHNITTE) if (A.hoch) h -= A.hoch * smoothstep(A.von, A.bis, d); // Steilstück
  return h;
}

/** Gefälle in Fahrtrichtung (positiv = bergab). */
export function slopeAt(d) {
  return base(d - 0.5) - base(d + 0.5);
}

/** Bodenhöhe an beliebiger Stelle: Weg eben, daneben Hügel, außen die Talhänge, unter Brücken die Schlucht. */
export function height(x, z) {
  const d = -z;
  const dx = x - cx(d);
  const off = Math.abs(dx);
  const t = smoothstep(HALF_W + 2, HALF_W + 16, off);
  // Felswand oder Abgrund am Wegrand – gemessen wird quer zum Weg, damit beides auch in Kurven am Rand bleibt
  let rand = 0;
  let tal = 0;
  const r = ABSCHNITTE.length ? randBei(d, dx) : null;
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
