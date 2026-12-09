// Bewuchs für Wüste und Tropen und die großen Bauten am Wegrand:
// Pyramiden, Sphinx, Vulkane, Windmühle, Iglu … Alles aus einfachen Formen, vorne ist -Z.

import * as THREE from 'three';
import { Builder, kugel, knubbel, zylinder, kegel } from './toon.js';

const Q = (x, y, z = 0) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, 'YXZ'));
const kasten = (b, h, t) => new THREE.BoxGeometry(b, h, t);

/** Kantige Form: jede Fläche bekommt ihre eigene Helligkeit (für Pyramiden und Dächer). */
export function flach(geo) {
  const g = geo.toNonIndexed();
  g.computeVertexNormals();
  return g;
}

/** Dach: ein liegendes Dreiecksprisma mit dem First entlang Z. */
export const dach = (halbBreit, hoch, lang) => flach(zylinder(halbBreit / 0.866, halbBreit / 0.866, lang, 3)).rotateX(-Math.PI / 2).scale(1, hoch / (halbBreit / 0.866) / 1.5, 1);

/** Palme: gebogener Stamm aus Ringen, oben ein Schopf aus Wedeln. */
function palme(b, { hoch = 4.4, stamm = [0xb07a48, 0x9c693c], gruen = [0x3fae4a, 0x55c460], nuss = 0x7a4a2a, wedel = 7 } = {}) {
  const n = 6;
  let x = 0;
  for (let i = 0; i < n; i++) {
    x = Math.pow(i / (n - 1), 1.6) * 0.7;
    b.add(zylinder(0.2 - i * 0.012, 0.24 - i * 0.012, hoch / n + 0.12, 8), stamm[i % 2], { p: [x, (i + 0.5) * (hoch / n) - 0.25, 0], r: [0, 0, -0.1 - i * 0.03] });
  }
  const oben = [x + 0.05, hoch - 0.2, 0];
  for (let i = 0; i < wedel; i++) {
    const q = Q(0.42 + (i % 2) * 0.22, (i / wedel) * Math.PI * 2 + 0.4);
    const dir = new THREE.Vector3(0, 0, 1).applyQuaternion(q);
    b.add(kugel(1, 8, 6), gruen[i % 2], { p: [oben[0] + dir.x * 1.2, oben[1] + dir.y * 1.2 + 0.12, oben[2] + dir.z * 1.2], q, s: [0.36, 0.07, 1.35] });
  }
  b.add(knubbel(0.3), gruen[0], { p: oben });
  if (nuss) for (const [dx, dz] of [[0.22, 0.12], [-0.18, 0.16], [0.02, -0.24]]) b.add(kugel(0.15, 8, 6), nuss, { p: [oben[0] + dx, oben[1] - 0.28, oben[2] + dz] });
  return b;
}

// ---------- Bewuchs ----------
// Die Namen sind die Plätze, die welt.js verteilt: „laub“ und „tanne“ sind die großen Pflanzen,
// „busch“, „blume“, „pilz“ und „stein“ die kleinen.

export function dekoWueste() {
  const gruen = 0x4fa860;
  const hell = 0x5cb86c;
  return {
    laub: palme(new Builder(), { hoch: 4.6 }).geometry(), // Dattelpalme
    // Säulenkaktus mit zwei Armen und Blüte
    tanne: new Builder()
      .limb([0, -0.2, 0], [0, 3.0, 0], 0.36, gruen)
      .limb([0.3, 1.4, 0], [0.95, 1.5, 0], 0.2, gruen)
      .limb([0.95, 1.5, 0], [0.95, 2.4, 0], 0.2, hell)
      .limb([-0.3, 1.9, 0], [-0.85, 2.0, 0], 0.18, gruen)
      .limb([-0.85, 2.0, 0], [-0.85, 2.7, 0], 0.18, hell)
      .add(kugel(0.16, 8, 6), 0xff7ab8, { p: [0.05, 3.42, 0] })
      .add(kugel(0.1, 8, 6), 0xff7ab8, { p: [0.95, 2.66, 0] })
      .geometry(),
    // dürrer Strauch
    busch: new Builder()
      .add(knubbel(0.6), 0xb5a35c, { p: [0, 0.3, 0], s: [1, 0.7, 1] })
      .add(knubbel(0.4), 0xc9b872, { p: [0.5, 0.22, 0.1], s: [1, 0.7, 1] })
      .add(knubbel(0.36), 0xa39150, { p: [-0.45, 0.2, -0.15], s: [1, 0.7, 1] })
      .geometry(),
    // Grasbüschel
    blume: new Builder()
      .add(kegel(0.05, 0.4, 5), 0xd6c878, { p: [0, 0.18, 0] })
      .add(kegel(0.045, 0.32, 5), 0xd6c878, { p: [0.08, 0.14, 0.03], r: [0, 0, -0.4] })
      .add(kegel(0.045, 0.32, 5), 0xd6c878, { p: [-0.08, 0.14, -0.02], r: [0, 0, 0.4] })
      .geometry(),
    // Kugelkaktus mit gelber Blüte
    pilz: new Builder()
      .add(kugel(0.26, 10, 8), hell, { p: [0, 0.2, 0], s: [1, 0.85, 1] })
      .add(kugel(0.09, 8, 6), 0xffd23a, { p: [0, 0.44, 0] })
      .geometry(),
    stein: new Builder()
      .add(knubbel(0.5), 0xd6a36a, { p: [0, 0.2, 0], s: [1, 0.7, 0.9] })
      .add(knubbel(0.25), 0xe3b983, { p: [0.5, 0.1, 0.2] })
      .geometry(),
  };
}

export function dekoTropen() {
  // Bananenstaude: dicker Strunk, große Blätter nach oben, eine Staude Bananen
  const staude = new Builder().limb([0, -0.2, 0], [0, 1.5, 0], 0.22, 0x8fbf5a);
  for (let i = 0; i < 6; i++) {
    const q = Q(-0.75 + (i % 2) * 0.4, (i / 6) * Math.PI * 2);
    const dir = new THREE.Vector3(0, 0, 1).applyQuaternion(q);
    staude.add(kugel(1, 8, 6), i % 2 ? 0x3fb05a : 0x58c96c, { p: [dir.x, 1.5 + dir.y, dir.z], q, s: [0.42, 0.06, 1.15] });
  }
  for (const [x, z] of [[0.24, 0.18], [0.34, 0.08], [0.28, 0.3]]) staude.limb([x, 1.35, z], [x + 0.03, 1.0, z + 0.02], 0.06, 0xffd93a);
  return {
    laub: palme(new Builder(), { hoch: 5.2, gruen: [0x2fa04d, 0x46bd5e], wedel: 8 }).geometry(), // Kokospalme
    tanne: staude.geometry(),
    // Busch mit Blüten
    busch: new Builder()
      .add(knubbel(0.7), 0x2f9a4f, { p: [0, 0.4, 0] })
      .add(knubbel(0.5), 0x3fb05a, { p: [0.55, 0.3, 0.1] })
      .add(knubbel(0.45), 0x28883f, { p: [-0.5, 0.25, -0.15] })
      .add(kugel(0.13, 8, 6), 0xff4f7b, { p: [0.2, 0.95, 0.3] })
      .add(kugel(0.12, 8, 6), 0xffb02e, { p: [-0.35, 0.72, 0.25] })
      .add(kugel(0.11, 8, 6), 0xff4f7b, { p: [0.7, 0.62, -0.2] })
      .geometry(),
    // Hibiskus
    blume: new Builder()
      .add(zylinder(0.02, 0.02, 0.36, 5), 0x58c96c, { p: [0, 0.18, 0] })
      .add(kugel(0.14, 8, 6), 0xffffff, { p: [0, 0.38, 0], s: [1, 0.5, 1] })
      .add(kugel(0.05, 6, 5), 0xffe45c, { p: [0, 0.45, 0] })
      .geometry(),
    // Ananas
    pilz: new Builder()
      .add(kugel(0.2, 10, 8), 0xe8a52e, { p: [0, 0.22, 0], s: [0.85, 1.2, 0.85] })
      .add(kegel(0.07, 0.3, 5), 0x3fb05a, { p: [0, 0.56, 0] })
      .add(kegel(0.06, 0.26, 5), 0x58c96c, { p: [0.08, 0.5, 0], r: [0, 0, -0.6] })
      .add(kegel(0.06, 0.26, 5), 0x58c96c, { p: [-0.08, 0.5, 0], r: [0, 0, 0.6] })
      .geometry(),
    // dunkles Lavagestein
    stein: new Builder()
      .add(knubbel(0.5), 0x4f4a55, { p: [0, 0.2, 0], s: [1, 0.7, 0.9] })
      .add(knubbel(0.25), 0x66606c, { p: [0.5, 0.1, 0.2] })
      .geometry(),
  };
}

// ---------- Bauten ----------
// platz = Radius, den der Bau am Boden braucht (dort wächst nichts) · kontur = Dicke der Umrisslinie ·
// kreise = [x, z, Radius]: daran prallt man ab · bau = die Form · dreht = ein Teil, das sich dreht (Windmühle).

const SAND = 0xe9c57c;
const STEIN = 0xeadbb8;
const HOLZ = 0x8a5a36;

/** Gesicht eines Totems: große Augen, Zähne. */
function fratze(b, y, breit, farbe) {
  for (const s of [1, -1])
    b.add(kugel(0.26, 10, 8), 0xffffff, { p: [s * 0.36, y + 0.25, -breit / 2], s: [1, 1, 0.4] }).add(kugel(0.11, 8, 6), 0x2b2222, { p: [s * 0.36, y + 0.25, -breit / 2 - 0.09] });
  b.add(kasten(0.9, 0.3, 0.12), 0x2b2222, { p: [0, y - 0.35, -breit / 2] });
  for (const x of [-0.27, 0, 0.27]) b.add(kasten(0.2, 0.2, 0.14), 0xffffff, { p: [x, y - 0.32, -breit / 2 - 0.02] });
  b.add(kasten(0.3, 0.5, 0.3), farbe, { p: [0, y - 0.02, -breit / 2 - 0.06] });
}

export const MARKEN = {
  // ---------- Wüste ----------
  pyramide: {
    platz: 33,
    kontur: 0.22,
    kreise: [[0, 0, 26]],
    bau: (b) =>
      b
        .add(flach(new THREE.ConeGeometry(42, 40, 4)), SAND, { p: [0, 20, 0], r: [0, Math.PI / 4, 0] })
        .add(flach(new THREE.ConeGeometry(7.8, 7.4, 4)), 0xffd23a, { p: [0, 36.6, 0], r: [0, Math.PI / 4, 0] }) // goldene Spitze
        .add(kasten(5, 7, 3), 0x7a5230, { p: [0, 2.5, -28.6] }) // Eingang
        .add(kasten(7.4, 1.3, 3.8), 0xd9b36a, { p: [0, 6.5, -28.6] }),
  },
  stufen: {
    platz: 28,
    kontur: 0.2,
    kreise: [[0, 0, 24]],
    bau: (b) => {
      for (let i = 0; i < 6; i++) b.add(kasten(48 - i * 7.4, 5, 48 - i * 7.4), i % 2 ? 0xd9b06a : 0xe6c17e, { p: [0, 2.5 + i * 5, 0] });
      // Treppe an der Vorderseite und ein kleiner Tempel obenauf
      for (let i = 0; i < 6; i++) b.add(kasten(7, 5, 3.7), 0xf0d59a, { p: [0, 2.5 + i * 5 - 2.4, -24 + i * 3.7 - 1.8] });
      return b.add(kasten(7, 4.5, 7), 0xc99555, { p: [0, 32, 0] }).add(kasten(9, 1, 9), 0xf0d59a, { p: [0, 34.6, 0] });
    },
  },
  sphinx: {
    platz: 10,
    kontur: 0.12,
    kreise: [[0, -5, 3.6], [0, 1, 3.8], [0, 6.5, 3.6]],
    bau: (b) => {
      const s = 0xdcb070;
      const d = 0xc99a58;
      const gold = 0xf0c040;
      b.add(kugel(1, 14, 10), s, { p: [0, 2.6, 2.5], s: [2.6, 2.4, 6] }) // Löwenleib
        .add(kugel(1, 12, 8), s, { p: [0, 2.5, 6.8], s: [3.0, 2.6, 2.5] })
        .add(kasten(3.4, 4.6, 3.2), s, { p: [0, 3.9, -2.6] }) // Brust
        .add(kugel(1.9, 14, 12), s, { p: [0, 7.7, -3.0], s: [1, 1.05, 1] }) // Kopf
        .add(kasten(4.8, 1.3, 3.6), gold, { p: [0, 9.25, -2.7] }) // Kopftuch
        .add(kasten(0.7, 1.7, 0.7), gold, { p: [0, 5.45, -4.35] }) // Bart
        .add(kasten(1.3, 0.16, 0.2), 0x7a5230, { p: [0, 6.75, -4.66] })
        .limb([0, 3.4, 8.6], [1.6, 2.2, 10.4], 0.3, d); // Schwanz
      for (const x of [-1.75, 1.75]) {
        b.add(kasten(1.5, 1.4, 6.4), s, { p: [x, 0.7, -5.4] }) // Pranken
          .add(kugel(1, 10, 8), d, { p: [x, 0.8, -8.6], s: [0.85, 0.75, 0.9] })
          .add(kasten(1.1, 4.8, 2.5), gold, { p: [x * 1.3, 6.7, -2.7], r: [0, 0, x > 0 ? 0.13 : -0.13] })
          .add(kugel(0.25, 8, 6), 0x3a2a22, { p: [x * 0.42, 8.0, -4.72], s: [1.3, 0.8, 0.5] });
        for (const y of [5.6, 7.3]) b.add(kasten(1.16, 0.55, 2.56), 0x3a6fc4, { p: [x * 1.3 + (x > 0 ? 1 : -1) * (7 - y) * 0.13, y, -2.7], r: [0, 0, x > 0 ? 0.13 : -0.13] });
      }
      return b;
    },
  },
  obelisk: {
    platz: 2.6,
    kontur: 0.07,
    kreise: [[0, 0, 1.9]],
    bau: (b) => {
      b.add(kasten(3.6, 1, 3.6), 0xd9b36a, { p: [0, 0.5, 0] })
        .add(flach(new THREE.CylinderGeometry(0.95, 1.45, 13, 4)), 0xecd096, { p: [0, 7.5, 0], r: [0, Math.PI / 4, 0] })
        .add(flach(new THREE.ConeGeometry(0.98, 2, 4)), 0xffd23a, { p: [0, 15, 0], r: [0, Math.PI / 4, 0] });
      // ein paar eingemeißelte Zeichen
      for (const [y, w] of [[4, 0.9], [5.6, 0.5], [7, 0.8], [8.6, 0.45], [10, 0.6]]) b.add(kasten(w, 0.5, 0.12), 0xb98548, { p: [0, y, -(1.02 - (y - 1) * 0.027)] });
      return b;
    },
  },
  saeulen: {
    platz: 5.6,
    kontur: 0.08,
    kreise: [[-3, 0, 1.3], [0, 0, 1.3], [3.6, 0.6, 2]],
    bau: (b) => {
      for (const x of [-3, 0])
        b.add(zylinder(0.7, 0.8, 7, 12), STEIN, { p: [x, 3.5, 0] })
          .add(kasten(2, 0.6, 2), 0xd9c59a, { p: [x, 0.3, 0] })
          .add(kasten(2, 0.7, 2), 0xf3e6c6, { p: [x, 7.25, 0] });
      return b
        .add(kasten(5.6, 1, 2.1), 0xd9c59a, { p: [-1.5, 8.1, 0] })
        .add(zylinder(0.72, 0.8, 3.2, 12), STEIN, { p: [3.2, 1.6, 0], r: [0, 0, -0.08] }) // abgebrochen
        .add(kasten(2, 0.6, 2), 0xd9c59a, { p: [3.2, 0.3, 0] })
        .add(zylinder(0.72, 0.72, 2.2, 12), STEIN, { p: [4.8, 0.7, 1.6], r: [Math.PI / 2, 0.4, 0] }); // Trommel am Boden
    },
  },
  zelt: {
    platz: 3.8,
    kontur: 0.07,
    kreise: [[0, 0, 2.8]],
    bau: (b) =>
      b
        .add(new THREE.ConeGeometry(3.2, 3.6, 10), 0xf3e6c6, { p: [0, 1.8, 0] })
        .add(new THREE.ConeGeometry(1.5, 1.72, 10), 0xd9473a, { p: [0, 2.78, 0] })
        .add(kasten(1.2, 1.7, 0.3), 0x5a3a22, { p: [0, 0.8, -2.5], r: [0.72, 0, 0] })
        .add(zylinder(0.05, 0.05, 1.2, 6), HOLZ, { p: [0, 4.1, 0] })
        .add(kasten(0.7, 0.4, 0.04), 0x3a8fc4, { p: [0.36, 4.45, 0] }),
  },

  // ---------- Tropen ----------
  vulkan: {
    platz: 27,
    kontur: 0.2,
    kreise: [[0, 0, 21]],
    bau: (b) => {
      const lava = 0xff7a1f;
      b.add(new THREE.CylinderGeometry(6, 26, 26, 14), 0x5e4d4a, { p: [0, 13, 0] })
        .add(new THREE.CylinderGeometry(6.8, 9.2, 3, 14), 0x4a3c3a, { p: [0, 25.2, 0] }) // Kraterrand
        .add(kugel(1, 12, 8), lava, { p: [0, 26.3, 0], s: [5.6, 1.7, 5.6] })
        .add(kugel(1, 10, 8), 0xffd23a, { p: [0, 27.1, 0], s: [3, 1.2, 3] });
      // Lavaströme laufen den Hang hinunter
      for (const [a, l] of [[-0.5, 0.8], [0.6, 0.55], [2.5, 0.7], [-2.3, 0.5], [3.4, 0.35]]) {
        const r = 6 + 20 * l + 0.2;
        b.limb([Math.sin(a) * 6.6, 25.6, -Math.cos(a) * 6.6], [Math.sin(a) * r, 26 - 26 * l, -Math.cos(a) * r], 1.25, lava);
        b.add(kugel(1.7, 8, 6), 0xffa02e, { p: [Math.sin(a) * r, 26 - 26 * l, -Math.cos(a) * r] });
      }
      // Rauchwolken
      for (const [x, y, z, r, f] of [[0.6, 31.5, 0, 3.4, 0xd9d2cf], [2.8, 36, 1, 4.5, 0xc4bcb9], [1.2, 42, -1, 5.8, 0xd9d2cf]]) b.add(knubbel(r, 1), f, { p: [x, y, z] });
      return b;
    },
  },
  huette: {
    platz: 4.4,
    kontur: 0.07,
    kreise: [[0, 0, 3]],
    bau: (b) => {
      b.add(zylinder(2.6, 2.6, 2.8, 12), 0xdcb878, { p: [0, 1.4, 0] })
        .add(kegel(3.9, 3.3, 12), 0xc99a3e, { p: [0, 4.4, 0] })
        .add(kegel(1.6, 1.4, 12), 0xb5852e, { p: [0, 5.5, 0] })
        .add(kasten(1.1, 1.9, 0.3), 0x5a3a22, { p: [0, 0.95, -2.5] })
        .add(kasten(0.9, 0.7, 0.3), 0x3a2a22, { p: [1.75, 1.6, -1.85], r: [0, -0.75, 0] });
      for (let i = 0; i < 10; i++) b.add(zylinder(0.06, 0.06, 2.8, 5), 0xb5925a, { p: [Math.sin((i / 10) * 6.28 + 0.3) * 2.62, 1.4, Math.cos((i / 10) * 6.28 + 0.3) * 2.62] });
      return b;
    },
  },
  totem: {
    platz: 2.4,
    kontur: 0.06,
    kreise: [[0, 0, 1.3]],
    bau: (b) => {
      [0xb5532e, 0x2fa88f, 0xf0b02e].forEach((farbe, i) => {
        b.add(kasten(1.5, 1.7, 1.5), farbe, { p: [0, 0.85 + i * 1.75, 0] });
        fratze(b, 0.85 + i * 1.75, 1.5, farbe);
      });
      return b.add(kasten(4.4, 0.9, 0.4), 0xd9473a, { p: [0, 4.6, 0.1] }).add(kegel(0.5, 0.9, 4), 0x2fa88f, { p: [0, 5.65, 0] });
    },
  },

  // ---------- Sommerwiese ----------
  muehle: {
    platz: 4.6,
    kontur: 0.08,
    kreise: [[0, 0, 3]],
    bau: (b) =>
      b
        .add(new THREE.CylinderGeometry(2.0, 2.9, 8, 12), 0xfff3dc, { p: [0, 4, 0] })
        .add(kegel(2.5, 2.6, 12), 0xd0473a, { p: [0, 9.3, 0] })
        .add(kasten(1.2, 2.2, 0.4), HOLZ, { p: [0, 1.1, -2.75] })
        .add(kasten(0.9, 0.9, 0.4), 0x5a7fa8, { p: [0, 4.6, -2.35] })
        .add(zylinder(0.18, 0.18, 1.2, 8), HOLZ, { p: [0, 7.3, -2.3], r: [Math.PI / 2, 0, 0] }),
    // Flügel: drehen sich langsam
    dreht: {
      p: [0, 7.3, -2.95],
      bau: (b) => {
        for (let i = 0; i < 4; i++) {
          const a = (i * Math.PI) / 2;
          const dir = [Math.sin(a), Math.cos(a)];
          b.add(kasten(0.28, 4.8, 0.14), HOLZ, { p: [dir[0] * 2.5, dir[1] * 2.5, 0], r: [0, 0, -a] }).add(kasten(1.25, 3.5, 0.06), 0xf3e6c6, {
            p: [dir[0] * 3.0 + dir[1] * 0.6, dir[1] * 3.0 - dir[0] * 0.6, 0.02],
            r: [0, 0, -a],
          });
        }
        return b.add(kugel(0.42, 10, 8), 0xd0473a);
      },
    },
  },
  scheune: {
    platz: 8,
    kontur: 0.1,
    kreise: [[0, -2.6, 4.8], [0, 2.6, 4.8]],
    bau: (b) =>
      b
        .add(kasten(8, 5, 10), 0xd0473a, { p: [0, 2.5, 0] })
        .add(dach(4.6, 3.2, 11), 0x6b4a3a, { p: [0, 6.07, 0] })
        .add(kasten(3.2, 3.6, 0.3), 0xfff3dc, { p: [0, 1.8, -5.05] }) // Tor
        .add(kasten(2.6, 3.0, 0.34), 0xb5392e, { p: [0, 1.7, -5.05] })
        .add(kasten(3.6, 0.28, 0.4), 0xfff3dc, { p: [0, 1.7, -5.06], r: [0, 0, 0.86] })
        .add(kasten(3.6, 0.28, 0.4), 0xfff3dc, { p: [0, 1.7, -5.06], r: [0, 0, -0.86] })
        .add(kasten(1.2, 1.2, 0.3), 0x5a3a22, { p: [0, 5.6, -5.05] }),
  },
  heu: {
    platz: 3.8,
    kontur: 0.07,
    kreise: [[1.3, 0.2, 2.6]],
    bau: (b) => {
      for (const [x, y, z, dreh] of [[0, 1.05, 0, 0], [2.7, 1.05, 0.4, 0.3], [1.35, 2.95, 0.2, 0.1]]) {
        b.add(zylinder(1.1, 1.1, 1.6, 16), 0xe8c860, { p: [x, y, z], r: [Math.PI / 2, dreh, 0] });
        b.add(zylinder(0.6, 0.6, 1.66, 12), 0xf5dc8a, { p: [x, y, z], r: [Math.PI / 2, dreh, 0] });
      }
      return b;
    },
  },

  // ---------- Schneeberg ----------
  iglu: {
    platz: 4.8,
    kontur: 0.08,
    kreise: [[0, -0.5, 3.3]],
    bau: (b) => {
      b.add(new THREE.SphereGeometry(3.2, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), 0xf4f9ff)
        .add(kugel(1, 12, 8), 0xe6f1fb, { p: [0, 0.1, -3.2], s: [1.35, 1.4, 1.7] }) // Eingang
        .add(kugel(1, 10, 8), 0x3a4a6a, { p: [0, 0.1, -4.75], s: [0.8, 0.95, 0.3] });
      // Fugen zwischen den Schneeblöcken
      for (const y of [0.9, 1.8, 2.6]) {
        const r = Math.sqrt(3.2 * 3.2 - y * y);
        b.add(new THREE.TorusGeometry(r + 0.02, 0.05, 4, 24, Math.PI * 1.5), 0xc4d9ee, { p: [0, y, 0], r: [Math.PI / 2, 0, -Math.PI * 0.75 + Math.PI / 2] });
      }
      return b;
    },
  },
  blockhaus: {
    platz: 5.6,
    kontur: 0.09,
    kreise: [[0, 0, 4]],
    bau: (b) => {
      b.add(kasten(6, 3.2, 5), HOLZ, { p: [0, 1.6, 0] })
        .add(dach(3.8, 2.5, 6.2), 0xffffff, { p: [0, 4.03, 0] })
        .add(kasten(1.1, 2.0, 0.3), 0x5a3a22, { p: [-1.2, 1.0, -2.5] })
        .add(kasten(1.3, 1.1, 0.3), 0xffe27a, { p: [1.3, 1.8, -2.5] }) // Licht im Fenster
        .add(kasten(1.5, 0.14, 0.34), 0x5a3a22, { p: [1.3, 1.8, -2.5] })
        .add(kasten(0.14, 1.3, 0.34), 0x5a3a22, { p: [1.3, 1.8, -2.5] })
        .add(kasten(0.9, 2.2, 0.9), 0x9a5a48, { p: [1.7, 4.9, 1.1] }) // Schornstein
        .add(kasten(1.1, 0.3, 1.1), 0xffffff, { p: [1.7, 6.1, 1.1] });
      for (const y of [0.8, 1.6, 2.4]) b.add(kasten(6.1, 0.1, 5.1), 0x6e4526, { p: [0, y, 0] }); // Balkenlagen
      for (const [x, y, r] of [[1.9, 7.0, 0.5], [2.4, 8.0, 0.7], [2.2, 9.3, 0.95]]) b.add(knubbel(r, 1), 0xe6eef6, { p: [x, y, 1.1] });
      return b;
    },
  },
};
