// Bennis Bergab-Flitzer – Spielablauf, Fahrphysik, Kamera und Anzeige.

import * as THREE from 'three';
import { LEN, HALF_W, BRUECKEN, base, height, frame, slopeAt, setBahn, brueckeBei } from './bahn.js';
import { buildWorld, himmelTex } from './welt.js';
import { LEVEL } from './level.js';
import { buildObstacles, RAMPE, LACHEN } from './hindernisse.js';
import { buildFigur } from './figur.js';
import { Partikel } from './partikel.js';
import { input, initInput, neigungStarten, TOUCH } from './eingabe.js';
import * as ton from './ton.js';
import { clamp, damp, smoothstep } from './util.js';

const $ = (id) => document.getElementById(id);

// Zum Ausprobieren: ?auto lässt Benni selbst fahren, ?ff=20 spult 20 Sekunden vor, ?level=schnee wählt das Level.
const params = new URLSearchParams(location.search);
const AUTO = params.has('auto');
const FF = parseFloat(params.get('ff') || '0');
addEventListener('error', (e) => {
  $('fehler').hidden = false;
  $('fehler').textContent += `${e.message} (${(e.filename || '').split('/').pop()}:${e.lineno})\n`;
});

// ---------- Fahrgefühl: hier lässt sich das Spiel abstimmen ----------
const FAHR = {
  hangkraft: 37.5, // Beschleunigung je Gefälle
  luft: 0.01, // Luftwiderstand (wächst mit dem Quadrat des Tempos) – bestimmt das Höchsttempo
  rollWeg: 0.02, // Rollwiderstand auf dem festen Weg
  rollWiese: 0.55, // … und auf der Wiese: dort wird man deutlich langsamer
  wieseMin: 5, // so schnell rollt es auf der Wiese mindestens (m/s)
  schlingerDauer: 1.2, // Sekunden Schlingern nach einem Ölfleck
  schlingerStark: 2.3, // wie heftig das Auto dabei pendelt (rad/s)
  schlingerTakt: 8.5,
  lenken: 1.7, // Drehrate beim Lenken (rad/s)
  ausrichten: 2.2, // wie schnell sich das Auto ohne Lenken wieder am Weg ausrichtet
  sprung: 7.8, // Absprunggeschwindigkeit
  schwerkraft: 21,
  anschub: 7, // mit so viel Tempo geht es bei „Los!“ über die Startlinie
  turboDauer: 1.4, // Sekunden Schub nach einem Turbo-Pfeil
  turboSchub: 7, // zusätzliche Beschleunigung in dieser Zeit
  turboStoss: 3, // … und so viel Tempo gibt es sofort
  radius: 0.55,
  sterneJeSchild: 10, // so viele Sterne ergeben einen Schutzschild
  schildMax: 1, // Schild oder kein Schild – ansparen lässt er sich nicht (bis zu 3 Blasen wären vorbereitet)
};

// ---------- Kamera hinter Benni (Meter; „JeTempo“ kommt pro m/s Tempo dazu) ----------
const KAMERA = {
  abstand: 5.4,
  abstandJeTempo: 0.035,
  hoehe: 2.9,
  hoeheJeTempo: 0.045,
  voraus: 9, // so weit vor Benni liegt der Punkt, auf den die Kamera schaut
  vorausJeTempo: 0.2,
};

// ---------- Szene ----------
const renderer = new THREE.WebGLRenderer({ canvas: $('spiel'), antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.shadowMap.enabled = true;

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0xffffff, 90, 400);

const camera = new THREE.PerspectiveCamera(62, 1, 0.3, 3000);

const hemi = new THREE.HemisphereLight(0xffffff, 0xb9e29a, 1.9);
scene.add(hemi);
const sonne = new THREE.DirectionalLight(0xfff1d6, 1.9);
sonne.castShadow = true;
sonne.shadow.mapSize.set(2048, 2048);
Object.assign(sonne.shadow.camera, { left: -75, right: 75, top: 75, bottom: -75, near: 1, far: 300 });
sonne.shadow.bias = -0.0006;
sonne.shadow.normalBias = 0.05;
scene.add(sonne, sonne.target);

const figur = buildFigur();
scene.add(figur.root);
const partikel = new Partikel(scene);

// Runder Schatten am Boden – daran sieht man beim Springen, wo Benni landet
const schatten = new THREE.Mesh(
  new THREE.CircleGeometry(0.8, 24),
  new THREE.MeshBasicMaterial({ color: 0x2a1a12, transparent: true, opacity: 0.3, depthWrite: false }),
);
schatten.renderOrder = 2; // über den Lachen zeichnen
scene.add(schatten);

// Schutzschild: Seifenblasen um Benni, am Rand kräftiger als in der Mitte.
// Jeder angesparte Schild ist eine weitere, größere Blase in eigener Farbe – so sieht man, wie viele man hat.
const blaseGeo = new THREE.SphereGeometry(1.3, 28, 18);
const blaseMat = (farbe) =>
  new THREE.ShaderMaterial({
    uniforms: { farbe: { value: new THREE.Color(farbe) }, kraft: { value: 1 } },
    vertexShader: `
      varying vec3 vN;
      varying vec3 vV;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vN = normalize(normalMatrix * normal);
        vV = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform vec3 farbe;
      uniform float kraft;
      varying vec3 vN;
      varying vec3 vV;
      void main() {
        float rand = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.0);
        gl_FragColor = vec4(mix(farbe, vec3(1.0), rand * 0.6), (0.1 + 0.8 * rand) * kraft);
        #include <colorspace_fragment>
      }`,
    transparent: true,
    depthWrite: false,
  });
const blasen = [0xbdf3ff, 0xffe27a, 0xffb0d8].map((farbe, i) => {
  const mesh = new THREE.Mesh(blaseGeo, blaseMat(farbe));
  mesh.renderOrder = 3 + i;
  mesh.visible = false;
  scene.add(mesh);
  return { mesh, ein: 0, platzt: 0 }; // ein: 0…1 bläst sich auf; platzt: Sekunden, die sie noch zerplatzt
});

// ---------- Level ----------
let level = null;
let welt = null;
let hind = null;

/** Baut Strecke, Welt und Hindernisse eines Levels auf und räumt das alte ab. */
function ladeLevel(nr) {
  const neu = LEVEL[clamp(nr, 0, LEVEL.length - 1)];
  if (neu === level) return;
  level = neu;
  welt?.dispose();
  hind?.dispose();
  setBahn(level.bahn);
  const T = level.thema;
  scene.background?.dispose();
  scene.background = himmelTex(T);
  scene.fog.color.set(T.nebel);
  [scene.fog.near, scene.fog.far] = T.nebelWeit;
  hemi.color.set(T.licht.oben);
  hemi.groundColor.set(T.licht.unten);
  hemi.intensity = T.licht.hell;
  sonne.color.set(T.licht.sonne);
  sonne.intensity = T.licht.sonneHell;
  welt = buildWorld(scene, T);
  hind = buildObstacles(scene, level);
  figur.muetze(T.muetze);
  $('hinweis').textContent = level.abseits;
  localStorage.setItem('bergabflitzer.level', level.id);
}

function resize() {
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize();

// ---------- Zustand ----------
const pl = {};
let state = 'menu'; // menu | countdown | run | finish | pause
let vorPause = 'run';
let t = 0;
let zeit = 0;
let sterne = 0;
let rempler = 0;
let cd = 0;
let cdText = '';
let zielT = 0;
let sternSerie = 0;
let sternSerieT = 0;
let wackeln = 0;

// Bestzeit und beste Wertung merkt sich der Browser je Level
const bestzeit = (id = level.id) => parseFloat(localStorage.getItem(`bergabflitzer.best.${id}`) || '0');
const bestnote = (id = level.id) => parseInt(localStorage.getItem(`bergabflitzer.note.${id}`) || '0', 10);

function reset() {
  Object.assign(pl, {
    x: 0, z: 2.5, y: base(-2.5), heading: 0, speed: 0, hop: 0, vhop: 0, grounded: true,
    steer: 0, bumpT: 0, invuln: 0, rampe: null, wieseT: 0, squash: 0, pfuetzeT: 0, baumT: 0, staubT: 0, schlingerT: 0,
    turboT: 0, schubT: 0, trick: 0, trickT: 0, trickDauer: 1, schild: 0, schildSterne: 0, imBach: false, plankeT: 0,
  });
  for (const bl of blasen) bl.ein = bl.platzt = 0;
  zeit = sterne = rempler = 0;
  sternSerie = 0;
  hind.reset();
}

const fmtZeit = (s) => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`;

function zeigeMenu() {
  state = 'menu';
  reset();
  $('start').hidden = false;
  $('ziel').hidden = true;
  $('pause').hidden = true;
  $('hud').hidden = true;
  $('touch').hidden = true;
  $('countdown').textContent = '';
  zeichneLevelWahl();
  ton.musik(false);
}

/** Die Karten zur Auswahl des Levels, mit Bestzeit und bester Wertung. */
function zeichneLevelWahl() {
  $('level-wahl').innerHTML = LEVEL.map((l, i) => {
    const b = bestzeit(l.id);
    const n = bestnote(l.id);
    const rekord = b ? `<span class="note">${'★'.repeat(n)}<i>${'★'.repeat(3 - n)}</i></span> ${fmtZeit(b)}` : 'noch nicht gefahren';
    return `<button class="karte${l === level ? ' gewaehlt' : ''}" data-nr="${i}"><span class="bild">${l.symbol}</span><span class="name">${l.name}</span><span class="rekord">${rekord}</span></button>`;
  }).join('');
}

function waehleLevel(nr) {
  if (state !== 'menu' || !LEVEL[nr]) return;
  ladeLevel(nr);
  reset();
  camDa = false;
  zeichneLevelWahl();
}
$('level-wahl').addEventListener('click', (e) => {
  const karte = e.target.closest('.karte');
  if (karte) waehleLevel(+karte.dataset.nr);
});

// Solange gefahren wird, soll der Bildschirm nicht ausgehen – beim Neigen berührt man ihn ja kaum.
async function wachBleiben() {
  try {
    await navigator.wakeLock?.request('screen');
  } catch {
    /* nicht jeder Browser kann das */
  }
}

function starte() {
  if (state !== 'menu' && state !== 'finish') return;
  ton.start();
  if (TOUCH) {
    neigungStarten();
    wachBleiben();
    // Vollbild, damit die Adressleiste keinen Platz wegnimmt (das iPhone kann das nicht – dann eben ohne)
    if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
  }
  reset();
  state = 'countdown';
  cd = 3.2;
  cdText = '';
  $('start').hidden = true;
  $('ziel').hidden = true;
  $('hud').hidden = false;
  $('touch').hidden = false;
  document.activeElement?.blur();
}

function imZiel() {
  state = 'finish';
  zielT = 0;
  ton.musik(false);
  ton.sfx.fanfare();
  const farben = [0xff5d73, 0xffd23a, 0x4fc3ff, 0x8be36b, 0xffffff, 0xc9a7ff];
  for (const s of [-1, 1])
    partikel.burst(70, pl.x + s * 3.5, pl.y + 4, pl.z - 2, 7, 9, { colors: farben, size: 0.16, life: 2.4, g: 7, drag: 1.2 });

  const anteil = sterne / hind.stars.length;
  const W = level.wertung;
  const note = zeit <= W.drei && anteil >= 0.5 ? 3 : zeit <= W.zwei || anteil >= 0.4 ? 2 : 1;
  if (note > bestnote()) localStorage.setItem(`bergabflitzer.note.${level.id}`, String(note));
  $('bewertung').innerHTML = '★'.repeat(note) + `<span class="leer">${'★'.repeat(3 - note)}</span>`;
  $('z-zeit').textContent = fmtZeit(zeit);
  $('z-sterne').textContent = `${sterne} von ${hind.stars.length}`;
  $('z-rempler').textContent = rempler === 0 ? 'keiner – super!' : String(rempler);
  const alt = bestzeit();
  if (!alt || zeit < alt - 0.005) {
    localStorage.setItem(`bergabflitzer.best.${level.id}`, zeit.toFixed(2));
    $('z-best').textContent = alt ? `Neue Bestzeit! (vorher ${fmtZeit(alt)})` : 'Deine erste Bestzeit!';
  } else {
    $('z-best').textContent = `Bestzeit: ${fmtZeit(alt)}`;
  }
  const naechstes = LEVEL[(LEVEL.indexOf(level) + 1) % LEVEL.length];
  $('btn-naechstes').textContent = `${naechstes.symbol} ${naechstes.name}`;
}

function pause(an) {
  if (an && (state === 'run' || state === 'countdown')) {
    vorPause = state;
    state = 'pause';
    $('pause').hidden = false;
    ton.rollen(0, true, false);
    ton.musik(false);
  } else if (!an && state === 'pause') {
    state = vorPause;
    $('pause').hidden = true;
    if (state === 'run') ton.musik(true, level.thema.musik);
  }
}

function neustart() {
  if (state === 'menu') return;
  $('pause').hidden = true;
  state = 'finish';
  starte();
}

initInput((code) => {
  if (code === 'jump-tipp') return; // Tippen aufs Bild springt nur; gestartet wird über den Knopf
  if (code === 'jump' || code === 'Enter' || code === 'NumpadEnter') starte();
  else if (code === 'KeyP' || code === 'Escape') pause(state !== 'pause');
  else if (code === 'KeyM') ton.toggleMute();
  else if (code === 'KeyR') neustart();
  else if (/^Digit[1-9]$/.test(code)) waehleLevel(+code.slice(5) - 1);
});
$('btn-pause').addEventListener('click', () => pause(state !== 'pause'));
$('btn-neustart').addEventListener('click', neustart);
$('btn-start').addEventListener('click', starte);
$('btn-nochmal').addEventListener('click', starte);
$('btn-weiter').addEventListener('click', () => pause(false));
$('btn-naechstes').addEventListener('click', () => {
  if (state !== 'finish') return;
  ladeLevel((LEVEL.indexOf(level) + 1) % LEVEL.length);
  camDa = false;
  starte();
});
$('btn-level').addEventListener('click', zeigeMenu);
$('btn-level2').addEventListener('click', zeigeMenu);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause(true);
  else if (TOUCH && state !== 'menu') wachBleiben();
});

// ---------- Selbstfahrer (nur zum Testen und Vorführen) ----------
function autopilot(d, pathAng, perp) {
  let ziel = 0;
  let bestWert = -1e9;
  let sprung = false;
  for (const kand of [-3.1, -2.3, -1.15, 0, 1.15, 2.3, 3.1]) {
    let frei = 3;
    for (const o of hind.list) {
      if (!o.active || o.gut) continue;
      const dd = o.d - d;
      if (dd < -1 || dd > 34) continue;
      frei = Math.min(frei, Math.abs(kand - o.lat) - o.halfW - 0.5);
    }
    const wert = Math.min(frei, 1.2) * 3 - Math.abs(kand - perp) * 0.25 - Math.abs(kand) * 0.1;
    if (wert > bestWert) {
      bestWert = wert;
      ziel = kand;
    }
  }
  for (const o of hind.list) {
    if (!o.active || o.gut) continue;
    const dd = o.d - d;
    if (dd > 0 && dd < 2 + pl.speed * 0.2 && Math.abs(perp - o.lat) < o.halfW + 0.7 && o.h < 1) sprung = true;
  }
  const wunsch = pathAng + clamp((ziel - perp) * 0.22, -0.55, 0.55);
  return { st: clamp((wunsch - pl.heading) * 5, -1, 1), sprung };
}

// ---------- Fahren ----------
function fahre(dt, steuerbar) {
  let d = -pl.z;
  let f = frame(d);
  const pathAng = Math.atan(f.s);
  let perp = (pl.x - f.c) * f.n;
  const aufWeg = Math.abs(perp) < HALF_W + 0.2;

  // Eingaben: nur lenken und springen – rollen tut es von allein
  let st = 0;
  let sprung = false;
  if (!steuerbar) {
    // Im Ziel rollt Benni von selbst aus
    st = clamp((pathAng + clamp(-perp * 0.2, -0.4, 0.4) - pl.heading) * 4, -1, 1);
  } else if (AUTO) {
    ({ st, sprung } = autopilot(d, pathAng, perp));
  } else {
    st = input.steer;
    sprung = input.jumpBuf > 0;
  }
  input.jumpBuf = Math.max(0, input.jumpBuf - dt);

  // Lenken – in der Luft nur noch halb so stark
  pl.steer = damp(pl.steer, st, 10, dt);
  const dreh = FAHR.lenken * (pl.grounded ? 1 : 0.5) * (0.55 + 0.45 * clamp(pl.speed / 12, 0, 1));
  if (pl.schlingerT > 0) {
    // Auf Öl: das Auto pendelt hin und her und lässt sich kaum lenken
    const k = Math.min(1, pl.schlingerT / 0.4);
    pl.heading += (pl.steer * dreh * 0.3 + Math.sin(pl.schlingerT * FAHR.schlingerTakt) * FAHR.schlingerStark * k) * dt;
  } else {
    pl.heading += pl.steer * dreh * dt;
    if (Math.abs(st) < 0.1 && pl.grounded) pl.heading = damp(pl.heading, pathAng, FAHR.ausrichten, dt);
  }
  pl.heading = clamp(pl.heading, pathAng - 1.0, pathAng + 1.0);

  // Tempo: der Hang zieht, Luft und Untergrund bremsen
  const gefaelle = slopeAt(d) * Math.cos(pl.heading);
  let acc = FAHR.hangkraft * gefaelle - FAHR.luft * pl.speed * pl.speed;
  acc -= (pl.grounded && !aufWeg ? FAHR.rollWiese : FAHR.rollWeg) * pl.speed;
  if (pl.grounded && !aufWeg) acc += Math.max(0, FAHR.wieseMin - pl.speed) * 1.2; // ganz stehen bleibt man nie
  if (pl.turboT > 0) acc += FAHR.turboSchub * Math.min(1, pl.turboT / 0.4);
  if (!steuerbar) acc -= 14;
  pl.speed = Math.max(0, pl.speed + acc * dt);

  const dirX = Math.sin(pl.heading);
  const dirZ = -Math.cos(pl.heading);
  pl.x += dirX * pl.speed * dt;
  pl.z += dirZ * pl.speed * dt;

  // Weiter als bis zum Talhang geht es nicht
  d = -pl.z;
  f = frame(d);
  pl.x = clamp(pl.x, f.c - 44, f.c + 44);
  perp = (pl.x - f.c) * f.n;
  pl.y = height(pl.x, pl.z);

  const STAUB = level.thema.staub;

  // Brücke: Auf den Planken hält das Geländer Benni fest. Wer neben dem Weg ankommt, muss durch die Schlucht.
  const br = brueckeBei(d);
  let aufBruecke = false;
  if (br && Math.abs(perp) < HALF_W + 0.5) {
    aufBruecke = true;
    const rand = HALF_W - 0.5;
    if (Math.abs(perp) > rand) {
      perp = clamp(perp, -rand, rand);
      pl.x = f.c + perp / f.n;
      pl.heading = damp(pl.heading, Math.atan(f.s), 8, dt); // am Geländer entlang
    }
    pl.y = base(d);
    pl.plankeT -= pl.speed * dt;
    if (pl.grounded && pl.plankeT <= 0) {
      pl.plankeT = 2.4; // alle paar Planken ein „Tock“
      ton.sfx.planke();
    }
  } else if (br && Math.abs(perp) < HALF_W + 1.5) {
    // unter der Brücke geht es nicht durch
    perp = Math.sign(perp) * (HALF_W + 1.5);
    pl.x = f.c + perp / f.n;
    pl.y = height(pl.x, pl.z);
  }
  // Unten in der Schlucht: durch den Bach – oder im Winter über das Eis
  const imBach = !!br && !aufBruecke && pl.grounded && pl.y < br.wasser;
  if (imBach) {
    const eis = level.thema.wasser.eis;
    if (eis) pl.y = br.wasser;
    if (!pl.imBach) {
      if (eis) {
        pl.schlingerT = FAHR.schlingerDauer;
        ton.sfx.rutsch();
        rufe('Glatteis!');
      } else {
        pl.speed *= 0.6;
        ton.sfx.platsch();
        rufe('Platsch!');
        partikel.burst(30, pl.x, br.wasser + 0.1, pl.z, 4, 7, { colors: [0x79cdfc, 0xc4ecff, 0xffffff], size: 0.14, life: 0.8, g: 16 });
      }
    } else if (!eis && pl.staubT <= 0.02 && pl.speed > 2) {
      partikel.burst(3, pl.x, br.wasser + 0.1, pl.z, 2, 3, { colors: [0x79cdfc, 0xc4ecff, 0xffffff], size: 0.1, life: 0.5, g: 14 });
    }
  }
  pl.imBach = imBach;

  // Springen, Schanzen, Landen
  const rf = hind.rampFloor(pl.x, pl.z);
  if (pl.grounded) {
    if (rf) {
      pl.hop = rf.h;
      pl.rampe = rf;
    } else if (pl.rampe && pl.rampe.p > 0.55) {
      pl.grounded = false; // über die Kante der Schanze hinaus
      pl.vhop = clamp(pl.speed * 0.3 + 3, 6.5, 12.5);
      // Kunststück: einmal um die eigene Achse, genau so lange, wie der Flug dauert
      pl.trick = Math.random() < 0.5 ? -1 : 1;
      pl.trickT = 0;
      pl.trickDauer = (pl.vhop + Math.sqrt(pl.vhop * pl.vhop + 2 * FAHR.schwerkraft * pl.hop)) / FAHR.schwerkraft;
      pl.rampe = null;
      ton.sfx.schanze();
      if (steuerbar) {
        ton.sfx.juhu();
        rufe('Juhuu!');
      }
    } else {
      pl.hop = 0;
      pl.rampe = null;
    }
    if (pl.grounded && sprung) {
      pl.grounded = false;
      pl.vhop = FAHR.sprung;
      pl.rampe = null;
      input.jumpBuf = 0;
      ton.sfx.sprung();
    }
  } else {
    pl.vhop -= FAHR.schwerkraft * dt;
    pl.hop += pl.vhop * dt;
    pl.trickT += dt;
    const boden = rf ? rf.h : 0;
    if (pl.hop <= boden && pl.vhop <= 0) {
      pl.trick = 0;
      pl.squash = clamp(-pl.vhop / 12, 0.25, 1);
      pl.hop = boden;
      pl.vhop = 0;
      pl.grounded = true;
      ton.sfx.landung();
      partikel.burst(8, pl.x, pl.y + 0.15, pl.z, 3, 1.5, { colors: aufWeg ? STAUB.weg : STAUB.abseits, size: 0.14, life: 0.45, g: 3 });
    }
  }

  // Hindernisse
  for (const o of hind.list) {
    if (!o.active || Math.abs(o.d - d) > 8 || o.typ === 'rampe') continue;
    if (o.typ === 'turbo') {
      // Turbo-Pfeile: drüberfahren gibt Schub
      if (pl.grounded && pl.turboT < FAHR.turboDauer - 0.6 && Math.hypot(pl.x - o.x, pl.z - o.z) < o.r) {
        pl.turboT = FAHR.turboDauer;
        pl.speed += FAHR.turboStoss;
        ton.sfx.turbo();
        if (steuerbar) rufe('Turbo!');
        partikel.burst(18, pl.x, pl.y + 0.3, pl.z, 4, 4, { colors: [0xfff27a, 0xffc93c, 0xff9d2e, 0xffffff], size: 0.14, life: 0.6, g: 6 });
      }
      continue;
    }
    if (o.typ === 'lache') {
      // Wasser, Öl, Matsch, Eis: nur wer am Boden hindurchfährt, bekommt es ab – drüberspringen hilft
      if (pl.grounded && pl.pfuetzeT <= 0 && Math.hypot(pl.x - o.x, pl.z - o.z) < o.r) {
        pl.pfuetzeT = 0.8;
        const spritzer = { size: 0.13, life: 0.7, g: 16 };
        const wirkung = LACHEN[o.kind].wirkung;
        if (wirkung === 'rutsch') {
          pl.schlingerT = FAHR.schlingerDauer;
          pl.speed *= 0.92;
          ton.sfx.rutsch();
          const eis = o.kind === 'eis';
          rufe(eis ? 'Glatteis!' : 'Huiii – rutschig!');
          partikel.burst(12, pl.x, pl.y + 0.2, pl.z, 3, 3, { ...spritzer, colors: eis ? [0xffffff, 0xc9ecff, 0x8fc4e6] : [0x2b2b33, 0x9a6bff, 0x3fd6c8] });
        } else if (wirkung === 'matsch') {
          pl.speed *= 0.5;
          ton.sfx.platsch(true);
          rufe('Matsch!');
          partikel.burst(26, pl.x, pl.y + 0.2, pl.z, 4, 6, { ...spritzer, colors: [0x7a4e2e, 0x9b6b43, 0x5e3b22] });
        } else {
          pl.speed *= 0.78;
          ton.sfx.platsch();
          rufe('Platsch!');
          partikel.burst(22, pl.x, pl.y + 0.2, pl.z, 4, 6, { ...spritzer, colors: [0x79cdfc, 0xc4ecff, 0xffffff] });
        }
      }
      continue;
    }
    if (pl.hop > o.h) continue;
    for (const c of o.circles) {
      const dx = pl.x - c.x;
      const dz = pl.z - c.z;
      const rr = c.r + FAHR.radius;
      if (dx * dx + dz * dz < rr * rr) {
        rempeln(o, dirX, dirZ);
        break;
      }
    }
  }

  // Bäume neben dem Weg sind fest: abprallen
  if (Math.abs(perp) > HALF_W + 2) {
    for (const b of welt.treesNear(d)) {
      const dx = pl.x - b.x;
      const dz = pl.z - b.z;
      const rr = b.r + FAHR.radius;
      const dist2 = dx * dx + dz * dz;
      if (dist2 < rr * rr) {
        const dist = Math.sqrt(dist2) || 0.01;
        pl.x = b.x + (dx / dist) * rr;
        pl.z = b.z + (dz / dist) * rr;
        if (pl.speed > 4 && pl.baumT <= 0) {
          pl.bumpT = 1;
          wackeln = 0.4;
          ton.sfx.rempler('baum');
          pl.baumT = 0.6;
        }
        pl.speed = Math.min(pl.speed, 2.5);
      }
    }
  }

  // Sterne
  sternSerieT -= dt;
  for (const s of hind.stars) {
    if (s.taken || Math.abs(s.d - d) > 3) continue;
    if (Math.hypot(pl.x - s.x, pl.z - s.z) < 1.35 && Math.abs(s.h - (pl.hop + 0.7)) < 1.4) {
      s.taken = true;
      s.mesh.visible = false;
      sterne++;
      sternSerie = sternSerieT > 0 ? sternSerie + 1 : 0;
      sternSerieT = 1.2;
      if (sternSerie === 4 && steuerbar) rufe('Super!');
      ton.sfx.stern(sternSerie);
      // Sterne lohnen sich: Zehn Stück ergeben einen Schutzschild. Solange Benni einen hat,
      // zählen weitere Sterne nicht darauf – erst wenn der Schild weg ist, fängt es wieder bei null an.
      if (pl.schild < FAHR.schildMax && ++pl.schildSterne >= FAHR.sterneJeSchild) {
        pl.schildSterne = 0;
        blasen[pl.schild].ein = 0;
        pl.schild++;
        ton.sfx.schild();
        if (steuerbar) rufe(pl.schild > 1 ? `${pl.schild} Schutzschilde!` : 'Schutzschild!');
      }
      partikel.burst(9, s.x, s.mesh.position.y, s.z, 3.5, 3, { colors: [0xffd42a, 0xfff3a0, 0xffffff], size: 0.06, life: 0.45, g: 6 });
    }
  }

  // Staub, Grasbüschel oder Schnee – und Funken aus der Düse, solange der Turbo schiebt
  pl.staubT -= dt;
  if (pl.turboT > 0) {
    for (let i = 0; i < 2; i++)
      partikel.spawn(pl.x - dirX * 0.9 + (Math.random() - 0.5) * 0.5, pl.y + pl.hop + 0.35, pl.z - dirZ * 0.9 + (Math.random() - 0.5) * 0.5,
        -dirX * 4 + (Math.random() - 0.5) * 2, 0.5 + Math.random() * 1.5, -dirZ * 4 + (Math.random() - 0.5) * 2, {
          color: [0xfff27a, 0xffc93c, 0xff7a2e][Math.floor(Math.random() * 3)], size: 0.16, life: 0.35, g: -2,
        });
  }
  if (pl.grounded && pl.staubT <= 0 && pl.speed > 4) {
    pl.staubT = aufWeg ? 0.09 : 0.035;
    const hx = pl.x - dirX * 0.6 + (Math.random() - 0.5) * 0.8;
    const hz = pl.z - dirZ * 0.6 + (Math.random() - 0.5) * 0.8;
    const farben = aufWeg ? STAUB.weg : STAUB.abseits;
    partikel.spawn(hx, pl.y + 0.1, hz, (Math.random() - 0.5) * 2, 1.2 + Math.random() * (aufWeg ? 1 : 2.5), (Math.random() - 0.5) * 2, {
      color: farben[Math.floor(Math.random() * farben.length)],
      size: aufWeg ? 0.1 : 0.12,
      life: 0.5,
      g: aufWeg ? 2 : 9,
    });
  }

  // Zeitgeber
  pl.bumpT = Math.max(0, pl.bumpT - dt * 1.6);
  pl.invuln = Math.max(0, pl.invuln - dt);
  pl.squash = Math.max(0, pl.squash - dt * 5);
  pl.pfuetzeT -= dt;
  pl.schlingerT = Math.max(0, pl.schlingerT - dt);
  pl.turboT = Math.max(0, pl.turboT - dt);
  pl.schubT = Math.max(0, pl.schubT - dt);
  pl.baumT -= dt;
  pl.wieseT = pl.grounded && !aufWeg ? pl.wieseT + dt : 0;

  ton.rollen(pl.speed, aufWeg, pl.grounded);
  if (steuerbar && d >= LEN) imZiel();
}

/** Kurzer Ausruf über Bennis Kopf. */
function rufe(text) {
  const el = $('ruf');
  el.textContent = text;
  el.classList.remove('an');
  void el.offsetWidth;
  el.classList.add('an');
}

function rempeln(o, dirX, dirZ) {
  hind.kick(o, dirX, dirZ, pl.speed);
  if (pl.invuln > 0) return;
  if (pl.schild > 0) {
    // Der Schutzschild fängt den Rempler ab: kein Tempoverlust, kein Rempler in der Wertung
    pl.schild--;
    pl.invuln = 1;
    blasen[pl.schild].platzt = 0.3; // die äußerste Blase zerplatzt
    wackeln = 0.2;
    ton.sfx.plopp();
    rufe('Geschützt!');
    partikel.burst(22, pl.x, pl.y + pl.hop + 0.8, pl.z, 6, 4, { colors: [0xbdf3ff, 0xffffff, 0x7fd6ff], size: 0.11, life: 0.5, g: 4 });
    return;
  }
  pl.speed *= 0.35;
  pl.bumpT = 1;
  pl.invuln = 1.2;
  rempler++;
  wackeln = 0.55;
  ton.sfx.rempler(o.kind);
  partikel.burst(14, o.x, pl.y + 0.6, o.z, 5, 5, { colors: [0xffffff, 0xffd42a, 0xff6b5e], size: 0.13, life: 0.6, g: 10 });
}

// ---------- Kamera ----------
const camPos = new THREE.Vector3(0, 5, 10);
const camLook = new THREE.Vector3();
const _ziel = new THREE.Vector3();
const _blick = new THREE.Vector3();
let camYaw = 0;
let camTempo = 0;
let camDa = false;

function kamera(dt) {
  const jubel = state === 'finish' && zielT > 1.1;
  const menu = state === 'menu' || jubel;
  let fov = 50;
  let rate = 3;
  if (menu) {
    // Vor dem Start und im Ziel schaut die Kamera Benni von vorne an
    // … und rückt ihn zur Seite, neben die Tafel
    const a = (jubel ? -0.5 : 0.5) + Math.sin(t * 0.35) * 0.4;
    const sx = Math.sin(a);
    const sz = -Math.cos(a);
    const seit = innerWidth > innerHeight ? (jubel ? 1.5 : -1.5) : 0;
    _ziel.set(pl.x + sx * 4.4 + sz * seit, pl.y + 1.7, pl.z + sz * 4.4 - sx * seit);
    // Hochkant liegt die Tafel oben – dann rutscht Benni im Bild nach unten
    _blick.set(pl.x + sz * seit, pl.y + (innerWidth > innerHeight ? 0.95 : 1.9), pl.z - sx * seit);
  } else {
    const pathAng = Math.atan(frame(-pl.z).s);
    camYaw = damp(camYaw, pl.heading * 0.55 + pathAng * 0.2, 5, dt);
    const bx = -Math.sin(camYaw);
    const bz = Math.cos(camYaw);
    // Je schneller, desto höher und weiter weg steht die Kamera – und desto weiter voraus schaut sie.
    // Das Tempo wird dafür geglättet, damit sie bei einem Rempler nicht ruckt.
    camTempo = damp(camTempo, pl.speed, 2, dt);
    const dist = KAMERA.abstand + camTempo * KAMERA.abstandJeTempo;
    const hoch = KAMERA.hoehe + camTempo * KAMERA.hoeheJeTempo;
    const voraus = KAMERA.voraus + camTempo * KAMERA.vorausJeTempo;
    const tx = pl.x + bx * dist;
    const tz = pl.z + bz * dist;
    const ty = Math.max(pl.y + hoch + pl.hop * 0.45, height(tx, tz) + 1.5);
    _ziel.set(tx, ty, tz);
    // Die Kamera zieht weich nach; ein Vorhalt gleicht aus, dass sie sonst bei Tempo zu weit zurückfällt
    const vor = (pl.speed / 9) * 0.7;
    _ziel.x += Math.sin(pl.heading) * vor;
    _ziel.z -= Math.cos(pl.heading) * vor;
    const vx = pl.x - bx * voraus;
    const vz = pl.z - bz * voraus;
    _blick.set(vx, height(vx, vz) + 1.0 + pl.hop * 0.3, vz);
    fov = 58 + camTempo * 0.36 + clamp(pl.turboT / 0.5, 0, 1) * 6; // beim Turbo reißt das Bild auf
    rate = state === 'countdown' ? 2.5 : 9;
  }
  if (!camDa) {
    camPos.copy(_ziel);
    camLook.copy(_blick);
    camDa = true;
  }
  const k = 1 - Math.exp(-rate * dt);
  camPos.lerp(_ziel, k);
  camLook.lerp(_blick, 1 - Math.exp(-(menu ? 3 : 12) * dt));
  camera.position.copy(camPos);
  if (wackeln > 0) {
    camera.position.x += (Math.random() - 0.5) * wackeln;
    camera.position.y += (Math.random() - 0.5) * wackeln;
    wackeln = Math.max(0, wackeln - dt * 1.6);
  }
  camera.lookAt(camLook);
  // Hochkant wäre das Bild seitlich sehr eng: Blickwinkel so weit öffnen, dass man den Weg noch in voller Breite sieht
  if (camera.aspect < 1.15) fov = Math.min(92, Math.max(fov, (2 * Math.atan(Math.tan(0.56) / camera.aspect) * 180) / Math.PI));
  if (Math.abs(camera.fov - fov) > 0.05) {
    camera.fov = damp(camera.fov, fov, 4, dt);
    camera.updateProjectionMatrix();
  }
}

// ---------- Ein Zeitschritt ----------
function schritt(dt) {
  t += dt;

  if (state === 'countdown') {
    cd -= dt;
    input.jumpBuf = 0;
    const txt = cd > 2.2 ? '' : cd > 1.5 ? '3' : cd > 0.8 ? '2' : cd > 0.1 ? '1' : 'Los!';
    if (txt !== cdText) {
      cdText = txt;
      const el = $('countdown');
      el.textContent = txt;
      el.classList.remove('plopp');
      void el.offsetWidth;
      el.classList.add('plopp');
      if (txt) ton.sfx.piep(txt === 'Los!');
    }
    if (cd <= 0.1) {
      state = 'run';
      // Ein kräftiger Schubs mit den Füßen – ab dann rollt es von allein
      pl.speed = FAHR.anschub;
      pl.schubT = 1.1;
      ton.musik(true, level.thema.musik);
    }
  } else if (state === 'run') {
    zeit += dt;
    if (cdText && zeit > 0.9) {
      cdText = '';
      $('countdown').textContent = '';
    }
    fahre(dt, true);
  } else if (state === 'finish') {
    zielT += dt;
    fahre(dt, false);
    if (zielT > 1.6 && $('ziel').hidden) {
      $('ziel').hidden = false;
      $('hud').hidden = true;
      $('touch').hidden = true;
    }
  }

  const d = -pl.z;
  hind.update(dt, t, d);
  partikel.update(dt);

  // Figur hinstellen
  const r = figur.root;
  r.position.set(pl.x, pl.y + pl.hop, pl.z);
  // Beim Schlingern dreht sich das Auto sichtbar quer
  r.rotation.y = -pl.heading + Math.sin(pl.schlingerT * FAHR.schlingerTakt + 1.2) * 0.55 * Math.min(1, pl.schlingerT / 0.4);
  // Kunststück nach der Schanze: eine ganze Drehung in der Luft
  if (pl.trick) r.rotation.y += pl.trick * Math.PI * 2 * smoothstep(0.1, 0.9, pl.trickT / pl.trickDauer);
  let nick = -Math.atan(slopeAt(d) * Math.cos(pl.heading));
  if (!pl.grounded) nick += clamp(pl.vhop * 0.035, -0.25, 0.35);
  else if (pl.rampe) nick += Math.atan(RAMPE.h / RAMPE.l);
  r.rotation.x = damp(r.rotation.x, nick, 14, dt);
  r.rotation.z = -pl.steer * 0.07;
  figur.update(dt, {
    t, speed: pl.speed, steer: pl.steer, grounded: pl.grounded, bumpT: pl.bumpT,
    squash: pl.squash, invuln: pl.invuln, push: pl.schubT > 0, jubel: state === 'finish' || pl.trick !== 0,
  });

  // Schutzblase: bläst sich auf, wabert leicht und zerplatzt, wenn sie einen Rempler abfängt
  blasen.forEach((bl, i) => {
    bl.platzt = Math.max(0, bl.platzt - dt);
    bl.mesh.visible = bl.platzt > 0 || (i < pl.schild && state !== 'menu');
    if (!bl.mesh.visible) return;
    bl.ein = Math.min(1, bl.ein + dt * 4);
    const platzt = bl.platzt / 0.3;
    const weite = 1 + i * 0.17; // jede weitere Blase liegt außen um die vorige
    const gross = weite * (bl.platzt > 0 ? 1.6 - 0.6 * platzt : (0.4 + 0.6 * bl.ein) * (1 + Math.sin(t * 5 + i * 2) * 0.03));
    bl.mesh.position.set(pl.x, pl.y + pl.hop + 0.8, pl.z);
    bl.mesh.scale.set(gross, gross * (1 + Math.sin(t * 5 + 1.6 + i * 2) * 0.03), gross);
    bl.mesh.material.uniforms.kraft.value = bl.platzt > 0 ? platzt : 1;
  });

  schatten.position.set(pl.x, pl.y + (pl.rampe ? pl.hop : 0) + 0.11, pl.z);
  schatten.rotation.set(-Math.PI / 2 - Math.atan(slopeAt(d)), 0, -pl.heading);
  const sk = 1 / (1 + pl.hop * 0.35);
  schatten.scale.set(sk, sk * 1.25, 1);
  schatten.material.opacity = 0.32 * sk;

  // Sonne und Schatten wandern in Sprüngen mit, damit die Schattenkanten nicht flimmern
  const gx = Math.round(pl.x / 10) * 10;
  const gz = Math.round((pl.z - 40) / 10) * 10;
  const gy = base(-gz);
  sonne.target.position.set(gx, gy, gz);
  sonne.position.set(gx - 50, gy + 120, gz + 40);

  welt.update(d, pl.x, pl.y, pl.z, dt);
  kamera(dt);
}

let gezeigteSterne = -1;
let gezeigteLinien = -1;
let gezeigteSchilde = -1;
function anzeige() {
  if (state === 'menu') return;
  if (sterne !== gezeigteSterne) {
    // Die Sternen-Anzeige hüpft bei jedem eingesammelten Stern
    const el = $('sterne');
    el.textContent = sterne;
    if (sterne > 0 && gezeigteSterne >= 0 && sterne > gezeigteSterne) {
      el.parentElement.classList.remove('hops');
      void el.offsetWidth;
      el.parentElement.classList.add('hops');
    }
    gezeigteSterne = sterne;
    // Die Pille füllt sich golden, bis der nächste Schild fertig ist
    const voll = pl.schild >= FAHR.schildMax ? 100 : (pl.schildSterne / FAHR.sterneJeSchild) * 100;
    el.parentElement.style.setProperty('--voll', voll + '%');
  }
  if (pl.schild !== gezeigteSchilde) {
    const el = $('schilde');
    el.textContent = '🛡️'.repeat(pl.schild); // ein Schild-Zeichen je angespartem Schild
    el.parentElement.hidden = pl.schild === 0;
    if (pl.schild > Math.max(0, gezeigteSchilde)) {
      el.parentElement.classList.remove('hops');
      void el.offsetWidth;
      el.parentElement.classList.add('hops');
    }
    gezeigteSchilde = pl.schild;
    gezeigteSterne = -2; // Füllstand neu zeichnen (ohne Hüpfer)
  }
  $('zeit').textContent = fmtZeit(zeit);
  $('tempo').textContent = Math.round(pl.speed * 2.2);
  $('tempo').parentElement.classList.toggle('turbo', pl.turboT > 0);
  const p = clamp(-pl.z / LEN, 0, 1) * 100;
  $('fortschritt-balken').style.height = p + '%';
  $('fortschritt-kind').style.top = p + '%';
  $('hinweis').classList.toggle('an', state === 'run' && pl.wieseT > 0.5);
  // Tempo-Striche am Bildrand: bei hohem Tempo zart, beim Turbo kräftig
  const linien = state === 'run' ? Math.round((clamp((pl.speed - 26) / 10, 0, 0.5) + clamp(pl.turboT / 0.4, 0, 1) * 0.5) * 20) / 20 : 0;
  if (linien !== gezeigteLinien) {
    gezeigteLinien = linien;
    $('linien').style.opacity = linien;
  }
}

// ---------- Los ----------
const gewuenscht = params.get('level') || localStorage.getItem('bergabflitzer.level');
ladeLevel(Math.max(0, LEVEL.findIndex((l) => l.id === gewuenscht)));
zeigeMenu();
if (AUTO || FF) {
  starte();
  cd = 0.11;
}
for (let i = 0; i < FF * 60; i++) schritt(1 / 60);

let zuletzt = performance.now();
function bild(jetzt) {
  const dt = clamp((jetzt - zuletzt) / 1000, 0, 0.05); // nie rückwärts, nie zu große Sprünge
  zuletzt = jetzt;
  if (state !== 'pause') schritt(dt);
  anzeige();
  renderer.render(scene, camera);
  requestAnimationFrame(bild);
}
requestAnimationFrame(bild);

window.__spiel = {
  pl, camera, figur, renderer, input, ladeLevel,
  get hind() { return hind; },
  get level() { return level; },
  get bruecken() { return BRUECKEN; },
  bahn: { frame, base },
  /** Nur zum Testen: Benni an eine Stelle der Strecke setzen und anhalten. */
  setze(d, lat = 0) {
    const f = frame(d);
    Object.assign(pl, { x: f.c + lat, z: -d, speed: 0, heading: Math.atan(f.s), hop: 0, vhop: 0, grounded: true });
    camDa = false;
    camTempo = pl.speed;
    state = 'run';
    for (let i = 0; i < 3; i++) schritt(0);
    camDa = false;
    kamera(0);
    state = 'pause';
    renderer.render(scene, camera);
  },
  /** Nur zum Testen: n Zeitschritte weiterrechnen. */
  vor(n) {
    state = 'run';
    for (let i = 0; i < n; i++) schritt(1 / 60);
    state = 'pause';
    renderer.render(scene, camera);
  }, get state() { return state; }, get zeit() { return zeit; },
  get stand() { return { zeit, sterne, rempler, von: hind.stars.length, schild: pl.schild }; },
};
