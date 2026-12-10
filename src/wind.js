// Fahrtwind zum Sehen: dünne helle Fäden, die fest in der Luft stehen.
// Weil man durch sie hindurchfährt, ziehen sie am Bild vorbei – je schneller, desto mehr und desto länger.

import * as THREE from 'three';
import { frame, base, slopeAt } from './bahn.js';
import { clamp, damp } from './util.js';

export const WIND = {
  ab: 15, // ab diesem Tempo (m/s) sieht man die ersten Fäden …
  voll: 32, // … und bei diesem alle
  zahl: 40,
  weit: 62, // so weit voraus entstehen sie (Meter)
  breit: 9, // … und so weit links und rechts vom Auto
  frei: 1.4, // näher als so kommt keiner an Auto und Kamera heran
  hoch: 5,
  lang: 0.08, // Länge je m/s Tempo
  deckung: 0.42, // so deutlich sind sie höchstens zu sehen (0 … 1)
};

const _m = new THREE.Matrix4();
const _p = new THREE.Vector3();
const _q = new THREE.Quaternion();
const _s = new THREE.Vector3();
const _e = new THREE.Euler(0, 0, 0, 'YXZ');

export function baueWind(scene) {
  const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, fog: false });
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.026, 0.026, 1), mat, WIND.zahl);
  mesh.frustumCulled = false;
  mesh.renderOrder = 1;
  mesh.visible = false;
  _m.makeScale(0, 0, 0);
  for (let i = 0; i < WIND.zahl; i++) mesh.setMatrixAt(i, _m);
  scene.add(mesh);
  const faeden = Array.from({ length: WIND.zahl }, () => ({ an: false, d: 0, x: 0, y: 0, gier: 0, nick: 0 }));

  /** staerke 0 … 1: wie viele Fäden zu sehen sind; schub 0 … 1 macht sie länger und kräftiger. */
  function update(dt, pl, staerke, schub = 0) {
    const d = -pl.z;
    const soll = Math.round(WIND.zahl * clamp(staerke, 0, 1));
    const seit = pl.x - frame(d).c;
    const lang = 1 + pl.speed * WIND.lang + schub * 2;
    let an = 0;
    faeden.forEach((f, i) => {
      // vorbeigezogen – oder die Fahrt hat woanders neu begonnen
      if (f.an && (f.d < d - 10 || f.d > d + WIND.weit + 10)) f.an = false;
      if (!f.an && i < soll) {
        const neu = mesh.visible ? 0.55 + Math.random() * 0.45 : Math.random(); // die ersten verteilen sich über die ganze Strecke voraus
        f.d = d + WIND.weit * neu;
        const fr = frame(f.d);
        // nie mitten durch Auto und Kamera – so nah wäre ein Faden ein dicker Balken quer durchs Bild
        f.x = fr.c + seit + (Math.random() < 0.5 ? -1 : 1) * (WIND.frei + Math.random() * (WIND.breit - WIND.frei));
        f.y = base(f.d) + 0.4 + Math.random() * WIND.hoch;
        f.gier = -Math.atan(fr.s);
        f.nick = -Math.atan(slopeAt(f.d));
        f.an = true;
      }
      if (f.an) {
        an++;
        _q.setFromEuler(_e.set(f.nick, f.gier, 0));
        _m.compose(_p.set(f.x, f.y, -f.d), _q, _s.set(1, 1, lang));
      } else _m.makeScale(0, 0, 0);
      mesh.setMatrixAt(i, _m);
    });
    mat.opacity = damp(mat.opacity, soll ? WIND.deckung * (0.45 + 0.55 * Math.max(staerke, schub)) : 0, 5, dt);
    mesh.visible = an > 0 && mat.opacity > 0.01;
    mesh.instanceMatrix.needsUpdate = true;
  }

  return { update };
}
