// Die Mitfahrer: Beim Wettrennen fahren die anderen Figuren als Gegner mit.
// Sie rollen nach denselben Regeln bergab wie die eigene Figur, weichen aus, springen – und patzen auch mal.

import { HALF_W, LEN, base, height, frame, slopeAt, brueckeBei, imBlick } from './bahn.js';
import { RAMPE, LACHEN } from './hindernisse.js';
import { clamp, damp, smoothstep, mulberry32 } from './util.js';

/**
 * Fahrstile – vor jedem Rennen wird neu gelost, wer welchen bekommt.
 * kraft = Anteil am Höchsttempo, patzer = Anteil der Hindernisse, die übersehen werden, spaet = Sekunden Verzögerung am Start.
 */
const STILE = [
  { kraft: 0.87, patzer: 0.05, spaet: 0.05 }, // flott
  { kraft: 0.78, patzer: 0.1, spaet: 0.18 },
  { kraft: 0.71, patzer: 0.16, spaet: 0.32 }, // gemütlich
];

/**
 * Gummiband: Wer der eigenen Figur weit vorausfährt, lässt es ruhiger angehen, wer weit zurückliegt, gibt Gas.
 * So bleibt das Feld beisammen. (ab/voll = Abstand in Metern, bremst/zieht = Anteil am Tempo)
 */
const GUMMI = { ab: 25, voll: 140, bremst: 0.2, zieht: 0.1, hoechstens: 1 };

const SPUREN = [-3.1, -2.3, -1.15, 0, 1.15, 2.3, 3.1];
const RAND = HALF_W - 0.7; // weiter außen fahren sie nie – so bleiben sie auf dem Weg und auf jeder Brücke
const SICHT = 34; // so weit voraus sehen sie Hindernisse (Meter)
const PLATZ = [-2.7, 2.7, -1.4, 1.4]; // hier rollen sie im Ziel aus – die Mitte bleibt für die eigene Figur frei
const BREIT = 1.0; // näher kommen sich zwei Fahrer seitlich nicht
const LANG = 1.35;

export function baueGegner({ FAHR, absprung, partikel, sfx }) {
  const liste = [];
  const nah = [];
  let rng = Math.random;
  let uhr = 0;
  let angekommen = 0;

  /** Stellt die Mitfahrer an den Start. figuren = wer mitfährt, startX(figur) = ihr Platz in der Reihe. */
  function reset(figuren, startX, startZ, saat) {
    rng = mulberry32(saat);
    liste.length = 0;
    uhr = 0;
    angekommen = 0;
    const stile = [...STILE];
    for (let i = stile.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [stile[i], stile[j]] = [stile[j], stile[i]];
    }
    figuren.forEach((figur, i) => {
      const x = startX(figur);
      const stil = stile[i % stile.length];
      liste.push({
        figur, stil, name: figur.def.name, x, z: startZ, d: -startZ, lat: x, y: base(-startZ), heading: 0, rel: 0, speed: 0,
        ziel: SPUREN.reduce((a, b) => (Math.abs(b - x) < Math.abs(a - x) ? b : a)), liebste: clamp(x, -2.3, 2.3),
        hop: 0, vhop: 0, grounded: true, rampe: null, trick: 0, trickT: 0, trickDauer: 1, steer: 0,
        bumpT: 0, invuln: 0, squash: 0.7, turboT: 0, schubT: 0, pfuetzeT: 0, schlingerT: 0,
        wartet: stil.spaet * (0.5 + rng()), gesehen: new Set(), uebersehen: new Set(), zeit: null, platzLat: 0,
      });
    });
  }

  function rempeln(g, o, hind, hoerbar) {
    hind.kick(o, Math.sin(g.heading), -Math.cos(g.heading), g.speed);
    if (g.invuln > 0) return;
    g.speed *= 0.35;
    g.bumpT = 1;
    g.invuln = 1.2;
    if (!hoerbar) return;
    sfx.rempler(o.kind);
    partikel.burst(14, o.x, g.y + 0.6, o.z, 5, 5, { colors: [0xffffff, 0xffd42a, 0xff6b5e], size: 0.13, life: 0.6, g: 10 });
  }

  function fahre(g, dt, C) {
    const { hind, spieler } = C;
    let f = frame(g.d);
    let lat = (g.x - f.c) * f.n;
    const imZiel = g.zeit !== null;
    const hoerbar = Math.abs(g.d - spieler.d) < 45;

    // Am Start stoßen sich nicht alle im selben Augenblick ab
    if (g.wartet > 0) {
      g.wartet -= dt;
      if (g.wartet > 0) return;
      g.speed = FAHR.anschub * (1.15 + 0.25 * rng()); // sie kommen flott weg – einholen muss man sie auf der Strecke
      g.schubT = 1.1;
    }

    // Was liegt voraus? Manches Hindernis übersehen sie – dann kracht es.
    let ziel = g.platzLat;
    let sprung = false;
    if (!imZiel) {
      nah.length = 0;
      for (const o of hind.list) {
        if (!o.active || o.gut) continue;
        const dd = o.d - g.d;
        if (dd < -1 || dd > SICHT) continue;
        if (!g.gesehen.has(o)) {
          g.gesehen.add(o);
          if (rng() < g.stil.patzer) g.uebersehen.add(o);
        }
        if (g.uebersehen.has(o)) continue;
        nah.push(o);
        if (dd > 0 && dd < 2 + g.speed * 0.2 && Math.abs(lat - o.lat) < o.halfW + 0.7 && o.h < 1) sprung = true;
      }
      // Die freieste Spur gewinnt; hinter einem Langsameren schert man aus
      let bestWert = -1e9;
      for (const kand of SPUREN) {
        let frei = 3;
        for (const o of nah) frei = Math.min(frei, Math.abs(kand - o.lat) - o.halfW - 0.5);
        for (const r of C.alle) {
          if (r === g) continue;
          const dd = r.d - g.d;
          if (dd > -1.5 && dd < 6 + g.speed * 0.4 && r.speed < g.speed + 1.5) frei = Math.min(frei, Math.abs(kand - r.lat) - 1.3);
        }
        const wert = Math.min(frei, 1.2) * 3 - Math.abs(kand - lat) * 0.25 - Math.abs(kand - g.liebste) * 0.1 + (kand === g.ziel ? 0.35 : 0);
        if (wert > bestWert) {
          bestWert = wert;
          ziel = kand;
        }
      }
      g.ziel = ziel;
    }

    // Lenken wie die eigene Figur – nur dass der Weg selbst sie durch die Kurven führt
    const wunsch = clamp((ziel - lat) * 0.22, -0.5, 0.5);
    g.steer = damp(g.steer, clamp((wunsch - g.rel) * 5, -1, 1), 10, dt);
    g.rel = clamp(g.rel + g.steer * FAHR.lenken * (g.grounded ? 1 : 0.5) * (0.55 + 0.45 * clamp(g.speed / 12, 0, 1)) * dt, -0.9, 0.9);
    g.heading = Math.atan(f.s) + g.rel;

    // Tempo: derselbe Hang, dieselbe Luft – aber nicht jeder holt alles heraus
    let kraft = g.stil.kraft;
    if (C.gummi && !imZiel) {
      const vor = g.d - spieler.d;
      kraft *= vor > 0 ? 1 - GUMMI.bremst * smoothstep(GUMMI.ab, GUMMI.voll, vor) : 1 + GUMMI.zieht * smoothstep(GUMMI.ab, GUMMI.voll, -vor);
      kraft = Math.min(kraft, GUMMI.hoechstens);
    }
    let acc = FAHR.hangkraft * slopeAt(g.d) * Math.cos(g.heading) * kraft * kraft - FAHR.luft * g.speed * g.speed - FAHR.rollWeg * g.speed;
    if (g.turboT > 0) acc += FAHR.turboSchub * Math.min(1, g.turboT / 0.4);
    if (imZiel) acc -= 14;
    g.speed = Math.max(0, g.speed + acc * dt);

    const dirX = Math.sin(g.heading);
    const dirZ = -Math.cos(g.heading);
    g.x += dirX * g.speed * dt;
    g.z += dirZ * g.speed * dt;
    g.d = -g.z;
    f = frame(g.d);
    lat = (g.x - f.c) * f.n;
    if (Math.abs(lat) > RAND) {
      lat = clamp(lat, -RAND, RAND);
      g.rel = damp(g.rel, 0, 8, dt);
    }
    g.x = f.c + lat / f.n;
    g.lat = lat;
    g.y = brueckeBei(g.d) ? base(g.d) : height(g.x, g.z);

    // Springen, Schanzen, Landen
    const rf = hind.rampFloor(g.x, g.z);
    if (g.grounded) {
      if (rf) {
        g.hop = rf.h;
        g.rampe = rf;
      } else if (g.rampe && g.rampe.p > 0.55) {
        g.grounded = false;
        g.vhop = absprung(g.speed);
        g.trick = rng() < 0.5 ? -1 : 1;
        g.trickT = 0;
        g.trickDauer = (g.vhop + Math.sqrt(g.vhop * g.vhop + 2 * C.schwerkraft * g.hop)) / C.schwerkraft;
        g.rampe = null;
      } else {
        g.hop = 0;
        g.rampe = null;
      }
      if (g.grounded && sprung && !g.rampe) {
        g.grounded = false;
        g.vhop = FAHR.sprung;
        g.rampe = null;
      }
    } else {
      g.vhop -= C.schwerkraft * dt;
      g.hop += g.vhop * dt;
      g.trickT += dt;
      const boden = rf ? rf.h : 0;
      if (g.hop <= boden && g.vhop <= 0) {
        g.trick = 0;
        g.squash = clamp(-g.vhop / 12, 0.25, 1);
        g.hop = boden;
        g.vhop = 0;
        g.grounded = true;
      }
    }

    // Hindernisse, Lachen und Turbo-Pfeile wirken auf sie wie auf die eigene Figur
    for (const o of hind.list) {
      if (!o.active || Math.abs(o.d - g.d) > 8 || o.typ === 'rampe') continue;
      if (o.typ === 'turbo') {
        if (g.grounded && g.turboT < FAHR.turboDauer - 0.6 && Math.hypot(g.x - o.x, g.z - o.z) < o.r) {
          g.turboT = FAHR.turboDauer;
          g.speed += FAHR.turboStoss;
        }
        continue;
      }
      if (o.typ === 'lache') {
        if (g.grounded && g.pfuetzeT <= 0 && Math.hypot(g.x - o.x, g.z - o.z) < o.r) {
          g.pfuetzeT = 0.8;
          const L = LACHEN[o.kind];
          if (L.wirkung === 'rutsch') {
            g.schlingerT = FAHR.schlingerDauer;
            g.speed *= 0.88;
          } else if (L.wirkung === 'matsch') g.speed *= 0.5;
          else if (L.wirkung === 'heiss' || L.wirkung === 'hoch') {
            g.speed *= L.wirkung === 'heiss' ? 0.85 : 1;
            g.grounded = false;
            g.vhop = L.wirkung === 'heiss' ? 6.5 : 9.5;
            g.rampe = null;
          } else g.speed *= 0.78;
          if (hoerbar) partikel.burst(16, g.x, g.y + 0.2, g.z, 4, 5, { size: 0.13, life: 0.7, g: 16, colors: L.spritzer });
        }
        continue;
      }
      if (g.hop > o.h) continue;
      for (const c of o.circles) {
        const dx = g.x - c.x;
        const dz = g.z - c.z;
        const rr = c.r + FAHR.radius;
        if (dx * dx + dz * dz < rr * rr) {
          rempeln(g, o, hind, hoerbar);
          break;
        }
      }
    }

    // Funken aus der Düse, solange der Turbo schiebt
    if (g.turboT > 0 && hoerbar)
      partikel.spawn(g.x - dirX * 0.9 + (rng() - 0.5) * 0.5, g.y + g.hop + 0.35, g.z - dirZ * 0.9 + (rng() - 0.5) * 0.5,
        -dirX * 4 + (rng() - 0.5) * 2, 0.5 + rng() * 1.5, -dirZ * 4 + (rng() - 0.5) * 2, {
          color: [0xfff27a, 0xffc93c, 0xff7a2e][Math.floor(rng() * 3)], size: 0.16, life: 0.35, g: -2,
        });

    g.bumpT = Math.max(0, g.bumpT - dt * 1.6);
    g.invuln = Math.max(0, g.invuln - dt);
    g.pfuetzeT -= dt;
    g.schlingerT = Math.max(0, g.schlingerT - dt);
    g.turboT = Math.max(0, g.turboT - dt);
    g.schubT = Math.max(0, g.schubT - dt);

    if (!imZiel && g.d >= LEN) {
      g.zeit = uhr;
      g.platzLat = PLATZ[angekommen++ % PLATZ.length];
    }
  }

  /**
   * Zwei Fahrer berühren sich: Sie schieben sich auseinander, und wer von hinten auffährt, gibt Schwung an den Vorderen ab.
   * anteilA = wie viel des Ausweichens a übernimmt (0 = a bleibt, wo es ist, und bekommt auch keinen Schubs).
   * Liefert, mit wie viel Tempo-Unterschied es gekracht hat (0 = keine Berührung).
   */
  function stoss(a, b, anteilA, dt) {
    const dx = a.x - b.x;
    const dz = a.z - b.z;
    if (Math.abs(dz) > LANG || Math.abs(dx) > BREIT || Math.abs(a.hop - b.hop) > 0.9) return 0;
    const s = dx >= 0 ? 1 : -1;
    const weg = Math.min(BREIT - Math.abs(dx), 5 * dt);
    a.x += s * weg * anteilA;
    b.x -= s * weg * (1 - anteilA);
    if (Math.abs(dz) < 0.5) return 0.01; // nebeneinander: nur wegschieben
    const [hinten, vorn] = dz > 0 ? [a, b] : [b, a];
    const dv = hinten.speed - vorn.speed;
    if (dv <= 0) return 0.01;
    if (anteilA === 0 && vorn === a) hinten.speed = vorn.speed;
    else {
      hinten.speed -= dv * 0.6;
      vorn.speed += dv * 0.4;
    }
    return dv;
  }

  /** Ein Zeitschritt für alle. C: { hind, schwerkraft, spieler: { d, lat, speed }, gummi } */
  function update(dt, C) {
    uhr += dt;
    C.alle = [...liste, C.spieler];
    for (const g of liste) fahre(g, dt, C);
    for (let i = 0; i < liste.length; i++) for (let j = i + 1; j < liste.length; j++) stoss(liste[i], liste[j], 0.5, dt);
  }

  /** Stellt die Figuren dorthin, wo sie gerade fahren. plD = wo die eigene Figur ist. */
  function zeige(dt, t, plD) {
    for (const g of liste) {
      const r = g.figur.root;
      const vor = g.d - plD;
      g.sichtbar = (vor > -160 && vor < 280) || imBlick(g.d, plD);
      if (!g.sichtbar) {
        r.visible = false;
        continue;
      }
      r.position.set(g.x, g.y + g.hop, g.z);
      r.rotation.y = -g.heading + Math.sin(g.schlingerT * FAHR.schlingerTakt + 1.2) * 0.55 * Math.min(1, g.schlingerT / 0.4);
      if (g.trick) r.rotation.y += g.trick * Math.PI * 2 * smoothstep(0.1, 0.9, g.trickT / g.trickDauer);
      let nick = -Math.atan(slopeAt(g.d) * Math.cos(g.heading));
      if (!g.grounded) nick += clamp(g.vhop * 0.035, -0.25, 0.35);
      else if (g.rampe) nick += Math.atan(RAMPE.h / RAMPE.l);
      r.rotation.x = damp(r.rotation.x, nick, 14, dt);
      r.rotation.z = -g.steer * 0.07;
      g.squash = Math.max(0, g.squash - dt * 5);
      g.figur.update(dt, {
        t, speed: g.speed, steer: g.steer, grounded: g.grounded, bumpT: g.bumpT, squash: g.squash, invuln: g.invuln,
        push: g.schubT > 0, jubel: g.trick !== 0 || (g.zeit !== null && g.speed < 4),
      });
    }
  }

  return {
    liste, reset, update, zeige, stoss,
    /** Niemand fährt mit (allein fahren, oder zurück im Menü). */
    leer() {
      liste.length = 0;
    },
    /** Der wievielte ist, wer an der Stelle d fährt? */
    platz(d) {
      return 1 + liste.filter((g) => g.zeit !== null || g.d > d).length;
    },
    get uhr() {
      return uhr;
    },
  };
}
