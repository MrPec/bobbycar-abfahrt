// Alles, was auf dem Weg liegt, steht oder läuft – und die Sterne zum Einsammeln.

import * as THREE from 'three';
import { LEN, HALF_W, BRUECKEN, ABSCHNITTE, SERPENTINEN, base, frame, posAt, slopeAt, dcx, imBlick } from './bahn.js';
import { Builder, outlined, vertexToon, glutMat, toonMat, gradientMap, kugel, knubbel, zylinder, kegel } from './toon.js';
import { mulberry32, lerp } from './util.js';
import { MODELLE2, ART2, GLUT } from './modelle2.js';

export const RAMPE = { w: 4.2, l: 3.6, h: 1.0 };

// ---------- Modelle (vorne ist -Z) ----------

const MODELLE = {
  stein: (b) =>
    b
      .add(knubbel(0.78), 0x9aa3ad, { p: [0, 0.4, 0], s: [1, 0.78, 0.92] })
      .add(knubbel(0.34), 0xb6bec7, { p: [0.62, 0.18, 0.32] })
      .add(knubbel(0.24), 0xaab2bb, { p: [-0.6, 0.12, 0.4] }),

  stamm: (b) =>
    b
      .add(zylinder(0.36, 0.36, 4.0, 14), 0x9b6a3c, { p: [0, 0.34, 0], r: [0, 0, Math.PI / 2] })
      .add(zylinder(0.28, 0.28, 4.03, 14), 0xecc88e, { p: [0, 0.34, 0], r: [0, 0, Math.PI / 2] })
      .add(zylinder(0.13, 0.13, 4.05, 10), 0xd6a868, { p: [0, 0.34, 0], r: [0, 0, Math.PI / 2] })
      .add(zylinder(0.07, 0.09, 0.4, 6), 0x9b6a3c, { p: [0.8, 0.72, 0], r: [0, 0, -0.5] })
      .add(kugel(0.16, 8, 6), 0x66c655, { p: [0.98, 0.92, 0], s: [1.3, 0.5, 0.8] }),

  igel: (b) => {
    b.add(kugel(0.38, 14, 10), 0x7b5133, { p: [0, 0.3, 0.05], s: [1, 0.82, 1.25] });
    // Stacheln in Reihen über den Rücken
    for (let i = 0; i < 4; i++)
      for (let k = -2; k <= 2; k++) {
        const z = -0.1 + i * 0.16;
        const x = k * 0.13;
        const y = 0.56 - Math.abs(k) * 0.07 - Math.abs(i - 1.5) * 0.03;
        b.add(kegel(0.055, 0.2, 6), 0x4d2f1c, { p: [x, y, z], r: [0.5, 0, -k * 0.35] });
      }
    return b
      .add(kugel(0.2, 12, 10), 0xf2d2a9, { p: [0, 0.25, -0.4], s: [1, 0.95, 1.15] })
      .add(kugel(0.055, 8, 6), 0x2b2222, { p: [0, 0.26, -0.64] })
      .add(kugel(0.035, 8, 6), 0x2b2222, { p: [0.09, 0.35, -0.53] })
      .add(kugel(0.035, 8, 6), 0x2b2222, { p: [-0.09, 0.35, -0.53] })
      .add(kugel(0.07, 8, 6), 0xf2d2a9, { p: [0.2, 0.05, -0.2] })
      .add(kugel(0.07, 8, 6), 0xf2d2a9, { p: [-0.2, 0.05, -0.2] })
      .add(kugel(0.07, 8, 6), 0xf2d2a9, { p: [0.2, 0.05, 0.3] })
      .add(kugel(0.07, 8, 6), 0xf2d2a9, { p: [-0.2, 0.05, 0.3] });
  },

  schaf: (b) => {
    const wolle = 0xfffaf0;
    const dunkel = 0x4b3a3a;
    b.add(knubbel(0.56), wolle, { p: [0, 0.85, 0.05], s: [1, 0.95, 1.15] });
    for (const [x, y, z, r] of [
      [0.32, 0.92, 0.3, 0.36],
      [-0.32, 0.92, 0.3, 0.36],
      [0.3, 0.9, -0.28, 0.36],
      [-0.3, 0.9, -0.28, 0.36],
      [0, 1.2, 0.05, 0.38],
      [0, 0.9, 0.55, 0.32],
    ])
      b.add(knubbel(r), wolle, { p: [x, y, z] });
    for (const sx of [-1, 1])
      for (const sz of [-1, 1]) b.add(zylinder(0.07, 0.07, 0.5, 8), dunkel, { p: [sx * 0.25, 0.25, sz * 0.27 + 0.05] });
    return b
      .add(kugel(0.26, 14, 10), dunkel, { p: [0, 1.02, -0.62], s: [0.85, 1, 1] })
      .add(knubbel(0.17), wolle, { p: [0, 1.27, -0.55] })
      .add(kugel(0.1, 8, 6), dunkel, { p: [0.27, 1.05, -0.56], s: [1.3, 0.5, 0.7] })
      .add(kugel(0.1, 8, 6), dunkel, { p: [-0.27, 1.05, -0.56], s: [1.3, 0.5, 0.7] })
      .add(kugel(0.07, 8, 6), 0xffffff, { p: [0.1, 1.08, -0.83] })
      .add(kugel(0.07, 8, 6), 0xffffff, { p: [-0.1, 1.08, -0.83] })
      .add(kugel(0.035, 6, 5), 0x1c1414, { p: [0.1, 1.08, -0.89] })
      .add(kugel(0.035, 6, 5), 0x1c1414, { p: [-0.1, 1.08, -0.89] })
      .add(kugel(0.045, 6, 5), 0xff9a9a, { p: [0, 0.94, -0.87], s: [1.2, 0.7, 0.6] });
  },

  maulwurf: (b) =>
    b
      .add(new THREE.SphereGeometry(0.62, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), 0x8a5a36, { s: [1, 0.62, 1] })
      .add(knubbel(0.14), 0x7a4e2e, { p: [0.5, 0.06, 0.3] })
      .add(knubbel(0.11), 0x7a4e2e, { p: [-0.55, 0.05, -0.2] })
      .add(kugel(0.25, 14, 10), 0x4a4350, { p: [0, 0.52, 0], s: [1, 1.1, 1] })
      .add(kugel(0.075, 8, 6), 0xff9aa8, { p: [0, 0.52, 0.25] })
      .add(kugel(0.03, 6, 5), 0xffffff, { p: [0.09, 0.62, 0.21] })
      .add(kugel(0.03, 6, 5), 0xffffff, { p: [-0.09, 0.62, 0.21] })
      .add(kugel(0.07, 8, 6), 0xff9aa8, { p: [0.24, 0.36, 0.14], s: [1, 0.5, 1.2] })
      .add(kugel(0.07, 8, 6), 0xff9aa8, { p: [-0.24, 0.36, 0.14], s: [1, 0.5, 1.2] }),

  // ---------- Winter ----------

  schneeball: (b) =>
    b
      .add(kugel(0.72, 18, 12), 0xf7fbff, { p: [0, 0.62, 0] })
      .add(kugel(0.36, 14, 10), 0xe6f1fb, { p: [0.72, 0.28, 0.3] })
      .add(kugel(0.25, 12, 8), 0xf7fbff, { p: [-0.68, 0.18, 0.38] }),

  schneestamm: (b) =>
    MODELLE.stamm(b)
      .add(zylinder(0.3, 0.3, 3.7, 12), 0xffffff, { p: [0, 0.5, 0], r: [0, 0, Math.PI / 2], s: [0.75, 1, 1] })
      .add(knubbel(0.26), 0xffffff, { p: [-1.1, 0.66, 0.02], s: [1.3, 0.6, 1] })
      .add(knubbel(0.22), 0xf0f7ff, { p: [0.4, 0.68, -0.03], s: [1.4, 0.6, 1] }),

  // Der Pinguin watschelt quer über die Bahn
  pinguin: (b) =>
    b
      .add(kugel(0.32, 16, 12), 0x2d3142, { p: [0, 0.42, 0.02], s: [1, 1.3, 0.95] })
      .add(kugel(0.25, 14, 10), 0xffffff, { p: [0, 0.38, -0.12], s: [0.95, 1.25, 0.75] })
      .add(kugel(0.22, 14, 10), 0x2d3142, { p: [0, 0.86, 0] })
      .add(kugel(0.14, 12, 8), 0xffffff, { p: [0, 0.83, -0.12], s: [1.15, 1, 0.7] })
      .add(kegel(0.07, 0.2, 8), 0xff9f2e, { p: [0, 0.82, -0.27], r: [-Math.PI / 2, 0, 0] })
      .add(kugel(0.032, 6, 5), 0x15151c, { p: [0.08, 0.9, -0.2] })
      .add(kugel(0.032, 6, 5), 0x15151c, { p: [-0.08, 0.9, -0.2] })
      .add(kugel(0.1, 10, 8), 0x2d3142, { p: [0.33, 0.48, 0], s: [0.35, 1.9, 0.9], r: [0, 0, 0.35] })
      .add(kugel(0.1, 10, 8), 0x2d3142, { p: [-0.33, 0.48, 0], s: [0.35, 1.9, 0.9], r: [0, 0, -0.35] })
      .add(kugel(0.11, 10, 8), 0xff9f2e, { p: [0.14, 0.04, -0.1], s: [1, 0.4, 1.5] })
      .add(kugel(0.11, 10, 8), 0xff9f2e, { p: [-0.14, 0.04, -0.1], s: [1, 0.4, 1.5] }),

  schneemann: (b) => {
    const schnee = 0xfafdff;
    const kohle = 0x23232b;
    b.add(kugel(0.62, 18, 12), schnee, { p: [0, 0.52, 0] })
      .add(kugel(0.45, 16, 12), schnee, { p: [0, 1.25, 0] })
      .add(kugel(0.32, 16, 12), schnee, { p: [0, 1.82, 0] })
      .add(kegel(0.07, 0.36, 8), 0xff8a2a, { p: [0, 1.8, -0.44], r: [-Math.PI / 2, 0, 0] }) // Möhre
      .add(kugel(0.045, 8, 6), kohle, { p: [0.12, 1.92, -0.28] })
      .add(kugel(0.045, 8, 6), kohle, { p: [-0.12, 1.92, -0.28] })
      .add(new THREE.TorusGeometry(0.3, 0.08, 8, 16), 0xd9272e, { p: [0, 1.58, 0], r: [Math.PI / 2, 0, 0] }) // Schal
      .add(new THREE.BoxGeometry(0.14, 0.42, 0.06), 0xd9272e, { p: [0.2, 1.36, -0.36], r: [0.2, 0, -0.15] })
      .add(zylinder(0.3, 0.3, 0.05, 14), kohle, { p: [0, 2.1, 0] }) // Hut
      .add(zylinder(0.2, 0.21, 0.34, 14), kohle, { p: [0, 2.28, 0] })
      .add(zylinder(0.035, 0.03, 0.8, 6), 0x7a5236, { p: [0.72, 1.42, 0], r: [0, 0, -1.0] }) // Arme
      .add(zylinder(0.035, 0.03, 0.8, 6), 0x7a5236, { p: [-0.72, 1.42, 0], r: [0, 0, 1.0] });
    for (const y of [1.05, 1.25, 1.45]) b.add(kugel(0.045, 8, 6), kohle, { p: [0, y, -Math.sqrt(0.45 * 0.45 - (y - 1.25) ** 2) - 0.01] });
    return b;
  },

  // ---------- Wüste ----------

  fels: (b) =>
    b
      .add(knubbel(0.8), 0xd6a36a, { p: [0, 0.4, 0], s: [1, 0.8, 0.95] })
      .add(knubbel(0.36), 0xe3b983, { p: [0.62, 0.2, 0.3] })
      .add(knubbel(0.25), 0xc9925a, { p: [-0.6, 0.13, 0.4] }),

  // umgestürzte Säule: liegt quer, man springt drüber
  saeule: (b) => {
    b.add(zylinder(0.34, 0.34, 3.5, 14), 0xeadbb8, { p: [0, 0.37, 0], r: [0, 0, Math.PI / 2] });
    for (const x of [-1.2, -0.4, 0.4, 1.2]) b.add(zylinder(0.365, 0.365, 0.09, 14), 0xd9c59a, { p: [x, 0.37, 0], r: [0, 0, Math.PI / 2] });
    return b.add(new THREE.BoxGeometry(0.28, 0.86, 0.86), 0xf3e6c6, { p: [1.88, 0.42, 0] }).add(new THREE.BoxGeometry(0.22, 0.8, 0.8), 0xd9c59a, { p: [-1.86, 0.4, 0] });
  },

  // Der Skorpion krabbelt quer über den Weg
  skorpion: (b) => {
    const k = 0xd9632e;
    const d = 0x9c4020;
    b.add(kugel(0.3, 14, 10), k, { p: [0, 0.22, 0.05], s: [1, 0.62, 1.3] }).add(kugel(0.21, 12, 8), k, { p: [0, 0.22, -0.36], s: [1.1, 0.75, 1] });
    [[0, 0.32, 0.45], [0, 0.54, 0.62], [0, 0.78, 0.58], [0, 0.9, 0.4]].forEach((p, i) => b.add(kugel(0.13 - i * 0.012, 10, 8), i % 2 ? d : k, { p }));
    b.add(kegel(0.06, 0.2, 6), 0x2b2222, { p: [0, 0.92, 0.22], r: [-1.9, 0, 0] }); // Stachel
    for (const s of [1, -1]) {
      b.limb([s * 0.2, 0.22, -0.4], [s * 0.42, 0.26, -0.62], 0.05, d)
        .add(kugel(0.14, 10, 8), k, { p: [s * 0.46, 0.28, -0.76], s: [0.8, 0.6, 1.2] }) // Schere
        .add(kugel(0.05, 6, 5), 0xffffff, { p: [s * 0.09, 0.35, -0.5] })
        .add(kugel(0.026, 6, 5), 0x15151c, { p: [s * 0.09, 0.36, -0.545] });
      for (const z of [-0.12, 0.08, 0.28]) b.limb([s * 0.22, 0.2, z], [s * 0.46, 0.03, z + 0.04], 0.03, d);
    }
    return b;
  },

  kaktus: (b) => {
    const g = 0x4fa860;
    const hell = 0x5cb86c;
    b.limb([0, 0, 0], [0, 1.6, 0], 0.36, g)
      .limb([0.3, 0.8, 0], [0.8, 0.9, 0], 0.17, g)
      .limb([0.8, 0.9, 0], [0.8, 1.45, 0], 0.17, hell)
      .limb([-0.3, 1.05, 0], [-0.75, 1.15, 0], 0.16, g)
      .limb([-0.75, 1.15, 0], [-0.75, 1.6, 0], 0.16, hell)
      .add(kugel(0.15, 8, 6), 0xff7ab8, { p: [0.04, 2.02, 0] }); // Blüte
    // freundliches Gesicht
    for (const s of [1, -1]) b.add(kugel(0.05, 8, 6), 0x23232b, { p: [s * 0.13, 1.35, -0.34] });
    return b.add(new THREE.TorusGeometry(0.1, 0.022, 6, 10, Math.PI), 0x23232b, { p: [0, 1.22, -0.35], r: [0, 0, Math.PI] });
  },

  kamel: (b) => {
    const f = 0xd9a865;
    const d = 0xb98548;
    b.add(kugel(0.55, 14, 10), f, { p: [0, 1.25, 0.1], s: [0.85, 0.8, 1.45] })
      .add(kugel(0.32, 12, 8), f, { p: [0, 1.72, -0.12] }) // zwei Höcker
      .add(kugel(0.29, 12, 8), f, { p: [0, 1.68, 0.42] })
      .add(kugel(1, 12, 8), 0xd9272e, { p: [0, 1.5, 0.15], s: [0.5, 0.2, 0.3] }) // Decke
      .limb([0, 1.35, -0.6], [0, 2.02, -0.95], 0.16, f)
      .add(kugel(0.24, 12, 10), f, { p: [0, 2.14, -1.1], s: [0.85, 0.85, 1.3] })
      .add(kugel(0.14, 10, 8), d, { p: [0, 2.06, -1.38], s: [1.1, 0.8, 0.8] })
      .limb([0, 1.3, 0.85], [0, 0.9, 1.0], 0.04, d); // Schwanz
    for (const s of [1, -1]) {
      b.add(kugel(0.05, 8, 6), 0xffffff, { p: [s * 0.14, 2.22, -1.26] })
        .add(kugel(0.028, 6, 5), 0x1c1414, { p: [s * 0.14, 2.22, -1.3] })
        .add(kugel(0.07, 8, 6), d, { p: [s * 0.19, 2.34, -1.0], s: [0.6, 1.2, 0.8] });
      for (const z of [-0.45, 0.6]) b.limb([s * 0.27, 0.98, z], [s * 0.27, 0.1, z], 0.085, d).add(kugel(0.11, 8, 6), 0x6e4a2a, { p: [s * 0.27, 0.07, z - 0.02], s: [1, 0.6, 1.2] });
    }
    return b;
  },

  // Das Erdmännchen schaut aus seinem Sandhügel
  erdmann: (b) => {
    const f = 0xd9b27a;
    const hell = 0xf0d9ae;
    b.add(new THREE.SphereGeometry(0.62, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), 0xe3c078, { s: [1, 0.5, 1] })
      .add(kugel(0.2, 12, 10), f, { p: [0, 0.45, 0], s: [1, 1.7, 0.9] })
      .add(kugel(0.14, 10, 8), hell, { p: [0, 0.42, 0.1], s: [0.9, 1.6, 0.6] })
      .add(kugel(0.17, 12, 10), f, { p: [0, 0.86, 0.02] })
      .add(kugel(0.075, 8, 6), hell, { p: [0, 0.82, 0.16] })
      .add(kugel(0.03, 6, 5), 0x2b2222, { p: [0, 0.84, 0.235] });
    for (const s of [1, -1])
      b.add(kugel(0.05, 8, 6), 0x4a3426, { p: [s * 0.075, 0.9, 0.14], s: [1, 1.1, 0.5] })
        .add(kugel(0.018, 6, 5), 0xffffff, { p: [s * 0.07, 0.91, 0.168] })
        .add(kugel(0.04, 6, 5), 0x4a3426, { p: [s * 0.15, 0.96, 0] })
        .limb([s * 0.15, 0.6, 0.06], [s * 0.07, 0.46, 0.2], 0.035, f);
    return b;
  },

  // ---------- Tropen ----------

  kokos: (b) => {
    for (const [x, y, z, r] of [[0, 0.42, 0, 0.44], [0.62, 0.3, 0.26, 0.32], [-0.52, 0.28, 0.32, 0.3], [0.1, 0.92, 0.1, 0.3]]) {
      b.add(kugel(r, 14, 10), 0x7a4a2a, { p: [x, y, z], s: [1, 0.94, 1] });
      for (const [dx, dy] of [[-0.3, 0.1], [0.3, 0.1], [0, -0.3]]) b.add(kugel(r * 0.13, 6, 5), 0x3a2416, { p: [x + dx * r * 0.5, y + dy * r * 0.5, z - r * 0.93] });
    }
    return b.add(kugel(1, 8, 6), 0x46bd5e, { p: [-0.75, 0.1, -0.25], s: [0.5, 0.05, 0.2], r: [0, 0.5, 0] });
  },

  // Palmstamm mit ein paar Wedeln am Ende
  palmstamm: (b) => {
    for (let i = 0; i < 6; i++) b.add(zylinder(0.3 + (i % 2) * 0.03, 0.34 - (i % 2) * 0.02, 0.62, 12), i % 2 ? 0xa97644 : 0x95653a, { p: [-1.75 + i * 0.6, 0.36, 0], r: [0, 0, Math.PI / 2] });
    for (const [dz, dreh] of [[-0.3, -0.5], [0, 0], [0.3, 0.5]]) b.add(kugel(1, 8, 6), dz ? 0x3fae4a : 0x55c460, { p: [1.75, 0.34 + Math.abs(dz) * 0.2, dz], s: [0.5, 0.06, 0.2], r: [0, -dreh, 0.2] });
    return b;
  },

  // Die Krabbe läuft seitwärts über den Weg
  krabbe: (b) => {
    const k = 0xe8452f;
    const d = 0xc2331f;
    b.add(kugel(0.34, 14, 10), k, { p: [0, 0.28, 0], s: [1.3, 0.58, 1] });
    for (const s of [1, -1]) {
      b.limb([s * 0.14, 0.4, -0.18], [s * 0.16, 0.64, -0.24], 0.03, k)
        .add(kugel(0.075, 8, 6), 0xffffff, { p: [s * 0.16, 0.68, -0.25] })
        .add(kugel(0.036, 6, 5), 0x15151c, { p: [s * 0.16, 0.69, -0.31] })
        .limb([s * 0.36, 0.3, -0.12], [s * 0.6, 0.5, -0.26], 0.05, d)
        .add(kugel(0.16, 10, 8), k, { p: [s * 0.64, 0.62, -0.3], s: [0.9, 1.1, 0.7] }) // Schere, hochgereckt
        .add(kugel(0.08, 8, 6), d, { p: [s * 0.58, 0.76, -0.3] });
      for (const z of [-0.05, 0.12, 0.28]) b.limb([s * 0.36, 0.24, z], [s * 0.62, 0.03, z + 0.05], 0.032, d);
    }
    return b.add(new THREE.TorusGeometry(0.07, 0.016, 6, 10, Math.PI), 0x7a1f12, { p: [0, 0.3, -0.335], r: [0, 0, Math.PI] });
  },

  // geschnitzte Holzfigur
  tiki: (b) => {
    const holz = 0x9b6a3c;
    b.add(new THREE.BoxGeometry(1.0, 0.4, 1.0), 0x7a5230, { p: [0, 0.2, 0] })
      .add(zylinder(0.46, 0.5, 1.5, 10), holz, { p: [0, 1.1, 0] })
      .add(new THREE.BoxGeometry(1.05, 0.22, 0.9), 0x7a5230, { p: [0, 1.9, 0] })
      .add(new THREE.BoxGeometry(0.2, 0.42, 0.2), 0x7a5230, { p: [0, 1.08, -0.47] }) // Nase
      .add(new THREE.BoxGeometry(0.56, 0.2, 0.1), 0x3a2416, { p: [0, 0.7, -0.47] })
      .add(new THREE.BoxGeometry(0.46, 0.1, 0.12), 0xffffff, { p: [0, 0.72, -0.48] });
    for (const s of [1, -1])
      b.add(kugel(0.14, 10, 8), 0xffffff, { p: [s * 0.2, 1.36, -0.42], s: [1, 1, 0.4] })
        .add(kugel(0.06, 8, 6), 0x23232b, { p: [s * 0.2, 1.36, -0.47] })
        .add(new THREE.BoxGeometry(0.3, 0.07, 0.08), 0x3a2416, { p: [s * 0.2, 1.56, -0.45], r: [0, 0, s * -0.35] });
    // Federschmuck
    [[-0.3, 0xd9272e, 0.35], [0, 0xffd23a, 0], [0.3, 0x2fa88f, -0.35]].forEach(([x, farbe, dreh]) => b.add(kugel(1, 8, 6), farbe, { p: [x, 2.25, 0], s: [0.13, 0.36, 0.06], r: [0, 0, dreh] }));
    return b;
  },

  // Schildkröte: liegt gemütlich auf dem Weg
  schildi: (b) => {
    const haut = 0x8fcf6a;
    b.add(new THREE.SphereGeometry(0.56, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), 0x3f9a5a, { p: [0, 0.1, 0], s: [1, 0.72, 1.15] })
      .add(kugel(1, 12, 6), 0xd9c88a, { p: [0, 0.1, 0], s: [0.6, 0.08, 0.68] })
      .add(kugel(0.19, 12, 10), haut, { p: [0, 0.26, 0.66] })
      .add(kugel(0.08, 8, 6), haut, { p: [0, 0.12, -0.66] });
    for (const [x, y, z] of [[0, 0.5, 0], [0.26, 0.4, 0.26], [-0.26, 0.4, 0.26], [0.26, 0.4, -0.26], [-0.26, 0.4, -0.26]]) b.add(kugel(0.13, 8, 6), 0x58b86c, { p: [x, y, z], s: [1, 0.4, 1] });
    for (const s of [1, -1]) {
      b.add(kugel(0.035, 6, 5), 0x15151c, { p: [s * 0.09, 0.32, 0.82] });
      for (const z of [0.38, -0.38]) b.add(kugel(0.16, 8, 6), haut, { p: [s * 0.52, 0.07, z], s: [1.2, 0.4, 0.8] });
    }
    return b;
  },

  rampe: (b) => {
    const { w, l, h } = RAMPE;
    const x = w / 2;
    const z = l / 2;
    const g = new THREE.BufferGeometry();
    // Keil: steigt in Fahrtrichtung (-Z) an
    const A = [-x, 0, z], B = [x, 0, z], C = [x, 0, -z], D = [-x, 0, -z], E = [x, h, -z], F = [-x, h, -z];
    const tris = [A, B, E, A, E, F, /* hinten */ C, D, F, C, F, E, /* Seiten */ B, C, E, D, A, F];
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(tris.flat()), 3));
    g.computeVertexNormals();
    b.add(g, 0xffc93c);
    const ang = Math.atan(h / l);
    for (let i = 0; i < 3; i++) {
      const t = 0.25 + i * 0.25;
      b.add(new THREE.BoxGeometry(w * 0.7, 0.03, 0.28), 0xff6b5e, { p: [0, t * h + 0.02, z - t * l], r: [ang, 0, 0] });
    }
    return b;
  },

  // Mond, Korallenriff und Geisterwald stehen in modelle2.js
  ...MODELLE2,
};

// „typ“ bestimmt, wie etwas aufgestellt wird und sich verhält – so kann jedes Level eigene Figuren haben.
// „gut“ heißt: kein Hindernis, da will man hin.
const ART = {
  ...ART2,
  stein: { typ: 'brocken', r: 0.8, h: 0.85, halfW: 0.85, sink: 0.05, outline: 0.035 },
  schneeball: { typ: 'brocken', r: 0.8, h: 0.95, halfW: 0.85, sink: 0.05, outline: 0.035 },
  stamm: { typ: 'quer', r: 0.45, h: 0.62, halfW: 2.05, kippen: true, outline: 0.035 },
  schneestamm: { typ: 'quer', r: 0.45, h: 0.66, halfW: 2.05, kippen: true, outline: 0.035 },
  igel: { typ: 'laeufer', r: 0.42, h: 0.5, halfW: 0.5, outline: 0.025 },
  pinguin: { typ: 'laeufer', r: 0.42, h: 0.85, halfW: 0.5, outline: 0.028, watschelt: true },
  schaf: { typ: 'gross', r: 0.75, h: 1.6, halfW: 0.8, outline: 0.035 },
  schneemann: { typ: 'gross', r: 0.7, h: 2.2, halfW: 0.8, outline: 0.035 },
  maulwurf: { typ: 'huegel', r: 0.55, h: 0.7, halfW: 0.6, sink: 0.04, outline: 0.03 },
  // Wüste
  fels: { typ: 'brocken', r: 0.8, h: 0.85, halfW: 0.85, sink: 0.05, outline: 0.035 },
  saeule: { typ: 'quer', r: 0.45, h: 0.68, halfW: 2.05, kippen: true, outline: 0.035 },
  skorpion: { typ: 'laeufer', r: 0.42, h: 0.8, halfW: 0.5, outline: 0.025 },
  kaktus: { typ: 'gross', r: 0.6, h: 2.0, halfW: 0.85, outline: 0.035 },
  kamel: { typ: 'gross', r: 0.8, h: 2.3, halfW: 0.85, outline: 0.035 },
  erdmann: { typ: 'huegel', r: 0.5, h: 0.9, halfW: 0.6, sink: 0.04, outline: 0.028 },
  // Tropen
  kokos: { typ: 'brocken', r: 0.75, h: 0.95, halfW: 0.85, sink: 0.04, outline: 0.035 },
  palmstamm: { typ: 'quer', r: 0.45, h: 0.66, halfW: 2.05, kippen: true, outline: 0.035 },
  krabbe: { typ: 'laeufer', r: 0.45, h: 0.65, halfW: 0.55, outline: 0.026, watschelt: true, seitwaerts: true },
  tiki: { typ: 'gross', r: 0.6, h: 2.2, halfW: 0.8, outline: 0.035 },
  schildi: { typ: 'huegel', r: 0.6, h: 0.6, halfW: 0.7, outline: 0.03 },
  treibsand: { typ: 'lache', r: 1.25, h: 0.25, halfW: 1.3, kippen: true },
  banane: { typ: 'lache', r: 0.95, h: 0.25, halfW: 1.0, kippen: true },
  lava: { typ: 'lache', r: 1.25, h: 0.25, halfW: 1.3, kippen: true },
  pfuetze: { typ: 'lache', r: 1.25, h: 0.25, halfW: 1.3, kippen: true },
  oel: { typ: 'lache', r: 1.25, h: 0.25, halfW: 1.3, kippen: true },
  matsch: { typ: 'lache', r: 1.25, h: 0.25, halfW: 1.3, kippen: true },
  eis: { typ: 'lache', r: 1.25, h: 0.25, halfW: 1.3, kippen: true },
  turbo: { typ: 'turbo', r: 1.3, h: 0, halfW: 0, kippen: true, gut: true },
  rampe: { typ: 'rampe', r: 0, h: 0, halfW: 0, kippen: true, outline: 0.035, gut: true },
};

/**
 * Flache Lachen: Man kann drüberspringen. Jede wird als Comic-Klecks auf eine Textur gemalt:
 * unregelmäßiger Umriss, dunkler Rand, Glanz und ein paar Spritzer drumherum.
 */
// wirkung: wasser = bremst ein wenig · rutsch = das Auto schlingert · matsch = bremst kräftig ·
// heiss = man hüpft hoch und wird langsamer · hoch = es trägt einen in die Luft, ohne zu bremsen
export const LACHEN = {
  krater: { grund: '#9da1b0', rand: '#4a4e5e', innen: '#7c8093', wirkung: 'matsch', ruf: 'Rumms – ein Krater!', spritzer: [0xa9adba, 0xd5dae4, 0x6f7386] },
  schleim: { grund: '#7fe04a', rand: '#2f7a1f', innen: '#a8f06a', wirkung: 'rutsch', doppelt: true, ruf: 'Igitt – Alienschleim!', spritzer: [0x7fe04a, 0xc9ff8a, 0x2f9a2f], leuchtet: true },
  algen: { grund: '#3fa85a', rand: '#1f6a3a', innen: '#58c06c', wirkung: 'matsch', ruf: 'Seegras – das bremst!', spritzer: [0x3fa85a, 0x7fd68a, 0x1f6a3a] },
  tinte: { grund: '#3a2a5a', rand: '#1a1030', innen: '#4f3a78', wirkung: 'rutsch', doppelt: true, ruf: 'Huiii – Tintenfleck!', spritzer: [0x3a2a5a, 0x6a4fa0, 0x1a1030] },
  blubber: { grund: '#bfefff', rand: '#3f9fd0', innen: '#e6fbff', wirkung: 'hoch', ruf: 'Blubb – hoch hinaus!', spritzer: [0xffffff, 0xdff8ff, 0x9fe0ff], gross: 0.9 },
  laub: { grund: '#d9772e', rand: '#7a3a16', innen: '#e8a52e', wirkung: 'rutsch', doppelt: true, ruf: 'Nasses Laub – rutschig!', spritzer: [0xd9772e, 0xe8a52e, 0xb5392e] },
  netz: { grund: '#f2f4fb', rand: '#6f7796', innen: '#ffffff', wirkung: 'matsch', ruf: 'Spinnennetz – das klebt!', spritzer: [0xffffff, 0xdfe6f5, 0xb9c0d6] },
  pfuetze: { grund: '#6cc4f7', rand: '#2f7fc4', innen: '#9addff', wirkung: 'wasser', doppelt: true, ruf: 'Platsch!', spritzer: [0x79cdfc, 0xc4ecff, 0xffffff] },
  oel: { grund: '#25252e', rand: '#0e0e13', innen: '#34343f', wirkung: 'rutsch', doppelt: true, ruf: 'Huiii – rutschig!', spritzer: [0x2b2b33, 0x9a6bff, 0x3fd6c8] },
  matsch: { grund: '#7d5030', rand: '#4a2c16', innen: '#69401f', wirkung: 'matsch', ruf: 'Matsch!', spritzer: [0x7a4e2e, 0x9b6b43, 0x5e3b22] },
  eis: { grund: '#5fb6ee', rand: '#1f5f9e', innen: '#8bd0f8', wirkung: 'rutsch', doppelt: true, ruf: 'Glatteis!', spritzer: [0xffffff, 0xc9ecff, 0x8fc4e6] },
  treibsand: { grund: '#e3b866', rand: '#a26f33', innen: '#d1a052', wirkung: 'matsch', ruf: 'Treibsand!', spritzer: [0xe3b866, 0xf2d58c, 0xc4904a] },
  banane: { grund: '#ffd93a', rand: '#7a5a12', innen: '#fff2a0', wirkung: 'rutsch', ruf: 'Huiii – Bananenschale!', spritzer: [0xffd93a, 0xfff2a0, 0xffffff], gross: 0.85 },
  lava: { grund: '#ff7a1f', rand: '#6b2412', innen: '#ffb02e', wirkung: 'heiss', ruf: 'Heiß! Heiß!', spritzer: [0xff7a1f, 0xffd23a, 0xff4a1a], leuchtet: true },
};

const lachenTexCache = {};
function lachenTex(kind, variante) {
  const key = kind + variante;
  if (lachenTexCache[key]) return lachenTexCache[key];
  const rng = mulberry32(kind.length * 31 + variante * 7 + 3);
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d');
  const M = 256;
  const F = LACHEN[kind];
  g.lineJoin = g.lineCap = 'round';

  // Umriss: Kreis mit zufällig ein- und ausgebeulten Stellen, weich verbunden
  const n = 9;
  const beulen = Array.from({ length: n }, () => 0.72 + rng() * 0.28);
  const klecks = (k, dx = 0, dy = 0) => {
    const p = beulen.map((r, i) => {
      const a = (i / n) * Math.PI * 2;
      return [M + dx + Math.cos(a) * 200 * r * k, M + dy + Math.sin(a) * 200 * r * k];
    });
    const mitte = (i) => [(p[i][0] + p[(i + 1) % n][0]) / 2, (p[i][1] + p[(i + 1) % n][1]) / 2];
    g.beginPath();
    g.moveTo(...mitte(n - 1));
    for (let i = 0; i < n; i++) g.quadraticCurveTo(...p[i], ...mitte(i));
    g.closePath();
  };
  const punkt = (x, y, r, fill, stroke, breit = 6) => {
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fillStyle = fill;
    g.fill();
    if (stroke) {
      g.lineWidth = breit;
      g.strokeStyle = stroke;
      g.stroke();
    }
  };
  const bogen = (x, y, r, von, bis, farbe, breit) => {
    g.beginPath();
    g.arc(x, y, r, von, bis);
    g.lineWidth = breit;
    g.strokeStyle = farbe;
    g.stroke();
  };

  const fertig = () => {
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return (lachenTexCache[key] = t);
  };

  if (kind === 'banane') {
    // Bananenschale: vier Lappen, in der Mitte der Stiel
    for (let i = 0; i < 4; i++) {
      g.save();
      g.translate(M, M);
      g.rotate((i / 4) * Math.PI * 2 + 0.5 + rng() * 0.3);
      g.beginPath();
      g.moveTo(0, -56);
      g.quadraticCurveTo(140, -120, 228, 0);
      g.quadraticCurveTo(140, 84, 0, 56);
      g.closePath();
      g.fillStyle = F.grund;
      g.fill();
      g.lineWidth = 14;
      g.strokeStyle = F.rand;
      g.stroke();
      g.beginPath();
      g.moveTo(40, 0);
      g.quadraticCurveTo(120, -8, 180, 0);
      g.lineWidth = 22;
      g.strokeStyle = F.innen;
      g.stroke();
      g.restore();
    }
    punkt(M, M, 54, '#f2c92e', F.rand, 14);
    punkt(M, M, 20, '#7a5a12');
    return fertig();
  }
  if (kind === 'laub') {
    // ein Haufen nasser Herbstblätter
    const farben = ['#d9772e', '#e8a52e', '#b5392e', '#c98a2e', '#8a4a1e'];
    for (let i = 0; i < 46; i++) {
      const a = rng() * Math.PI * 2;
      const d = Math.sqrt(rng()) * 190;
      g.save();
      g.translate(M + Math.cos(a) * d, M + Math.sin(a) * d * 0.9);
      g.rotate(rng() * Math.PI);
      g.beginPath();
      g.moveTo(-34, 0);
      g.quadraticCurveTo(0, -26, 34, 0);
      g.quadraticCurveTo(0, 26, -34, 0);
      g.closePath();
      g.fillStyle = farben[i % farben.length];
      g.fill();
      g.lineWidth = 7;
      g.strokeStyle = F.rand;
      g.stroke();
      g.beginPath(); // Blattrippe
      g.moveTo(-26, 0);
      g.lineTo(26, 0);
      g.lineWidth = 4;
      g.stroke();
      g.restore();
    }
    return fertig();
  }
  if (kind === 'netz') {
    // Spinnennetz: Speichen und durchhängende Ringe, mittendrin die Spinne
    g.globalAlpha = 0.3;
    punkt(M, M, 216, '#ffffff');
    g.globalAlpha = 1;
    const n = 10;
    const ecke = (i, r) => [M + Math.cos((i / n) * Math.PI * 2 + 0.2) * r, M + Math.sin((i / n) * Math.PI * 2 + 0.2) * r];
    for (const [breit, farbe] of [[14, F.rand], [6, '#ffffff']]) {
      g.lineWidth = breit;
      g.strokeStyle = farbe;
      for (let i = 0; i < n; i++) {
        g.beginPath();
        g.moveTo(M, M);
        g.lineTo(...ecke(i, 228));
        g.stroke();
      }
      for (const r of [58, 108, 158, 208]) {
        g.beginPath();
        g.moveTo(...ecke(0, r));
        for (let i = 1; i <= n; i++) {
          const [x0, y0] = ecke(i - 1, r);
          const [x1, y1] = ecke(i, r);
          g.quadraticCurveTo(M + ((x0 + x1) / 2 - M) * 0.84, M + ((y0 + y1) / 2 - M) * 0.84, x1, y1);
        }
        g.stroke();
      }
    }
    const [sx, sy] = [M + 46, M - 34];
    g.lineWidth = 6;
    g.strokeStyle = '#2b2b33';
    for (const s of [1, -1])
      for (const k of [-1, 0, 1]) {
        g.beginPath();
        g.moveTo(sx, sy);
        g.quadraticCurveTo(sx + s * 30, sy - 24 + k * 14, sx + s * 44, sy + k * 22);
        g.stroke();
      }
    punkt(sx, sy, 22, '#2b2b33');
    punkt(sx, sy - 26, 13, '#2b2b33');
    punkt(sx - 5, sy - 30, 3.5, '#ffffff');
    punkt(sx + 5, sy - 30, 3.5, '#ffffff');
    return fertig();
  }

  // Spritzer außen herum
  for (let i = 0; i < 6; i++) {
    const a = rng() * Math.PI * 2;
    const d = 212 + rng() * 22;
    punkt(M + Math.cos(a) * d, M + Math.sin(a) * d, 6 + rng() * 9, F.grund, F.rand, 5);
  }

  klecks(1);
  g.fillStyle = F.grund;
  g.fill();
  g.lineWidth = 15;
  g.strokeStyle = F.rand;
  g.stroke();
  klecks(0.78, -6, -6);
  g.fillStyle = F.innen;
  g.fill();

  if (kind === 'pfuetze') {
    klecks(0.45, -20, -18);
    g.fillStyle = '#bdeaff';
    g.fill();
    bogen(M - 10, M, 120, Math.PI * 1.08, Math.PI * 1.42, '#ffffff', 13); // Glanzlichter
    bogen(M - 10, M, 120, Math.PI * 1.5, Math.PI * 1.56, '#ffffff', 13);
    bogen(M + 20, M + 10, 95, Math.PI * 0.15, Math.PI * 0.4, '#4fb0ee', 9); // kleine Welle
    punkt(M + 70, M - 60, 7, '#ffffff');
    punkt(M + 95, M - 30, 4, '#ffffff');
  } else if (kind === 'oel') {
    // Regenbogenschlieren: kurze, versetzte Bögen statt geschlossener Ringe
    klecks(0.5, 25, 20);
    g.fillStyle = '#3f3a55';
    g.fill();
    const schlieren = [
      ['#9a6bff', 20, 15, 118, 0.05, 0.75],
      ['#3fd6c8', 20, 15, 100, 0.12, 0.68],
      ['#ffe45c', 20, 15, 82, 0.2, 0.6],
      ['#ff6fae', -35, -20, 70, 0.95, 1.45],
      ['#3fd6c8', -35, -20, 52, 1.0, 1.4],
      ['#9a6bff', 30, -55, 45, 1.55, 1.95],
    ];
    for (const [farbe, dx, dy, r, von, bis] of schlieren) bogen(M + dx, M + dy, r, Math.PI * von, Math.PI * bis, farbe, 12);
    bogen(M - 10, M, 140, Math.PI * 1.1, Math.PI * 1.36, '#ffffff', 11); // Glanz
    punkt(M - 100, M - 108, 6, '#ffffff');
  } else if (kind === 'eis') {
    // Spiegelglatt: Glanzstreifen und ein paar Risse
    klecks(0.5, 30, 25);
    g.fillStyle = '#b9e6ff';
    g.fill();
    bogen(M - 10, M, 130, Math.PI * 1.08, Math.PI * 1.4, '#ffffff', 14);
    bogen(M - 10, M, 130, Math.PI * 1.47, Math.PI * 1.53, '#ffffff', 14);
    g.lineWidth = 7;
    g.strokeStyle = '#f2fbff';
    for (const [x0, y0, x1, y1, x2, y2] of [
      [-70, 60, -20, 20, 10, 50],
      [-20, 20, 30, -30, 80, -20],
      [40, 90, 70, 50, 120, 40],
    ]) {
      g.beginPath();
      g.moveTo(M + x0, M + y0);
      g.lineTo(M + x1, M + y1);
      g.lineTo(M + x2, M + y2);
      g.stroke();
    }
    punkt(M + 85, M - 75, 8, '#ffffff');
    punkt(M + 110, M - 45, 4, '#ffffff');
  } else if (kind === 'treibsand') {
    // ein Strudel, der sich nach innen dreht
    for (let i = 0; i < 5; i++) bogen(M, M, 150 - i * 28, Math.PI * (0.2 + i * 0.45), Math.PI * (1.35 + i * 0.45), i % 2 ? '#f2d58c' : '#b07c3c', 11);
    punkt(M, M, 16, '#8a5a26');
  } else if (kind === 'lava') {
    // glühende Mitte, dunkle Kruste am Rand, Blasen
    klecks(0.5, 10, 8);
    g.fillStyle = '#ffe45c';
    g.fill();
    bogen(M - 10, M, 135, Math.PI * 1.1, Math.PI * 1.4, '#ffe9a0', 11);
    for (let i = 0; i < 6; i++) {
      const a = rng() * Math.PI * 2;
      const d = 40 + rng() * 100;
      punkt(M + Math.cos(a) * d, M + Math.sin(a) * d, 8 + rng() * 10, '#ffd23a', '#c2481a', 5);
    }
  } else if (kind === 'krater') {
    // Mulde: dunkler Grund, heller Rand auf der Sonnenseite
    klecks(0.56, 8, 8);
    g.fillStyle = '#565a6c';
    g.fill();
    bogen(M, M, 150, Math.PI * 0.15, Math.PI * 0.75, '#d5dae4', 12);
    bogen(M + 6, M + 6, 92, Math.PI * 1.1, Math.PI * 1.7, '#3f4354', 12);
    for (const [x, y, r] of [[-120, -60, 16], [110, 80, 12], [90, -110, 10]]) punkt(M + x, M + y, r, '#6f7386', F.rand, 5);
  } else if (kind === 'schleim') {
    klecks(0.45, -20, -18);
    g.fillStyle = '#d2ff9a';
    g.fill();
    bogen(M - 10, M, 125, Math.PI * 1.08, Math.PI * 1.42, '#ffffff', 13);
    bogen(M - 10, M, 125, Math.PI * 1.5, Math.PI * 1.56, '#ffffff', 13);
    for (let i = 0; i < 6; i++) {
      // Blasen
      const a = rng() * Math.PI * 2;
      const d = 30 + rng() * 100;
      const r = 8 + rng() * 10;
      punkt(M + Math.cos(a) * d, M + Math.sin(a) * d, r, '#c9ff8a', F.rand, 5);
      punkt(M + Math.cos(a) * d - r * 0.3, M + Math.sin(a) * d - r * 0.3, r * 0.25, '#ffffff');
    }
  } else if (kind === 'algen') {
    // Seegras: lange Halme, die sich über den Fleck schlängeln
    for (let i = 0; i < 11; i++) {
      const a = (i / 11) * Math.PI * 2 + rng();
      g.beginPath();
      g.moveTo(M + Math.cos(a) * 36, M + Math.sin(a) * 36);
      g.quadraticCurveTo(M + Math.cos(a + 0.9) * 120, M + Math.sin(a + 0.9) * 120, M + Math.cos(a + 0.4) * 172, M + Math.sin(a + 0.4) * 172);
      g.lineWidth = 21;
      g.strokeStyle = F.rand;
      g.stroke();
      g.lineWidth = 11;
      g.strokeStyle = i % 2 ? '#8fe09a' : '#2f8a4a';
      g.stroke();
    }
  } else if (kind === 'tinte') {
    // Tintenwolke: dunkle Mitte, Schlieren drumherum
    klecks(0.5, 20, 15);
    g.fillStyle = '#241640';
    g.fill();
    for (let i = 0; i < 4; i++) bogen(M, M, 150 - i * 30, Math.PI * (0.3 + i * 0.5), Math.PI * (1.2 + i * 0.5), i % 2 ? '#7a5fc0' : '#5a4496', 11);
    bogen(M - 10, M, 140, Math.PI * 1.1, Math.PI * 1.36, '#b9a8ee', 10);
    punkt(M - 100, M - 108, 6, '#ffffff');
  } else if (kind === 'blubber') {
    // Blasen steigen aus dem Sand
    for (let i = 0; i < 14; i++) {
      const a = rng() * Math.PI * 2;
      const d = rng() * 140;
      const r = 14 + rng() * 26;
      const [x, y] = [M + Math.cos(a) * d, M + Math.sin(a) * d];
      punkt(x, y, r, '#ffffff', F.rand, 6);
      bogen(x, y, r * 0.58, Math.PI * 1.1, Math.PI * 1.5, '#9fe0ff', 5);
    }
  } else {
    bogen(M + 10, M + 10, 105, Math.PI * 0.1, Math.PI * 0.55, '#8f5f3a', 12); // Rührspuren
    bogen(M - 20, M - 10, 70, Math.PI * 0.9, Math.PI * 1.5, '#8f5f3a', 10);
    bogen(M - 10, M, 135, Math.PI * 1.12, Math.PI * 1.32, '#b58a5e', 10);
    for (let i = 0; i < 5; i++) {
      // Blasen
      const a = rng() * Math.PI * 2;
      const d = 30 + rng() * 95;
      const x = M + Math.cos(a) * d;
      const y = M + Math.sin(a) * d;
      const r = 9 + rng() * 9;
      punkt(x, y, r, '#94633c', F.rand, 5);
      punkt(x - r * 0.3, y - r * 0.3, r * 0.25, '#d2a878');
    }
  }

  return fertig();
}

const lachenGeo = new THREE.PlaneGeometry(3.3, 2.7).rotateX(-Math.PI / 2);
let lachenZaehler = 0;

// Turbo-Pfeile: drei Winkel, die in Fahrtrichtung zeigen. Alle teilen sich ein Material und blinken gemeinsam.
let turboMat = null;
const turboGeo = new THREE.PlaneGeometry(2.3, 3.5).rotateX(-Math.PI / 2);
function turboMaterial() {
  if (turboMat) return turboMat;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 400;
  const g = c.getContext('2d');
  g.lineJoin = 'round';
  ['#fff27a', '#ffc93c', '#ff9d2e'].forEach((farbe, i) => {
    const y = 26 + i * 114;
    g.beginPath();
    g.moveTo(128, y);
    g.lineTo(234, y + 80);
    g.lineTo(234, y + 124);
    g.lineTo(128, y + 46);
    g.lineTo(22, y + 124);
    g.lineTo(22, y + 80);
    g.closePath();
    g.lineWidth = 16;
    g.strokeStyle = '#3a2418';
    g.stroke();
    g.fillStyle = farbe;
    g.fill();
  });
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  turboMat = new THREE.MeshBasicMaterial({
    map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  });
  return turboMat;
}

const geoCache = {};
function modell(kind) {
  if (kind === 'turbo') {
    const g = new THREE.Group();
    const flaeche = new THREE.Mesh(turboGeo, turboMaterial());
    flaeche.position.y = 0.09;
    flaeche.renderOrder = 1;
    g.add(flaeche);
    return g;
  }
  if (LACHEN[kind]) {
    const g = new THREE.Group();
    const flaeche = new THREE.Mesh(
      lachenGeo,
      new THREE.MeshToonMaterial({
        map: lachenTex(kind, lachenZaehler++ % 3),
        gradientMap,
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      }),
    );
    flaeche.position.y = 0.085;
    flaeche.receiveShadow = true;
    flaeche.renderOrder = 1;
    if (LACHEN[kind].gross) flaeche.scale.setScalar(LACHEN[kind].gross);
    if (LACHEN[kind].leuchtet) {
      // Lava glüht auch im Schatten
      flaeche.material.emissiveMap = flaeche.material.map;
      flaeche.material.emissive.set(0x8a8a8a);
    }
    g.add(flaeche);
    if (kind === 'matsch') {
      // ein paar Klumpen, damit der Matsch nicht platt wirkt
      if (!geoCache.klumpen)
        geoCache.klumpen = new Builder()
          .add(knubbel(0.3), 0x8a5a36, { p: [0.45, 0.03, 0.2], s: [1, 0.45, 0.9] })
          .add(knubbel(0.22), 0x7d5030, { p: [-0.5, 0.03, -0.2], s: [1, 0.5, 1] })
          .add(knubbel(0.18), 0x94633c, { p: [0.0, 0.03, -0.5], s: [1, 0.5, 1] })
          .geometry();
      g.add(outlined(geoCache.klumpen, vertexToon, { outline: 0.025 }));
    }
    if (kind === 'blubber') {
      // ein paar Blasen sind schon unterwegs nach oben
      if (!geoCache.blasen)
        geoCache.blasen = new Builder()
          .add(kugel(0.2, 10, 8), 0xe6fbff, { p: [0.3, 0.3, 0.1] })
          .add(kugel(0.14, 10, 8), 0xffffff, { p: [-0.35, 0.55, -0.2] })
          .add(kugel(0.11, 8, 6), 0xe6fbff, { p: [0.05, 0.85, -0.35] })
          .add(kugel(0.16, 10, 8), 0xffffff, { p: [-0.1, 0.22, 0.4] })
          .add(kugel(0.08, 8, 6), 0xffffff, { p: [0.25, 1.15, 0.05] })
          .geometry();
      g.add(outlined(geoCache.blasen, vertexToon, { outline: 0.02, shadow: false }));
    }
    return g;
  }
  if (!geoCache[kind]) geoCache[kind] = MODELLE[kind](new Builder()).geometry();
  const mesh = outlined(geoCache[kind], vertexToon, { outline: ART[kind].outline });
  if (GLUT[kind]) {
    // was von selbst leuchtet, bekommt kein Licht und keinen Schatten ab
    const key = kind + '#glut';
    if (!geoCache[key]) geoCache[key] = GLUT[kind](new Builder()).geometry();
    mesh.add(new THREE.Mesh(geoCache[key], glutMat));
  }
  return mesh;
}

// ---------- Stern ----------

function sternGeo() {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 0.2 : 0.44;
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  const g = new THREE.ExtrudeGeometry(shape, { depth: 0.1, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2 });
  g.translate(0, 0, -0.05);
  return g;
}

// ---------- Aufbau ----------

export function buildObstacles(scene, level, fahr) {
  const rng = mulberry32(level.saat);
  const group = new THREE.Group();
  scene.add(group);
  const list = [];
  const stars = [];
  const ramps = [];

  function setCircles(o) {
    if (o.typ === 'quer') {
      // Der Stamm liegt quer: fünf Kreise entlang seiner Länge
      const ax = Math.cos(o.yaw);
      const az = -Math.sin(o.yaw);
      o.circles = [-1.6, -0.8, 0, 0.8, 1.6].map((t) => ({ x: o.x + ax * t, z: o.z + az * t, r: o.r }));
    } else {
      o.circles = [{ x: o.x, z: o.z, r: o.r }];
    }
  }

  function add(kind, d, lat, yawPlus = 0) {
    const art = ART[kind];
    const p = posAt(d, lat);
    const mesh = modell(kind);
    mesh.position.set(p.x, base(-p.z) - (art.sink || 0), p.z);
    // Reihenfolge XYZ: erst um die Hochachse drehen, dann um die Querachse der Welt kippen.
    // Der Hang fällt nur in Fahrtrichtung der Welt ab – so liegt alles flach auf, egal wie es verdreht ist.
    mesh.rotation.order = 'XYZ';
    mesh.rotation.y = p.yaw + yawPlus;
    if (art.kippen) mesh.rotation.x = -Math.atan(slopeAt(-p.z));
    group.add(mesh);
    const o = {
      kind, typ: art.typ, gut: !!art.gut, d, lat, x: p.x, z: p.z, yaw: p.yaw, r: art.r, h: art.h, halfW: art.halfW,
      mesh, active: true, fly: null, phase: rng() * 6.28, lat0: lat,
      home: { pos: mesh.position.clone(), rot: mesh.rotation.clone() },
    };
    setCircles(o);
    if (kind === 'rampe') ramps.push(o);
    list.push(o);
    return o;
  }

  const sGeo = sternGeo();
  const sMat = toonMat(0xffd42a, { emissive: 0x6b4a00 });
  function star(d, lat, h) {
    const p = posAt(d, lat);
    const mesh = outlined(sGeo, sMat, { outline: 0.03, shadow: false });
    const y = base(-p.z) + h;
    mesh.position.set(p.x, y, p.z);
    group.add(mesh);
    stars.push({ d, lat, x: p.x, z: p.z, y, h, mesh, taken: false, phase: d * 0.4 });
  }
  function starLine(d, lat, n, gap = 3.2) {
    for (let i = 0; i < n; i++) star(d + i * gap, lat, 0.85);
  }

  // Hindernisse entlang der Strecke verteilen – gegen Ende dichter.
  const arten = Object.keys(level.arten);
  const gewicht = Object.values(level.arten);

  // Schanzen kommen zuerst und fest, jeweils an der geradesten Stelle ihres Abschnitts.
  // Davor und dahinter bleibt der Weg frei. Dahinter weit: Bei vollem Tempo landet man erst gut 40 m
  // hinter der Schanze, sammelt dort noch Sterne ein und braucht danach Zeit für das nächste Hindernis.
  // Bei weniger Schwerkraft (Mond) fliegt man höher und weiter: Der Sternenbogen folgt der Flugbahn,
  // und die freie Zone dahinter wird um das länger, was der Flug weiter reicht.
  // Der Flug bei fast vollem Tempo des Levels (fahr = Werte aus der Fahrphysik): Sekunden in der Luft und Weite.
  const tempo = fahr.tempo * 0.93;
  const hoch = fahr.absprung(tempo);
  const KANTE_H = 0.8; // so hoch steht man an der Kante der Schanze
  const flug = (hoch + Math.sqrt(hoch * hoch + 2 * fahr.schwerkraft * KANTE_H)) / fahr.schwerkraft;
  const weit = tempo * flug;
  const FREI_VOR = 18;
  const FREI_NACH = weit + 52;
  // Besondere Abschnitte: Im Steilstück und in der engen Schlucht liegt nichts im Weg, nur Sterne.
  // Hinter dem Steilstück ist man sehr schnell – dort bleibt der Weg noch ein gutes Stück frei.
  const RUHE_VOR = 14;
  const ruheNach = (A) => (A.art === 'steil' ? 80 : 12);
  // Auch in den Kehren der Serpentinen liegt nichts: Dort hat man mit dem Lenken genug zu tun
  const kehren = SERPENTINEN.flatMap((Z) => Z.boegen.map((K) => ({ art: 'kehre', von: K.von - 6, bis: K.bis, lang: K.bis - K.von + 6 })));
  const ruhig = [...ABSCHNITTE.filter((A) => A.art !== 'klippe'), ...kehren];
  for (const A of ruhig) {
    if (A.art === 'steil') starLine(A.von + 8, 0, Math.floor((A.lang + 20) / 6), 6);
    else starLine(A.von + 12, 0, Math.floor((A.lang - 24) / 5), 5);
  }
  const amAbgrund = (t) =>
    ABSCHNITTE.some((A) => A.art === 'klippe' && t > A.von - 25 && t < A.bis + 5) || SERPENTINEN.some((Z) => t > Z.eng0 - 25 && t < Z.eng1 + 5);
  const schanzen = level.schanzen.map((anteil) => {
    // Schanzen meiden die besonderen Abschnitte: Wer fliegt, kann nicht lenken
    const gesperrt = (t) =>
      ABSCHNITTE.some((A) => t > A.von - FREI_NACH - 6 && t < A.bis + ruheNach(A) + 8) ||
      SERPENTINEN.some((Z) => t > Z.oben - FREI_NACH - 6 && t < Z.unten + 20);
    const krumm = (t) => Math.abs(dcx(t)) + Math.abs(dcx(t + 10)) + Math.abs(dcx(t + 20)) + (gesperrt(t) ? 100 : 0);
    let best = anteil * LEN - 40;
    for (let t = best; t <= anteil * LEN + 40; t += 1) if (krumm(t) < krumm(best)) best = t;
    add('rampe', best, 0);
    for (const anteil of [0.16, 0.33, 0.5, 0.67, 0.84]) {
      const t = anteil * flug;
      star(best + 1.2 + tempo * t, 0, KANTE_H + hoch * t - 0.5 * fahr.schwerkraft * t * t + 0.7);
    }
    starLine(best + 1.2 + weit + 5, 0, 4, 4); // Sterne in der Landezone
    return best;
  });
  // Auch auf Brücken und kurz davor und dahinter liegt nichts im Weg – dort gibt es nur Sterne.
  const BRUECKE_VOR = 16;
  const BRUECKE_NACH = 26;
  for (const b of BRUECKEN) starLine(b.von + 4, 0, 8, 4.5);
  /** Liegt t in einer freien Zone? Dann: die Stelle, an der sie endet. */
  const zone = (t) => {
    const r = schanzen.find((r) => t > r - FREI_VOR && t < r + FREI_NACH);
    if (r !== undefined) return r + FREI_NACH;
    const b = BRUECKEN.find((b) => t > b.von - BRUECKE_VOR && t < b.bis + BRUECKE_NACH);
    if (b) return b.bis + BRUECKE_NACH;
    const A = ruhig.find((A) => t > A.von - RUHE_VOR && t < A.bis + ruheNach(A));
    return A ? A.bis + ruheNach(A) : undefined;
  };
  const rand = (a, b) => lerp(a, b, rng());
  const seite = () => (rng() < 0.5 ? -1 : 1);
  let d = 85;
  let letzte = '';
  // Gezogen wird aus einem Beutel statt gewürfelt: So kommt jede Art etwa so oft vor, wie ihr Gewicht
  // verspricht, und nicht durch Zufall sechsmal der Igel und kein einziges Mal die Pfütze.
  const beutel = [];
  const ziehe = () => {
    if (!beutel.length) {
      arten.forEach((a, i) => {
        for (let k = 0; k < Math.max(1, Math.round(gewicht[i])); k++) beutel.push(a);
      });
      for (let i = beutel.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        [beutel[i], beutel[j]] = [beutel[j], beutel[i]];
      }
    }
    let i = beutel.length - 1;
    while (i > 0 && beutel[i] === letzte) i--; // nicht zweimal dasselbe hintereinander
    return beutel.splice(i, 1)[0];
  };
  let belegt = 0; // bis hierher reicht das zuletzt gesetzte Hindernis
  const wunsch = []; // Sternenreihen [Beginn, Anzahl, Abstand] – ihre Spur wird erst am Ende gewählt
  // Zusatz-Hindernis einer Gruppe – aber nie in die freie Zone einer Schanze
  const dazu = (kind, t, lat, yawPlus) => {
    if (zone(t) !== undefined) return;
    add(kind, t, lat, yawPlus);
    belegt = Math.max(belegt, t);
  };
  while (d < LEN - 85) {
    const ende = zone(d);
    if (ende !== undefined) {
      d = ende + rng() * 6;
      continue;
    }
    const fortschritt = d / LEN;
    const kind = ziehe();
    letzte = kind;
    const typ = ART[kind].typ;
    // Neben dem Abgrund liegt nichts, auf dem man schlingert – das wäre gemein
    if (typ === 'lache' && LACHEN[kind].wirkung === 'rutsch' && amAbgrund(d)) {
      d += 8;
      continue;
    }
    // Vor einem Stamm muss man springen können: Wer gerade über das Hindernis davor gehüpft ist,
    // soll erst landen und sich fangen dürfen.
    if (typ === 'quer' && d - belegt < 32) {
      d = belegt + 32;
      if (zone(d) !== undefined) continue;
    }
    if (typ !== 'turbo') belegt = Math.max(belegt, d);
    let extra = 0;
    const lat = rand(-1, 1) * (HALF_W - 1.0);
    switch (typ) {
      case 'brocken': {
        // Kürbis und Seeigel haben ein Gesicht – das schaut dem Fahrer entgegen
        const dreh = () => (ART[kind].schautHer ? Math.PI + rand(-0.5, 0.5) : rand(0, 6));
        add(kind, d, lat, dreh());
        if (rng() < 0.2 + fortschritt * 0.2) dazu(kind, d + rand(4, 7), lat + (lat > 0 ? -1 : 1) * rand(3.2, 3.8), dreh());
        break;
      }
      case 'quer': {
        const s = seite();
        add(kind, d, s * 2.1, rand(-0.12, 0.12));
        wunsch.push([d - 8, 4, 3.5]); // Sterne zeigen, auf welcher Seite man vorbeikommt
        break;
      }
      case 'laeufer':
        add(kind, d, 0);
        if (fortschritt > 0.5 && rng() < 0.35) dazu(kind, d + 5, 0);
        break;
      case 'gross':
        add(kind, d, lat, Math.PI + rand(-0.6, 0.6)); // Schafe und Schneemänner stehen immer allein
        break;
      case 'lache':
        add(kind, d, lat * 0.8, rand(0, 3));
        if (LACHEN[kind].wirkung === 'rutsch') extra = 12; // wer schlingert, braucht danach Platz
        // Manchmal liegt gleich daneben noch eine – dann hilft nur Springen
        if (LACHEN[kind].doppelt && rng() < 0.12 + fortschritt * 0.2) add(kind, d + rand(-0.5, 0.5), lat * 0.8 + (lat > 0 ? -1 : 1) * 2.9, rand(0, 3));
        break;
      case 'huegel': {
        const s = seite();
        add(kind, d, s * rand(0.6, 3), rand(-0.4, 0.4));
        if (rng() < 0.5) dazu(kind, d + 8, -s * rand(0.6, 3), rand(-0.4, 0.4));
        if (fortschritt > 0.5 && rng() < 0.4) dazu(kind, d + 16, s * rand(0.6, 3), rand(-0.4, 0.4));
        extra = 8;
        break;
      }
      case 'turbo':
        add(kind, d, lat * 0.7);
        break;
    }
    // Hinter einem Turbo ist man schneller – dann kommt das nächste Hindernis etwas später
    const luecke = lerp(level.luecke[0], level.luecke[1], fortschritt) + rng() * 10 + extra + (typ === 'turbo' ? 6 : 0);
    if (typ !== 'turbo' && rng() < 0.85) wunsch.push([d + luecke * 0.3, 4 + Math.floor(rng() * 2), 3]);
    d += luecke;
  }

  // Sterne zeigen den freien Weg: Auf der Spur einer Sternenreihe steht nichts – weder neben den Sternen
  // noch in den Metern dahinter. Passt keine Spur, wird die Reihe kürzer oder fällt weg.
  const SPUREN = [-3.1, -2.3, -1.55, -0.8, 0, 0.8, 1.55, 2.3, 3.1];
  const FREI_NACH_STERNEN = 26;
  for (const [von, anzahl, abstand] of wunsch) {
    for (let n = anzahl; n >= 3; n--) {
      const bis = von + (n - 1) * abstand;
      if (schanzen.some((r) => bis > r - FREI_VOR && von < r + FREI_NACH)) break; // dort liegen schon Sterne
      if (BRUECKEN.some((b) => bis > b.von - BRUECKE_VOR && von < b.bis + BRUECKE_NACH)) break;
      if (ruhig.some((A) => bis > A.von - RUHE_VOR && von < A.bis + ruheNach(A))) break;
      const nah = list.filter((o) => !o.gut && o.d > von - 8 && o.d < bis + FREI_NACH_STERNEN);
      // Igel und Pinguine laufen über die ganze Breite: vor ihnen ist keine Spur sicher
      const frei = SPUREN.filter((lat) => nah.every((o) => o.typ !== 'laeufer' && Math.abs(lat - o.lat) > o.halfW + 1.3));
      if (frei.length) {
        starLine(von, frei[Math.floor(rng() * frei.length)], n, abstand);
        break;
      }
    }
  }
  starLine(20, 0, 5, 5); // die ersten Sterne zeigen den Weg
  starLine(LEN - 45, 0, 6, 5);

  // ---------- Laufzeit ----------

  function reset() {
    for (const o of list) {
      o.active = true;
      o.fly = null;
      o.lat = o.lat0;
      o.mesh.visible = true;
      o.mesh.position.copy(o.home.pos);
      o.mesh.rotation.copy(o.home.rot);
      o.mesh.scale.setScalar(1);
    }
    for (const s of stars) {
      s.taken = false;
      s.mesh.visible = true;
    }
  }

  function update(dt, t, playerD) {
    if (turboMat) turboMat.color.setScalar(0.82 + 0.18 * Math.sin(t * 9));
    for (const o of list) {
      // Was weit weg oder schon vorbei ist, muss nicht gezeichnet werden
      const nah = (o.d - playerD > -25 && o.d - playerD < 260) || imBlick(o.d, playerD);
      if (!o.fly && o.active) o.mesh.visible = nah;
      if (o.fly) {
        // Angerempelt: fliegt in hohem Bogen davon
        const f = o.fly;
        f.t += dt;
        f.vy -= 22 * dt;
        o.mesh.position.x += f.vx * dt;
        o.mesh.position.y += f.vy * dt;
        o.mesh.position.z += f.vz * dt;
        o.mesh.rotation.x += f.spin * dt;
        o.mesh.rotation.z += f.spin * 0.7 * dt;
        if (f.t > 1.6) {
          o.mesh.visible = false;
          o.fly = null;
        }
        continue;
      }
      if (!o.active || Math.abs(o.d - playerD) > 160) continue;
      if (o.typ === 'laeufer') {
        // Igel und Pinguin wandern gemütlich über den Weg, hin und her
        const w = t * 0.75 + o.phase;
        o.lat = Math.sin(w) * (HALF_W - 0.8);
        const p = posAt(o.d, o.lat);
        o.x = p.x;
        o.z = p.z;
        o.mesh.position.set(p.x, base(-p.z) + (ART[o.kind].schwebt || 0) + Math.abs(Math.sin(t * 9 + o.phase)) * 0.04, p.z);
        // Die Krabbe läuft seitwärts und schaut dabei dem Fahrer entgegen
        o.mesh.rotation.y = p.yaw + (ART[o.kind].seitwaerts ? Math.PI : Math.cos(w) > 0 ? -Math.PI / 2 : Math.PI / 2);
        if (ART[o.kind].watschelt) o.mesh.rotation.z = Math.sin(t * 9 + o.phase) * 0.16;
        o.circles[0].x = p.x;
        o.circles[0].z = p.z;
      } else if (o.typ === 'huegel') {
        o.mesh.scale.y = 1 + Math.sin(t * 3 + o.phase) * 0.06;
      } else if (ART[o.kind].wippt) {
        // Quallen und Gespenster schweben auf und ab
        o.mesh.position.y = o.home.pos.y + ART[o.kind].wippt * (1.2 + Math.sin(t * 2.2 + o.phase));
        o.mesh.rotation.z = Math.sin(t * 1.7 + o.phase) * 0.07;
      } else if (o.kind === 'schaf') {
        o.mesh.position.y = o.home.pos.y + Math.max(0, Math.sin(t * 2 + o.phase) - 0.9) * 0.6;
      }
    }
    for (const s of stars) {
      if (s.taken) continue;
      s.mesh.visible = (s.d - playerD > -25 && s.d - playerD < 230) || imBlick(s.d, playerD);
      if (!s.mesh.visible) continue;
      s.mesh.rotation.y = t * 2.4 + s.phase;
      s.mesh.position.y = s.y + Math.sin(t * 3 + s.phase) * 0.12;
    }
  }

  /** Stößt ein Hindernis weg (dx, dz = Fahrtrichtung, v = Tempo). */
  function kick(o, dx, dz, v) {
    o.active = false;
    const s = rng() < 0.5 ? -1 : 1;
    o.fly = { t: 0, vx: dx * v * 0.5 + s * dz * 5, vy: 8 + rng() * 3, vz: dz * v * 0.5 - s * dx * 5, spin: (rng() < 0.5 ? -1 : 1) * (5 + rng() * 5) };
  }

  /** Steht hier eine Schanze? Liefert ihre Höhe an dieser Stelle. */
  function rampFloor(x, z) {
    for (const o of ramps) {
      const dx = x - o.x;
      const dz = z - o.z;
      if (Math.abs(dx) > 5 || Math.abs(dz) > 5) continue;
      const cos = Math.cos(o.yaw);
      const sin = Math.sin(o.yaw);
      const lx = dx * cos - dz * sin;
      const lz = dx * sin + dz * cos;
      if (Math.abs(lx) > RAMPE.w / 2 || Math.abs(lz) > RAMPE.l / 2) continue;
      const p = (RAMPE.l / 2 - lz) / RAMPE.l;
      return { p, h: p * RAMPE.h };
    }
    return null;
  }

  /** Räumt das Level wieder ab. Die Modelle selbst bleiben im Zwischenspeicher. */
  function dispose() {
    scene.remove(group);
    sGeo.dispose();
    for (const o of list) o.mesh.traverse((m) => m.material?.map && m.material !== turboMat && m.material.dispose());
  }

  return { list, stars, reset, update, kick, rampFloor, dispose };
}
