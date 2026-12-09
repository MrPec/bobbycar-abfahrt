// Hindernisse der drei Fantasie-Welten: Mond, Korallenriff und Geisterwald.
// Gleiche Regeln wie in hindernisse.js: vorne ist -Z; was aus einem Hügel schaut („huegel“), blickt nach +Z.
// GLUT sind die Teile einer Figur, die von selbst leuchten (Kürbisgesicht, Katzenaugen).

import * as THREE from 'three';
import { kugel, knubbel, zylinder, kegel } from './toon.js';
import { kuerbis, gesicht, gespenst } from './kulisse2.js';

const kasten = (b, h, t) => new THREE.BoxGeometry(b, h, t);
const halb = (r, w = 14, h = 8) => new THREE.SphereGeometry(r, w, h, 0, Math.PI * 2, 0, Math.PI / 2);
const laecheln = (r, dick) => new THREE.TorusGeometry(r, dick, 6, 10, Math.PI);
const QUER = [0, 0, Math.PI / 2];
const UNTEN = [0, 0, Math.PI]; // dreht den halben Ring zum Lächeln
const HOCH = new THREE.Vector3(0, 1, 0);
const KREIS = Math.PI * 2;

/** Stacheln rundherum, gleichmäßig über die Kugel verteilt (von oben bis „bis“ hinunter). */
function stacheln(b, [x, y, z], radius, n, bis, form, farben, ohne = () => false) {
  for (let i = 0; i < n; i++) {
    const h = 1 - (i / (n - 1)) * (1 - bis);
    const r = Math.sqrt(1 - h * h);
    const dir = new THREE.Vector3(Math.cos(i * 2.4) * r, h, Math.sin(i * 2.4) * r);
    if (ohne(dir)) continue;
    b.add(form, farben[i % farben.length], { p: [x + dir.x * radius, y + dir.y * radius, z + dir.z * radius], q: new THREE.Quaternion().setFromUnitVectors(HOCH, dir) });
  }
  return b;
}

export const MODELLE2 = {
  // ---------- Mond ----------

  mondstein: (b) =>
    b
      .add(knubbel(0.8), 0xa9adba, { p: [0, 0.4, 0], s: [1, 0.8, 0.95] })
      .add(knubbel(0.36), 0xc2c6d2, { p: [0.62, 0.2, 0.3] })
      .add(knubbel(0.25), 0x8f93a3, { p: [-0.6, 0.13, 0.4] })
      .add(kegel(0.13, 0.5, 5), 0x7fe9ff, { p: [0.15, 1.0, 0.05], r: [0.2, 0, -0.25] }) // Kristalle
      .add(kegel(0.1, 0.38, 5), 0xc79bff, { p: [-0.2, 0.95, -0.1], r: [-0.2, 0, 0.4] }),

  // abgefallenes Raketenteil: liegt quer, man springt drüber
  rohr: (b) => {
    b.add(zylinder(0.34, 0.34, 3.6, 14), 0xd5dae4, { p: [0, 0.37, 0], r: QUER });
    for (const x of [-1.5, -0.5, 0.5, 1.5]) b.add(zylinder(0.37, 0.37, 0.16, 14), Math.abs(x) > 1 ? 0xff8a3a : 0x8f97a8, { p: [x, 0.37, 0], r: QUER });
    return b.add(zylinder(0.22, 0.22, 3.66, 10), 0x4a5266, { p: [0, 0.37, 0], r: QUER });
  },

  // Das Mondauto rollt quer über den Weg
  rover: (b) => {
    b.add(kasten(0.62, 0.2, 0.8), 0xe8ebf2, { p: [0, 0.34, 0] })
      .add(kasten(0.5, 0.05, 0.56), 0x3a6fc4, { p: [0, 0.47, 0.1] }) // Sonnensegel
      .add(zylinder(0.03, 0.03, 0.34, 6), 0x8f97a8, { p: [0, 0.6, -0.28] })
      .add(kasten(0.28, 0.17, 0.17), 0xe8ebf2, { p: [0, 0.83, -0.28] }) // Kamerakopf
      .add(zylinder(0.012, 0.012, 0.4, 5), 0x8f97a8, { p: [0.22, 0.66, 0.3] })
      .add(kugel(0.045, 6, 5), 0xff5a4a, { p: [0.22, 0.88, 0.3] });
    for (const s of [1, -1]) {
      b.add(kugel(0.055, 8, 6), 0x23232b, { p: [s * 0.075, 0.83, -0.37] });
      for (const z of [-0.3, 0, 0.3]) b.add(zylinder(0.14, 0.14, 0.1, 10), 0x3a3f4d, { p: [s * 0.38, 0.14, z], r: QUER });
    }
    return b;
  },

  // freundlicher Außerirdischer: ein großes Auge, zwei Fühler, winkt
  alien: (b) => {
    const g = 0x7fdc5a;
    const d = 0x58b83e;
    b.add(kugel(0.4, 14, 10), g, { p: [0, 0.62, 0], s: [1, 1.25, 0.9] })
      .add(kugel(0.46, 16, 12), g, { p: [0, 1.42, 0], s: [1.15, 0.95, 1] })
      .add(kugel(0.2, 12, 10), 0xffffff, { p: [0, 1.48, -0.36], s: [1, 1, 0.5] })
      .add(kugel(0.1, 10, 8), 0x23232b, { p: [0, 1.48, -0.45], s: [1, 1, 0.5] })
      .add(kugel(0.035, 6, 5), 0xffffff, { p: [0.04, 1.53, -0.5] })
      .add(laecheln(0.12, 0.022), 0x2f6b22, { p: [0, 1.24, -0.4], r: UNTEN })
      .limb([0.28, 0.8, 0], [0.62, 1.25, -0.05], 0.07, d)
      .limb([-0.28, 0.8, 0], [-0.55, 0.5, -0.05], 0.07, d);
    for (const s of [1, -1]) {
      b.limb([s * 0.2, 1.8, 0], [s * 0.34, 2.12, 0], 0.03, d)
        .add(kugel(0.08, 8, 6), 0xffd23a, { p: [s * 0.36, 2.18, 0] })
        .add(kugel(0.14, 8, 6), d, { p: [s * 0.2, 0.08, -0.06], s: [1, 0.5, 1.4] });
    }
    return b;
  },

  // abgestürzter Satellit
  satellit: (b) =>
    b
      .add(kasten(0.74, 0.84, 0.74), 0xe8b93a, { p: [0, 0.72, 0], r: [0.15, 0.4, 0.2] })
      .add(kasten(0.72, 0.5, 0.05), 0x3a6fc4, { p: [0.74, 0.92, 0], r: [0, 0, 0.2] })
      .add(kasten(0.72, 0.5, 0.05), 0x3a6fc4, { p: [-0.74, 0.62, 0], r: [0, 0, 0.2] })
      .add(kugel(1, 12, 8), 0xe8ebf2, { p: [0.08, 1.32, -0.06], s: [0.44, 0.12, 0.44], r: [0.3, 0, 0.2] }) // Schüssel
      .add(zylinder(0.02, 0.02, 0.44, 5), 0x8f97a8, { p: [0.12, 1.56, -0.12] })
      .add(kugel(0.06, 6, 5), 0xff5a4a, { p: [0.12, 1.8, -0.12] })
      .add(knubbel(0.28), 0xa9adba, { p: [-0.5, 0.12, 0.3], s: [1, 0.6, 1] }),

  // Der Mondwurm schaut aus seinem Krater
  wurm: (b) => {
    const f = 0xc77dff;
    b.add(new THREE.TorusGeometry(0.5, 0.17, 8, 16), 0xa9adba, { p: [0, 0.04, 0], r: [Math.PI / 2, 0, 0] })
      .add(zylinder(0.5, 0.5, 0.06, 16), 0x3a3f4d, { p: [0, 0.05, 0] })
      .add(kugel(0.24, 12, 10), f, { p: [0, 0.4, 0], s: [1, 1.5, 1] })
      .add(kugel(0.25, 12, 10), f, { p: [0, 0.82, 0.02] })
      .add(new THREE.TorusGeometry(0.21, 0.035, 6, 12), 0xe2b8ff, { p: [0, 0.46, 0], r: [Math.PI / 2, 0, 0] })
      .add(laecheln(0.08, 0.018), 0x5a2a8a, { p: [0, 0.78, 0.26], r: UNTEN });
    for (const s of [1, -1])
      b.limb([s * 0.1, 1.0, 0.05], [s * 0.17, 1.2, 0.08], 0.025, f)
        .add(kugel(0.08, 8, 6), 0xffffff, { p: [s * 0.18, 1.26, 0.1] })
        .add(kugel(0.04, 6, 5), 0x23232b, { p: [s * 0.18, 1.27, 0.165] });
    return b;
  },

  // ---------- Korallenriff ----------

  seeigel: (b) => {
    b.add(kugel(0.52, 14, 10), 0x6a3fa8, { p: [0, 0.5, 0] });
    stacheln(b, [0, 0.5, 0], 0.66, 28, -0.45, kegel(0.07, 0.42, 5), [0x8a5fd0, 0x4a2a80], (dir) => dir.z < -0.72);
    for (const s of [1, -1]) b.add(kugel(0.1, 8, 6), 0xffffff, { p: [s * 0.16, 0.6, -0.46] }).add(kugel(0.05, 6, 5), 0x15151c, { p: [s * 0.16, 0.6, -0.55] });
    return b;
  },

  // Mast des Wracks: liegt quer, man springt drüber
  mast: (b) => {
    b.add(zylinder(0.3, 0.34, 3.9, 12), 0x8a5a36, { p: [0, 0.35, 0], r: QUER });
    for (const x of [-1.3, 0.2, 1.4]) b.add(zylinder(0.36, 0.36, 0.16, 12), 0xe6d6a8, { p: [x, 0.35, 0], r: QUER });
    return b.add(kasten(1.1, 0.06, 0.9), 0xf3ead6, { p: [-0.55, 0.7, 0.1], r: [0.15, 0, 0.05] }).add(knubbel(0.16), 0x58c96c, { p: [0.8, 0.68, 0.05], s: [1.6, 0.6, 1] });
  },

  // Der Kugelfisch schwimmt knapp über dem Boden quer über den Weg
  kugelfisch: (b) => {
    const g = 0xffd23a;
    b.add(kugel(0.36, 14, 10), g, { p: [0, 0.5, 0] })
      .add(kugel(0.3, 12, 8), 0xfff6d0, { p: [0, 0.42, -0.04], s: [0.95, 0.8, 0.95] })
      .add(kugel(1, 8, 6), 0xff9d2e, { p: [0, 0.5, 0.44], s: [0.04, 0.2, 0.16] }) // Schwanzflosse
      .add(kugel(0.07, 8, 6), 0xff7a9a, { p: [0, 0.42, -0.36], s: [1.3, 0.8, 0.6] }); // Schnute
    for (const s of [1, -1])
      b.add(kugel(0.1, 10, 8), 0xffffff, { p: [s * 0.17, 0.62, -0.28] })
        .add(kugel(0.05, 6, 5), 0x15151c, { p: [s * 0.18, 0.63, -0.36] })
        .add(kugel(1, 8, 6), 0xff9d2e, { p: [s * 0.38, 0.45, 0.05], s: [0.14, 0.04, 0.12], r: [0, 0, s * 0.5] });
    return stacheln(b, [0, 0.5, 0], 0.4, 22, -0.7, kegel(0.035, 0.14, 4), [0xd9a400], (dir) => dir.z < -0.45);
  },

  krake: (b) => {
    const f = 0xe86aa8;
    const d = 0xc24a88;
    b.add(kugel(0.55, 16, 12), f, { p: [0, 1.0, 0.05], s: [1, 1.15, 1] }).add(kugel(0.42, 12, 10), f, { p: [0, 0.5, 0], s: [1.1, 0.7, 1.1] });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * KREIS + 0.39;
      const x = Math.sin(a);
      const z = -Math.cos(a);
      b.limb([x * 0.3, 0.35, z * 0.3], [x * 0.75, 0.12, z * 0.75], 0.11, i % 2 ? f : d)
        .limb([x * 0.75, 0.12, z * 0.75], [x * 1.0, 0.3, z * 1.0], 0.075, i % 2 ? f : d)
        .add(kugel(0.07, 6, 5), 0xffd0e4, { p: [x * 1.03, 0.4, z * 1.03] });
    }
    for (const s of [1, -1]) b.add(kugel(0.15, 10, 8), 0xffffff, { p: [s * 0.2, 1.05, -0.45], s: [1, 1.15, 0.6] }).add(kugel(0.07, 8, 6), 0x15151c, { p: [s * 0.2, 1.03, -0.53] });
    return b.add(laecheln(0.1, 0.022), 0x8a2a5a, { p: [0, 0.84, -0.5], r: UNTEN });
  },

  // Die Qualle schwebt auf der Stelle, die Fäden reichen bis zum Boden
  qualle: (b) => {
    const f = 0x8fe0ff;
    const rosa = 0xff9ecb;
    b.add(halb(0.6, 16, 8), f, { p: [0, 1.35, 0], s: [1, 1.1, 1] })
      .add(zylinder(0.6, 0.5, 0.16, 16), 0x5fb8e8, { p: [0, 1.29, 0] })
      .add(kugel(0.2, 8, 6), rosa, { p: [0, 1.86, 0], s: [1.6, 0.5, 1.6] });
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * KREIS;
      const x = Math.sin(a) * 0.36;
      const z = Math.cos(a) * 0.36;
      const knick = [x * 1.2 + (i % 2 ? 0.08 : -0.08), 0.7, z * 1.2];
      b.limb([x, 1.25, z], knick, 0.05, i % 2 ? f : rosa).limb(knick, [x * 1.05, 0.15, z * 1.05], 0.04, i % 2 ? f : rosa);
    }
    for (const s of [1, -1]) b.add(kugel(0.07, 8, 6), 0x15151c, { p: [s * 0.2, 1.57, -0.52] }).add(kugel(0.07, 8, 6), rosa, { p: [s * 0.36, 1.45, -0.44], s: [1, 0.6, 0.4] });
    return b.add(laecheln(0.08, 0.02), 0x15151c, { p: [0, 1.47, -0.585], r: UNTEN });
  },

  // Die Muräne schaut aus ihrem Felsloch
  aal: (b) => {
    const f = 0x7fbf4a;
    b.add(halb(0.62, 14, 8), 0x8f9bb0, { s: [1, 0.5, 1] })
      .add(knubbel(0.2), 0xa3afc2, { p: [0.5, 0.06, -0.2] })
      .add(kugel(0.2, 12, 10), f, { p: [0, 0.45, 0.02], s: [1, 1.6, 1] })
      .add(kugel(0.23, 12, 10), f, { p: [0, 0.82, 0.08], s: [0.95, 0.85, 1.25] })
      .add(kugel(0.15, 10, 8), 0xd9e68a, { p: [0, 0.74, 0.2], s: [1, 0.6, 1] })
      .add(kugel(1, 8, 6), 0x58a03a, { p: [0, 0.98, -0.02], s: [0.03, 0.14, 0.22] }); // Rückenflosse
    for (const s of [1, -1]) b.add(kugel(0.06, 8, 6), 0xffffff, { p: [s * 0.13, 0.9, 0.24] }).add(kugel(0.03, 6, 5), 0x15151c, { p: [s * 0.13, 0.9, 0.29] });
    return b;
  },

  // ---------- Geisterwald ----------

  kuerbis: (b) => kuerbis(b, [0, 0.5, 0], 0.72),

  // umgefallenes Zaunstück: liegt quer, man springt drüber
  zaun: (b) => {
    for (const y of [0.22, 0.5]) b.add(kasten(3.9, 0.12, 0.1), 0xb08a60, { p: [0, y, 0], r: [0, 0, (y - 0.36) * 0.12] });
    for (const x of [-1.7, -0.85, 0, 0.85, 1.7]) b.add(kasten(0.2, 0.64, 0.14), 0x8f6e4a, { p: [x, 0.32, 0.02] }).add(kegel(0.14, 0.16, 4), 0x8f6e4a, { p: [x, 0.72, 0.02], r: [0, Math.PI / 4, 0] });
    return kuerbis(b, [1.25, 0.14, -0.32], 0.2);
  },

  // Die Katze schleicht quer über den Weg
  katze: (b) => {
    const f = 0x3d3758;
    const w = 0xf3ead6;
    b.add(kugel(0.24, 12, 10), f, { p: [0, 0.42, 0.08], s: [0.85, 0.85, 1.7] })
      .add(kugel(0.2, 12, 10), f, { p: [0, 0.66, -0.4] })
      .add(kugel(0.08, 8, 6), w, { p: [0, 0.6, -0.56], s: [1.2, 0.8, 0.7] })
      .add(kugel(0.03, 6, 5), 0xff9aa8, { p: [0, 0.63, -0.615] })
      .limb([0, 0.5, 0.45], [0, 0.95, 0.6], 0.045, f) // Schwanz, hoch erhoben
      .limb([0, 0.95, 0.6], [0, 1.1, 0.48], 0.04, f);
    for (const s of [1, -1]) {
      b.add(kegel(0.07, 0.16, 4), f, { p: [s * 0.12, 0.88, -0.38] });
      for (const z of [-0.2, 0.36]) b.limb([s * 0.12, 0.34, z], [s * 0.12, 0.08, z], 0.045, f).add(kugel(0.055, 6, 5), w, { p: [s * 0.12, 0.05, z - 0.02] });
    }
    return b;
  },

  gespenst: (b) => gespenst(b, [0, 0, 0]),

  // Vogelscheuche mit Kürbiskopf
  scheuche: (b) => {
    const hemd = 0xc2552e;
    const stroh = 0xe8c860;
    b.add(zylinder(0.06, 0.07, 2.0, 6), 0x8f6e4a, { p: [0, 1.0, 0] })
      .add(kasten(0.7, 0.8, 0.3), hemd, { p: [0, 1.15, 0] })
      .add(kasten(0.2, 0.2, 0.32), stroh, { p: [0.15, 1.0, 0] }) // Flicken
      .add(kasten(1.7, 0.26, 0.26), hemd, { p: [0, 1.45, 0] }) // Ärmel
      .add(kegel(0.36, 0.6, 10), 0x6a5a9a, { p: [0, 2.54, 0] }) // Hut
      .add(zylinder(0.52, 0.52, 0.05, 12), 0x6a5a9a, { p: [0, 2.24, 0] });
    for (const s of [1, -1]) b.add(kegel(0.14, 0.3, 6), stroh, { p: [s * 0.98, 1.45, 0], r: [0, 0, (s * Math.PI) / 2] }).add(kegel(0.1, 0.22, 6), stroh, { p: [s * 0.2, 0.68, 0], r: [Math.PI, 0, 0] });
    return kuerbis(b, [0, 1.93, 0], 0.36);
  },

  // Ein kleines Gespenst schaut aus dem Laubhaufen
  geistlein: (b) => {
    const w = 0xf7f9ff;
    b.add(halb(0.62, 14, 8), 0xb5622e, { s: [1, 0.45, 1] })
      .add(knubbel(0.16), 0xe8a52e, { p: [0.45, 0.1, 0.25], s: [1, 0.5, 1] })
      .add(knubbel(0.14), 0xd9473a, { p: [-0.5, 0.08, -0.1], s: [1, 0.5, 1] })
      .add(kugel(0.24, 12, 10), w, { p: [0, 0.72, 0] })
      .add(zylinder(0.24, 0.28, 0.5, 12), w, { p: [0, 0.47, 0] })
      .add(kugel(0.05, 8, 6), 0x23232b, { p: [0, 0.65, 0.235], s: [1, 1.2, 0.5] });
    for (const s of [1, -1]) b.add(kugel(0.045, 8, 6), 0x23232b, { p: [s * 0.09, 0.78, 0.215], s: [1, 1.4, 0.5] }).limb([s * 0.24, 0.55, 0.02], [s * 0.4, 0.75, 0.08], 0.05, w);
    return b;
  },
};

export const GLUT = {
  kuerbis: (b) => gesicht(b, [0, 0.5, 0], 0.72),
  scheuche: (b) => gesicht(b, [0, 1.93, 0], 0.36),
  katze: (b) => {
    for (const s of [1, -1]) b.add(kugel(0.05, 8, 6), 0xffe45c, { p: [s * 0.085, 0.7, -0.565], s: [1, 1, 0.5] });
    return b;
  },
  // Lämpchen am Mondauto und die Fühler des Außerirdischen
  rover: (b) => b.add(kugel(0.05, 6, 5), 0xff5a4a, { p: [0.22, 0.88, 0.3] }),
  alien: (b) => {
    for (const s of [1, -1]) b.add(kugel(0.085, 8, 6), 0xfff27a, { p: [s * 0.36, 2.18, 0] });
    return b;
  },
};

// schautHer = liegt mit dem Gesicht zum Fahrer · schwebt = so hoch über dem Boden · wippt = schwebt auf und ab
export const ART2 = {
  // Mond
  mondstein: { typ: 'brocken', r: 0.8, h: 0.95, halfW: 0.85, sink: 0.05, outline: 0.035 },
  rohr: { typ: 'quer', r: 0.45, h: 0.68, halfW: 2.05, kippen: true, outline: 0.035 },
  rover: { typ: 'laeufer', r: 0.45, h: 0.9, halfW: 0.5, outline: 0.025 },
  alien: { typ: 'gross', r: 0.6, h: 2.2, halfW: 0.8, outline: 0.035 },
  satellit: { typ: 'gross', r: 0.85, h: 1.8, halfW: 1.05, outline: 0.035 },
  wurm: { typ: 'huegel', r: 0.55, h: 1.0, halfW: 0.65, outline: 0.028 },
  krater: { typ: 'lache', r: 1.25, h: 0.25, halfW: 1.3, kippen: true },
  schleim: { typ: 'lache', r: 1.25, h: 0.25, halfW: 1.3, kippen: true },
  // Korallenriff
  seeigel: { typ: 'brocken', r: 0.8, h: 1.0, halfW: 0.85, outline: 0.03, schautHer: true },
  mast: { typ: 'quer', r: 0.45, h: 0.66, halfW: 2.05, kippen: true, outline: 0.035 },
  kugelfisch: { typ: 'laeufer', r: 0.45, h: 1.1, halfW: 0.5, outline: 0.026, watschelt: true, schwebt: 0.22 },
  krake: { typ: 'gross', r: 0.85, h: 1.7, halfW: 1.0, outline: 0.035 },
  qualle: { typ: 'gross', r: 0.6, h: 2.2, halfW: 0.75, outline: 0.03, wippt: 0.14 },
  aal: { typ: 'huegel', r: 0.5, h: 0.95, halfW: 0.6, sink: 0.04, outline: 0.028 },
  algen: { typ: 'lache', r: 1.25, h: 0.25, halfW: 1.3, kippen: true },
  tinte: { typ: 'lache', r: 1.25, h: 0.25, halfW: 1.3, kippen: true },
  blubber: { typ: 'lache', r: 1.15, h: 0.25, halfW: 1.2, kippen: true },
  // Geisterwald
  kuerbis: { typ: 'brocken', r: 0.78, h: 0.95, halfW: 0.85, sink: 0.04, outline: 0.035, schautHer: true },
  zaun: { typ: 'quer', r: 0.45, h: 0.75, halfW: 2.05, kippen: true, outline: 0.03 },
  katze: { typ: 'laeufer', r: 0.42, h: 0.85, halfW: 0.5, outline: 0.025 },
  gespenst: { typ: 'gross', r: 0.7, h: 2.3, halfW: 0.9, outline: 0.035, wippt: 0.16 },
  scheuche: { typ: 'gross', r: 0.6, h: 2.6, halfW: 1.05, outline: 0.035 },
  geistlein: { typ: 'huegel', r: 0.5, h: 0.95, halfW: 0.6, sink: 0.04, outline: 0.028 },
  laub: { typ: 'lache', r: 1.25, h: 0.25, halfW: 1.3, kippen: true },
  netz: { typ: 'lache', r: 1.25, h: 0.25, halfW: 1.3, kippen: true },
};
