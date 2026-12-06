// Die Strecke als reine Mathematik: Wo liegt der Weg, wie hoch ist der Boden?
// Gefahren wird in Richtung -Z. „d“ ist die zurückgelegte Strecke, also d = -z.
// Welche Strecke gilt, legt setBahn() fest – die Werte dazu stehen in level.js.

import { smoothstep } from './util.js';

export const HALF_W = 3.2; // halbe Wegbreite
export const D_MIN = -60;
export let LEN = 1500; // Meter vom Start bis ins Ziel
export let D_MAX = LEN + 400;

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

/** Bodenhöhe an beliebiger Stelle: Weg eben, daneben Hügel, außen die Talhänge. */
export function height(x, z) {
  const d = -z;
  const off = Math.abs(x - cx(d));
  const t = smoothstep(HALF_W + 2, HALF_W + 16, off);
  const hills =
    1.5 * Math.sin(x * 0.11 + d * 0.043) * Math.cos(d * 0.071 + x * 0.05) +
    0.7 * Math.sin(x * 0.23 + 1.7) * Math.sin(d * 0.19);
  const m = Math.max(0, off - 9);
  const wall = (0.3 * m * m) / (m + 15);
  return base(d) + t * hills + wall;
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
