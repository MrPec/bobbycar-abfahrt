// Bewuchs und Bauten für die drei Fantasie-Welten: Mond, Korallenriff und Geisterwald.
// Aufbau wie in kulisse.js – vorne ist -Z. Neu sind hier:
// licht = Teile, die von selbst leuchten · liegt = der Bau schmiegt sich an den Hang · hebt = steht so viel höher ·
// dreht.bewege = eigenes Bewegungsmuster für das bewegte Teil (statt sich wie ein Windrad zu drehen).

import * as THREE from 'three';
import { Builder, kugel, knubbel, zylinder, kegel } from './toon.js';
import { flach, dach } from './kulisse.js';

const kasten = (b, h, t) => new THREE.BoxGeometry(b, h, t);
/** Halbkugel, unten offen. */
const halb = (r, w = 16, h = 8) => new THREE.SphereGeometry(r, w, h, 0, Math.PI * 2, 0, Math.PI / 2);
const ring = (r, dick, seg = 20) => new THREE.TorusGeometry(r, dick, 8, seg);
const LIEGT = [Math.PI / 2, 0, 0]; // ein Ring, flach auf den Boden gelegt
const QUER = [0, 0, Math.PI / 2]; // ein Zylinder, entlang X gelegt
const KREIS = Math.PI * 2;

// ---------- Kürbis und Gespenst: kommen als Bau und als Hindernis vor ----------

/** Kürbis mit Rippen und Stiel; r = Radius, p = Mittelpunkt. */
export function kuerbis(b, [x, y, z], r, farben = [0xf08a1e, 0xd9701a]) {
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * KREIS;
    b.add(kugel(0.6 * r, 12, 10), farben[i % 2], { p: [x + Math.sin(a) * 0.4 * r, y, z + Math.cos(a) * 0.4 * r], s: [1, 0.95, 1] });
  }
  return b.add(kugel(0.8 * r, 12, 10), farben[0], { p: [x, y, z], s: [1, 0.7, 1] }).add(zylinder(0.09 * r, 0.14 * r, 0.4 * r, 6), 0x4f8a3a, { p: [x + 0.04 * r, y + 0.68 * r, z], r: [0, 0, -0.25] });
}

/** Das leuchtende Gesicht dazu: Dreiecksaugen, Nase, breites Grinsen. Sitzt vorn (-Z) auf dem Kürbis. */
export function gesicht(b, [x, y, z], r, farbe = 0xffe45c) {
  const nachVorn = [-Math.PI / 2, 0, 0];
  for (const s of [1, -1]) {
    b.add(zylinder(0.17 * r, 0.17 * r, 0.12 * r, 3), farbe, { p: [x + s * 0.3 * r, y + 0.2 * r, z - 0.89 * r], r: nachVorn });
    b.add(kasten(0.24 * r, 0.12 * r, 0.12 * r), farbe, { p: [x + s * 0.27 * r, y - 0.25 * r, z - 0.89 * r], r: [0, -s * 0.35, s * 0.45] });
  }
  return b.add(zylinder(0.09 * r, 0.09 * r, 0.12 * r, 3), farbe, { p: [x, y, z - 0.97 * r], r: nachVorn }).add(kasten(0.3 * r, 0.13 * r, 0.12 * r), farbe, { p: [x, y - 0.31 * r, z - 0.94 * r] });
}

/** Gespenst: Laken mit Zipfeln, erhobene Arme, große Augen. g = Größe; schaut nach -Z. */
export function gespenst(b, [x, y, z], g = 1) {
  const w = 0xf7f9ff;
  b.add(kugel(0.5 * g, 16, 12), w, { p: [x, y + 1.5 * g, z] }).add(zylinder(0.5 * g, 0.58 * g, 1.0 * g, 16), w, { p: [x, y + 1.0 * g, z] });
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * KREIS;
    b.add(kugel(0.2 * g, 8, 6), i % 2 ? w : 0xdfe6f5, { p: [x + Math.sin(a) * 0.42 * g, y + 0.48 * g, z + Math.cos(a) * 0.42 * g], s: [1, 1.3, 1] });
  }
  for (const s of [1, -1]) {
    b.limb([x + s * 0.45 * g, y + 1.25 * g, z], [x + s * 0.85 * g, y + 1.6 * g, z - 0.15 * g], 0.11 * g, w);
    b.add(kugel(0.09 * g, 8, 6), 0x23232b, { p: [x + s * 0.17 * g, y + 1.6 * g, z - 0.44 * g], s: [1, 1.4, 0.5] });
  }
  return b.add(kugel(0.11 * g, 8, 6), 0x23232b, { p: [x, y + 1.33 * g, z - 0.49 * g], s: [1, 1.3, 0.5] });
}

// ---------- Bewuchs ----------
// „hell“ nennt die Sorten, die von selbst leuchten.

export function dekoMond() {
  // Kristall: sechseckige Säule mit Spitze, beliebig geneigt
  const kristall = (b, x, z, h, r, farbe, neig = [0, 0, 0]) => {
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(...neig));
    const hoch = new THREE.Vector3(0, 1, 0).applyQuaternion(q);
    const auf = (t) => [x + hoch.x * t, hoch.y * t - 0.2, z + hoch.z * t];
    return b.add(flach(zylinder(r, r * 1.15, h, 6)), farbe, { p: auf(h / 2), q }).add(flach(kegel(r, r * 1.7, 6)), farbe, { p: auf(h + r * 0.85), q });
  };
  const gruppe = new Builder();
  kristall(gruppe, 0, 0, 3.3, 0.5, 0x7fe9ff);
  kristall(gruppe, 0.7, 0.2, 2.0, 0.36, 0xc79bff, [0, 0, -0.45]);
  kristall(gruppe, -0.6, -0.1, 1.7, 0.32, 0x9fd0ff, [0.2, 0, 0.5]);
  kristall(gruppe, 0.1, 0.6, 1.2, 0.26, 0xc79bff, [0.55, 0, 0.1]);
  return {
    laub: gruppe.geometry(),
    // Pflanze von einem fremden Stern: krummer Stängel mit Leuchtkugeln
    tanne: new Builder()
      .limb([0, -0.2, 0], [0.15, 1.4, 0], 0.16, 0x3fb8a8)
      .limb([0.15, 1.4, 0], [-0.1, 2.6, 0.1], 0.13, 0x4fd0b8)
      .limb([-0.1, 2.6, 0.1], [0.5, 3.3, 0.1], 0.1, 0x3fb8a8)
      .add(kugel(0.36, 12, 10), 0xffe45c, { p: [0.75, 3.45, 0.1] })
      .limb([0.1, 1.2, 0], [-0.7, 1.9, -0.2], 0.08, 0x4fd0b8)
      .add(kugel(0.24, 10, 8), 0xff8ad0, { p: [-0.85, 2.05, -0.25] })
      .add(kugel(1, 8, 6), 0x3fb8a8, { p: [0.5, 0.9, 0.2], s: [0.5, 0.08, 0.2], r: [0, 0.4, 0.5] })
      .geometry(),
    // Geröll
    busch: new Builder()
      .add(knubbel(0.6), 0xa9adba, { p: [0, 0.25, 0], s: [1, 0.7, 1] })
      .add(knubbel(0.4), 0xc2c6d2, { p: [0.55, 0.18, 0.1], s: [1, 0.7, 1] })
      .add(knubbel(0.34), 0x8f93a3, { p: [-0.5, 0.15, -0.15], s: [1, 0.7, 1] })
      .geometry(),
    // kleiner Leuchtkristall
    blume: new Builder()
      .add(flach(kegel(0.08, 0.42, 5)), 0xffffff, { p: [0, 0.18, 0] })
      .add(flach(kegel(0.06, 0.3, 5)), 0xffffff, { p: [0.09, 0.12, 0.03], r: [0, 0, -0.5] })
      .geometry(),
    // Leuchtpilz
    pilz: new Builder()
      .add(zylinder(0.08, 0.11, 0.34, 8), 0xe6fbff, { p: [0, 0.17, 0] })
      .add(halb(0.28, 12, 8), 0x7fe9ff, { p: [0, 0.3, 0], s: [1, 0.8, 1] })
      .add(kugel(0.05, 6, 5), 0xfff27a, { p: [0.12, 0.45, 0.1] })
      .add(kugel(0.05, 6, 5), 0xfff27a, { p: [-0.13, 0.43, 0.02] })
      .add(kugel(0.05, 6, 5), 0xfff27a, { p: [0.02, 0.41, -0.18] })
      .geometry(),
    // Brocken mit kleinem Krater daneben
    stein: new Builder()
      .add(knubbel(0.5), 0x9da1b0, { p: [0, 0.2, 0], s: [1, 0.7, 0.9] })
      .add(knubbel(0.25), 0xb9bdca, { p: [0.5, 0.1, 0.2] })
      .add(ring(0.3, 0.09, 10), 0x8f93a3, { p: [-0.75, 0.03, 0.3], r: LIEGT, s: [1, 1, 0.6] })
      .geometry(),
    hell: ['blume', 'pilz'],
  };
}

export function dekoMeer() {
  // Koralle: verzweigt sich zweimal, an den Enden helle Knospen
  const koralle = new Builder();
  const ast = (von, richtung, lang, dick, tiefe) => {
    const bis = [von[0] + richtung[0] * lang, von[1] + richtung[1] * lang, von[2] + richtung[2] * lang];
    koralle.limb(von, bis, dick, tiefe % 2 ? 0xff9a6a : 0xff7a8a);
    if (tiefe >= 2) return koralle.add(kugel(dick * 1.7, 8, 6), 0xffe0ea, { p: bis });
    for (const [dx, dz] of [[0.6, 0.2], [-0.55, 0.3], [0.05, -0.65]]) {
      const r = new THREE.Vector3(richtung[0] + dx, richtung[1] * 0.9 + 0.2, richtung[2] + dz).normalize();
      ast(bis, r.toArray(), lang * 0.7, dick * 0.72, tiefe + 1);
    }
  };
  ast([0, -0.2, 0], [0, 1, 0], 1.6, 0.3, 0);

  // Seetang: langer Stiel, der sich schlängelt, mit Blättern links und rechts
  const tang = new Builder();
  let unten = [0, -0.2, 0];
  for (let i = 0; i < 6; i++) {
    const oben = [Math.sin(i * 1.3) * 0.28, 0.75 * (i + 1) - 0.2, Math.cos(i * 1.7) * 0.2];
    const s = i % 2 ? 1 : -1;
    tang.limb(unten, oben, 0.08, 0x2f8a4a);
    tang.add(kugel(1, 8, 6), i % 2 ? 0x3fae5a : 0x58c96c, { p: [oben[0] + s * 0.38, oben[1] - 0.1, oben[2]], s: [0.42, 0.5, 0.07], r: [0, i * 0.9, -s * 0.5] });
    unten = oben;
  }

  // Seeanemone
  const anemone = new Builder().add(kugel(0.45, 12, 8), 0xc85aa0, { p: [0, 0.2, 0], s: [1, 0.7, 1] });
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * KREIS;
    const r = i % 3 === 0 ? 0.12 : 0.32;
    const h = 0.95 + (i % 2) * 0.15;
    anemone.limb([Math.sin(a) * r, 0.4, Math.cos(a) * r], [Math.sin(a) * (r + 0.25), h, Math.cos(a) * (r + 0.25)], 0.06, 0xff8fc8);
    anemone.add(kugel(0.08, 6, 5), 0xfff0a0, { p: [Math.sin(a) * (r + 0.27), h + 0.07, Math.cos(a) * (r + 0.27)] });
  }

  // Seestern
  const stern = new Builder().add(kugel(0.1, 8, 6), 0xffffff, { p: [0, 0.05, 0], s: [1, 0.5, 1] });
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * KREIS;
    stern.add(kugel(1, 6, 5), 0xffffff, { p: [Math.sin(a) * 0.14, 0.04, Math.cos(a) * 0.14], s: [0.06, 0.035, 0.15], r: [0, a, 0] });
  }

  return {
    laub: koralle.geometry(),
    tanne: tang.geometry(),
    busch: anemone.geometry(),
    blume: stern.geometry(),
    // Muschel, halb geöffnet, mit Perle
    pilz: new Builder()
      .add(kugel(0.26, 10, 8), 0xf3d9e6, { p: [0, 0.06, 0], s: [1, 0.3, 0.85] })
      .add(kugel(0.26, 10, 8), 0xe6b8d0, { p: [0, 0.2, 0.05], s: [1, 0.16, 0.85], r: [0.6, 0, 0] })
      .add(kugel(0.09, 8, 6), 0xffffff, { p: [0, 0.17, -0.06] })
      .geometry(),
    // Fels mit Röhrenschwämmen
    stein: new Builder()
      .add(knubbel(0.5), 0x7f8fa8, { p: [0, 0.2, 0], s: [1, 0.7, 0.9] })
      .add(knubbel(0.25), 0x93a3ba, { p: [0.5, 0.1, 0.2] })
      .add(zylinder(0.1, 0.08, 0.5, 8), 0xffd23a, { p: [-0.1, 0.62, 0.05] })
      .add(zylinder(0.08, 0.06, 0.36, 8), 0xffb02e, { p: [0.12, 0.55, -0.1], r: [0.2, 0, -0.3] })
      .geometry(),
  };
}

export function dekoNacht() {
  const holz = 0x5a4a66;
  return {
    // knorriger, fast kahler Baum mit ein paar Herbstblättern
    laub: new Builder()
      .limb([0, -0.2, 0], [0.1, 2.2, 0], 0.26, holz)
      .limb([0.1, 2.2, 0], [1.2, 3.5, 0.2], 0.15, holz)
      .limb([0.1, 2.0, 0], [-1.1, 3.6, -0.2], 0.14, holz)
      .limb([0.1, 2.2, 0], [0.2, 4.2, 0.5], 0.13, holz)
      .limb([1.2, 3.5, 0.2], [1.9, 4.4, 0.1], 0.07, holz)
      .limb([-1.1, 3.6, -0.2], [-1.7, 4.6, 0.1], 0.07, holz)
      .limb([0.2, 4.2, 0.5], [-0.3, 5.1, 0.4], 0.06, holz)
      .add(knubbel(0.5), 0xd9772e, { p: [1.6, 4.1, 0.2] })
      .add(knubbel(0.42), 0xc2552e, { p: [-1.4, 4.3, -0.1] })
      .add(knubbel(0.38), 0xe8a52e, { p: [0.1, 4.9, 0.5] })
      .geometry(),
    tanne: new Builder()
      .add(zylinder(0.18, 0.24, 2.0, 8), holz, { p: [0, 0.2, 0] })
      .add(kegel(1.4, 1.9), 0x2a6a5e, { p: [0, 1.95, 0] })
      .add(kegel(1.1, 1.7), 0x317a6a, { p: [0, 2.95, 0] })
      .add(kegel(0.75, 1.5), 0x3a8a76, { p: [0, 3.9, 0] })
      .geometry(),
    busch: new Builder()
      .add(knubbel(0.7), 0x2f6a5a, { p: [0, 0.4, 0] })
      .add(knubbel(0.5), 0x3a7a66, { p: [0.55, 0.3, 0.1] })
      .add(knubbel(0.45), 0x285a4e, { p: [-0.5, 0.25, -0.15] })
      .geometry(),
    // Leuchtpilzchen
    blume: new Builder()
      .add(zylinder(0.03, 0.04, 0.2, 5), 0xffffff, { p: [0, 0.1, 0] })
      .add(halb(0.12, 8, 5), 0xffffff, { p: [0, 0.18, 0], s: [1, 0.8, 1] })
      .geometry(),
    // kleine Kürbislaterne
    pilz: gesicht(kuerbis(new Builder(), [0, 0.22, 0], 0.3, [0xff9a2e, 0xf0821e]), [0, 0.22, 0], 0.3, 0xfff6b0).geometry(),
    // bemooster Stein
    stein: new Builder()
      .add(knubbel(0.5), 0x7a7f9a, { p: [0, 0.2, 0], s: [1, 0.7, 0.9] })
      .add(knubbel(0.36), 0x4f8a66, { p: [0.05, 0.42, 0], s: [1, 0.4, 0.9] })
      .add(knubbel(0.25), 0x8f94ad, { p: [0.5, 0.1, 0.2] })
      .geometry(),
    hell: ['blume', 'pilz'],
  };
}

// ---------- Bauten ----------

const METALL = 0xc9ced9;
const STAHL = 0x8f97a8;
const DUNKEL = 0x4a5266;
const WEISS = 0xf3f5fa;
const ROT = 0xe8452f;
const NACHT = 0x2f2a4a;

/** Kleiner Fisch, Nase nach -Z. */
function fisch(b, [x, y, z], dreh, farbe, streifen, g = 1) {
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, dreh, 0));
  const an = (dx, dy, dz) => new THREE.Vector3(dx * g, dy * g, dz * g).applyQuaternion(q).add(new THREE.Vector3(x, y, z)).toArray();
  b.add(kugel(1, 10, 8), farbe, { p: an(0, 0, 0), q, s: [0.22 * g, 0.4 * g, 0.75 * g] })
    .add(kugel(1, 8, 6), streifen, { p: an(0, 0, -0.1), q, s: [0.23 * g, 0.39 * g, 0.14 * g] })
    .add(kugel(1, 8, 6), farbe, { p: an(0, 0, 0.9), q, s: [0.05 * g, 0.38 * g, 0.26 * g] });
  for (const s of [1, -1]) b.add(kugel(0.07 * g, 6, 5), 0x15151c, { p: an(s * 0.17, 0.1, -0.45) });
  return b;
}

/** Fledermaus mit ausgebreiteten Flügeln, Nase nach -Z. */
function fledermaus(b, [x, y, z], dreh, g = 1) {
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, dreh, 0));
  const an = (dx, dy, dz) => new THREE.Vector3(dx * g, dy * g, dz * g).applyQuaternion(q).add(new THREE.Vector3(x, y, z)).toArray();
  b.add(kugel(0.22 * g, 8, 6), 0x3a3358, { p: an(0, 0, 0), q, s: [1, 1, 1.3] });
  for (const s of [1, -1]) {
    b.add(kugel(1, 8, 5), 0x4a4270, { p: an(s * 0.55, 0.1, 0.05), q, s: [0.5 * g, 0.04 * g, 0.3 * g] });
    b.add(kegel(0.07 * g, 0.16 * g, 4), 0x3a3358, { p: an(s * 0.1, 0.24, -0.1) });
  }
  return b;
}

export const MARKEN2 = {
  // ---------- Mond ----------
  rakete: {
    platz: 6.4,
    kontur: 0.1,
    kreise: [[0, 0, 4.6]],
    bau: (b) => {
      b.add(zylinder(4.4, 4.8, 0.8, 18), STAHL, { p: [0, 0.4, 0] }) // Startplatz
        .add(zylinder(1.0, 1.5, 1.6, 12), DUNKEL, { p: [0, 1.9, 0] }) // Düse
        .add(zylinder(1.7, 1.7, 8.4, 18), WEISS, { p: [0, 6.9, 0] })
        .add(zylinder(1.73, 1.73, 0.9, 18), ROT, { p: [0, 9.6, 0] })
        .add(halb(1.7, 18, 10), ROT, { p: [0, 11.1, 0], s: [1, 2.3, 1] }) // Spitze
        .add(zylinder(0.06, 0.06, 1.4, 6), METALL, { p: [0, 15.5, 0] })
        .add(kugel(0.8, 14, 10), 0x7fd6ff, { p: [0, 7.8, -1.42], s: [1, 1, 0.45] }) // Bullauge
        .add(ring(0.84, 0.15, 18), 0xffd23a, { p: [0, 7.8, -1.62] });
      for (let i = 0; i < 3; i++) {
        // Flossen: eine hinten, zwei schräg vorn – so bleibt das Bullauge frei
        const a = (i / 3) * KREIS;
        b.add(kasten(0.3, 3.6, 2.4), ROT, { p: [Math.sin(a) * 2.5, 3.6, Math.cos(a) * 2.5], r: [0, a, 0] });
        b.add(kasten(0.34, 1.3, 1.5), ROT, { p: [Math.sin(a) * 2.1, 5.9, Math.cos(a) * 2.1], r: [0, a, 0] });
      }
      return b;
    },
  },
  ufo: {
    platz: 6,
    kontur: 0.09,
    liegt: true,
    // am Boden nur der Landeplatz …
    bau: (b) => b.add(ring(3.4, 0.24, 24), STAHL, { p: [0, 0.2, 0], r: LIEGT, s: [1, 1, 0.5] }),
    licht: (b) => {
      for (let i = 0; i < 6; i++) b.add(kugel(0.26, 8, 6), i % 2 ? 0x7fe9ff : 0xfff27a, { p: [Math.sin((i / 6) * KREIS) * 3.4, 0.36, Math.cos((i / 6) * KREIS) * 3.4] });
      return b;
    },
    // … die Untertasse schwebt darüber und dreht sich
    dreht: {
      p: [0, 6.5, 0],
      bau: (b) => {
        b.add(kugel(1, 22, 10), METALL, { s: [4.8, 0.85, 4.8] })
          .add(halb(2.1, 18, 10), 0x7fe9ff, { p: [0, 0.35, 0] })
          .add(zylinder(2.3, 1.5, 0.8, 16), STAHL, { p: [0, -0.85, 0] });
        for (let i = 0; i < 8; i++) b.add(kugel(0.36, 10, 8), i % 2 ? 0xffd23a : 0xff5a4a, { p: [Math.sin((i / 8) * KREIS) * 4.2, 0.05, Math.cos((i / 8) * KREIS) * 4.2] });
        return b;
      },
      bewege: (teil, zeit) => {
        teil.rotation.y = zeit * 0.8;
        teil.position.y = 6.5 + Math.sin(zeit * 1.3) * 0.6;
      },
    },
  },
  station: {
    platz: 9,
    kontur: 0.1,
    kreise: [[-3, 0, 4.5], [4.2, 0.5, 3.3]],
    hebt: 1.1,
    bau: (b) =>
      b
        .add(zylinder(4.5, 4.9, 2.4, 20), STAHL, { p: [-3, -1.2, 0] }) // Sockel: gleicht den Hang aus
        .add(zylinder(3.3, 3.7, 2.4, 18), STAHL, { p: [4.2, -1.2, 0.5] })
        .add(halb(4.2, 20, 10), WEISS, { p: [-3, 0, 0] })
        .add(halb(3, 18, 10), 0xe1e5ee, { p: [4.2, 0, 0.5] })
        .add(zylinder(1.1, 1.1, 4.4, 12), METALL, { p: [1, 1.0, 0.2], r: QUER }) // Verbindungsröhre
        .add(ring(4.04, 0.17, 26), 0xff8a3a, { p: [-3, 1.2, 0], r: LIEGT })
        .add(ring(2.86, 0.14, 22), 0x3a9fd9, { p: [4.2, 0.9, 0.5], r: LIEGT })
        .add(kasten(1.7, 2.5, 0.6), DUNKEL, { p: [-3, 1.25, -3.95] }) // Schleuse
        .add(kasten(2.1, 0.3, 0.8), 0xff8a3a, { p: [-3, 2.6, -3.95] })
        .add(zylinder(0.08, 0.08, 4, 6), STAHL, { p: [-3, 6, 0] }) // Antenne
        .add(kugel(0.3, 10, 8), 0xff5a4a, { p: [-3, 8.1, 0] }),
    licht: (b) => {
      // erleuchtete Bullaugen
      for (const a of [-0.9, -0.45, 0.45, 0.9]) b.add(kugel(0.5, 10, 8), 0xffe27a, { p: [-3 + Math.sin(a) * 3.3, 2.5, -Math.cos(a) * 3.3], s: [1, 1, 0.5], r: [0, -a, 0] });
      for (const a of [-0.5, 0.3]) b.add(kugel(0.42, 10, 8), 0xffe27a, { p: [4.2 + Math.sin(a) * 2.3, 1.9, 0.5 - Math.cos(a) * 2.3], s: [1, 1, 0.5], r: [0, -a, 0] });
      return b;
    },
  },
  schuessel: {
    platz: 3.4,
    kontur: 0.07,
    kreise: [[0, 0, 1.5]],
    bau: (b) =>
      b
        .add(kasten(1.8, 0.4, 1.8), DUNKEL, { p: [0, 0.2, 0] })
        .add(zylinder(0.25, 0.4, 3.4, 8), STAHL, { p: [0, 1.9, 0] })
        .add(kugel(1, 18, 10), WEISS, { p: [0, 4.2, -0.3], s: [2.4, 2.4, 0.45], r: [0.6, 0, 0] }) // Schüssel, schräg nach oben
        .add(ring(2.4, 0.12, 22), 0xff8a3a, { p: [0, 4.2, -0.3], r: [0.6, 0, 0] })
        .limb([0, 4.2, -0.3], [0, 5.25, -1.85], 0.07, DUNKEL)
        .add(kugel(0.25, 10, 8), 0xff5a4a, { p: [0, 5.35, -1.98] }),
  },
  flagge: {
    platz: 1.6,
    kontur: 0.05,
    kreise: [[0, 0, 0.4]],
    bau: (b) =>
      b
        .add(zylinder(0.07, 0.07, 4.4, 8), METALL, { p: [0, 2.2, 0] })
        .add(kugel(0.14, 8, 6), 0xffd23a, { p: [0, 4.45, 0] })
        .add(kasten(1.9, 1.2, 0.06), 0x3a6fc4, { p: [0.98, 3.7, 0] })
        .add(kugel(0.36, 10, 8), 0xffd23a, { p: [0.98, 3.7, 0], s: [1, 1, 0.25] })
        .add(knubbel(0.3), 0xa9adba, { p: [0.2, 0.1, 0.1], s: [1, 0.6, 1] }),
  },
  // großer Krater neben dem Weg – man kann hindurchfahren
  mondkrater: {
    platz: 9.5,
    kontur: 0.1,
    liegt: true,
    bau: (b) =>
      b
        .add(ring(6.5, 1.5, 28), 0xa9adba, { p: [0, 0.05, 0], r: LIEGT, s: [1, 1, 0.5] })
        .add(zylinder(6.2, 6.2, 0.3, 28), 0x6f7386, { p: [0, 0.3, 0] })
        .add(knubbel(0.7), 0x8f93a3, { p: [1.6, 0.6, -1.2], s: [1, 0.7, 1] })
        .add(knubbel(0.45), 0xb9bdca, { p: [-2.2, 0.55, 1.0], s: [1, 0.7, 1] }),
  },

  // ---------- Korallenriff ----------
  // Schiffswrack, halb im Sand: liegt längs zum Weg, der Bug zeigt nach -X
  wrack: {
    platz: 11.5,
    kontur: 0.12,
    kreise: [[-5.5, 0, 3.4], [0, 0, 3.8], [5.5, 0, 3.8]],
    bau: (b) => {
      const holz = 0x8a5a36;
      const dunkel = 0x6b4426;
      const hellH = 0xa97644;
      b.add(new THREE.CylinderGeometry(1, 1, 12, 14, 1, false, Math.PI, Math.PI), holz, { p: [0, 3.4, 0], r: QUER, s: [3.6, 1, 2.7] }) // Rumpf: halbe Röhre
        .add(new THREE.ConeGeometry(1, 4.4, 14, 1, false, Math.PI, Math.PI), holz, { p: [-8.2, 3.4, 0], r: QUER, s: [3.6, 1, 2.7] }) // Bug
        .add(kasten(12.2, 0.5, 5.6), hellH, { p: [0, 3.4, 0] }) // Deck
        .add(kasten(3.2, 0.5, 3.0), hellH, { p: [-7.4, 3.4, 0] })
        .add(kasten(4.4, 2.6, 5.2), dunkel, { p: [3.9, 4.9, 0] }) // Achterkastell
        .add(kasten(4.8, 0.4, 5.6), hellH, { p: [3.9, 6.4, 0] })
        .add(zylinder(0.32, 0.4, 11, 8), dunkel, { p: [-1.6, 8.9, 0], r: [0.08, 0, 0.14] }) // schiefer Mast
        .add(zylinder(0.16, 0.16, 6.4, 6), dunkel, { p: [-2.5, 12.6, 0.4], r: [0, 0, Math.PI / 2 + 0.14] }) // Rah
        .add(kasten(5.2, 3.6, 0.1), 0xe6dcc0, { p: [-2.2, 10.7, 0.3], r: [0, 0, 0.14] }) // zerrissenes Segel
        .add(kasten(1.6, 1.2, 0.14), 0xd4c8a8, { p: [-0.6, 8.6, 0.3], r: [0, 0, 0.5] })
        .limb([-9.4, 3.8, 0], [-12.6, 5.6, 0], 0.18, dunkel) // Bugspriet
        .add(kugel(1, 10, 8), 0x2a1a12, { p: [1.2, 1.8, -2.5], s: [1.3, 1.0, 0.4] }) // Leck
        .add(knubbel(0.6), 0x3fae5a, { p: [-4.5, 3.9, 1.4], s: [1.4, 0.5, 1] }) // Seetang an Deck
        .add(knubbel(0.5), 0x58c96c, { p: [2.4, 6.75, -1.6], s: [1.3, 0.5, 1] });
      for (const x of [-4.2, -1.4, 3.4, 5.0]) b.add(kugel(0.36, 10, 8), 0x2a1a12, { p: [x, x > 2 ? 4.9 : 2.6, x > 2 ? -2.62 : -2.5], s: [1, 1, 0.3] }).add(ring(0.38, 0.08, 12), 0xd9a441, { p: [x, x > 2 ? 4.9 : 2.6, x > 2 ? -2.7 : -2.58] });
      return b;
    },
  },
  truhe: {
    platz: 2.8,
    kontur: 0.06,
    kreise: [[0, 0, 1.6]],
    bau: (b) => {
      const holz = 0x9b6a3c;
      const gold = 0xffd23a;
      b.add(kasten(2.4, 1.2, 1.6), holz, { p: [0, 0.6, 0] })
        .add(zylinder(0.8, 0.8, 2.4, 12), holz, { p: [0, 1.5, 0.95], r: QUER, s: [0.55, 1, 1] }) // Deckel, aufgeklappt
        .add(kasten(0.4, 0.5, 0.1), gold, { p: [0, 0.9, -0.83] }); // Schloss
      for (const x of [-0.95, 0.95]) b.add(kasten(0.26, 1.26, 1.66), 0xd9a441, { p: [x, 0.6, 0] }).add(zylinder(0.83, 0.83, 0.26, 12), 0xd9a441, { p: [x, 1.5, 0.95], r: QUER, s: [0.55, 1, 1] });
      // Goldschatz quillt heraus
      for (const [x, y, z, r] of [[0, 1.3, 0, 0.75], [-0.6, 1.25, 0.1, 0.5], [0.6, 1.22, -0.1, 0.5], [0.2, 1.6, 0.1, 0.4]]) b.add(knubbel(r), gold, { p: [x, y, z], s: [1, 0.6, 0.85] });
      return b
        .add(kugel(0.22, 10, 8), 0xffffff, { p: [-0.3, 1.75, -0.2] }) // Perle
        .add(kugel(0.2, 8, 6), 0xff4f7b, { p: [0.55, 1.6, -0.35] }) // Edelstein
        .add(zylinder(0.3, 0.3, 0.08, 12), gold, { p: [1.6, 0.06, -0.9], r: [0.2, 0, 0] })
        .add(zylinder(0.3, 0.3, 0.08, 12), gold, { p: [-1.5, 0.06, -1.3], r: [-0.1, 0, 0.2] });
    },
  },
  riesenmuschel: {
    platz: 3.2,
    kontur: 0.07,
    kreise: [[0, 0, 1.9]],
    bau: (b) => {
      b.add(kugel(1, 16, 10), 0xe6b8d0, { p: [0, 0.4, 0], s: [2.2, 0.7, 1.8] }) // untere Schale
        .add(kugel(1, 16, 10), 0xfff0f6, { p: [0, 0.75, -0.1], s: [1.9, 0.4, 1.5] })
        .add(kugel(1, 16, 10), 0xd99ac0, { p: [0, 2.0, 0.9], s: [2.2, 0.5, 1.8], r: [1.0, 0, 0] }) // obere Schale, aufgeklappt
        .add(kugel(0.6, 14, 10), 0xffffff, { p: [0, 1.4, -0.2] }); // Perle
      for (const x of [-1.4, -0.7, 0, 0.7, 1.4]) b.add(kugel(1, 8, 6), 0xc880aa, { p: [x, 0.42, -1.2 + Math.abs(x) * 0.25], s: [0.3, 0.5, 0.6] }); // gewellter Rand
      return b;
    },
  },
  anker: {
    platz: 3,
    kontur: 0.07,
    kreise: [[0, 0, 1.2]],
    hebt: 0.9,
    bau: (b) => {
      const eisen = 0x5a6478;
      b.limb([0.4, 0.2, 0], [-0.5, 4.6, 0], 0.22, eisen) // Schaft, schief im Sand
        .add(ring(0.5, 0.13, 14), eisen, { p: [-0.62, 5.2, 0], r: [0, 0, 0.2] })
        .limb([-1.6, 3.5, 0], [0.9, 4.0, 0], 0.15, 0x8a5a36) // Stock
        .add(new THREE.TorusGeometry(1.7, 0.22, 8, 16, Math.PI), eisen, { p: [0.36, 1.9, 0], r: [0, 0, Math.PI + 0.2] }); // die beiden Arme
      for (const s of [1, -1]) b.add(flach(kegel(0.5, 0.9, 4)), eisen, { p: [0.36 + s * 1.7 + 0.35 * (s > 0 ? 1 : 0.6), 2.1 + s * 0.4, 0], r: [0, 0, 0.2] });
      return b.add(knubbel(0.5), 0x3fae5a, { p: [0.9, 0.2, 0.3], s: [1.3, 0.5, 1] });
    },
  },
  // gelbes U-Boot: schwebt über ein paar Felsen
  uboot: {
    platz: 5,
    kontur: 0.09,
    kreise: [[0, 0, 1.6]],
    bau: (b) =>
      b
        .add(knubbel(1.4), 0x7f8fa8, { p: [0, 0.4, 0], s: [1.2, 0.6, 1] })
        .add(knubbel(0.8), 0x93a3ba, { p: [1.6, 0.3, 0.6], s: [1, 0.6, 1] })
        .add(knubbel(0.6), 0x3fae5a, { p: [-1.2, 0.5, -0.3], s: [1, 0.8, 1] }),
    dreht: {
      p: [0, 5.5, 0],
      bau: (b) => {
        const gelb = 0xffd23a;
        const dunkel = 0xd9a11e;
        b.add(kugel(1, 20, 12), gelb, { s: [5, 1.9, 1.9] })
          .add(zylinder(1.0, 1.2, 1.5, 12), gelb, { p: [-0.5, 2.1, 0] }) // Turm
          .add(zylinder(1.1, 1.1, 0.25, 12), dunkel, { p: [-0.5, 2.9, 0] })
          .add(zylinder(0.1, 0.1, 1.5, 6), STAHL, { p: [-0.9, 3.7, 0] }) // Sehrohr
          .limb([-0.9, 4.4, 0], [-1.5, 4.4, 0], 0.1, STAHL)
          .add(kasten(0.2, 2.6, 0.5), dunkel, { p: [4.5, 0, 0] }) // Ruder
          .add(kasten(0.2, 0.5, 2.6), dunkel, { p: [4.5, 0, 0] })
          .add(zylinder(0.25, 0.25, 0.7, 8), STAHL, { p: [5.1, 0, 0], r: QUER })
          .add(kasten(0.12, 2.0, 0.4), ROT, { p: [5.45, 0, 0], r: [0.5, 0, 0] }) // Schraube
          .add(kasten(0.12, 0.4, 2.0), ROT, { p: [5.45, 0, 0], r: [0.5, 0, 0] })
          .add(kugel(0.5, 10, 8), 0x7fd6ff, { p: [-4.4, 0.2, 0], s: [0.9, 1, 1] }); // Scheinwerferglas
        for (const x of [-2.6, -0.5, 1.6]) {
          const z = -1.9 * Math.sqrt(1 - (x / 5) ** 2);
          b.add(kugel(0.5, 12, 8), 0x7fd6ff, { p: [x, 0.3, z + 0.12], s: [1, 1, 0.35] }).add(ring(0.52, 0.1, 14), dunkel, { p: [x, 0.3, z + 0.04] });
        }
        return b;
      },
      bewege: (teil, zeit) => {
        teil.position.y = 5.5 + Math.sin(zeit * 0.8) * 0.5;
        teil.rotation.z = Math.sin(zeit * 0.5) * 0.05;
      },
    },
  },
  // ein Schwarm Fische, der um eine Koralle kreist
  fische: {
    platz: 3,
    kontur: 0.05,
    kreise: [[0, 0, 1.1]],
    bau: (b) =>
      b
        .add(knubbel(1.0), 0xff8a6a, { p: [0, 0.5, 0], s: [1.1, 0.8, 1] })
        .add(knubbel(0.6), 0xffb07a, { p: [0.8, 0.4, 0.3] })
        .limb([0, 0.9, 0], [0.3, 2.0, 0.1], 0.2, 0xff7a8a)
        .limb([0, 0.9, 0], [-0.7, 1.7, -0.2], 0.16, 0xff7a8a)
        .add(kugel(0.3, 8, 6), 0xffe0ea, { p: [0.3, 2.15, 0.1] })
        .add(kugel(0.24, 8, 6), 0xffe0ea, { p: [-0.75, 1.85, -0.2] }),
    dreht: {
      p: [0, 0, 0],
      bau: (b) => {
        const sorten = [[0xff8a2e, 0xffffff], [0x3a9fe8, 0xffe45c], [0xffd23a, 0x2b2b33]];
        for (let i = 0; i < 11; i++) {
          const a = (i / 11) * KREIS + (i % 3) * 0.2;
          const r = 3.6 + (i % 3) * 1.1;
          const [farbe, streifen] = sorten[i % 3];
          fisch(b, [Math.sin(a) * r, 2.2 + ((i * 7) % 5) * 0.8, Math.cos(a) * r], a - Math.PI / 2, farbe, streifen, 0.8 + (i % 2) * 0.3);
        }
        return b;
      },
      bewege: (teil, zeit) => {
        teil.rotation.y = zeit * 0.5;
        teil.position.y = Math.sin(zeit * 0.9) * 0.3;
      },
    },
  },
  // versunkene Säulen einer alten Stadt
  ruine: {
    platz: 5.6,
    kontur: 0.08,
    kreise: [[-3, 0, 1.3], [0, 0, 1.3], [3.6, 0.6, 2]],
    bau: (b) => {
      const stein = 0xbfd0d9;
      const hellS = 0xd9e8ee;
      for (const x of [-3, 0])
        b.add(zylinder(0.7, 0.8, 7, 12), stein, { p: [x, 3.5, 0] })
          .add(kasten(2, 0.6, 2), hellS, { p: [x, 0.3, 0] })
          .add(kasten(2, 0.7, 2), hellS, { p: [x, 7.25, 0] });
      return b
        .add(kasten(5.6, 1, 2.1), hellS, { p: [-1.5, 8.1, 0] })
        .add(zylinder(0.72, 0.8, 3.2, 12), stein, { p: [3.2, 1.6, 0], r: [0, 0, -0.08] })
        .add(kasten(2, 0.6, 2), hellS, { p: [3.2, 0.3, 0] })
        .add(zylinder(0.72, 0.72, 2.2, 12), stein, { p: [4.8, 0.7, 1.6], r: [Math.PI / 2, 0.4, 0] })
        .add(knubbel(0.6), 0x3fae5a, { p: [-1.5, 8.8, 0.2], s: [1.6, 0.5, 1] }) // bewachsen
        .add(knubbel(0.5), 0xff7a8a, { p: [3.2, 3.4, 0], s: [1, 0.7, 1] });
    },
  },

  // ---------- Geisterwald ----------
  spukhaus: {
    platz: 8.5,
    kontur: 0.1,
    kreise: [[-0.6, 0, 4.5], [4.0, 0.6, 2.6]],
    bau: (b) => {
      const wand = 0x7a72a0;
      const dunkel = 0x3f3862;
      b.add(kasten(6.4, 7, 6), wand, { p: [-0.6, 3.5, 0] })
        .add(dach(4.0, 4.4, 6.8), NACHT, { p: [-0.6, 8.45, 0] })
        .add(zylinder(1.7, 1.9, 10, 10), wand, { p: [4.0, 5, 0.6] }) // Turm
        .add(kegel(2.4, 4.4, 10), NACHT, { p: [4.0, 12.2, 0.6] })
        .add(kasten(1.5, 2.6, 0.3), dunkel, { p: [-0.6, 1.3, -3.02] }) // Tür
        .add(kasten(2.4, 0.3, 1.3), dunkel, { p: [-0.6, 0.15, -3.5] })
        .add(kasten(0.9, 2.8, 0.9), dunkel, { p: [-2.7, 10.2, 1.2], r: [0, 0, 0.12] }); // schiefer Schornstein
      // schiefe Fensterläden
      for (const x of [-2.4, 1.2]) for (const s of [1, -1]) b.add(kasten(0.5, 1.7, 0.14), dunkel, { p: [x + s * 0.95, 4.9, -3.04], r: [0, 0, s * 0.09] });
      return b;
    },
    licht: (b) => {
      const gelb = 0xffd75a;
      const sprosse = 0x3f3862;
      for (const x of [-2.4, 1.2])
        b.add(kasten(1.3, 1.5, 0.1), gelb, { p: [x, 4.9, -3.03] })
          .add(kasten(1.3, 0.12, 0.14), sprosse, { p: [x, 4.9, -3.04] })
          .add(kasten(0.12, 1.5, 0.14), sprosse, { p: [x, 4.9, -3.04] });
      return b
        .add(kugel(0.55, 10, 8), 0xffb03a, { p: [-0.6, 8.2, -3.4], s: [1, 1, 0.2] }) // rundes Fenster im Giebel
        .add(kugel(0.5, 10, 8), gelb, { p: [4.0, 8.2, -1.18], s: [0.8, 1.3, 0.25] }) // Turmfenster
        .add(kugel(0.14, 8, 6), gelb, { p: [-0.1, 1.3, -3.2] }); // Türknauf
    },
    // ein Gespenst schwebt um das Haus
    dreht: {
      p: [0, 7, 0],
      bau: (b) => gespenst(b, [7.6, -1, 0], 1.5),
      bewege: (teil, zeit) => {
        teil.rotation.y = zeit * 0.45;
        teil.position.y = 7 + Math.sin(zeit * 1.1) * 0.7;
      },
    },
  },
  laterne: {
    platz: 1.3,
    kontur: 0.05,
    kreise: [[0, 0, 0.4]],
    bau: (b) =>
      b
        .add(zylinder(0.3, 0.38, 0.5, 8), NACHT, { p: [0, 0.25, 0] })
        .add(zylinder(0.1, 0.13, 4.2, 8), NACHT, { p: [0, 2.3, 0] })
        .limb([0, 4.3, 0], [0, 4.75, -0.9], 0.07, NACHT)
        .add(kegel(0.46, 0.4, 6), NACHT, { p: [0, 4.66, -1.0] }) // Dach der Lampe
        .add(zylinder(0.22, 0.22, 0.08, 6), NACHT, { p: [0, 3.86, -1.0] }),
    licht: (b) => b.add(kugel(0.3, 10, 8), 0xffe27a, { p: [0, 4.18, -1.0], s: [1, 1.2, 1] }),
  },
  kuerbisse: {
    platz: 3.4,
    kontur: 0.07,
    kreise: [[0.3, 0, 2.2]],
    hebt: 0.4,
    bau: (b) => {
      kuerbis(b, [0, 1.0, 0], 1.4);
      kuerbis(b, [2.0, 0.7, -0.5], 1.0, [0xf5a02e, 0xe0851e]);
      kuerbis(b, [-1.7, 0.55, -0.7], 0.8);
      return b;
    },
    licht: (b) => {
      gesicht(b, [0, 1.0, 0], 1.4);
      gesicht(b, [2.0, 0.7, -0.5], 1.0);
      return gesicht(b, [-1.7, 0.55, -0.7], 0.8);
    },
  },
  // alter Baum: auf dem Ast sitzt eine Eule, um die Krone flattern Fledermäuse
  eulenbaum: {
    platz: 3,
    kontur: 0.08,
    kreise: [[0, 0, 1.1]],
    bau: (b) => {
      const holz = 0x5a4a66;
      b.limb([0, -0.3, 0], [0.2, 4.5, 0], 0.7, holz)
        .limb([0.2, 4.5, 0], [2.6, 6.6, -0.4], 0.36, holz)
        .limb([0.2, 4.2, 0], [-2.4, 6.2, 0.3], 0.34, holz)
        .limb([0.2, 4.8, 0], [0.4, 8.2, 0.5], 0.3, holz)
        .limb([2.6, 6.6, -0.4], [3.6, 8.4, -0.2], 0.16, holz)
        .limb([2.6, 6.6, -0.4], [4.2, 6.4, -0.8], 0.14, holz)
        .limb([-2.4, 6.2, 0.3], [-3.4, 8.0, 0.2], 0.15, holz)
        .limb([-2.4, 6.2, 0.3], [-4.0, 5.8, 0.6], 0.13, holz)
        .limb([0.4, 8.2, 0.5], [1.2, 9.8, 0.3], 0.13, holz)
        .limb([0.4, 8.2, 0.5], [-0.6, 9.9, 0.7], 0.12, holz)
        .add(kugel(0.5, 10, 8), 0x2a2238, { p: [0.1, 2.4, -0.62], s: [0.7, 1, 0.4] }) // Astloch
        .add(knubbel(0.6), 0xd9772e, { p: [3.4, 8.2, -0.2] })
        .add(knubbel(0.5), 0xc2552e, { p: [-3.3, 7.8, 0.2] });
      // die Eule
      const [x, y, z] = [-1.5, 6.1, 0.1];
      b.add(kugel(0.5, 12, 10), 0x9a7652, { p: [x, y, z], s: [1, 1.25, 0.9] })
        .add(kugel(0.36, 10, 8), 0xe0c8a0, { p: [x, y - 0.12, z - 0.2], s: [0.9, 1.1, 0.7] })
        .add(kegel(0.08, 0.2, 4), 0xffb02e, { p: [x, y + 0.2, z - 0.48], r: [-2.2, 0, 0] });
      for (const s of [1, -1]) b.add(kegel(0.13, 0.28, 4), 0x9a7652, { p: [x + s * 0.28, y + 0.66, z] });
      return b;
    },
    licht: (b) => {
      for (const s of [1, -1]) b.add(kugel(0.16, 10, 8), 0xffe45c, { p: [-1.5 + s * 0.2, 6.42, -0.3], s: [1, 1, 0.4] }).add(kugel(0.07, 8, 6), 0x1c1414, { p: [-1.5 + s * 0.2, 6.42, -0.37] });
      return b;
    },
    dreht: {
      p: [0, 9.5, 0],
      bau: (b) => {
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * KREIS + (i % 2) * 0.4;
          fledermaus(b, [Math.sin(a) * (4.2 + (i % 3) * 0.8), (i % 3) * 0.9 - 0.6, Math.cos(a) * (4.2 + (i % 3) * 0.8)], a + Math.PI / 2, 1.3);
        }
        return b;
      },
      bewege: (teil, zeit) => {
        teil.rotation.y = -zeit * 1.1;
        teil.position.y = 9.5 + Math.sin(zeit * 2.3) * 0.4;
      },
    },
  },
};
