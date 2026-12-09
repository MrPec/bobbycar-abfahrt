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

const summe = (teile, d) => {
  let s = 0;
  for (const [a, l, v] of teile) s += a * Math.sin(d / l + v);
  return s;
};

/** Seitliche Lage der Wegmitte bei Strecke d. */
export function cx(d) {
  return smoothstep(0, 140, d) * summe(B.kurven, d); // der Start ist gerade
}

export function dcx(d) {
  return (cx(d + 0.25) - cx(d - 0.25)) * 2;
}

/** Höhe des Wegs. Hinter dem Ziel läuft der Hang flach aus. */
export function base(d) {
  const g = d < LEN ? d : LEN + 50 * (1 - Math.exp(-(d - LEN) / 50));
  const w = d < LEN ? 1 : Math.exp(-(d - LEN) / 40);
  return -B.gefaelle * g + w * summe(B.wellen, d);
}

/** Gefälle in Fahrtrichtung (positiv = bergab). */
export function slopeAt(d) {
  return base(d - 0.5) - base(d + 0.5);
}

/** Bodenhöhe an beliebiger Stelle: Weg eben, daneben Hügel, außen die Talhänge, unter Brücken die Schlucht. */
export function height(x, z) {
  const d = -z;
  const off = Math.abs(x - cx(d));
  const t = smoothstep(HALF_W + 2, HALF_W + 16, off);
  const hills =
    1.5 * Math.sin(x * 0.11 + d * 0.043) * Math.cos(d * 0.071 + x * 0.05) +
    0.7 * Math.sin(x * 0.23 + 1.7) * Math.sin(d * 0.19);
  const m = Math.max(0, off - 9);
  const wall = (0.3 * m * m) / (m + 15);
  let h = base(d) + t * hills + wall;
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
