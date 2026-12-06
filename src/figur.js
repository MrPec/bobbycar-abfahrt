// Benni auf seinem Rutschauto – aus einfachen Formen gebaut, im Comic-Stil.
// Vorne ist -Z. Der Ursprung liegt am Boden unter der Mitte des Autos.

import * as THREE from 'three';
import { Builder, kugel, zylinder, kegel } from './toon.js';
import { clamp, damp } from './util.js';

/** Alle Farben an einer Stelle, damit sich die Figur leicht anpassen lässt. */
export const FARBEN = {
  haut: 0xffd6b8,
  haar: 0xf4d77c, // sandblond
  haarHell: 0xffe9a3,
  pulli: 0xd9272e, // sein roter Pulli
  hose: 0x3b4f8f,
  schuh: 0xfafaf5,
  auto: 0x2f8fff,
  autoDunkel: 0x1f6ed6,
  dunkel: 0x2b2b33,
  weiss: 0xf7f7f2,
  licht: 0xffe27a,
  wange: 0xff9a9a,
  mund: 0xa5382c,
  wimpel: 0xffa726,
  muetze: 0x2f8fff,
};

const GROESSE = 1.28;
const RAD_R = 0.18;

export function buildFigur() {
  const F = FARBEN;
  const root = new THREE.Group();
  root.rotation.order = 'YXZ';
  const inner = new THREE.Group();
  inner.scale.setScalar(GROESSE);
  root.add(inner);

  // ---------- Auto ----------
  const auto = new Builder()
    .add(kugel(1, 22, 14), F.auto, { p: [0, 0.33, 0], s: [0.37, 0.21, 0.62] })
    .add(kugel(1, 20, 12), F.auto, { p: [0, 0.42, -0.3], s: [0.33, 0.19, 0.34] })
    .add(kugel(1, 20, 12), F.auto, { p: [0, 0.45, 0.42], s: [0.3, 0.2, 0.2] })
    .add(kugel(1, 16, 10), F.dunkel, { p: [0, 0.535, 0.1], s: [0.2, 0.05, 0.24] }) // Sitz
    .add(kugel(0.075, 12, 8), F.licht, { p: [0.2, 0.42, -0.6], s: [1, 1, 0.5] })
    .add(kugel(0.075, 12, 8), F.licht, { p: [-0.2, 0.42, -0.6], s: [1, 1, 0.5] })
    .add(new THREE.TorusGeometry(0.1, 0.02, 6, 12, Math.PI), F.dunkel, { p: [0, 0.33, -0.615], r: [0, 0, Math.PI] })
    .add(zylinder(0.03, 0.03, 0.34, 8), F.dunkel, { p: [0, 0.63, -0.22], r: [0.35, 0, 0] }) // Lenksäule
    .add(new THREE.BoxGeometry(0.26, 0.12, 0.03), F.weiss, { p: [0, 0.37, 0.61] }) // Nummernschild
    .add(zylinder(0.012, 0.012, 0.95, 6), F.weiss, { p: [0.22, 0.95, 0.5] }) // Wimpelstange
    .mesh({ outline: 0.022 });
  inner.add(auto);

  const raeder = [];
  function rad(x, z, vorne) {
    const g = new THREE.Group();
    g.position.set(x, RAD_R, z);
    g.rotation.order = 'YXZ';
    g.add(
      new Builder()
        .add(zylinder(RAD_R, RAD_R, 0.14, 18), F.dunkel, { r: [0, 0, Math.PI / 2] })
        .add(zylinder(0.1, 0.1, 0.155, 12), F.weiss, { r: [0, 0, Math.PI / 2] })
        .add(new THREE.BoxGeometry(0.162, 0.17, 0.045), F.autoDunkel)
        .mesh({ outline: 0.02 }),
    );
    inner.add(g);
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
  const lenkrad = new Builder()
    .add(new THREE.TorusGeometry(0.12, 0.028, 8, 18), F.dunkel)
    .add(new THREE.BoxGeometry(0.22, 0.035, 0.03), F.dunkel)
    .add(kugel(0.045, 10, 8), F.licht)
    .mesh({ outline: 0.016 });
  lenkKipp.add(lenkrad);
  inner.add(lenkKipp);

  // Wimpel
  const wimpelGeo = new THREE.BufferGeometry();
  wimpelGeo.setAttribute(
    'position',
    new THREE.BufferAttribute(new Float32Array([0, 0, 0, 0, -0.24, 0, 0, -0.12, 0.34]), 3),
  );
  wimpelGeo.computeVertexNormals();
  const wimpel = new THREE.Mesh(wimpelGeo, new THREE.MeshBasicMaterial({ color: F.wimpel, side: THREE.DoubleSide }));
  wimpel.position.set(0.22, 1.42, 0.5);
  inner.add(wimpel);

  // ---------- Benni ----------
  // „kind“ dreht sich um den Sitz; „kindInnen“ erlaubt absolute Koordinaten.
  const SITZ = [0, 0.52, 0.12];
  const kind = new THREE.Group();
  kind.position.set(...SITZ);
  const kindInnen = new THREE.Group();
  kindInnen.position.set(-SITZ[0], -SITZ[1], -SITZ[2]);
  kind.add(kindInnen);
  inner.add(kind);

  const rumpf = new Builder()
    .add(new THREE.CapsuleGeometry(0.17, 0.2, 6, 14), F.pulli, { p: [0, 0.8, 0.11], r: [-0.12, 0, 0] })
    .add(kugel(0.18, 14, 10), F.hose, { p: [0, 0.6, 0.12], s: [1.05, 0.7, 1] })
    .add(new THREE.TorusGeometry(0.1, 0.03, 6, 14), F.pulli, { p: [0, 1.01, 0.08], r: [Math.PI / 2, 0, 0] }) // Kragen
    .mesh({ outline: 0.02 });
  kindInnen.add(rumpf);

  // Kopf
  const KOPF_Y = 1.22;
  const kopf = new THREE.Group();
  kopf.position.set(0, KOPF_Y, 0.06);
  kindInnen.add(kopf);

  const haarkappe = new THREE.SphereGeometry(0.268, 22, 14, 0, Math.PI * 2, 0, 1.75);
  const kopfBau = new Builder()
    .add(kugel(0.25, 22, 16), F.haut)
    .add(haarkappe, F.haar, { r: [0.42, 0, 0] })
    // Seiten: die Haare fallen über die Ohren
    .add(kugel(0.1, 12, 10), F.haar, { p: [0.232, -0.05, 0.03], s: [0.5, 1.25, 1.2] })
    .add(kugel(0.1, 12, 10), F.haar, { p: [-0.232, -0.05, 0.03], s: [0.5, 1.25, 1.2] })
    // Nacken
    .add(kugel(0.14, 12, 10), F.haar, { p: [0, -0.1, 0.19], s: [1.4, 0.9, 0.55] })
    // kleiner Wirbel obendrauf
    .add(kegel(0.05, 0.14, 8), F.haarHell, { p: [0.03, 0.28, 0.05], r: [-0.5, 0, -0.45] });
  // Langer Pony bis an die Augenbrauen
  for (const x of [-0.15, -0.075, 0, 0.075, 0.15]) {
    const y = 0.085 - Math.abs(x) * 0.12;
    const z = -Math.sqrt(0.262 * 0.262 - x * x - y * y);
    kopfBau.add(kugel(0.075, 10, 8), x === 0 || Math.abs(x) > 0.1 ? F.haar : F.haarHell, {
      p: [x, y, z],
      s: [0.95, 0.95, 0.42],
      r: [0, Math.atan2(-x, -z), 0],
    });
  }
  kopf.add(kopfBau.mesh({ outline: 0.02 }));

  // Gesicht ohne Kontur, sonst bekämen Augen und Wangen dunkle Ränder
  const gesicht = new Builder()
    .add(kugel(0.045, 12, 10), F.dunkel, { p: [0.095, -0.035, -0.223], s: [1, 1.25, 0.6] })
    .add(kugel(0.045, 12, 10), F.dunkel, { p: [-0.095, -0.035, -0.223], s: [1, 1.25, 0.6] })
    .add(kugel(0.015, 8, 6), F.weiss, { p: [0.084, -0.012, -0.25] })
    .add(kugel(0.015, 8, 6), F.weiss, { p: [-0.106, -0.012, -0.25] })
    .add(kugel(0.05, 10, 8), F.wange, { p: [0.158, -0.105, -0.185], s: [1, 0.7, 0.3] })
    .add(kugel(0.05, 10, 8), F.wange, { p: [-0.158, -0.105, -0.185], s: [1, 0.7, 0.3] })
    .add(kugel(0.028, 8, 6), 0xf3b594, { p: [0, -0.085, -0.25] })
    .add(new THREE.TorusGeometry(0.065, 0.015, 6, 14, Math.PI), F.mund, { p: [0, -0.125, -0.218], r: [0, 0, Math.PI] })
    .mesh({ outline: 0, shadow: false });
  kopf.add(gesicht);

  // Bommelmütze für den Winter: sitzt schräg auf dem Hinterkopf, der Pony schaut vorne heraus
  const muetze = new THREE.Group();
  muetze.rotation.x = 0.3;
  muetze.add(
    new Builder()
      .add(new THREE.SphereGeometry(0.29, 22, 12, 0, Math.PI * 2, 0, 1.35), F.muetze)
      .add(new THREE.TorusGeometry(0.283, 0.05, 8, 22), F.weiss, { p: [0, 0.064, 0], r: [Math.PI / 2, 0, 0] })
      .add(kugel(0.1, 12, 10), F.weiss, { p: [0, 0.34, 0] })
      .mesh({ outline: 0.02 }),
  );
  muetze.visible = false;
  kopf.add(muetze);

  // Arme: Drehpunkt an der Schulter, Hände am Lenkrad
  function arm(seite) {
    const g = new THREE.Group();
    g.rotation.order = 'ZXY'; // erst nach oben schwenken, dann zur Seite spreizen
    g.position.set(seite * 0.2, 0.95, 0.08);
    const hand = [-seite * 0.085, -0.15, -0.29];
    g.add(
      new Builder()
        .limb([0, 0, 0], hand, 0.058, F.pulli)
        .add(kugel(0.066, 10, 8), F.haut, { p: hand })
        .mesh({ outline: 0.018 }),
    );
    kindInnen.add(g);
    return g;
  }
  const armR = arm(1);
  const armL = arm(-1);

  // Beine: Füße hoch – es geht ja bergab!
  function bein(seite) {
    const g = new THREE.Group();
    g.position.set(seite * 0.11, 0.58, 0.08);
    const knie = [seite * 0.19, 0.07, -0.28];
    const fuss = [seite * 0.27, -0.08, -0.6];
    g.add(
      new Builder()
        .limb([0, 0, 0], knie, 0.075, F.hose)
        .limb(knie, fuss, 0.06, F.hose)
        .add(kugel(0.09, 10, 8), F.schuh, { p: [fuss[0], fuss[1] + 0.01, fuss[2] - 0.04], s: [0.85, 0.8, 1.45] })
        .mesh({ outline: 0.018 }),
    );
    kindInnen.add(g);
    return g;
  }
  const beinR = bein(1);
  const beinL = bein(-1);

  // ---------- Bewegung ----------
  let spin = 0;
  let armHoch = 0;
  let neigung = 0;
  let tritt = 0;
  let beinPhase = 0;

  function update(dt, s) {
    const tempo = clamp(s.speed / 25, 0, 1.3);

    spin -= (s.speed * dt) / (RAD_R * GROESSE);
    for (const r of raeder) {
      r.g.rotation.x = spin;
      if (r.vorne) r.g.rotation.y = -s.steer * 0.45;
    }
    lenkrad.rotation.z = s.steer * 0.9;

    armHoch = damp(armHoch, s.grounded && !s.jubel ? 0 : 1, 12, dt);
    const wink = s.jubel ? Math.sin(s.t * 9) * 0.25 : 0; // im Ziel wird gejubelt
    neigung = damp(neigung, s.steer, 8, dt);
    const wackel = s.bumpT > 0 ? Math.sin(s.t * 28) * s.bumpT : 0;

    kind.rotation.z = -neigung * 0.28 + wackel * 0.25;
    kind.rotation.x = -tempo * 0.08 + armHoch * 0.14;
    kopf.rotation.y = -neigung * 0.35;
    kopf.rotation.z = -neigung * 0.12 + wackel * 0.3;
    kopf.rotation.x = -armHoch * 0.15;
    kopf.position.y = KOPF_Y + (s.grounded ? Math.sin(s.t * 31) * 0.006 * tempo : 0);

    // In der Luft: Arme hoch!
    armR.rotation.x = armL.rotation.x = armHoch * 1.9;
    armL.rotation.z = armHoch * 0.85 + wink;
    armR.rotation.z = -armHoch * 0.85 + wink;

    // Beim Anschubsen am Start strampeln die Beine
    tritt = damp(tritt, s.push && s.grounded ? 1 : 0, 10, dt);
    beinPhase += dt * 15;
    beinR.rotation.x = tritt * (-0.45 + Math.sin(beinPhase) * 0.35) + armHoch * 0.2;
    beinL.rotation.x = tritt * (-0.45 + Math.sin(beinPhase + Math.PI) * 0.35) + armHoch * 0.2;

    wimpel.rotation.y = Math.sin(s.t * 13) * 0.35 * (0.15 + tempo);

    // Stauchen bei der Landung
    const q = s.squash;
    inner.scale.set(GROESSE * (1 + 0.15 * q), GROESSE * (1 - 0.25 * q), GROESSE * (1 + 0.15 * q));

    // Nach einem Rempler kurz blinken
    root.visible = !(s.invuln > 0 && Math.floor(s.t * 14) % 2 === 0);
  }

  return { root, update, muetze: (an) => (muetze.visible = an) };
}
