// Die vier Fahrer und ihr Rutschauto – aus einfachen Formen gebaut, im Comic-Stil.
// Vorne ist -Z. Der Ursprung liegt am Boden unter der Mitte des Autos.
//
// Jede Figur hat Gelenke: Arme und Beine werden in jedem Bild auf ein Ziel hin gebeugt
// (Hand ans Lenkrad, Fuß auf den Boden …). So kann dieselbe Figur stehen, winken und fahren.

import * as THREE from 'three';
import { Builder, blaseMat, gradientMap, kugel, zylinder, kegel } from './toon.js';
import { clamp, damp, lerp } from './util.js';

const GROESSE = 1.28;
const RAD_R = 0.18;
const DUNKEL = 0x2b2b33;
const WEISS = 0xf7f7f2;
const LICHT = 0xffe27a;

/**
 * Wer mitfährt. Alle Maße in Metern vor dem Vergrößern (× GROESSE), Farben als Hex.
 * kopf.r = halbe Breite, Höhe, Tiefe des Kopfs · rumpf.h = Hüfte bis Schulter ·
 * arm/bein = [oben, unten, Dicke] · sitz = wo die Hüfte auf dem Auto sitzt · fuss = wo die Füße beim Fahren stehen.
 */
export const FIGUREN = [
  {
    id: 'alex',
    name: 'Alex',
    auto: 0xe5483a, autoDunkel: 0xb5302a, wimpel: 0xffd23a,
    haut: 0xf2c6a4, nase: 0xe9b391, mund: 0x8f4a3d, auge: 0x6f93a3, braue: 0x6b4f38, lid: 0.006,
    haar: 0x7a5c40, haarHell: 0x8f7358,
    oberteil: 0xa59c84, kragen: 0xb5ad96, aermel: 'kurz', ausschnitt: 'polo',
    hose: 0x3a4d78, schuh: 0x6a5140, sohle: WEISS,
    kopf: { r: [0.19, 0.225, 0.2], kinn: [0.76, 0.6, 0.86], augeX: 0.076, augeY: 0.0, augeR: 0.036, nase: [0.027, 0.036, 0.03], mundY: -0.128, mundR: 0.055 },
    rumpf: { h: 0.6, breit: 0.225, tief: 0.15 },
    arm: [0.31, 0.28, 0.052],
    bein: [0.48, 0.46, 0.075],
    huefte: 0.11,
    sitz: [0, 0.66, 0.2], vorlehnen: 0.2, fuss: [0.34, 0.47, -0.5], fussKipp: 0.45,
    brille: true, bart: 0xbd9478,
    muetze: { farbe: 0x2f3e5c, rand: 0x26324a }, schal: [0x8d8d93],
    phase: 0.4,
  },
  {
    id: 'daniela',
    name: 'Daniela',
    auto: 0xffc21f, autoDunkel: 0xd99a00, wimpel: 0xff5d73,
    haut: 0xf6cdb0, nase: 0xeebba0, mund: 0xa8455a, lippen: true, wange: 0xf6b9aa, auge: 0x6f8791, braue: null, lid: 0.0072, lidFarbe: 0x3a2a2a,
    haar: 0xfaeec4, haarHell: 0xfffae6,
    oberteil: 0xf0dcc6, kragen: 0xf7e8d6, aermel: 'lang', ausschnitt: 'bluse',
    hose: 0x26262d, schuh: 0xf2efe8, sohle: 0xd9d4c8,
    kopf: { r: [0.18, 0.21, 0.19], kinn: [0.68, 0.58, 0.84], augeX: 0.07, augeY: -0.005, augeR: 0.04, nase: [0.017, 0.022, 0.021], mundY: -0.115, mundR: 0.038 },
    rumpf: { h: 0.54, breit: 0.185, tief: 0.135 },
    arm: [0.28, 0.26, 0.042],
    bein: [0.45, 0.43, 0.066],
    huefte: 0.1,
    sitz: [0, 0.65, 0.19], vorlehnen: 0.18, fuss: [0.33, 0.46, -0.48], fussKipp: 0.45,
    muetze: { farbe: 0xb9b0a6, rand: 0xaaa096, patch: 0xf1ece0 }, schal: [0xd9b98a, 0xd9b98a, 0x2b2b33, 0xf3ead6],
    phase: 2.1,
  },
  {
    id: 'max',
    name: 'Max',
    auto: 0x3fb950, autoDunkel: 0x2c8f3c, wimpel: 0xffffff,
    haut: 0xf3cba8, nase: 0xebb999, mund: 0x96503f, auge: 0x5e5a4c, braue: 0x4a3626, lid: 0.007,
    haar: 0x6e5034, haarHell: 0xc7a05c,
    oberteil: 0xf7f7f2, kragen: 0xffffff, aermel: 'kurz', ausschnitt: 'polo',
    hose: 0x25252c, schuh: 0xf4f4ee, sohle: 0xdedcd2, kordel: true, uhr: true,
    kopf: { r: [0.172, 0.215, 0.19], kinn: [0.7, 0.62, 0.85], augeX: 0.069, augeY: -0.005, augeR: 0.037, nase: [0.023, 0.032, 0.027], mundY: -0.12, mundR: 0.045 },
    rumpf: { h: 0.56, breit: 0.2, tief: 0.125 },
    arm: [0.3, 0.27, 0.044],
    bein: [0.47, 0.45, 0.066],
    huefte: 0.1,
    sitz: [0, 0.65, 0.19], vorlehnen: 0.2, fuss: [0.34, 0.47, -0.5], fussKipp: 0.45,
    muetze: { farbe: 0x2b2b33, rand: 0x3a3a44 }, schal: [0xc9403a],
    phase: 3.6,
  },
  {
    id: 'benni',
    name: 'Benni',
    kind: true,
    auto: 0x2f8fff, autoDunkel: 0x1f6ed6, wimpel: 0xffa726,
    haut: 0xffd6b8, nase: 0xf3b594, mund: 0xa5382c, wange: 0xff9a9a, auge: 0x4f8fd6, braue: 0xd9b765, lid: 0.006,
    haar: 0xf4d77c, haarHell: 0xffe9a3,
    oberteil: 0xd9272e, kragen: 0xd9272e, aermel: 'lang', ausschnitt: 'rund',
    hose: 0x3b4f8f, schuh: 0xfafaf5, sohle: 0xdedcd2,
    kopf: { r: [0.25, 0.25, 0.25], augeX: 0.095, augeY: -0.035, augeR: 0.05, nase: [0.026, 0.026, 0.026], mundY: -0.125, mundR: 0.062 },
    rumpf: { h: 0.36, breit: 0.17, tief: 0.155 },
    arm: [0.18, 0.165, 0.052],
    bein: [0.2, 0.19, 0.07],
    huefte: 0.09,
    sitz: [0, 0.6, 0.1], vorlehnen: 0.1, fuss: [0.25, 0.5, -0.26], fussKipp: 0.9,
    muetze: { farbe: 0x2f8fff, rand: WEISS, bommel: WEISS }, schal: null,
    phase: 5.0,
  },
];

// ---------- Helfer ----------

/** Stück einer Kugelschale, gekippt und auf die Kopfform gezogen – für Haare, Mützen und Bartstoppeln. */
function kappe(r, von, bis, kipp, faktor = 1, phi0 = 0, phiL = Math.PI * 2) {
  const g = new THREE.SphereGeometry(1, 24, 14, phi0, phiL, von, bis - von);
  g.rotateX(kipp);
  g.scale(r[0] * faktor, r[1] * faktor, r[2] * faktor);
  return g;
}

const UNTEN = new THREE.Vector3(0, -1, 0);
const _d = new THREE.Vector3();
const _p = new THREE.Vector3();
const _g = new THREE.Vector3();
const _e = new THREE.Vector3();
const _t = new THREE.Vector3();

/**
 * Beugt ein Glied aus zwei Stücken so, dass es von „wurzel“ bis „ziel“ reicht.
 * „pol“ gibt an, wohin Ellbogen oder Knie ausweichen.
 */
function strecke(g, wurzel, ziel, pol) {
  _d.subVectors(ziel, wurzel);
  let L = _d.length();
  if (L < 1e-5) _d.set(0, -1, 0);
  else _d.multiplyScalar(1 / L);
  L = clamp(L, Math.abs(g.l1 - g.l2) + 0.01, (g.l1 + g.l2) * 0.999);
  const a = (g.l1 * g.l1 - g.l2 * g.l2 + L * L) / (2 * L);
  const h = Math.sqrt(Math.max(0, g.l1 * g.l1 - a * a));
  _p.copy(pol).addScaledVector(_d, -pol.dot(_d));
  if (_p.lengthSq() < 1e-6) _p.set(1, 0, 0);
  _p.normalize();
  _g.copy(wurzel).addScaledVector(_d, a).addScaledVector(_p, h); // Ellbogen oder Knie
  _e.copy(wurzel).addScaledVector(_d, L);
  g.oben.position.copy(wurzel);
  g.oben.quaternion.setFromUnitVectors(UNTEN, _t.subVectors(_g, wurzel).normalize());
  g.unten.position.copy(_g);
  g.unten.quaternion.setFromUnitVectors(UNTEN, _t.subVectors(_e, _g).normalize());
  g.ende.position.copy(_e);
}

// ---------- Kopf ----------

function kopfBau(def) {
  const K = def.kopf;
  const [a, b, c] = K.r;
  const kopf = new THREE.Group();

  // Kinn: eine zweite, kleinere Kugel gibt Erwachsenen ein längeres Gesicht
  const kinn = K.kinn && { y: -0.42 * b, z: -0.1 * c, r: [K.kinn[0] * a, K.kinn[1] * b, K.kinn[2] * c] };
  /** Wie weit vorne liegt die Haut bei (x, y)? */
  const vorn = (x, y) => {
    let z = -c * Math.sqrt(Math.max(0, 1 - (x * x) / (a * a) - (y * y) / (b * b)));
    if (kinn) {
      const q = 1 - (x * x) / (kinn.r[0] * kinn.r[0]) - ((y - kinn.y) * (y - kinn.y)) / (kinn.r[1] * kinn.r[1]);
      if (q > 0) z = Math.min(z, kinn.z - kinn.r[2] * Math.sqrt(q));
    }
    return z;
  };

  const H = new Builder().add(kugel(1, 24, 16), def.haut, { s: [a, b, c] });
  if (kinn) H.add(kugel(1, 18, 12), def.haut, { p: [0, kinn.y, kinn.z], s: kinn.r });
  for (const s of [1, -1]) H.add(kugel(0.05, 10, 8), def.haut, { p: [s * a * 0.97, K.augeY - 0.025, 0.02], s: [0.45, 1, 0.75] }); // Ohren
  if (def.bart) {
    // Bartstoppeln: ein dunklerer Schatten über Kinn, Wangen und Oberlippe
    H.add(kappe(K.r, 1.72, Math.PI, -0.3, 1.012, 0.95 * Math.PI, 1.1 * Math.PI), def.bart);
    H.add(kugel(1, 18, 12), def.bart, { p: [0, kinn.y, kinn.z], s: kinn.r.map((v) => v * 1.02) });
  }

  // Haare: „oben“ verschwindet unter der Mütze
  const oben = new Builder();
  const blond = (i) => (i % 2 ? def.haarHell : def.haar);
  if (def.id === 'alex') {
    // kurz, braun, hohe Stirn mit Geheimratsecken
    H.add(kappe(K.r, 0, 1.36, 0.52, 1.05), def.haar)
      .add(kugel(1, 12, 8), def.haar, { p: [0, b * 0.83, -c * 0.6], s: [0.075, 0.035, 0.06] })
      .add(kugel(1, 12, 8), def.haar, { p: [0, -0.05, c * 0.84], s: [a * 0.85, 0.1, 0.05] });
    for (const s of [1, -1]) H.add(kugel(1, 12, 8), def.haarHell, { p: [s * a * 0.95, 0.06, 0.06], s: [0.02, 0.065, 0.1] });
  } else if (def.id === 'daniela') {
    // lang, glatt, hellblond mit vollem Pony; am Scheitel ein dunklerer Ansatz
    H.add(kappe(K.r, 0, 1.75, 0.3, 1.07), def.haar)
      .add(kugel(1, 16, 12), def.haar, { p: [0, -0.2, c * 0.78], s: [a * 1.08, 0.37, 0.085] });
    for (const s of [1, -1]) {
      // ein glatter Vorhang an jeder Seite, vom Scheitel bis auf die Brust – er geht hinten in die Mähne über
      H.add(kugel(1, 14, 12), def.haar, { p: [s * a * 0.93, -0.16, 0.035], s: [0.052, 0.31, 0.135] });
      H.add(kugel(1, 12, 10), def.haarHell, { p: [s * a * 0.86, -0.3, -0.085], s: [0.04, 0.17, 0.045] });
    }
    [-0.135, -0.09, -0.045, 0, 0.045, 0.09, 0.135].forEach((x, i) => {
      const y = 0.118 - Math.abs(x) * 0.08;
      const z = vorn(x, y) * 1.05;
      H.add(kugel(0.066, 10, 8), blond(i), { p: [x, y, z], s: [0.82, 1.2, 0.4], r: [0, Math.atan2(-x, -z), 0] });
    });
  } else if (def.id === 'max') {
    // viel Volumen: braun, obenauf blonde Strähnen, die nach beiden Seiten fallen
    H.add(kappe(K.r, 0, 1.5, 0.35, 1.045), def.haar).add(kugel(1, 12, 8), def.haar, { p: [0, -0.04, c * 0.84], s: [a * 0.88, 0.11, 0.05] });
    for (const s of [1, -1]) H.add(kugel(1, 12, 8), def.haar, { p: [s * a * 0.95, 0.04, 0.04], s: [0.032, 0.1, 0.12] });
    [
      // [x, y, z, Breite, Höhe, Tiefe, Drehung, hell?]
      [-0.055, 0.225, -0.1, 0.085, 0.07, 0.1, 0.35, 1],
      [0.065, 0.235, -0.085, 0.095, 0.075, 0.105, -0.35, 0],
      [0.0, 0.25, 0.02, 0.13, 0.075, 0.13, 0, 1],
      [-0.12, 0.2, 0.0, 0.085, 0.075, 0.13, 0.5, 0],
      [0.125, 0.2, 0.01, 0.085, 0.075, 0.13, -0.5, 1],
      [0.0, 0.2, 0.11, 0.13, 0.08, 0.09, 0, 0],
      [-0.135, 0.15, -0.11, 0.05, 0.085, 0.07, 0.55, 1],
      [0.145, 0.14, -0.105, 0.05, 0.09, 0.07, -0.55, 0],
      [-0.085, 0.165, -0.16, 0.05, 0.055, 0.04, 0.5, 0],
      [0.1, 0.155, -0.155, 0.052, 0.06, 0.04, -0.5, 1],
    ].forEach(([x, y, z, w, h, t, dreh, hell]) => oben.add(kugel(1, 12, 10), hell ? def.haarHell : def.haar, { p: [x, y, z], s: [w, h, t], r: [0, 0, dreh] }));
  } else {
    // Benni: sandblonder Pilzkopf mit langem Pony
    H.add(new THREE.SphereGeometry(0.268, 22, 14, 0, Math.PI * 2, 0, 1.75), def.haar, { r: [0.42, 0, 0] })
      .add(kugel(0.1, 12, 10), def.haar, { p: [0.232, -0.05, 0.03], s: [0.5, 1.25, 1.2] })
      .add(kugel(0.1, 12, 10), def.haar, { p: [-0.232, -0.05, 0.03], s: [0.5, 1.25, 1.2] })
      .add(kugel(0.14, 12, 10), def.haar, { p: [0, -0.1, 0.19], s: [1.4, 0.9, 0.55] });
    oben.add(kegel(0.05, 0.14, 8), def.haarHell, { p: [0.03, 0.28, 0.05], r: [-0.5, 0, -0.45] }); // kleiner Wirbel
    for (const x of [-0.15, -0.075, 0, 0.075, 0.15]) {
      const y = 0.085 - Math.abs(x) * 0.12;
      const z = -Math.sqrt(0.262 * 0.262 - x * x - y * y);
      H.add(kugel(0.075, 10, 8), x === 0 || Math.abs(x) > 0.1 ? def.haar : def.haarHell, { p: [x, y, z], s: [0.95, 0.95, 0.42], r: [0, Math.atan2(-x, -z), 0] });
    }
  }
  kopf.add(H.mesh({ outline: 0.02 }));
  let haarOben = null;
  if (oben.parts.length) {
    haarOben = oben.mesh({ outline: 0.02 });
    kopf.add(haarOben);
  }

  // Gesicht ohne Kontur, sonst bekämen Augen und Mund dunkle Ränder
  const G = new Builder();
  const L = new Builder(); // geschlossene Lider zum Blinzeln
  const { augeX: ex, augeY: ey, augeR: er } = K;
  for (const s of [1, -1]) {
    const z = vorn(s * ex, ey);
    G.add(kugel(er, 14, 10), WEISS, { p: [s * ex, ey, z + er * 0.12], s: [1.12, 0.9, 0.45] })
      .add(kugel(er * 0.62, 12, 8), def.auge, { p: [s * ex, ey - er * 0.04, z - er * 0.2], s: [1, 1, 0.4] })
      .add(kugel(er * 0.34, 10, 8), DUNKEL, { p: [s * ex, ey - er * 0.04, z - er * 0.37], s: [1, 1, 0.4] })
      .add(kugel(er * 0.16, 8, 6), WEISS, { p: [s * ex + er * 0.2, ey + er * 0.2, z - er * 0.5] })
      // Lidstrich über dem Auge
      .add(new THREE.TorusGeometry(er * 1.02, def.lid, 6, 12, Math.PI * 0.84), def.lidFarbe || 0x4a3426, {
        p: [s * ex, ey - er * 0.2, z - er * 0.16],
        r: [0, 0, Math.PI * 0.08],
        s: [1.12, 1, 1],
      });
    L.add(kugel(er, 14, 10), def.haut, { p: [s * ex, ey, z + er * 0.02], s: [1.2, 0.98, 0.55] }).add(
      new THREE.TorusGeometry(er * 1.02, 0.006, 6, 12, Math.PI * 0.84),
      def.lidFarbe || 0x4a3426,
      { p: [s * ex, ey + er * 0.55, z - er * 0.5], r: [0, 0, Math.PI * 1.08], s: [1.12, 0.75, 1] },
    );
    // Augenbraue
    const by = ey + er * 1.75;
    if (def.braue)
      G.limb(
        [s * (ex - er * 0.9), by + er * 0.12, vorn(ex - er * 0.9, by) - 0.008],
        [s * (ex + er * 1.0), by - er * 0.1, vorn(ex + er, by) - 0.008],
        def.kind ? 0.008 : 0.011,
        def.braue,
      );
    if (def.wange) {
      const wg = def.kind ? 0.05 : 0.036;
      G.add(kugel(wg, 10, 8), def.wange, { p: [s * a * 0.63, K.mundY + 0.03, vorn(a * 0.63, K.mundY + 0.03) + wg * 0.22], s: [0.9, 0.62, 0.3] });
    }
  }
  const ny = (ey + K.mundY) * 0.5 + 0.005;
  G.add(kugel(1, 10, 8), def.nase, { p: [0, ny, vorn(0, ny) - K.nase[2] * 0.35], s: K.nase });
  // Mund: ein Lächeln
  const my = K.mundY;
  const mr = K.mundR;
  const mz = vorn(mr * 0.7, my) - 0.004;
  G.add(new THREE.TorusGeometry(mr, def.lippen ? 0.013 : def.kind ? 0.012 : 0.009, 6, 14, Math.PI * 0.76), def.mund, { p: [0, my + mr * 0.72, mz], r: [0, 0, Math.PI * 1.12] });
  if (def.lippen) G.add(kugel(1, 10, 8), def.mund, { p: [0, my + 0.012, vorn(0, my) - 0.004], s: [mr * 0.8, 0.012, 0.01] });

  if (def.brille) {
    // schwarzes, eckiges Gestell
    const w = 0.055;
    const h = 0.038;
    const d = 0.012;
    const z = vorn(ex, ey) - er * 0.45 - 0.03;
    for (const s of [1, -1]) {
      G.add(new THREE.BoxGeometry(2 * w + d, d, d), DUNKEL, { p: [s * ex, ey + h, z] })
        .add(new THREE.BoxGeometry(2 * w + d, d * 0.8, d), DUNKEL, { p: [s * ex, ey - h, z] })
        .add(new THREE.BoxGeometry(d, 2 * h, d), DUNKEL, { p: [s * (ex - w), ey, z] })
        .add(new THREE.BoxGeometry(d, 2 * h, d), DUNKEL, { p: [s * (ex + w), ey, z] })
        .limb([s * (ex + w), ey + h * 0.7, z], [s * a * 1.0, ey + 0.012, 0.03], 0.007, DUNKEL);
    }
    G.add(new THREE.BoxGeometry(2 * (ex - w), d, d), DUNKEL, { p: [0, ey + h * 0.55, z] });
    const glas = new THREE.Mesh(
      new THREE.PlaneGeometry(2 * w, 2 * h),
      new THREE.MeshBasicMaterial({ color: 0xe6f6ff, transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide }),
    );
    for (const s of [1, -1]) {
      const g = glas.clone();
      g.position.set(s * ex, ey, z);
      kopf.add(g);
    }
  }
  kopf.add(G.mesh({ outline: 0, shadow: false }));
  const lider = L.mesh({ outline: 0, shadow: false });
  lider.visible = false;
  kopf.add(lider);

  // Mütze für den Winter
  const M = def.muetze;
  const muetze = new THREE.Group();
  if (def.kind) {
    // Bommelmütze: sitzt schräg auf dem Hinterkopf, der Pony schaut vorne heraus
    muetze.rotation.x = 0.3;
    muetze.add(
      new Builder()
        .add(new THREE.SphereGeometry(0.29, 22, 12, 0, Math.PI * 2, 0, 1.35), M.farbe)
        .add(new THREE.TorusGeometry(0.283, 0.05, 8, 22), M.rand, { p: [0, 0.064, 0], r: [Math.PI / 2, 0, 0] })
        .add(kugel(0.1, 12, 10), M.bommel, { p: [0, 0.34, 0] })
        .mesh({ outline: 0.02 }),
    );
  } else {
    // Strickmütze mit Umschlag
    const kipp = 0.3;
    // etwas zu groß, wie eine dicke Wollmütze – so verschwinden die Haare darunter, nur der Pony schaut heraus
    const B = new Builder().add(kappe(K.r, 0, 1.3, kipp, 1.24), M.farbe).add(kappe(K.r, 1.0, 1.36, kipp, 1.31), M.rand);
    if (M.patch) {
      const w = 1.18 - kipp; // Winkel des Umschlags vorn, von oben gemessen
      B.add(new THREE.BoxGeometry(0.08, 0.065, 0.012), M.patch, { p: [0, b * 1.325 * Math.cos(w), -c * 1.325 * Math.sin(w)], r: [Math.PI / 2 - w, 0, 0] });
    }
    muetze.add(B.mesh({ outline: 0.02 }));
  }
  muetze.visible = false;
  kopf.add(muetze);

  // Helm für Mond und Meer: eine Glaskugel um den Kopf, unten ein Kragen
  const helm = new THREE.Group();
  const weit = Math.max(...K.r) * 1.72;
  const glas = new THREE.Mesh(new THREE.SphereGeometry(weit, 24, 16), blaseMat(0xd9f4ff));
  glas.renderOrder = 2;
  const kragen = new THREE.Mesh(new THREE.TorusGeometry(weit * 0.62, 0.035, 8, 22), new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap }));
  kragen.rotation.x = Math.PI / 2;
  kragen.position.y = -weit * 0.78;
  helm.add(glas, kragen);
  helm.position.y = 0.03;
  helm.visible = false;
  helm.userData.kragen = kragen;
  kopf.add(helm);

  return { kopf, lider, muetze, haarOben, helm };
}

// ---------- Die ganze Figur ----------

export function buildFigur(def) {
  const root = new THREE.Group();
  root.rotation.order = 'YXZ';
  const inner = new THREE.Group();
  inner.scale.setScalar(GROESSE);
  root.add(inner);

  // ---------- Auto ----------
  const wagen = new THREE.Group();
  inner.add(wagen);
  const karosse = new Builder()
      .add(kugel(1, 22, 14), def.auto, { p: [0, 0.33, 0], s: [0.37, 0.21, 0.62] })
      .add(kugel(1, 20, 12), def.auto, { p: [0, 0.42, -0.3], s: [0.33, 0.19, 0.34] })
      .add(kugel(1, 20, 12), def.auto, { p: [0, 0.45, 0.42], s: [0.3, 0.2, 0.2] })
      .add(kugel(1, 16, 10), DUNKEL, { p: [0, 0.535, 0.1], s: [0.2, 0.05, 0.24] }) // Sitz
      .add(kugel(0.075, 12, 8), LICHT, { p: [0.2, 0.42, -0.6], s: [1, 1, 0.5] })
      .add(kugel(0.075, 12, 8), LICHT, { p: [-0.2, 0.42, -0.6], s: [1, 1, 0.5] })
      .add(new THREE.TorusGeometry(0.1, 0.02, 6, 12, Math.PI), DUNKEL, { p: [0, 0.33, -0.615], r: [0, 0, Math.PI] })
      .add(zylinder(0.03, 0.03, 0.34, 8), DUNKEL, { p: [0, 0.63, -0.22], r: [0.35, 0, 0] }) // Lenksäule
      .add(new THREE.BoxGeometry(0.26, 0.12, 0.03), WEISS, { p: [0, 0.37, 0.61] }) // Nummernschild
      .add(zylinder(0.012, 0.012, 0.95, 6), WEISS, { p: [0.22, 0.95, 0.5] }) // Wimpelstange
      .mesh({ outline: 0.022 });
  wagen.add(karosse);

  // ---------- Schlitten: im Schnee steht er an der Stelle des Autos ----------
  const HOLZ = [0xd9a066, 0xc68a4e];
  const S = new Builder();
  for (const sx of [1, -1]) {
    // Kufe, vorn in zwei Stücken hochgebogen
    S.add(new THREE.BoxGeometry(0.06, 0.05, 1.2), def.auto, { p: [sx * 0.3, 0.03, 0.05] });
    S.add(new THREE.BoxGeometry(0.06, 0.05, 0.36), def.auto, { p: [sx * 0.3, 0.13, -0.69], r: [0.65, 0, 0] });
    S.add(new THREE.BoxGeometry(0.06, 0.05, 0.22), def.auto, { p: [sx * 0.3, 0.31, -0.87], r: [1.25, 0, 0] });
    for (const z of [-0.28, 0.45]) S.add(new THREE.BoxGeometry(0.05, 0.42, 0.05), def.autoDunkel, { p: [sx * 0.3, 0.25, z] }); // Stützen
    S.add(new THREE.BoxGeometry(0.05, 0.05, 1.06), HOLZ[1], { p: [sx * 0.3, 0.45, 0.08] }); // Holm
    S.add(new THREE.BoxGeometry(0.05, 0.36, 0.05), def.autoDunkel, { p: [sx * 0.3, 0.2, -0.53] });
  }
  for (let i = 0; i < 5; i++) S.add(new THREE.BoxGeometry(0.105, 0.035, 1.02), HOLZ[i % 2], { p: [-0.24 + i * 0.12, 0.49, 0.09] }); // Latten
  S.add(kugel(1, 16, 10), def.auto, { p: [0, 0.525, 0.12], s: [0.22, 0.04, 0.26] }) // Sitzkissen
    .add(zylinder(0.03, 0.03, 0.72, 8), def.autoDunkel, { p: [0, 0.39, -0.53], r: [0, 0, Math.PI / 2] }) // Fußstange
    .add(zylinder(0.03, 0.03, 0.34, 8), DUNKEL, { p: [0, 0.63, -0.22], r: [0.35, 0, 0] }) // Lenksäule
    .add(zylinder(0.012, 0.012, 0.95, 6), WEISS, { p: [0.22, 0.95, 0.5] }); // Wimpelstange
  const schlitten = S.mesh({ outline: 0.022 });
  schlitten.visible = false;
  wagen.add(schlitten);

  // ---------- Delfin: im Korallenriff reitet man auf ihm ----------
  const BLAU = 0x5fa3d9;
  const BAUCH = 0xeaf6ff;
  const delfin = new THREE.Group();
  delfin.add(
    new Builder()
      .add(kugel(1, 22, 14), BLAU, { p: [0, 0.3, -0.05], s: [0.3, 0.27, 0.8] })
      .add(kugel(1, 20, 12), BAUCH, { p: [0, 0.22, -0.1], s: [0.27, 0.21, 0.72] })
      .add(kugel(0.27, 18, 12), BLAU, { p: [0, 0.36, -0.66], s: [1, 0.92, 1.1] }) // Kopf
      .add(kugel(1, 14, 10), BLAU, { p: [0, 0.3, -0.98], s: [0.1, 0.06, 0.2] }) // Schnabel
      .add(kugel(1, 14, 10), BAUCH, { p: [0, 0.25, -0.96], s: [0.09, 0.05, 0.18] })
      .add(kugel(0.04, 8, 6), DUNKEL, { p: [0.21, 0.41, -0.8] })
      .add(kugel(0.04, 8, 6), DUNKEL, { p: [-0.21, 0.41, -0.8] })
      .add(kegel(0.15, 0.4, 4), BLAU, { p: [0, 0.7, -0.14], r: [0.4, Math.PI / 4, 0], s: [0.4, 1, 1] }) // Rückenflosse – daran hält man sich fest
      .add(kugel(1, 12, 8), BLAU, { p: [0.36, 0.16, -0.32], r: [0, -0.5, -0.5], s: [0.26, 0.04, 0.12] })
      .add(kugel(1, 12, 8), BLAU, { p: [-0.36, 0.16, -0.32], r: [0, 0.5, 0.5], s: [0.26, 0.04, 0.12] })
      .add(kugel(1, 16, 10), def.auto, { p: [0, 0.56, 0.12], s: [0.22, 0.045, 0.26] }) // Sattel in der Farbe des Fahrers
      .mesh({ outline: 0.022 }),
  );
  // Der Schwanz schlägt beim Schwimmen auf und ab
  const schwanz = new Builder()
    .add(kugel(1, 14, 10), BLAU, { p: [0, 0, 0.24], s: [0.17, 0.15, 0.42] })
    .add(kugel(1, 12, 8), BLAU, { p: [0.2, 0, 0.66], r: [0, 0.5, 0], s: [0.24, 0.035, 0.14] })
    .add(kugel(1, 12, 8), BLAU, { p: [-0.2, 0, 0.66], r: [0, -0.5, 0], s: [0.24, 0.035, 0.14] })
    .mesh({ outline: 0.022 });
  schwanz.position.set(0, 0.3, 0.5);
  delfin.add(schwanz);
  delfin.visible = false;
  wagen.add(delfin);

  const raeder = [];
  function rad(x, z, vorne) {
    const g = new THREE.Group();
    g.position.set(x, RAD_R, z);
    g.rotation.order = 'YXZ';
    g.add(
      new Builder()
        .add(zylinder(RAD_R, RAD_R, 0.14, 18), DUNKEL, { r: [0, 0, Math.PI / 2] })
        .add(zylinder(0.1, 0.1, 0.155, 12), WEISS, { r: [0, 0, Math.PI / 2] })
        .add(new THREE.BoxGeometry(0.162, 0.17, 0.045), def.autoDunkel)
        .mesh({ outline: 0.02 }),
    );
    wagen.add(g);
    raeder.push({ g, vorne });
  }
  rad(0.38, -0.38, true);
  rad(-0.38, -0.38, true);
  rad(0.38, 0.4, false);
  rad(-0.38, 0.4, false);

  // Lenkrad: äußere Gruppe kippt es auf die Säule, die innere dreht beim Lenken.
  const lenkKipp = new THREE.Group();
  lenkKipp.position.set(0, 0.8, -0.16);
  lenkKipp.rotation.x = -1.22;
  lenkKipp.updateMatrix();
  const lenkrad = new Builder()
    .add(new THREE.TorusGeometry(0.12, 0.028, 8, 18), DUNKEL)
    .add(new THREE.BoxGeometry(0.22, 0.035, 0.03), DUNKEL)
    .add(kugel(0.045, 10, 8), LICHT)
    .mesh({ outline: 0.016 });
  lenkKipp.add(lenkrad);
  // der Schlitten hat statt des Lenkrads eine Lenkstange mit zwei Griffen
  const lenkstange = new Builder()
    .add(new THREE.BoxGeometry(0.3, 0.04, 0.04), DUNKEL)
    .add(kugel(0.05, 10, 8), def.auto, { p: [0.16, 0, 0] })
    .add(kugel(0.05, 10, 8), def.auto, { p: [-0.16, 0, 0] })
    .mesh({ outline: 0.016 });
  lenkstange.visible = false;
  lenkKipp.add(lenkstange);
  wagen.add(lenkKipp);

  const wimpelGeo = new THREE.BufferGeometry();
  wimpelGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, 0, 0, -0.24, 0, 0, -0.12, 0.34]), 3));
  wimpelGeo.computeVertexNormals();
  const wimpel = new THREE.Mesh(wimpelGeo, new THREE.MeshBasicMaterial({ color: def.wimpel, side: THREE.DoubleSide }));
  wimpel.position.set(0.22, 1.42, 0.5);
  wagen.add(wimpel);

  // ---------- Fahrer ----------
  // „person“ sitzt mit dem Ursprung in der Hüfte; „rumpf“ trägt Oberkörper, Kopf und Arme.
  const R = def.rumpf;
  const [a1, a2, armR] = def.arm;
  const [b1, b2, beinR] = def.bein;
  const FUSS = def.kind ? [0.072, 0.062, 0.115] : [0.066, 0.055, 0.135]; // halbe Breite, Höhe, Länge
  const HUEFTE = (b1 + b2) * 0.985 + FUSS[1]; // Höhe der Hüfte im Stehen
  const HALS = def.kind ? 0.02 : 0.05;
  const KOPF_Y = R.h + HALS + def.kopf.r[1] * 0.92;
  const STAND = [0.3, HUEFTE, -1.02]; // hier steht die Figur neben ihrem Auto, solange man auswählt

  const person = new THREE.Group();
  person.rotation.order = 'YXZ';
  inner.add(person);
  const rumpf = new THREE.Group();
  person.add(rumpf);

  // Becken und Hosenbund
  const becken = new Builder().add(kugel(1, 16, 12), def.hose, { p: [0, 0.01, 0], s: [R.breit * 0.96, 0.125, R.tief * 1.06] });
  if (def.kordel) for (const s of [1, -1]) becken.limb([s * 0.012, 0.03, -R.tief * 1.0], [s * 0.03, -0.07, -R.tief * 1.02], 0.008, WEISS);
  person.add(becken.mesh({ outline: 0.018 }));

  // Oberkörper: eine flach gedrückte Kapsel von der Hüfte bis über die Schultern
  const rho = 0.13;
  const T = new Builder().add(new THREE.CapsuleGeometry(rho, R.h - 0.2, 6, 18), def.oberteil, { p: [0, R.h / 2 + 0.01, 0], s: [R.breit / rho, 1, R.tief / rho] });
  if (R.brust) T.add(kugel(1, 16, 10), def.oberteil, { p: [0, R.h - 0.2, -R.tief * 0.55], s: [R.breit * 0.78, 0.085, R.tief * 0.62] });
  T.add(zylinder(0.062, 0.07, HALS + 0.1, 12), def.haut, { p: [0, R.h + HALS / 2 + 0.02, 0] }); // Hals
  const vz = -R.tief * 0.76; // so weit vorne liegt die Brust unter dem Kragen
  if (def.ausschnitt === 'rund') {
    T.add(new THREE.TorusGeometry(0.1, 0.03, 6, 14), def.kragen, { p: [0, R.h + 0.05, -0.01], r: [Math.PI / 2, 0, 0] });
  } else {
    // Hemdkragen: zwei Ecken und dazwischen ein Stück Haut; beim Polo die Knopfleiste
    const gross = def.ausschnitt === 'bluse' ? 1.3 : 1;
    T.add(new THREE.TorusGeometry(0.078, 0.02, 6, 14), def.kragen, { p: [0, R.h + 0.035, 0.005], r: [Math.PI / 2 - 0.25, 0, 0] });
    T.add(kegel(0.04 * gross, 0.085 * gross, 3), def.haut, { p: [0, R.h - 0.015 * gross, vz + 0.004], r: [0, 0, Math.PI], s: [1, 1, 0.25] });
    for (const s of [1, -1])
      T.add(kegel(0.045, 0.1 * gross, 4), def.kragen, { p: [s * 0.058, R.h - 0.005, vz - 0.006], r: [0.15, 0, Math.PI + s * 0.5], s: [1, 1, 0.3] });
    if (def.ausschnitt === 'polo') {
      T.add(new THREE.BoxGeometry(0.036, 0.1, 0.012), def.kragen, { p: [0, R.h - 0.115, -R.tief * 0.93] });
    }
  }
  rumpf.add(T.mesh({ outline: 0.02 }));
  if (def.ausschnitt === 'polo') {
    // Knöpfe ohne Kontur – sonst würden sie zu dicken Punkten
    const knoepfe = new Builder();
    for (const y of [0.09, 0.135]) knoepfe.add(kugel(0.008, 6, 5), 0x8a8478, { p: [0, R.h - y, -R.tief * 0.93 - 0.008] });
    rumpf.add(knoepfe.mesh({ outline: 0, shadow: false }));
  }

  // Schal für den Winter – bei Daniela kariert
  let schal = null;
  if (def.schal) {
    const S = new Builder();
    const n = 12;
    for (let i = 0; i < n; i++)
      S.add(new THREE.TorusGeometry(0.088, 0.042, 8, 4, (Math.PI * 2) / n + 0.02), def.schal[i % def.schal.length], { p: [0, R.h + 0.045, 0], r: [Math.PI / 2, 0, (i * Math.PI * 2) / n], s: [1.05, 1.15, 1] });
    S.add(new THREE.BoxGeometry(0.09, 0.13, 0.035), def.schal[0], { p: [0.075, R.h - 0.045, -R.tief * 0.84], r: [0.1, 0, 0.2] });
    schal = S.mesh({ outline: 0.018 });
    schal.visible = false;
    rumpf.add(schal);
  }

  const { kopf, lider, muetze, haarOben, helm } = kopfBau(def);
  kopf.position.set(0, KOPF_Y, -0.01);
  rumpf.add(kopf);

  // Arme: Oberarm, Unterarm, Hand – jedes Stück eine eigene Gruppe, die strecke() ausrichtet
  function arm(seite) {
    const lang = def.aermel === 'lang';
    const O = new Builder();
    if (lang) O.limb([0, 0, 0], [0, -a1, 0], armR * 1.12, def.oberteil);
    else O.limb([0, 0, 0], [0, -a1, 0], armR, def.haut).limb([0, 0.01, 0], [0, -a1 * 0.5, 0], armR * 1.22, def.oberteil);
    const U = new Builder().limb([0, 0, 0], [0, -a2, 0], armR * (lang ? 1.05 : 0.92), lang ? def.oberteil : def.haut);
    if (def.uhr && seite < 0)
      U.add(zylinder(armR * 1.08, armR * 1.08, 0.035, 10), DUNKEL, { p: [0, -a2 * 0.82, 0] }).add(new THREE.BoxGeometry(0.05, 0.05, 0.02), DUNKEL, { p: [0, -a2 * 0.82, -armR * 1.05] });
    const g = {
      seite, l1: a1, l2: a2,
      oben: new THREE.Group().add(O.mesh({ outline: 0.018 })),
      unten: new THREE.Group().add(U.mesh({ outline: 0.018 })),
      ende: new THREE.Group().add(new Builder().add(kugel(armR * 1.25, 10, 8), def.haut).mesh({ outline: 0.018 })),
      wurzel: new THREE.Vector3(seite * R.breit * 0.97, R.h - 0.055, 0),
    };
    rumpf.add(g.oben, g.unten, g.ende);
    return g;
  }
  const arme = [arm(1), arm(-1)];

  function bein(seite) {
    const g = {
      seite, l1: b1, l2: b2,
      oben: new THREE.Group().add(new Builder().limb([0, 0, 0], [0, -b1, 0], beinR, def.hose).mesh({ outline: 0.018 })),
      unten: new THREE.Group().add(new Builder().limb([0, 0, 0], [0, -b2, 0], beinR * 0.86, def.hose).mesh({ outline: 0.018 })),
      ende: new THREE.Group().add(
        new Builder()
          .add(kugel(1, 12, 8), def.schuh, { p: [0, 0, -FUSS[2] * 0.36], s: FUSS })
          .add(kugel(1, 12, 6), def.sohle, { p: [0, -FUSS[1] * 0.72, -FUSS[2] * 0.36], s: [FUSS[0] * 1.05, FUSS[1] * 0.32, FUSS[2] * 1.05] })
          .mesh({ outline: 0.018 }),
      ),
      wurzel: new THREE.Vector3(seite * def.huefte, 0, 0),
    };
    person.add(g.oben, g.unten, g.ende);
    return g;
  }
  const beine = [bein(1), bein(-1)];

  // ---------- Bewegung ----------
  const _m = new THREE.Matrix4();
  const _z = new THREE.Vector3();
  const _z2 = new THREE.Vector3();
  const _pol = new THREE.Vector3();
  const _z3 = new THREE.Vector3();
  let spin = 0;
  let armHoch = 0;
  let neigung = 0;
  let tritt = 0;
  let beinPhase = 0;
  let blinkT = 1 + Math.random() * 3;
  let winkT = 0; // Sekunden, die noch gewunken wird
  let wink = 0;
  let jubel = 0;
  let drehung = 0;
  const WINK_DAUER = 1.9;

  function blinzeln(dt) {
    blinkT -= dt;
    if (blinkT < 0) blinkT = 2.2 + Math.random() * 3.5;
    lider.visible = blinkT < 0.13;
  }

  /** Fahren: Die Figur sitzt auf dem Auto, die Hände am Lenkrad. */
  function update(dt, s) {
    const tempo = clamp(s.speed / 25, 0, 1.3);

    spin -= (s.speed * dt) / (RAD_R * GROESSE);
    for (const r of raeder) {
      r.g.rotation.x = spin;
      if (r.vorne) r.g.rotation.y = -s.steer * 0.45;
    }
    lenkrad.rotation.z = lenkstange.rotation.z = s.steer * 0.9;
    wagen.rotation.x = 0;
    schwanz.rotation.x = Math.sin(s.t * 11) * (0.12 + 0.2 * Math.min(1, tempo));
    schwanz.rotation.y = s.steer * 0.3;

    armHoch = damp(armHoch, s.grounded && !s.jubel ? 0 : 1, 12, dt);
    neigung = damp(neigung, s.steer, 8, dt);
    const wackel = s.bumpT > 0 ? Math.sin(s.t * 28) * s.bumpT : 0;

    // Geduckt liegt die Figur flach über dem Lenkrad, beim Bremsen lehnt sie sich zurück
    const duck = (s.duck || 0) * (1 - armHoch);
    const brems = s.brems || 0;
    person.position.set(def.sitz[0], def.sitz[1] - duck * 0.05, def.sitz[2]);
    person.rotation.set(-tempo * 0.08 - def.vorlehnen + armHoch * 0.14 - duck * 0.55 + brems * 0.28, 0, -neigung * 0.28 + wackel * 0.25);
    rumpf.rotation.set(0, 0, 0);
    rumpf.scale.y = 1;
    kopf.rotation.y = -neigung * 0.35;
    kopf.rotation.z = -neigung * 0.12 + wackel * 0.3;
    kopf.rotation.x = def.vorlehnen * 0.8 - armHoch * 0.15 + duck * 0.4 - brems * 0.2;
    kopf.position.y = KOPF_Y + (s.grounded ? Math.sin(s.t * 31) * 0.006 * tempo : 0);

    // Hände am Lenkrad – in der Luft und im Ziel: Arme hoch!
    person.updateMatrix();
    rumpf.updateMatrix();
    _m.multiplyMatrices(person.matrix, rumpf.matrix).invert();
    const dreh = lenkrad.rotation.z;
    for (const A of arme) {
      _z.set(A.seite * 0.115 * Math.cos(dreh), A.seite * 0.115 * Math.sin(dreh), 0.035).applyMatrix4(lenkKipp.matrix).applyMatrix4(_m);
      _z2.set(A.seite * (R.breit + 0.1) + (s.jubel ? Math.sin(s.t * 9) * 0.09 : 0), R.h + (a1 + a2) * 0.78, -0.06);
      _z.lerp(_z2, armHoch);
      strecke(A, A.wurzel, _z, _pol.set(A.seite * 0.8, -1, 0.35));
    }

    // Füße vorn auf dem Auto; beim Anschubsen am Start paddeln sie am Boden
    tritt = damp(tritt, s.push && s.grounded ? 1 : 0, 10, dt);
    beinPhase += dt * 15;
    _m.copy(person.matrix).invert();
    for (const B of beine) {
      const ph = beinPhase + (B.seite > 0 ? 0 : Math.PI);
      _z.set(B.seite * def.fuss[0], def.fuss[1] + armHoch * 0.06, def.fuss[2]);
      _z2.set(B.seite * 0.46, 0.09 + Math.max(0, Math.sin(ph)) * 0.14, 0.02 + Math.cos(ph) * 0.26);
      _z3.set(B.seite * 0.46, 0.08, -0.16); // beim Bremsen stemmen sich beide Füße neben dem Auto auf den Boden
      _z.lerp(_z2, tritt).lerp(_z3, brems * (s.grounded ? 1 : 0)).applyMatrix4(_m);
      strecke(B, B.wurzel, _z, _pol.set(B.seite * 0.7, 1, -0.2));
      B.ende.rotation.set(lerp(def.fussKipp, 0.15, Math.max(tritt, brems)), -B.seite * 0.25, 0);
    }

    wimpel.rotation.y = Math.sin(s.t * 13) * 0.35 * (0.15 + tempo);
    blinzeln(dt);

    // Stauchen bei der Landung
    const q = s.squash;
    inner.scale.set(GROESSE * (1 + 0.15 * q), GROESSE * (1 - 0.25 * q), GROESSE * (1 + 0.15 * q));

    // Nach einem Rempler kurz blinken
    root.visible = !(s.invuln > 0 && Math.floor(s.t * 14) % 2 === 0);
  }

  /**
   * Stehen: neben dem eigenen Auto, vor dem Start. Die Figur wiegt sich, schaut sich um und blinzelt.
   * s.nick = Neigung des Hangs (nur das Auto kippt mit), s.dy = wie viel tiefer der Boden unter den Füßen liegt,
   * s.jubel = die anderen feuern an und drehen sich dabei in Richtung s.zu.
   */
  function steh(dt, s) {
    root.visible = true;
    inner.scale.setScalar(GROESSE);
    wagen.rotation.x = s.nick;
    lenkrad.rotation.z = lenkstange.rotation.z = 0;
    schwanz.rotation.set(Math.sin(s.t * 2.2 + def.phase) * 0.1, 0, 0);
    for (const r of raeder) if (r.vorne) r.g.rotation.y = 0;
    wimpel.rotation.y = Math.sin(s.t * 5 + def.phase) * 0.12;

    winkT = Math.max(0, winkT - dt);
    wink = damp(wink, winkT > 0.25 ? 1 : 0, 9, dt);
    jubel = damp(jubel, s.jubel ? 1 : 0, 6, dt);
    const lebhaft = def.kind ? 1 : 0;
    const ph = def.phase;
    const wiegen = Math.sin(s.t * (lebhaft ? 1.6 : 0.85) + ph);
    const sx = wiegen * (0.02 + jubel * 0.02);
    // Kinder wippen in den Knien; beim Winken und Jubeln hüpft die Figur
    const hopsT = WINK_DAUER - winkT;
    const hops = (winkT > 0 && hopsT < 0.36 ? Math.sin((hopsT / 0.36) * Math.PI) * 0.13 : 0) + jubel * Math.abs(Math.sin(s.t * 7 + ph)) * 0.09;
    const sy = -lebhaft * Math.abs(Math.sin(s.t * 3.1 + ph)) * 0.022 - (1 - Math.cos(s.t * 1.7 + ph)) * 0.004;

    person.position.set(STAND[0] + sx, STAND[1] + s.dy / GROESSE + sy + hops, STAND[2]);
    // beim Jubeln zum fahrenden Auto drehen – auf dem kürzeren Weg herum
    const umsehen = s.still ? 0 : Math.sin(s.t * 0.4 + ph) * 0.08 * (1 - wink);
    if (s.jubel) drehung += Math.atan2(Math.sin(s.zu - drehung), Math.cos(s.zu - drehung)) * (1 - Math.exp(-5 * dt));
    else drehung = damp(drehung, 0, 5, dt);
    person.rotation.set(0, drehung + umsehen * (1 - jubel), 0);
    rumpf.rotation.set(Math.sin(s.t * 1.7 + ph) * 0.012, 0, -wiegen * 0.045 - wink * 0.05);
    rumpf.scale.y = 1 + Math.sin(s.t * 1.7 + ph) * 0.012; // atmen
    // umschauen – wer winkt oder jubelt, schaut nach vorn
    const ruhig = s.still ? 0 : 1 - Math.max(wink, jubel);
    kopf.rotation.y = (Math.sin(s.t * 0.55 + ph * 2) * 0.3 + Math.sin(s.t * 0.23 + ph) * 0.2) * ruhig;
    kopf.rotation.x = Math.sin(s.t * 0.37 + ph) * 0.06 * ruhig - Math.max(wink, jubel) * 0.08;
    kopf.rotation.z = wiegen * 0.05 + wink * 0.1;
    kopf.position.y = KOPF_Y;

    for (const A of arme) {
      const sch = A.wurzel;
      // locker hängen lassen
      _z.set(sch.x + A.seite * 0.05, sch.y - (a1 + a2) * 0.97, -0.02 + Math.sin(s.t * 1.3 + ph + A.seite) * 0.03);
      _pol.set(A.seite * 0.3, 0, 1);
      // die rechte Hand winkt; beim Jubeln gehen beide Arme hoch
      const w = Math.max(jubel, A.seite > 0 ? wink : 0);
      if (w > 0.001) {
        if (jubel > wink || A.seite < 0) _z2.set(sch.x + A.seite * 0.14 + Math.sin(s.t * 10 + ph) * 0.07, sch.y + (a1 + a2) * 0.82, -0.05);
        else _z2.set(sch.x + A.seite * (a1 * 0.62) + Math.sin(s.t * 12) * a2 * 0.36, sch.y + (a1 + a2) * 0.55, -0.09);
        _z.lerp(_z2, w);
        _pol.lerp(_t.set(A.seite, -0.6, 0.2), w);
      }
      strecke(A, sch, _z, _pol);
    }

    // Die Füße bleiben stehen, während die Hüfte pendelt
    for (const B of beine) {
      _z.set(B.seite * def.huefte * 1.3 - sx, -(HUEFTE - FUSS[1]) - sy, 0.01);
      strecke(B, B.wurzel, _z, _pol.set(B.seite * 0.25, 0, -1));
      B.ende.rotation.set(hops > 0.01 ? -0.35 : 0, -B.seite * 0.22, 0);
    }
    blinzeln(dt);
  }

  return {
    def,
    root,
    update,
    steh,
    /** Kurz winken (und dabei hüpfen). */
    winke() {
      winkT = WINK_DAUER;
    },
    /** Mütze und Schal an oder aus. */
    muetze(an) {
      muetze.visible = an;
      if (schal) schal.visible = an;
      if (haarOben) haarOben.visible = !an;
    },
    /** Womit gefahren wird: 'schlitten', 'delfin' oder (sonst) das Rutschauto. */
    fahrzeug(art) {
      const rodeln = art === 'schlitten';
      const auto = !rodeln && art !== 'delfin';
      schlitten.visible = lenkstange.visible = rodeln;
      delfin.visible = art === 'delfin';
      karosse.visible = lenkrad.visible = auto;
      wimpel.visible = art !== 'delfin';
      for (const r of raeder) r.g.visible = auto;
    },
    /** Glashelm an (mit der Farbe des Kragens) oder aus. */
    helm(farbe) {
      helm.visible = !!farbe;
      if (farbe) helm.userData.kragen.material.color.set(farbe);
    },
    /** Wo die Figur im Stehen steht (neben dem Auto) und wie groß sie ist – in Metern der Welt. */
    stand: { x: STAND[0] * GROESSE, z: STAND[2] * GROESSE, hoch: (HUEFTE + KOPF_Y + def.kopf.r[1] * 1.12) * GROESSE },
  };
}
