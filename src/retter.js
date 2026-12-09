// Die Retter: Wer in den Abgrund fällt, wird aufgefangen und zurück auf den Weg gehoben.
// Jede Welt hat ihren eigenen (Feld „retter“ im Thema des Levels).
// Der Ursprung jedes Modells liegt dort, wo die Räder des Autos stehen; es schaut wie das Auto nach -Z.

import * as THREE from 'three';
import { Builder, blaseMat, glutMat, kugel, knubbel, zylinder, kegel } from './toon.js';
import { gespenst } from './kulisse2.js';

const KREIS = Math.PI * 2;

const BAU = {
  /** Wolke: trägt das Auto auf ihrem Rücken. */
  wolke() {
    const g = new THREE.Group();
    const b = new Builder();
    const w = 0xffffff;
    const hell = 0xe8f1fb;
    for (const [x, y, z, r, f] of [
      [0, -0.45, 0, 1.0, w], [0.95, -0.5, 0.15, 0.78, hell], [-0.95, -0.5, -0.1, 0.8, w], [0.45, -0.5, 0.85, 0.72, w], [-0.5, -0.5, 0.8, 0.68, hell],
      [0.4, -0.5, -0.85, 0.7, hell], [-0.45, -0.5, -0.8, 0.72, w], [1.5, -0.6, -0.3, 0.5, w], [-1.5, -0.6, 0.3, 0.5, hell],
    ])
      b.add(knubbel(r, 2), f, { p: [x, y, z], s: [1, 0.62, 1] });
    // freundliches Gesicht nach hinten – dort steht die Kamera
    for (const s of [1, -1]) {
      b.add(kugel(0.1, 10, 8), 0x2b2b33, { p: [s * 0.32, -0.42, 1.44], s: [1, 1.3, 0.5] });
      b.add(kugel(0.13, 10, 8), 0xffb0c0, { p: [s * 0.62, -0.6, 1.3], s: [1, 0.6, 0.4] });
    }
    b.add(new THREE.TorusGeometry(0.16, 0.035, 6, 12, Math.PI), 0x2b2b33, { p: [0, -0.58, 1.45], r: [0, 0, Math.PI] });
    g.add(b.mesh({ outline: 0.035, shadow: false }));
    g.userData.update = (t) => {
      g.children[0].scale.set(1 + Math.sin(t * 5) * 0.03, 1 + Math.sin(t * 5 + 1.5) * 0.05, 1 + Math.sin(t * 5) * 0.03);
    };
    return g;
  },

  /** Gespenst: stemmt das Auto mit beiden Armen über den Kopf. */
  geist() {
    const g = new THREE.Group();
    const b = gespenst(new Builder(), [0, -2.45, 0], 1.2);
    const m = b.mesh({ outline: 0.035, shadow: false });
    m.rotation.y = Math.PI; // schaut zur Kamera
    g.add(m);
    g.userData.update = (t) => {
      m.rotation.z = Math.sin(t * 3) * 0.06;
      m.position.y = Math.sin(t * 4) * 0.05;
    };
    return g;
  },

  /** Untertasse: schwebt über dem Auto und zieht es mit einem Lichtstrahl nach oben. */
  ufo() {
    const g = new THREE.Group();
    const hoch = 3.3;
    const b = new Builder()
      .add(kugel(1, 24, 12), 0xb9c0d6, { p: [0, hoch, 0], s: [1.7, 0.3, 1.7] })
      .add(kugel(1, 24, 12), 0x8f97b3, { p: [0, hoch - 0.12, 0], s: [1.15, 0.28, 1.15] })
      .add(new THREE.SphereGeometry(0.75, 20, 12, 0, KREIS, 0, Math.PI / 2), 0x7fe9ff, { p: [0, hoch + 0.12, 0], s: [1, 0.85, 1] })
      .add(zylinder(0.02, 0.02, 0.4, 6), 0xb9c0d6, { p: [0, hoch + 0.9, 0] });
    g.add(b.mesh({ outline: 0.035, shadow: false }));
    const lichter = new Builder().add(kugel(0.09, 8, 6), 0xff5d73, { p: [0, hoch + 1.12, 0] });
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * KREIS;
      lichter.add(kugel(0.11, 8, 6), i % 2 ? 0xfff27a : 0x9fffd0, { p: [Math.sin(a) * 1.45, hoch - 0.05, Math.cos(a) * 1.45] });
    }
    const lampen = new THREE.Mesh(lichter.geometry(), glutMat);
    g.add(lampen);
    // Lichtstrahl: oben schmal, unten weit genug für das Auto
    const strahl = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 1.5, hoch, 24, 1, true),
      new THREE.MeshBasicMaterial({ color: 0x9fffd0, transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide }),
    );
    strahl.position.y = hoch / 2 - 0.1;
    strahl.renderOrder = 2;
    g.add(strahl);
    g.userData.vonOben = true;
    g.userData.update = (t) => {
      lampen.rotation.y = t * 3;
      strahl.material.opacity = 0.26 + Math.sin(t * 12) * 0.06;
    };
    return g;
  },

  /** Fliegender Teppich. */
  teppich() {
    const g = new THREE.Group();
    const b = new Builder()
      .add(new THREE.BoxGeometry(2.0, 0.07, 2.9), 0xc23a3a, { p: [0, -0.1, 0] })
      .add(new THREE.BoxGeometry(1.6, 0.075, 2.5), 0xe9b93a, { p: [0, -0.098, 0] })
      .add(new THREE.BoxGeometry(1.4, 0.08, 2.3), 0x2f8f9a, { p: [0, -0.096, 0] })
      .add(new THREE.BoxGeometry(0.75, 0.085, 0.75), 0xe9b93a, { p: [0, -0.094, 0], r: [0, Math.PI / 4, 0] });
    for (const sz of [1, -1])
      for (let i = 0; i < 7; i++) b.add(kegel(0.05, 0.28, 6), 0xe9b93a, { p: [-0.9 + i * 0.3, -0.12, sz * 1.56], r: [(sz * Math.PI) / 2, 0, 0] });
    const m = b.mesh({ outline: 0.03, shadow: false });
    g.add(m);
    g.userData.update = (t) => {
      m.rotation.z = Math.sin(t * 4) * 0.05;
      m.rotation.x = Math.sin(t * 3.1) * 0.04;
    };
    return g;
  },

  /** Luftblase: schließt das Auto ein und steigt mit ihm auf. */
  blase() {
    const g = new THREE.Group();
    const gross = new THREE.Mesh(new THREE.SphereGeometry(1.85, 28, 18), blaseMat(0xbdf3ff));
    gross.position.y = 0.75;
    gross.renderOrder = 4;
    g.add(gross);
    const kleine = [];
    for (let i = 0; i < 7; i++) {
      const k = new THREE.Mesh(new THREE.SphereGeometry(0.14 + (i % 3) * 0.07, 12, 8), gross.material);
      k.renderOrder = 4;
      g.add(k);
      kleine.push(k);
    }
    g.userData.update = (t) => {
      gross.scale.set(1 + Math.sin(t * 5) * 0.04, 1 + Math.sin(t * 5 + 1.6) * 0.04, 1 + Math.sin(t * 5) * 0.04);
      kleine.forEach((k, i) => {
        const a = i * 2.4 + t * 0.8;
        k.position.set(Math.sin(a) * 1.5, -0.9 + ((t * 1.6 + i * 0.37) % 1) * 3.4, Math.cos(a) * 1.5);
      });
    };
    return g;
  },
};

/** Baut den Retter einer Welt. Das Ergebnis hat userData.update(zeit). */
export function buildRetter(art) {
  const g = (BAU[art] || BAU.wolke)();
  g.visible = false;
  return g;
}
