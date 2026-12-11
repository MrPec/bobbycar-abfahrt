// Bennis Bergab-Flitzer – Spielablauf, Fahrphysik, Kamera und Anzeige.

import * as THREE from 'three';
import {
  LEN, HALF_W, BRUECKEN, KANTE, SERPENTINEN, base, height, frame, posAt, slopeAt, setBahn, brueckeBei, abschnittBei, randBei, ort, kruemmung,
} from './bahn.js';
import { baueGegner } from './gegner.js';
import { baueWind, WIND } from './wind.js';
import { buildWorld, himmelTex } from './welt.js';
import { LEVEL } from './level.js';
import { buildObstacles, RAMPE, LACHEN } from './hindernisse.js';
import { buildFigur, FIGUREN } from './figur.js';
import { buildRetter } from './retter.js';
import { Partikel } from './partikel.js';
import { input, initInput, neigungStarten, TOUCH } from './eingabe.js';
import * as ton from './ton.js';
import { clamp, damp, lerp, smoothstep } from './util.js';
import { blaseMat } from './toon.js';

const $ = (id) => document.getElementById(id);

// Zum Ausprobieren: ?auto lässt die Figur selbst fahren, ?ff=20 spult 20 Sekunden vor,
// ?level=schnee wählt das Level, ?figur=alex die Figur, ?solo fährt ohne Gegner.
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
  schanzenSchwung: 1.2, // wer auf der Schanze selbst abspringt, fliegt mit so viel mehr Schwung hinaus (das ist fast die anderthalbfache Höhe)
  schwerkraft: 21,
  anschub: 7, // mit so viel Tempo geht es bei „Los!“ über die Startlinie
  turboDauer: 1.4, // Sekunden Schub nach einem Turbo-Pfeil
  turboSchub: 7, // zusätzliche Beschleunigung in dieser Zeit
  turboStoss: 3, // … und so viel Tempo gibt es sofort
  radius: 0.55,
  sterneJeSchild: 10, // so viele Sterne ergeben einen Schutzschild
  schildMax: 1, // Schild oder kein Schild – ansparen lässt er sich nicht (bis zu 3 Blasen wären vorbereitet)
};

// ---------- Driften: Strg halten und lenken (am Handy: nach dem Sprung den Finger liegen lassen) ----------
// Das Heck bricht aus, das Auto rutscht quer um die Kurve und nimmt sie dabei von selbst mit.
// Wer lange genug driftet, bekommt beim Loslassen einen Schub.
const DRIFT = {
  abTempo: 9, // langsamer lässt sich nicht driften (m/s)
  griff: 2.5, // wie schnell sich das Auto auf seine Drift-Linie einpendelt
  neutral: -0.05, // ohne Lenken trägt es einen langsam nach außen (Winkel zum Weg, rad) …
  linie: 2.5, // … mit Lenken in die Kurve zieht es auf die Innenlinie (Meter neben der Wegmitte) und bleibt dort …
  zieht: 0.12, // (so stark, in rad je Meter Abstand zur Linie – höchstens „rein“)
  rein: 0.16,
  raus: 0.2, // … und mit Gegenlenken kräftig nach außen
  pause: 0.5, // Sekunden, bis nach einem abgebrochenen Drift der nächste beginnen kann
  laden: 0.5, // bei so viel Kurve (rad/s) lädt sich der Schub in voller Geschwindigkeit auf – geradeaus gar nicht
  stufe: [0, 0.8, 2.0], // Sekunden in der Kurve bis zum kleinen und zum großen Schub
  schub: [0, 0.6, 1.2], // so lange schiebt der Turbo danach …
  stoss: [0, 1.5, 3], // … und so viel Tempo gibt es sofort
  quer: 0.5, // so weit steht das Auto dabei quer (rad)
  funken: [null, [0x7fd6ff, 0xffffff, 0x4fc3ff], [0xffc93c, 0xff7a2e, 0xfff27a]], // Farbe der Funken je Stufe
};

// ---------- Schub für mutiges Fahren ----------
// Wer knapp an Hindernissen vorbeifährt, im Windschatten bleibt, nach dem Super-Sprung landet oder den Start
// genau trifft, bekommt einen kleinen Schub. Mehrere davon kurz hintereinander ergeben eine Kette – und solange
// die hält, liegt das Höchsttempo höher. ?ohnebonus schaltet das alles ab.
const BONUS = {
  an: !params.has('ohnebonus'),
  knapp: 0.75, // so wenig Luft (Meter) muss zwischen Auto und Hindernis bleiben, damit es als „knapp“ zählt
  knappSchub: 0.4, // Sekunden Turbo …
  knappStoss: 1.0, // … und so viel Tempo sofort (m/s)
  drueberSchub: 0.3, // über ein Hindernis hinweggesprungen
  drueberStoss: 0.6,
  sogWeit: 14, // bis so weit hinter einem Mitfahrer (Meter) …
  sogNah: 1.5,
  sogBreit: 1.3, // … und höchstens so weit seitlich versetzt fährt man in seinem Windschatten
  sogLuft: 0.6, // dort bremst die Luft nur noch so viel
  sogLaden: 1.2, // nach so vielen Sekunden im Windschatten zündet der Schub
  sogSchub: 1.0,
  sogStoss: 2.5,
  sogPause: 2, // Sekunden bis zum nächsten
  landeSchub: 0.8, // Landung nach einem Super-Sprung
  landeStoss: 2,
  raketeFenster: 0.45, // so viele Sekunden vor „Los!“ muss man drücken …
  raketeZuFrueh: 1.3, // … wer schon so früh drückt, hat ihn verspielt
  raketeTempo: 5, // m/s obendrauf beim Start
  raketeSchub: 1.0,
  ketteZeit: 4, // so lange hält die Kette ohne neuen Schub (Sekunden)
  ketteMax: 5, // mehr Glieder zählen nicht mehr fürs Tempo
  ketteLuft: 0.03, // je Glied bremst die Luft um so viel weniger (5 Glieder: gut 8 % mehr Höchsttempo)
};

/** Mit so viel Schwung nach oben verlässt man die Schanze – je schneller, desto höher. */
const absprung = (tempo) => clamp(tempo * 0.3 + 3, 6.5, 12.5);

// ---------- Ducken und Aufrichten (nur an der Tastatur) ----------
// Geduckt zieht der Hang stärker und die Luft bremst weniger – dafür lenkt das Auto träger.
// Aufgerichtet stemmt Benni die Füße auf den Boden und bremst.
const HALTUNG = {
  wechsel: 7, // wie schnell er sich duckt und wieder aufrichtet
  duckHang: 0.15, // geduckt: so viel mehr Zug vom Hang (beschleunigt schneller) …
  duckLuft: 0.06, // … so viel weniger Luftwiderstand (zusammen gut 10 % mehr Höchsttempo) …
  duckLenken: 0.35, // … und so viel weniger Lenkung
  bremse: 10, // aufgerichtet: so stark bremsen die Füße (m/s²) …
  bremsLuft: 1.0, // … und so viel mehr Luftwiderstand kommt dazu
  bremsBis: 5, // langsamer als so bremst man sich nicht herunter (m/s)
};

// ---------- Kamera hinter Benni (Meter; „JeTempo“ kommt pro m/s Tempo dazu) ----------
const KAMERA = {
  abstand: 5.4,
  abstandJeTempo: 0.035,
  hoehe: 2.9,
  hoeheJeTempo: 0.03,
  voraus: 9, // so weit vor Benni liegt der Punkt, auf den die Kamera schaut
  vorausJeTempo: 0.2,
  // Die Kamera fährt mit: Sie legt sich in die Kurve, fällt beim Schub kurz zurück, sackt bei der Landung nach und zittert bei hohem Tempo
  neigen: 0.04, // so weit legt sie sich beim Lenken in die Kurve (rad) …
  neigenDrift: 0.05, // … und im Drift noch dazu
  ruck: 1.2, // so weit fällt sie zurück, wenn der Schub einsetzt (Meter)
  ruckFov: 4, // … und so viel weiter reißt das Bild dabei auf (Grad)
  feder: 0.32, // wie tief sie bei der Landung nachsackt (je m/s Aufprall)
  federHart: 110,
  federDaempf: 12,
  zittern: 0.014, // Ausschlag bei vollem Tempo (Meter)
  zitternAb: 24, // ab diesem Tempo (m/s) beginnt es
  ducken: 0.22, // geduckt rückt sie so viel tiefer (Meter) …
  duckFov: 3, // … und das Bild öffnet sich ein wenig (Grad)
  bremsNah: 0.5, // beim Bremsen rückt sie so viel näher heran (Meter)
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
// Laterne am Auto: brennt nur im Geisterwald
const lampe = new THREE.PointLight(0xffd9a0, 0, 20, 1.4);
scene.add(lampe);

// Alle vier stehen am Start neben ihren Autos; gefahren wird mit der gewählten Figur.
const figuren = FIGUREN.map((def) => buildFigur(def));
for (const f of figuren) scene.add(f.root);
const gemerkt = params.get('figur') || localStorage.getItem('bergabflitzer.figur') || 'benni';
let figur = figuren.find((f) => f.def.id === gemerkt) || figuren[figuren.length - 1];
// Startaufstellung quer über den Weg – von vorn gesehen steht die erste Figur links
const REIHE = { abstand: 1.75, z: 2.5 };
const startX = (f) => ((figuren.length - 1) / 2 - figuren.indexOf(f)) * REIHE.abstand;

// Leuchtender Ring unter der gewählten Figur
const ring = new THREE.Mesh(
  new THREE.RingGeometry(0.52, 0.74, 40),
  new THREE.MeshBasicMaterial({ color: 0xffd23a, transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide }),
);
ring.renderOrder = 2;
ring.visible = false;
scene.add(ring);
const partikel = new Partikel(scene);
// Beim Wettrennen fahren die anderen drei mit
const gegner = baueGegner({ FAHR, absprung, partikel, sfx: ton.sfx });
const spieler = { d: 0, lat: 0, speed: 0 }; // so sehen die Gegner die eigene Figur
const wind = baueWind(scene);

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
let schwerkraft = FAHR.schwerkraft; // auf dem Mond ist sie kleiner
let retter = null; // hebt einen aus dem Abgrund zurück auf den Weg
let retterWeg = 0; // Sekunden, in denen er nach getaner Arbeit noch verschwindet
let aussortiert = true; // lässt three.js weg, was nicht im Bild liegt?

/**
 * Ab den Serpentinen liegt alles woanders, als three.js beim Aussortieren annimmt (der Shader biegt die Welt).
 * Von dort an wird deshalb nichts mehr vorab weggelassen – außer dem, was fest in der Welt steht.
 */
function sortiereAus(an) {
  if (an === aussortiert) return;
  aussortiert = an;
  scene.traverse((o) => {
    if (o.userData.fest) return;
    o.userData.sortiert ??= o.frustumCulled;
    o.frustumCulled = an && o.userData.sortiert;
  });
}

// Sturz in den Abgrund – Sekunden seit dem Sturz: so lange fällt man, dann fängt der Retter einen auf,
// trägt einen zurück über den Weg und setzt einen ab. Das kostet gut drei Sekunden.
const STURZ = { fall: 0.75, halt: 1.15, flug: 2.6, ab: 3.0 };
const ZURUF = { klippe: 'Vorsicht, Abgrund!', steil: 'Festhalten – steil bergab!', schlucht: 'Achtung, enge Kurve!', kehren: 'Achtung, Serpentinen!' };
const RETTER_RUF = { wolke: 'Die Wolke hilft!', geist: 'Huuuh – gerettet!', ufo: 'Hochgebeamt!', teppich: 'Der Teppich hilft!', blase: 'Blubb – gerettet!' };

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
  lampe.intensity = T.lampe || 0;
  schwerkraft = FAHR.schwerkraft * (level.schwerkraft ?? 1);
  welt = buildWorld(scene, T);
  const tempo = Math.sqrt((FAHR.hangkraft * level.bahn.gefaelle) / FAHR.luft);
  hind = buildObstacles(scene, level, { tempo, schwerkraft, absprung });
  // Wimpelketten über dem Weg – aber nicht dort, wo man nach einer Schanze noch in der Luft ist
  const flug = ((2 * absprung(tempo + 8) * FAHR.schanzenSchwung) / schwerkraft) * (tempo + 8) + 15;
  welt.schmuecke(hind.list.filter((o) => o.typ === 'rampe').map((o) => [o.d - 10, o.d + flug]));
  if (retter) {
    scene.remove(retter);
    retter.traverse((o) => o.geometry?.dispose());
  }
  retter = buildRetter(T.retter);
  scene.add(retter);
  for (const f of figuren) {
    f.muetze(T.muetze);
    f.helm(T.helm);
    f.fahrzeug(T.fahrzeug);
  }
  aussortiert = true;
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
let stuerze = 0;
let gruss = 3; // Sekunden, bis am Start wieder jemand von sich aus winkt
let rennen = !params.has('solo') && localStorage.getItem('bergabflitzer.rennen') !== 'aus'; // fahren die anderen mit?
let stupsT = 0; // Sekunden, bis der nächste Stups unter Fahrern wieder zu hören ist
const zaehler = {};
let rakete = ''; // beim Countdown: '' = noch nicht gedrückt, 'ja' = genau getroffen, 'frueh' = verspielt
let zielPlatz = 0;

// Bestzeit und beste Wertung merkt sich der Browser je Level
const bestzeit = (id = level.id) => parseFloat(localStorage.getItem(`bergabflitzer.best.${id}`) || '0');
const bestnote = (id = level.id) => parseInt(localStorage.getItem(`bergabflitzer.note.${id}`) || '0', 10);

function reset() {
  Object.assign(pl, {
    x: startX(figur), z: REIHE.z, y: base(-REIHE.z), heading: 0, speed: 0, hop: 0, vhop: 0, grounded: true,
    steer: 0, bumpT: 0, invuln: 0, rampe: null, wieseT: 0, squash: 0, pfuetzeT: 0, baumT: 0, staubT: 0, schlingerT: 0,
    turboT: 0, schubT: 0, trick: 0, trickT: 0, trickDauer: 1, schild: 0, schildSterne: 0, imBach: false, plankeT: 0,
    sturz: null, wandT: 0, wuschT: 0, ab: null, sog: false, sogT: 0, sogAus: 0, kette: 0, ketteT: 0, landeSchub: false, schwung: false, trickMal: 1, drift: 0, driftT: 0, driftStufe: 0, driftSeite: 1, driftEin: 0, driftAus: 0, quietschT: 0, duck: 0, brems: 0, bremsT: 0,
  });
  gegner.leer();
  retterWeg = 0;
  retter.visible = false;
  stuerze = 0;
  for (const bl of blasen) bl.ein = bl.platzt = 0;
  zeit = sterne = rempler = 0;
  sternSerie = 0;
  for (const k of Object.keys(zaehler)) delete zaehler[k];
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
  $('namen').hidden = false;
  camDa = false;
  zeichneLevelWahl();
  markiereFigur();
  ton.musik(false);
}

// ---------- Wer fährt? ----------
const hex = (farbe) => '#' + farbe.toString(16).padStart(6, '0');
$('namen').insertAdjacentHTML(
  'beforeend',
  figuren.map((f, i) => `<div class="name-ort"><button class="name-schild" data-nr="${i}">${f.def.name}</button></div>`).join(''),
);
const namenOrte = [...document.querySelectorAll('.name-ort')];

function markiereFigur() {
  namenOrte.forEach((el, i) => el.firstChild.classList.toggle('gewaehlt', figuren[i] === figur));
  // der kleine Kopf an der Fortschrittsleiste bekommt Haar- und Hautfarbe der Figur
  $('fortschritt-kind').style.background = `linear-gradient(${hex(figur.def.haar)} 46%, ${hex(figur.def.haut)} 46%)`;
}

/** Figur auswählen – sie winkt zur Begrüßung. */
function waehleFigur(nr) {
  if (state !== 'menu' || !figuren[nr]) return;
  figur = figuren[nr];
  localStorage.setItem('bergabflitzer.figur', figur.def.id);
  pl.x = startX(figur);
  figur.winke();
  ton.start();
  ton.sfx.hallo();
  markiereFigur();
}
$('namen').addEventListener('click', (e) => {
  const schild = e.target.closest('.name-schild');
  if (schild) waehleFigur(+schild.dataset.nr);
});
// Antippen der Figur selbst: getroffen ist, wessen Umriss im Bild unter dem Finger liegt
$('spiel').addEventListener('pointerdown', (e) => {
  if (state !== 'menu') return;
  let treffer = -1;
  let nah = 1e9;
  figuren.forEach((f, i) => {
    const b = f.bild;
    if (!b || e.clientY < b.oben - 12 || e.clientY > b.unten + 16) return;
    const dx = Math.abs(e.clientX - b.x);
    if (dx < b.breit && dx < nah) {
      nah = dx;
      treffer = i;
    }
  });
  if (treffer >= 0) waehleFigur(treffer);
});

const _v = new THREE.Vector3();
/** Schiebt die Namensschilder über die Köpfe und merkt sich, wo jede Figur im Bild steht. */
function namenAnzeige() {
  const W = innerWidth;
  const H = innerHeight;
  camera.updateMatrixWorld();
  let ganzUnten = 0;
  let mitte = 0;
  figuren.forEach((f, i) => {
    const x = startX(f) + f.stand.x;
    const z = REIHE.z + f.stand.z;
    const y = height(x, z);
    _v.set(x, y, z).project(camera);
    const ux = (_v.x * 0.5 + 0.5) * W;
    const uy = (-_v.y * 0.5 + 0.5) * H;
    _v.set(x, y + f.stand.hoch, z).project(camera);
    const ox = (_v.x * 0.5 + 0.5) * W;
    const oy = (-_v.y * 0.5 + 0.5) * H;
    f.bild = { x: (ux + ox) / 2, oben: oy, unten: uy, breit: ((uy - oy) / f.stand.hoch) * 0.75 };
    namenOrte[i].style.transform = `translate(${ox.toFixed(1)}px, ${(oy - 4).toFixed(1)}px) translate(-50%, -100%)`;
    ganzUnten = Math.max(ganzUnten, uy);
    mitte += ux / figuren.length;
  });
  // die Frage steht unter den Füßen, auf der Startlinie
  $('wer').style.transform = `translate(${mitte.toFixed(1)}px, ${(ganzUnten + 12).toFixed(1)}px) translate(-50%, 0)`;
}

/** Die Karten zur Auswahl des Levels, mit Bestzeit und bester Wertung. */
function zeichneLevelWahl() {
  const sterne = (l) => `<span class="note">${'★'.repeat(bestnote(l.id))}<i>${'★'.repeat(3 - bestnote(l.id))}</i></span>`;
  const zeit = (l) => (bestzeit(l.id) ? fmtZeit(bestzeit(l.id)) : 'neu');
  $('level-wahl').innerHTML = LEVEL.map(
    (l, i) =>
      `<button class="karte${l === level ? ' gewaehlt' : ''}" data-nr="${i}" title="${l.name}"><span class="bild">${l.symbol}</span><span class="name">${l.name}</span><span class="rekord">${sterne(l)}<span class="zeit">${zeit(l)}</span></span></button>`,
  ).join('');
  // auf dem Handy zeigen die Kacheln nur Bild und Sterne – der Name steht dann in dieser Zeile
  $('level-name').innerHTML = `${level.symbol} ${level.name} · ${bestzeit() ? `${sterne(level)} ${zeit(level)}` : 'noch nicht gefahren'}`;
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
  const ausMenu = state === 'menu';
  ton.start();
  if (TOUCH) {
    neigungStarten();
    wachBleiben();
    // Vollbild, damit die Adressleiste keinen Platz wegnimmt (das iPhone kann das nicht – dann eben ohne)
    if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
  }
  reset();
  // ?saat=7 lost die Fahrstile der Gegner immer gleich aus – zum Testen
  if (rennen) gegner.reset(figuren.filter((f) => f !== figur), startX, REIHE.z, +(params.get('saat') || (AUTO || FF ? 4711 : Date.now() % 100000)));
  if (ausMenu) {
    camDa = false; // Schnitt: die Kamera steht jetzt hinter dem Auto
    pl.squash = 0.7; // … und die Figur plumpst auf den Sitz
  }
  state = 'countdown';
  cd = 3.2;
  cdText = '';
  rakete = '';
  $('namen').hidden = true;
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
  // Wettrennen: Wer war schon vor einem da?
  const mit = gegner.liste.length;
  zielPlatz = mit ? gegner.platz(LEN) : 0;
  $('z-platz-zeile').hidden = !mit;
  $('z-titel').textContent = zielPlatz === 1 ? 'Gewonnen! 🏆' : 'Geschafft!';
  if (mit) {
    const sieger = gegner.liste.filter((g) => g.zeit !== null).sort((a, b) => a.zeit - b.zeit)[0];
    $('z-platz').textContent = zielPlatz === 1 ? `1. von ${mit + 1} – Erster!` : `${zielPlatz}. von ${mit + 1} – ${sieger.name} hat gewonnen`;
  }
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
  else if (code === 'KeyG') schalteRennen();
  else if (/^Digit[1-9]$/.test(code)) waehleLevel(+code.slice(5) - 1);
  else if (code === 'ArrowLeft' || code === 'KeyA') waehleFigur(figuren.indexOf(figur) - 1);
  else if (code === 'ArrowRight' || code === 'KeyD') waehleFigur(figuren.indexOf(figur) + 1);
});
/** Wettrennen an oder aus – nur vor dem Start. */
function schalteRennen(an = !rennen) {
  if (state !== 'menu') return;
  rennen = an;
  localStorage.setItem('bergabflitzer.rennen', an ? 'an' : 'aus');
  zeigeRennen();
}
function zeigeRennen() {
  $('btn-rennen').textContent = rennen ? '🏁 Wettrennen: an' : '⏱ Wettrennen: aus';
  $('btn-rennen').classList.toggle('aus', !rennen);
}
$('btn-rennen').addEventListener('click', () => schalteRennen());
zeigeRennen();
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
  // am Abgrund hält er Abstand zur Kante und lenkt behutsamer
  const kante = [-1, 1].find((s) => randBei(d + 12, s)?.art === 'abgrund' || randBei(d, s)?.art === 'abgrund') || 0;
  for (const kand of [-3.1, -2.3, -1.15, 0, 1.15, 2.3, 3.1]) {
    let frei = 3;
    for (const o of hind.list) {
      if (!o.active || o.gut) continue;
      const dd = o.d - d;
      if (dd < -1 || dd > 34) continue;
      frei = Math.min(frei, Math.abs(kand - o.lat) - o.halfW - 0.5);
    }
    for (const g of gegner.liste) {
      const dd = g.d - d;
      if (dd > -1 && dd < 6 + pl.speed * 0.4 && g.speed < pl.speed + 1.5) frei = Math.min(frei, Math.abs(kand - g.lat) - 1.3);
    }
    const wert = Math.min(frei, 1.2) * 3 - Math.abs(kand - perp) * 0.25 - Math.abs(kand) * 0.1 - Math.max(0, kand * kante - 1.2) * 1.5;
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
  const weit = kante ? 0.35 : 0.55;
  const wunsch = pathAng + clamp((ziel - perp) * 0.22, -weit, weit);
  // in der Kehre lenkt er von vornherein so stark ein, wie die Kurve es verlangt
  const vorhalt = (kruemmung(d + pl.speed * 0.12) * pl.speed) / (FAHR.lenken * (0.55 + 0.45 * clamp(pl.speed / 12, 0, 1)));
  return { st: clamp((wunsch - pl.heading) * 5 + vorhalt, -1, 1), sprung };
}

// ---------- Fahren ----------
function fahre(dt, steuerbar) {
  if (pl.sturz) return stuerzen(dt);
  let d = -pl.z;
  const dVor = d;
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

  // Driften: Wer die Drift-Taste hält (am Handy: den Finger nach dem Sprung) und dabei lenkt, rutscht mit dem Heck herum
  const halten = steuerbar && !AUTO && input.halten;
  const kurve = kruemmung(d);
  if (pl.drift) {
    if (!halten || pl.speed < DRIFT.abTempo - 3 || pl.schlingerT > 0 || (pl.grounded && !aufWeg)) driftEnde(!halten);
  } else if (halten && pl.grounded && !pl.rampe && aufWeg && pl.schlingerT <= 0 && pl.driftAus <= 0 && pl.speed > DRIFT.abTempo && Math.abs(st) > 0.35) {
    Object.assign(pl, { drift: Math.sign(st), driftSeite: Math.sign(st), driftT: 0, driftStufe: 0, quietschT: 0 });
    ton.sfx.drift();
  }

  // Haltung: geduckt geht es schneller, aber die Lenkung wird träger; aufgerichtet wird gebremst
  const selbst = steuerbar && !AUTO;
  pl.duck = damp(pl.duck, selbst && input.ducken && !input.bremsen && !pl.drift && pl.schlingerT <= 0 ? 1 : 0, HALTUNG.wechsel, dt);
  pl.brems = damp(pl.brems, selbst && input.bremsen ? 1 : 0, HALTUNG.wechsel, dt);

  // Lenken – in der Luft nur noch halb so stark
  pl.steer = damp(pl.steer, st, 10, dt);
  const dreh = FAHR.lenken * (pl.grounded ? 1 : 0.5) * (0.55 + 0.45 * clamp(pl.speed / 12, 0, 1)) * (1 - HALTUNG.duckLenken * pl.duck);
  let mit = 0; // Anteil der Kehre, den das Auto von selbst mitnimmt
  if (pl.drift) {
    // Im Drift pendelt sich das Auto auf eine Linie ein: Ohne Lenken trägt es einen langsam nach außen,
    // mit Lenken zieht es auf die Innenlinie, mit Gegenlenken nach außen. Das gilt schon im Sprung davor.
    const rein = clamp(pl.steer * pl.drift, -1, 1);
    const innen = clamp((pl.drift * DRIFT.linie - perp) * DRIFT.zieht, -DRIFT.rein, DRIFT.rein);
    const winkel = pl.drift * DRIFT.neutral * (1 - Math.abs(rein)) + (rein > 0 ? rein * innen : rein * pl.drift * DRIFT.raus);
    pl.heading = damp(pl.heading, pathAng + winkel, DRIFT.griff, dt);
    if (Math.sign(kurve) === pl.drift) mit = 1;
  }
  if (pl.drift && pl.grounded) {
    // Nur in der Kurve lädt sich der Schub auf: in der Kehre oder wo der Weg selbst sich biegt
    const biegung = (kurve + (Math.atan(frame(d + 2).s) - Math.atan(frame(d - 2).s)) / 4) * pl.speed * pl.drift;
    pl.driftT += clamp(biegung / DRIFT.laden, 0, 1) * dt;
    const stufe = pl.driftT >= DRIFT.stufe[2] ? 2 : pl.driftT >= DRIFT.stufe[1] ? 1 : 0;
    if (stufe > pl.driftStufe) {
      pl.driftStufe = stufe;
      ton.sfx.driftStufe(stufe);
    }
    pl.quietschT -= dt;
    if (pl.quietschT <= 0) {
      pl.quietschT = 0.28;
      ton.sfx.quietsch();
    }
    // Staub von den Hinterrädern – sobald der Schub geladen ist, sprühen farbige Funken
    const quer = pl.heading + pl.drift * DRIFT.quer;
    const farben = DRIFT.funken[pl.driftStufe] || level.thema.staub.weg;
    for (const seite of [-1, 1])
      partikel.spawn(pl.x - Math.sin(quer) * 0.55 + Math.cos(quer) * 0.32 * seite, pl.y + 0.12, pl.z + Math.cos(quer) * 0.55 + Math.sin(quer) * 0.32 * seite,
        -Math.sin(pl.heading) * 2 + (Math.random() - 0.5) * 2, 1 + Math.random() * (pl.driftStufe ? 2.5 : 1.2), Math.cos(pl.heading) * 2 + (Math.random() - 0.5) * 2, {
          color: farben[Math.floor(Math.random() * farben.length)], size: pl.driftStufe ? 0.11 : 0.13, life: pl.driftStufe ? 0.4 : 0.5, g: pl.driftStufe ? 7 : 2,
        });
  } else if (pl.drift) {
    // im Sprung vor dem Drift: nichts weiter
  } else if (pl.schlingerT > 0) {
    // Auf Öl: das Auto pendelt hin und her und lässt sich kaum lenken
    const k = Math.min(1, pl.schlingerT / 0.4);
    pl.heading += (pl.steer * dreh * 0.3 + Math.sin(pl.schlingerT * FAHR.schlingerTakt) * FAHR.schlingerStark * k) * dt;
  } else {
    pl.heading += pl.steer * dreh * dt;
    if (Math.abs(st) < 0.1 && pl.grounded) pl.heading = damp(pl.heading, pathAng, FAHR.ausrichten, dt);
  }
  // In einer Kehre dreht sich die Strecke unter dem Auto weg: Wer nicht einlenkt, fährt geradeaus in die Leitplanke
  pl.heading -= kurve * pl.speed * Math.cos(pl.heading) * (1 - mit) * dt;
  pl.heading = clamp(pl.heading, pathAng - 1.0, pathAng + 1.0);
  pl.driftEin = damp(pl.driftEin, pl.drift ? 1 : 0, 9, dt);
  pl.driftAus -= dt;

  // Windschatten: dicht hinter einem Mitfahrer bremst die Luft weniger – und nach einer Weile zündet ein Schub
  pl.sog = false;
  if (steuerbar && BONUS.an && pl.speed > 12)
    for (const g of gegner.liste) {
      const dd = g.d - d;
      if (g.zeit === null && dd > BONUS.sogNah && dd < BONUS.sogWeit && Math.abs(g.lat - perp) < BONUS.sogBreit) pl.sog = true;
    }
  pl.sogAus -= dt;
  if (pl.sog && pl.sogAus <= 0) {
    pl.sogT += dt;
    if (pl.sogT >= BONUS.sogLaden) {
      pl.sogT = 0;
      pl.sogAus = BONUS.sogPause;
      belohne('Windschatten!', BONUS.sogSchub, BONUS.sogStoss);
    }
  } else pl.sogT = Math.max(0, pl.sogT - dt * 2);
  // Die Schwung-Kette reißt, wenn zu lange nichts dazukommt oder man neben dem Weg landet
  pl.ketteT -= dt;
  if (pl.kette && (pl.ketteT <= 0 || pl.wieseT > 0.6)) pl.kette = 0;

  // Tempo: der Hang zieht, Luft und Untergrund bremsen
  const gefaelle = slopeAt(d) * Math.cos(pl.heading);
  const luft = FAHR.luft * (pl.sog ? BONUS.sogLuft : 1) * (1 - BONUS.ketteLuft * Math.min(pl.kette, BONUS.ketteMax)) * (1 - HALTUNG.duckLuft * pl.duck + HALTUNG.bremsLuft * pl.brems);
  let acc = FAHR.hangkraft * (gefaelle > 0 ? 1 + HALTUNG.duckHang * pl.duck : 1) * gefaelle - luft * pl.speed * pl.speed;
  if (pl.grounded) acc -= HALTUNG.bremse * pl.brems * clamp((pl.speed - HALTUNG.bremsBis) / 3, 0, 1);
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

  // Besondere Abschnitte: ein Zuruf beim Hineinfahren. Felswände halten das Auto auf dem Weg, am Abgrund fällt man hinunter.
  const ab = abschnittBei(d);
  if (ab !== pl.ab) {
    pl.ab = ab;
    if (ab && steuerbar) rufe(ZURUF[ab.art]);
  }
  const rand = randBei(d, perp);
  pl.wandT -= dt;
  if (rand?.art === 'wand') {
    // am Anfang und Ende des Abschnitts öffnet sich die Wand wie ein Trichter
    const grenze = HALF_W - 0.35 + (1 - rand.w) * 7;
    if (Math.abs(perp) > grenze) {
      perp = Math.sign(perp) * Math.max(grenze, Math.abs(perp) - 25 * dt);
      pl.x = f.c + perp / f.n;
      pl.heading = damp(pl.heading, Math.atan(f.s), 6, dt); // an der Wand entlang
      pl.speed *= Math.exp(-0.45 * dt); // Schrammen bremst ein wenig
      if (pl.drift) driftEnde(false); // … und der Drift ist dahin
      if (pl.wandT <= 0 && pl.speed > 5 && pl.grounded) {
        pl.wandT = 0.3;
        ton.sfx.schramm();
        partikel.burst(5, pl.x + Math.sign(perp) * 0.5, pl.y + 0.4, pl.z, 2.5, 2.5, { colors: [0xffffff, 0xffd42a, level.thema.fels ?? 0xa9a297], size: 0.1, life: 0.4, g: 8 });
      }
    }
  } else if (rand?.art === 'abgrund' && steuerbar && rand.w > 0.35 && Math.abs(perp) > KANTE.ab + 0.3) {
    return sturzBeginn(d, f, perp, dirX, dirZ);
  }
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
  // Unten in der Schlucht: durch den Bach – im Winter über das Eis, auf der Vulkaninsel über Lava
  const { eis, lava, ruf: bachRuf = 'Platsch!', spritzer: bachSpritzer = [0x79cdfc, 0xc4ecff, 0xffffff] } = level.thema.wasser;
  let obenauf = false; // Eis trägt, von der Lava prallt man ab
  if (br && !aufBruecke && (eis || lava) && pl.y < br.wasser) {
    pl.y = br.wasser;
    obenauf = true;
  }
  const imBach = !!br && !aufBruecke && pl.grounded && (obenauf || pl.y < br.wasser);
  if (imBach) {
    if (!pl.imBach) {
      if (eis) {
        pl.schlingerT = FAHR.schlingerDauer;
        ton.sfx.rutsch();
        rufe('Glatteis!');
      } else if (lava) {
        // Heiß! Das Auto hüpft von selbst wieder hoch – so hopst man über den Lavastrom
        pl.grounded = false;
        pl.vhop = 7.5;
        pl.rampe = null;
        pl.speed *= 0.85;
        ton.sfx.zisch();
        rufe('Heiß! Heiß!');
        partikel.burst(26, pl.x, br.wasser + 0.1, pl.z, 4, 6, { colors: [0xff7a1f, 0xffd23a, 0xff4a1a], size: 0.14, life: 0.7, g: 12 });
      } else {
        pl.speed *= 0.6;
        ton.sfx.platsch();
        rufe(bachRuf);
        partikel.burst(30, pl.x, br.wasser + 0.1, pl.z, 4, 7, { colors: bachSpritzer, size: 0.14, life: 0.8, g: 16 });
      }
    } else if (!eis && !lava && pl.staubT <= 0.02 && pl.speed > 2) {
      partikel.burst(3, pl.x, br.wasser + 0.1, pl.z, 2, 3, { colors: bachSpritzer, size: 0.1, life: 0.5, g: 14 });
    }
  }
  pl.imBach = imBach;

  // Springen, Schanzen, Landen
  const rf = hind.rampFloor(pl.x, pl.z);
  if (pl.grounded) {
    if (rf) {
      pl.hop = rf.h;
      pl.rampe = rf;
      // Auf der Schanze abspringen: Der Sprung kommt obendrauf – an der Kante geht es dann noch höher hinaus
      if (sprung && !pl.schwung) {
        pl.schwung = true;
        input.jumpBuf = 0;
        ton.sfx.sprung();
      }
    } else if (pl.rampe && pl.rampe.p > 0.55) {
      pl.grounded = false; // über die Kante der Schanze hinaus
      pl.vhop = absprung(pl.speed) * (pl.schwung ? FAHR.schanzenSchwung : 1);
      // Kunststück: einmal um die eigene Achse (mit Schwung zweimal), genau so lange, wie der Flug dauert
      pl.trick = Math.random() < 0.5 ? -1 : 1;
      pl.trickMal = pl.schwung ? 2 : 1;
      pl.landeSchub = pl.schwung; // wer so abspringt, bekommt bei der Landung noch einen Schub
      pl.trickT = 0;
      pl.trickDauer = (pl.vhop + Math.sqrt(pl.vhop * pl.vhop + 2 * schwerkraft * pl.hop)) / schwerkraft;
      pl.rampe = null;
      ton.sfx.schanze();
      if (steuerbar) {
        ton.sfx.juhu();
        rufe(pl.schwung ? 'Super-Sprung!' : 'Juhuu!');
      }
      pl.schwung = false;
    } else {
      pl.hop = 0;
      pl.rampe = null;
      pl.schwung = false;
    }
    if (pl.grounded && sprung && !pl.rampe) {
      pl.grounded = false;
      pl.vhop = FAHR.sprung;
      pl.rampe = null;
      input.jumpBuf = 0;
      ton.sfx.sprung();
    }
  } else {
    pl.vhop -= schwerkraft * dt;
    pl.hop += pl.vhop * dt;
    pl.trickT += dt;
    const boden = rf ? rf.h : 0;
    if (pl.hop <= boden && pl.vhop <= 0) {
      pl.trick = 0;
      pl.squash = clamp(-pl.vhop / 12, 0.25, 1);
      camFederV -= clamp(-pl.vhop, 0, 16) * KAMERA.feder; // die Kamera sackt mit durch
      pl.hop = boden;
      pl.vhop = 0;
      pl.grounded = true;
      ton.sfx.landung();
      partikel.burst(8, pl.x, pl.y + 0.15, pl.z, 3, 1.5, { colors: aufWeg ? STAUB.weg : STAUB.abseits, size: 0.14, life: 0.45, g: 3 });
      if (pl.landeSchub && steuerbar && BONUS.an && aufWeg) belohne('Super-Landung!', BONUS.landeSchub, BONUS.landeStoss);
      pl.landeSchub = false;
    }
  }

  // Hindernisse
  let vorbei = false;
  let knapp = ''; // 'knapp' = haarscharf daneben vorbei, 'drueber' = darüber hinweggesprungen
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
      // Wasser, Öl, Matsch, Eis, Lava: nur wer am Boden hindurchfährt, bekommt es ab – drüberspringen hilft
      if (pl.grounded && pl.pfuetzeT <= 0 && Math.hypot(pl.x - o.x, pl.z - o.z) < o.r) {
        pl.pfuetzeT = 0.8;
        const L = LACHEN[o.kind];
        const spritzer = { size: 0.13, life: 0.7, g: 16, colors: L.spritzer };
        rufe(L.ruf);
        if (L.wirkung === 'rutsch') {
          pl.schlingerT = FAHR.schlingerDauer;
          pl.speed *= 0.92;
          ton.sfx.rutsch();
          partikel.burst(12, pl.x, pl.y + 0.2, pl.z, 3, 3, spritzer);
        } else if (L.wirkung === 'matsch') {
          pl.speed *= 0.5;
          ton.sfx.platsch(true);
          partikel.burst(26, pl.x, pl.y + 0.2, pl.z, 4, 6, spritzer);
        } else if (L.wirkung === 'heiss') {
          // Lavafleck: Das Auto macht vor Schreck einen Satz in die Luft
          pl.speed *= 0.85;
          pl.grounded = false;
          pl.vhop = 6.5;
          pl.rampe = null;
          ton.sfx.zisch();
          partikel.burst(22, pl.x, pl.y + 0.2, pl.z, 4, 6, spritzer);
        } else if (L.wirkung === 'hoch') {
          // Blubberquelle: Die Blasen tragen das Auto ein Stück nach oben – Tempo kostet das nicht
          pl.grounded = false;
          pl.vhop = 9.5;
          pl.rampe = null;
          ton.sfx.blubb();
          partikel.burst(26, pl.x, pl.y + 0.2, pl.z, 3, 7, { ...spritzer, g: -3, life: 1.0 });
        } else {
          pl.speed *= 0.78;
          ton.sfx.platsch();
          partikel.burst(22, pl.x, pl.y + 0.2, pl.z, 4, 6, spritzer);
        }
      }
      continue;
    }
    if (o.d > dVor && o.d <= d) {
      // gerade daran vorbei – wie viel Luft war dazwischen?
      if (Math.abs(pl.x - o.x) < 3.2) vorbei = true;
      let frei = 1e9;
      for (const c of o.circles) frei = Math.min(frei, Math.abs(pl.x - c.x) - c.r - FAHR.radius);
      if (frei <= 0 && pl.hop > o.h) knapp = 'drueber';
      else if (frei > 0 && frei < BONUS.knapp) knapp = 'knapp';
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

  // Knapp vorbei oder drüber weg: Das gibt einen kleinen Schub – außer man hat gerade erst angerempelt
  if (knapp && steuerbar && BONUS.an && pl.invuln <= 0 && pl.speed > 10) {
    if (knapp === 'knapp') belohne('Knapp!', BONUS.knappSchub, BONUS.knappStoss, true);
    else belohne('Drüber!', BONUS.drueberSchub, BONUS.drueberStoss, true);
  }

  // Was nah vorbeizieht, rauscht: Hindernisse, an denen man vorbeikommt, und die Wimpelketten über dem Weg
  pl.wuschT -= dt;
  if (steuerbar && pl.speed > 13 && pl.wuschT <= 0) {
    if (vorbei && pl.invuln <= 0) {
      pl.wuschT = 0.12;
      ton.sfx.vorbei(clamp(pl.speed / 28, 0.5, 1.1));
    } else if (welt.tore.some((td) => td > dVor && td <= d)) {
      pl.wuschT = 0.12;
      ton.sfx.tor();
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
          pl.kette = 0;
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
    // im Flug reicht man weiter nach oben und unten – sonst fliegt man bei vollem Tempo über die Sterne hinweg
    if (Math.hypot(pl.x - s.x, pl.z - s.z) < 1.35 && Math.abs(s.h - (pl.hop + 0.7)) < (pl.grounded ? 1.4 : 3.4)) {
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

  // Staub, Grasbüschel oder Schnee – und eine Flamme aus der Düse, solange der Turbo schiebt:
  // innen hell und heiß, außen orange; am Anfang schlägt sie am weitesten heraus.
  // Die Flamme fährt mit dem Auto mit (sonst bliebe sie als Wolke vor der Kamera stehen).
  pl.staubT -= dt;
  if (pl.turboT > 0) {
    const kraft = clamp(pl.turboT / 0.6, 0.35, 1);
    for (let i = 0; i < 4; i++) {
      const kern = i === 0;
      const breit = kern ? 0.15 : 0.5;
      partikel.spawn(pl.x - dirX * 0.9 + (Math.random() - 0.5) * breit, pl.y + pl.hop + 0.35, pl.z - dirZ * 0.9 + (Math.random() - 0.5) * breit,
        dirX * (pl.speed - 4 - 6 * kraft) + (Math.random() - 0.5) * 1.6, 0.2 + Math.random() * 1.2, dirZ * (pl.speed - 4 - 6 * kraft) + (Math.random() - 0.5) * 1.6, {
          color: kern ? 0xffffff : [0xfff27a, 0xffc93c, 0xff7a2e][Math.floor(Math.random() * 3)],
          size: (kern ? 0.13 : 0.15) + 0.1 * kraft * Math.random(), life: kern ? 0.2 : 0.26 + 0.14 * kraft, g: -2, drag: 0,
        });
    }
  }
  // Bremsen: Die Füße schleifen über den Boden und wirbeln Staub auf
  if (pl.brems > 0.5 && pl.grounded && pl.speed > HALTUNG.bremsBis + 1) {
    pl.bremsT -= dt;
    if (pl.bremsT <= 0) {
      pl.bremsT = 0.14;
      ton.sfx.bremse();
    }
    const farben = aufWeg ? STAUB.weg : STAUB.abseits;
    for (const seite of [-1, 1])
      partikel.spawn(pl.x + Math.cos(pl.heading) * 0.46 * seite + dirX * 0.2, pl.y + 0.1, pl.z + Math.sin(pl.heading) * 0.46 * seite + dirZ * 0.2,
        dirX * 3 + (Math.random() - 0.5) * 2, 0.6 + Math.random() * 1.2, dirZ * 3 + (Math.random() - 0.5) * 2, {
          color: farben[Math.floor(Math.random() * farben.length)], size: 0.13, life: 0.4, g: 2,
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

  // im Windschatten heult der Fahrtwind immer höher, bis der Schub zündet
  ton.rollen(pl.speed, aufWeg, pl.grounded, Math.max(clamp(pl.turboT / 0.5, 0, 1), (pl.sogT / BONUS.sogLaden) * 0.8, pl.duck * 0.3));
  if (steuerbar && d >= LEN) imZiel();
}

/** Der Drift ist vorbei. Wer selbst losgelassen hat, bekommt den aufgeladenen Schub. */
function driftEnde(belohnt) {
  const stufe = belohnt ? pl.driftStufe : 0;
  pl.drift = 0;
  pl.driftStufe = 0;
  if (!belohnt) pl.driftAus = DRIFT.pause;
  if (!stufe) return;
  belohne(stufe > 1 ? 'Super-Drift!' : 'Drift!', DRIFT.schub[stufe], DRIFT.stoss[stufe], false, DRIFT.funken[stufe], 10 + stufe * 6);
}

/**
 * Schub als Belohnung: kurz Turbo und sofort etwas Tempo. Kommt der nächste, bevor die Kette reißt, zählt sie
 * eins weiter (das steht dann hinter dem Zuruf: „Knapp! ×3“). klein = nur ein Zischen statt der Düse.
 */
function belohne(text, schub, stoss, klein = false, farben = [0xfff27a, 0xffc93c, 0xffffff], funken = klein ? 6 : 14) {
  zaehler[text] = (zaehler[text] || 0) + 1;
  zaehler.kette = Math.max(zaehler.kette || 0, pl.kette + 1);
  pl.turboT = Math.max(pl.turboT, schub);
  pl.speed += stoss;
  if (BONUS.an) {
    pl.kette = pl.kette + 1;
    pl.ketteT = BONUS.ketteZeit;
  }
  if (klein) ton.sfx.knapp(Math.min(pl.kette, 8));
  else ton.sfx.turbo();
  rufe(pl.kette > 1 ? `${text} ×${pl.kette}` : text);
  partikel.burst(funken, pl.x, pl.y + pl.hop + 0.3, pl.z, 4, 3, { colors: farben, size: klein ? 0.1 : 0.13, life: 0.5, g: 6 });
}

/** Über die Kante: Das Auto fällt in den Abgrund. */
function sturzBeginn(d, f, perp, dirX, dirZ) {
  const seite = Math.sign(perp);
  const zielD = d + 5; // dort wird man wieder abgesetzt
  const ziel = posAt(zielD, 0);
  const v = Math.min(pl.speed, 16) * 0.5;
  pl.y = base(d) + pl.hop;
  pl.sturz = {
    t: 0, seite, roll: 0, von: null,
    // weiter in Fahrtrichtung und dazu ein Stück von der Kante weg
    vx: dirX * v + seite * f.n * 5, vy: Math.max(0, pl.vhop), vz: dirZ * v + seite * f.s * f.n * 5,
    ziel: { x: ziel.x, y: base(zielD), z: ziel.z, yaw: Math.atan(frame(zielD).s) },
    // die Kamera schwebt über die Kante hinaus und schaut hinunter
    kamera: new THREE.Vector3(pl.x - dirX * 5 + seite * f.n * 1.5, pl.y + 6.5, pl.z - dirZ * 5 + seite * f.s * f.n * 1.5),
  };
  Object.assign(pl, { hop: 0, vhop: 0, grounded: false, rampe: null, trick: 0, schlingerT: 0, turboT: 0, bumpT: 1, drift: 0, kette: 0, sogT: 0, landeSchub: false });
  stuerze++;
  retterWeg = 0;
  ton.sfx.fall();
  rufe('Ooooh!');
}

/** Fallen, aufgefangen werden, zurück auf den Weg – solange lässt sich nicht lenken, und die Uhr läuft weiter. */
function stuerzen(dt) {
  const S = pl.sturz;
  S.t += dt;
  input.jumpBuf = 0;
  pl.speed = damp(pl.speed, 0, 3, dt);
  if (S.t < STURZ.fall) {
    S.vy -= schwerkraft * dt;
    pl.x += S.vx * dt;
    pl.y = Math.max(pl.y + S.vy * dt, height(pl.x, pl.z) + 0.2);
    pl.z += S.vz * dt;
    S.roll += S.seite * 4.5 * dt;
  } else {
    if (!S.von) {
      // aufgefangen – das Auto dreht sich auf dem kürzesten Weg wieder gerade
      S.von = { x: pl.x, y: pl.y, z: pl.z, heading: pl.heading, roll: S.roll, gerade: Math.round(S.roll / (Math.PI * 2)) * Math.PI * 2 };
      pl.squash = 1;
      ton.sfx.rettung();
      rufe(RETTER_RUF[level.thema.retter] || 'Gerettet!');
      partikel.burst(18, pl.x, pl.y + 0.3, pl.z, 4, 3, { colors: [0xffffff, 0xfff3a0, 0xbdf3ff], size: 0.12, life: 0.6, g: 3 });
    }
    const V = S.von;
    const k = smoothstep(STURZ.halt, STURZ.flug, S.t);
    // erst hinauf, dann hinüber – sonst ginge es mitten durch die Felskante
    const kHoch = smoothstep(0, 0.6, k);
    const kQuer = smoothstep(0.3, 1, k);
    const federn = S.t < STURZ.halt ? -Math.sin(((S.t - STURZ.fall) / (STURZ.halt - STURZ.fall)) * Math.PI) * 0.5 : 0;
    const schwebt = 1.3 * (1 - smoothstep(STURZ.flug, STURZ.ab, S.t)); // so hoch über dem Weg, bis abgesetzt wird
    pl.x = lerp(V.x, S.ziel.x, kQuer);
    pl.y = lerp(V.y, S.ziel.y + schwebt, kHoch) + federn;
    pl.z = lerp(V.z, S.ziel.z, kQuer);
    pl.heading = lerp(V.heading, S.ziel.yaw, kQuer);
    S.roll = lerp(V.roll, V.gerade, smoothstep(STURZ.fall, STURZ.halt + 0.3, S.t));
    if (S.t >= STURZ.ab) {
      pl.sturz = null;
      Object.assign(pl, { x: S.ziel.x, y: S.ziel.y, z: S.ziel.z, heading: S.ziel.yaw, speed: 4, hop: 0, vhop: 0, grounded: true, invuln: 1.5, schubT: 0.9, squash: 0.6 });
      retterWeg = 0.45;
      ton.sfx.landung();
    }
  }
  ton.rollen(0, true, false);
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
  pl.drift = 0;
  pl.kette = 0; // ein Rempler – und der ganze Schwung ist dahin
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
const _wo = {};
let camYaw = 0;
let camTempo = 0;
let camDa = false;
let camRoll = 0; // so weit liegt die Kamera gerade in der Kurve (rad)
let camRuck = 0; // 1 = der Schub hat gerade eingesetzt; klingt in einer knappen Sekunde ab
let camFeder = 0; // so weit ist sie nach einer Landung durchgesackt (Meter) …
let camFederV = 0; // … und so schnell bewegt sie sich dabei
let turboVor = 0;
const versatz = new THREE.Vector2(); // so weit ist die Bildmitte verschoben (Pixel)
const versatzZiel = new THREE.Vector2();

/** Höhe dessen, worauf man an dieser Stelle fährt: auf der Brücke die Planken, sonst der Boden. */
function fahrbahn(x, z) {
  if (brueckeBei(-z)) {
    const f = frame(-z);
    if (Math.abs((x - f.c) * f.n) < HALF_W + 0.5) return base(-z);
  }
  return height(x, z);
}

function kamera(dt) {
  const jubel = state === 'finish' && zielT > 1.1;
  const menu = state === 'menu' || jubel;
  const W = innerWidth;
  const H = innerHeight;
  let fov = 50;
  let rate = 3;
  let rollZiel = 0;
  let zittern = 0;
  versatzZiel.set(0, 0);
  // Setzt der Schub ein, gibt es einen Ruck: Das Auto schießt nach vorn, die Kamera kommt erst danach hinterher
  if (pl.turboT > turboVor + 0.2) camRuck = Math.max(camRuck, clamp((pl.turboT - turboVor) / 0.9, 0.35, 1)); // ein kleiner Schub ruckt nur wenig
  turboVor = pl.turboT;
  camRuck = damp(camRuck, 0, 2.6, dt);
  if (state === 'menu') {
    // Vor dem Start: Blick von vorn auf alle vier – in dem Teil des Bildes, den die Tafel frei lässt
    const tafel = $('start').getBoundingClientRect();
    const quer = W > H;
    const fx0 = quer ? Math.min(tafel.right + 6, W * 0.72) : 0;
    const fy0 = quer ? 0 : Math.min(tafel.bottom + 6, H * 0.78);
    const fw = W - fx0;
    const fh = H - fy0;
    versatzZiel.set(fx0 + fw / 2 - W / 2, fy0 + fh / 2 - H / 2);
    fov = 36;
    const tan = Math.tan((fov * Math.PI) / 360);
    const breit = REIHE.abstand * (figuren.length - 1) + 1.9; // so viel muss ins Bild passen (Meter)
    const hoch = 4.0;
    const dist = Math.max((H * breit) / (2 * tan * fw), (H * hoch) / (2 * tan * fh));
    const a = Math.sin(t * 0.3) * 0.1;
    const zr = REIHE.z - 1.3;
    const yr = base(-zr);
    _blick.set(0.2, yr + 1.45, zr);
    _ziel.set(_blick.x + Math.sin(a) * dist, _blick.y + dist * 0.2, zr - Math.cos(a) * dist);
  } else if (jubel) {
    // Im Ziel schaut die Kamera die Figur von vorne an … und rückt sie zur Seite, neben die Tafel
    const a = -0.5 + Math.sin(t * 0.35) * 0.4;
    const sx = Math.sin(a);
    const sz = -Math.cos(a);
    const seit = W > H ? 1.5 : 0;
    _ziel.set(pl.x + sx * 4.4 + sz * seit, pl.y + 1.7, pl.z + sz * 4.4 - sx * seit);
    // Hochkant liegt die Tafel oben – dann rutscht die Figur im Bild nach unten
    _blick.set(pl.x + sz * seit, pl.y + (W > H ? 0.95 : 1.9), pl.z - sx * seit);
  } else if (pl.sturz) {
    // Beim Sturz bleibt die Kamera oben an der Kante und schaut dem Auto nach
    _ziel.copy(pl.sturz.kamera);
    _blick.set(pl.x, pl.y + 0.8, pl.z);
    fov = 60;
    rate = 4;
  } else {
    const pathAng = Math.atan(frame(-pl.z).s);
    camYaw = damp(camYaw, pl.heading * 0.55 + pathAng * 0.2, 5, dt);
    const bx = -Math.sin(camYaw);
    const bz = Math.cos(camYaw);
    // Je schneller, desto höher und weiter weg steht die Kamera – und desto weiter voraus schaut sie.
    // Das Tempo wird dafür geglättet, damit sie bei einem Rempler nicht ruckt.
    camTempo = damp(camTempo, pl.speed, 2, dt);
    const dist = KAMERA.abstand + camTempo * KAMERA.abstandJeTempo + camRuck * KAMERA.ruck - pl.brems * KAMERA.bremsNah;
    const hoch = KAMERA.hoehe + camTempo * KAMERA.hoeheJeTempo - pl.duck * KAMERA.ducken;
    const voraus = KAMERA.voraus + camTempo * KAMERA.vorausJeTempo;
    const tx = pl.x + bx * dist;
    const tz = pl.z + bz * dist;
    const ty = Math.max(pl.y + hoch + pl.hop * 0.45, fahrbahn(tx, tz) + 1.5);
    _ziel.set(tx, ty, tz);
    // Die Kamera zieht weich nach; ein Vorhalt gleicht aus, dass sie sonst bei Tempo zu weit zurückfällt
    const vor = (pl.speed / 9) * 0.7;
    _ziel.x += Math.sin(pl.heading) * vor;
    _ziel.z -= Math.cos(pl.heading) * vor;
    const vx = pl.x - bx * voraus;
    const vz = pl.z - bz * voraus;
    _blick.set(vx, fahrbahn(vx, vz) + 1.0 + pl.hop * 0.3, vz); // auf der Brücke den Planken folgen, nicht der Schlucht darunter
    fov = 58 + camTempo * 0.36 + clamp(pl.turboT / 0.5, 0, 1) * 6 + camRuck * KAMERA.ruckFov + pl.duck * KAMERA.duckFov; // beim Turbo reißt das Bild auf
    rate = state === 'countdown' ? 2.5 : 9;
    rollZiel = -(pl.steer * KAMERA.neigen * clamp(pl.speed / 18, 0, 1) + pl.driftSeite * pl.driftEin * KAMERA.neigenDrift);
    zittern = (pl.grounded ? 1 : 0.25) * KAMERA.zittern * clamp((pl.speed - KAMERA.zitternAb) / 10, 0, 1) + camRuck * 0.03;
    // Hochkant wäre das Bild seitlich sehr eng: Blickwinkel so weit öffnen, dass man den Weg noch in voller Breite sieht
    if (camera.aspect < 1.15) fov = Math.min(92, Math.max(fov, (2 * Math.atan(Math.tan(0.56) / camera.aspect) * 180) / Math.PI));
  }
  const neu = !camDa;
  if (neu) {
    camPos.copy(_ziel);
    camLook.copy(_blick);
    versatz.copy(versatzZiel);
    camDa = true;
    camRoll = camRuck = camFeder = camFederV = 0;
  }
  // Landung: nachsacken und zurückfedern
  camFederV += (-KAMERA.federHart * camFeder - KAMERA.federDaempf * camFederV) * dt;
  camFeder += camFederV * dt;
  const k = 1 - Math.exp(-rate * dt);
  camPos.lerp(_ziel, k);
  camLook.lerp(_blick, 1 - Math.exp(-(menu ? 3 : 12) * dt));
  // Gerechnet wird auf der geraden Strecke – in den Serpentinen liegt beides in der Welt woanders
  ort(camPos.x, camPos.z, _wo);
  camera.position.set(_wo.x, camPos.y + (menu || pl.sturz ? 0 : camFeder), _wo.z);
  if (zittern > 0) {
    // gleichmäßiges feines Rütteln – kein Würfeln wie beim Rempler
    camera.position.x += Math.sin(t * 53) * zittern;
    camera.position.y += Math.sin(t * 67 + 1) * zittern;
  }
  if (wackeln > 0) {
    camera.position.x += (Math.random() - 0.5) * wackeln;
    camera.position.y += (Math.random() - 0.5) * wackeln;
    wackeln = Math.max(0, wackeln - dt * 1.6);
  }
  ort(camLook.x, camLook.z, _wo);
  camera.lookAt(_wo.x, camLook.y, _wo.z);
  camRoll = damp(camRoll, rollZiel, 4, dt);
  if (Math.abs(camRoll) > 0.0005) camera.rotateZ(camRoll);
  if (Math.abs(camera.fov - fov) > 0.05) {
    camera.fov = neu ? fov : damp(camera.fov, fov, 4, dt);
    camera.updateProjectionMatrix();
  }
  // Bildmitte verschieben, damit die Aufstellung neben der Tafel steht und nicht dahinter
  versatz.lerp(versatzZiel, k);
  if (Math.abs(versatz.x) + Math.abs(versatz.y) > 0.5) camera.setViewOffset(W, H, -versatz.x, -versatz.y, W, H);
  else if (camera.view?.enabled) camera.clearViewOffset();
}

// ---------- Ein Zeitschritt ----------
function schritt(dt) {
  t += dt;

  if (state === 'countdown') {
    cd -= dt;
    // Raketenstart: kurz vor „Los!“ die Sprungtaste drücken. Wer zu früh drückt, hat ihn verspielt.
    if (input.jumpBuf > 0 && !rakete && BONUS.an && !AUTO) {
      if (cd <= 0.1 + BONUS.raketeFenster) rakete = 'ja';
      else if (cd <= 0.1 + BONUS.raketeZuFrueh) {
        rakete = 'frueh';
        rufe('Zu früh!');
      }
    }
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
      if (rakete === 'ja') belohne('Raketenstart!', BONUS.raketeSchub, BONUS.raketeTempo);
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

  // Die Mitfahrer rollen mit – und wer sich berührt, schiebt sich weg
  if (gegner.liste.length && (state === 'run' || state === 'finish')) {
    const fp = frame(-pl.z);
    Object.assign(spieler, { d: -pl.z, lat: (pl.x - fp.c) * fp.n, speed: pl.speed });
    gegner.update(dt, { hind, schwerkraft, spieler, gummi: state === 'run' && !params.has('ohnegummi') });
    stupsT -= dt;
    if (!pl.sturz)
      for (const g of gegner.liste) {
        // im Ziel bleibt die eigene Figur stehen, wo sie ist
        const dv = gegner.stoss(pl, g, state === 'run' ? 0.35 : 0, dt);
        // wer an einem anderen vorbeizieht (oder überholt wird), hört es rauschen
        const vorn = g.d > spieler.d;
        if (g.vorn !== undefined && vorn !== g.vorn && state === 'run' && Math.abs(g.speed - pl.speed) > 2.5 && Math.abs(g.lat - spieler.lat) < 3.5) {
          ton.sfx.vorbei(0.8);
          // haarscharf überholt, ohne sich zu berühren: auch das gibt den kleinen Schub
          if (!vorn && BONUS.an && Math.abs(g.lat - spieler.lat) < 1.9 && stupsT <= 0) belohne('Knapp!', BONUS.knappSchub, BONUS.knappStoss, true);
        }
        g.vorn = vorn;
        if (dv > 2 && stupsT <= 0 && state === 'run') {
          stupsT = 0.6;
          wackeln = Math.max(wackeln, 0.15);
          ton.sfx.stups();
          rufe('Hoppla!');
        }
      }
  }

  const d = -pl.z;
  hind.update(dt, t, d);
  partikel.update(dt);

  // Vor dem Start stehen alle neben ihren Autos. Danach fährt die gewählte Figur los, die anderen feuern sie an.
  const imMenu = state === 'menu';
  if (!imMenu) gegner.zeige(dt, t, d);
  for (const f of figuren) {
    if (f === figur && !imMenu) continue;
    if (!imMenu && gegner.liste.some((g) => g.figur === f)) continue; // fährt mit
    if (!imMenu && pl.z < -90) {
      f.root.visible = false; // längst außer Sicht
      continue;
    }
    const x = startX(f);
    const y = base(-REIHE.z);
    f.root.position.set(x, y, REIHE.z);
    f.root.rotation.set(0, 0, 0);
    const px = x + f.stand.x;
    const pz = REIHE.z + f.stand.z;
    f.steh(dt, {
      t, nick: -Math.atan(slopeAt(-REIHE.z)), dy: height(px, pz) - y, still: window.__spiel?.still,
      // nach dem Start drehen sich die anderen zum fahrenden Auto und jubeln
      jubel: !imMenu, zu: Math.atan2(px - pl.x, pz - pl.z),
    });
  }
  ring.visible = imMenu;
  if (imMenu) {
    const x = startX(figur) + figur.stand.x;
    const z = REIHE.z + figur.stand.z;
    ring.position.set(x, height(x, z) + 0.1, z);
    ring.rotation.set(-Math.PI / 2 - Math.atan(slopeAt(-z)), 0, 0);
    ring.scale.setScalar(1 + Math.sin(t * 5) * 0.06);
    // ab und zu winkt jemand von sich aus
    gruss -= dt;
    if (gruss <= 0) {
      gruss = 5 + Math.random() * 4;
      const andere = figuren.filter((f) => f !== figur);
      andere[Math.floor(Math.random() * andere.length)].winke();
    }
  }

  // Die fahrende Figur
  const r = figur.root;
  if (!imMenu) {
  r.position.set(pl.x, pl.y + pl.hop, pl.z);
  // Beim Schlingern dreht sich das Auto sichtbar quer
  r.rotation.y = -pl.heading + Math.sin(pl.schlingerT * FAHR.schlingerTakt + 1.2) * 0.55 * Math.min(1, pl.schlingerT / 0.4);
  r.rotation.y -= pl.driftSeite * DRIFT.quer * pl.driftEin; // im Drift steht das Auto quer
  // Kunststück nach der Schanze: eine ganze Drehung in der Luft
  if (pl.trick) r.rotation.y += pl.trick * pl.trickMal * Math.PI * 2 * smoothstep(0.1, 0.9, pl.trickT / pl.trickDauer);
  let nick = -Math.atan(slopeAt(d) * Math.cos(pl.heading));
  if (!pl.grounded) nick += clamp(pl.vhop * 0.035, -0.25, 0.35);
  else if (pl.rampe) nick += Math.atan(RAMPE.h / RAMPE.l);
  r.rotation.x = damp(r.rotation.x, nick, 14, dt);
  r.rotation.z = -pl.steer * 0.07 - pl.driftSeite * 0.1 * pl.driftEin + (pl.sturz ? pl.sturz.roll : 0); // im Sturz überschlägt es sich
  figur.update(dt, {
    t, speed: pl.speed, steer: pl.steer, grounded: pl.grounded, bumpT: pl.bumpT,
    squash: pl.squash, invuln: pl.invuln, push: pl.schubT > 0, jubel: state === 'finish' || pl.trick !== 0, duck: pl.duck, brems: pl.brems,
  });
  if (state === 'countdown') pl.squash = Math.max(0, pl.squash - dt * 5);
  }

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

  // Der Retter kommt kurz vor dem Auffangen heran (die Untertasse von oben, alle anderen von unten)
  if (pl.sturz) {
    const da = pl.sturz.t - (STURZ.fall - 0.4);
    retter.visible = da > 0;
    const fern = Math.max(0, STURZ.fall - pl.sturz.t) * 9;
    retter.position.set(pl.x, pl.y + (retter.userData.vonOben ? fern : -fern), pl.z);
    retter.rotation.y = -pl.heading;
    retter.scale.setScalar(clamp(da / 0.3, 0.01, 1));
  } else if (retterWeg > 0) {
    retterWeg -= dt;
    retter.position.y += (retter.userData.vonOben ? 9 : -2.5) * dt;
    retter.scale.setScalar(clamp(retterWeg / 0.45, 0.01, 1));
    retter.visible = retterWeg > 0;
  }
  if (retter.visible) retter.userData.update?.(t);

  schatten.visible = !imMenu && !pl.sturz;
  schatten.position.set(pl.x, pl.y + (pl.rampe ? pl.hop : 0) + 0.11, pl.z);
  schatten.rotation.set(-Math.PI / 2 - Math.atan(slopeAt(d)), 0, -pl.heading);
  const sk = 1 / (1 + pl.hop * 0.35);
  schatten.scale.set(sk, sk * 1.25, 1);
  schatten.material.opacity = 0.32 * sk;

  // Sonne und Schatten wandern in Sprüngen mit, damit die Schattenkanten nicht flimmern
  ort(pl.x, pl.z - 40, _wo);
  const gx = Math.round(_wo.x / 10) * 10;
  const gz = Math.round(_wo.z / 10) * 10;
  const gy = Math.round(base(d + 40) / 10) * 10;
  sonne.target.position.set(gx, gy, gz);
  sonne.position.set(gx - 50, gy + 120, gz + 40);
  // Die Laterne leuchtet ein Stück voraus; vor dem Start steht sie vor den vier Figuren
  if (imMenu) lampe.position.set(0, base(-REIHE.z) + 3.6, REIHE.z - 4);
  else {
    ort(pl.x + Math.sin(pl.heading) * 2.2, pl.z - Math.cos(pl.heading) * 2.2, _wo);
    lampe.position.set(_wo.x, pl.y + pl.hop + 2.3, _wo.z);
  }

  // Fahrtwind: ab mittlerem Tempo ziehen helle Fäden vorbei, beim Schub besonders viele
  const schub = Math.max(clamp(pl.turboT / 0.5, 0, 1), pl.sogT / BONUS.sogLaden); // im Windschatten verdichten sich die Fäden
  const fahrt = (state === 'run' || state === 'finish') && !pl.sturz;
  wind.update(dt, pl, fahrt ? clamp((pl.speed - WIND.ab) / (WIND.voll - WIND.ab), 0, 1) * (1 - 0.4 * schub) + 0.4 * schub : 0, schub);

  sortiereAus(!SERPENTINEN.some((Z) => d > Z.eng0 - 500));
  welt.update(d, pl.x, pl.y, pl.z, dt);
  kamera(dt);
}

let gezeigteSterne = -1;
let gezeigteLinien = -1;
let gezeigterWisch = 0;
let gezeigteKette = 0;
let gezeigteSchilde = -1;
let gezeigterPlatz = -1;

// Wettrennen: ein Punkt je Mitfahrer an der Fortschrittsleiste und ein Namensschild über jedem Kopf
const punkte = figuren.map((f) => {
  const el = document.createElement('div');
  el.className = 'fortschritt-gegner';
  el.style.background = `linear-gradient(${hex(f.def.haar)} 46%, ${hex(f.def.haut)} 46%)`;
  el.hidden = true;
  $('fortschritt').insertBefore(el, $('fortschritt-kind'));
  return el;
});
const mitNamen = figuren.map((f) => {
  const el = document.createElement('span');
  el.textContent = f.def.name;
  el.hidden = true;
  $('mitfahrer').append(el);
  return el;
});

function mitfahrerAnzeige() {
  const W = innerWidth;
  const H = innerHeight;
  camera.updateMatrixWorld();
  figuren.forEach((f, i) => {
    const g = gegner.liste.find((g) => g.figur === f);
    punkte[i].hidden = !g;
    let zeigen = !!g && g.sichtbar && state !== 'menu';
    if (g) punkte[i].style.top = clamp(g.d / LEN, 0, 1) * 100 + '%';
    if (zeigen) {
      ort(g.x, g.z, _wo);
      _v.set(_wo.x, g.y + g.hop + f.stand.hoch + 0.1, _wo.z);
      const fern = _v.distanceTo(camera.position);
      _v.project(camera);
      zeigen = _v.z < 1 && fern < 85 && Math.abs(_v.x) < 1.1 && Math.abs(_v.y) < 1.1;
      if (zeigen) {
        mitNamen[i].style.transform = `translate(${((_v.x * 0.5 + 0.5) * W).toFixed(1)}px, ${((-_v.y * 0.5 + 0.5) * H).toFixed(1)}px) translate(-50%, -100%)`;
        mitNamen[i].style.opacity = clamp((85 - fern) / 25, 0, 1).toFixed(2);
      }
    }
    mitNamen[i].hidden = !zeigen;
  });
  const platz = gegner.liste.length ? (state === 'finish' ? zielPlatz : gegner.platz(-pl.z)) : 0;
  if (platz !== gezeigterPlatz) {
    const el = $('platz');
    el.textContent = platz + '.';
    el.parentElement.hidden = !platz;
    if (platz && gezeigterPlatz > 0) {
      el.parentElement.classList.remove('hops');
      void el.offsetWidth;
      el.parentElement.classList.add('hops');
    }
    gezeigterPlatz = platz;
  }
}

function anzeige() {
  mitfahrerAnzeige();
  if (state === 'menu') return namenAnzeige();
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
  const kette = state === 'run' && pl.kette > 1 ? pl.kette : 0;
  if (kette !== gezeigteKette) {
    const el = $('kette');
    el.parentElement.hidden = !kette;
    if (kette) {
      el.textContent = '×' + kette;
      el.parentElement.classList.toggle('voll', kette >= BONUS.ketteMax);
      el.parentElement.classList.remove('hops');
      void el.offsetWidth;
      el.parentElement.classList.add('hops');
    }
    gezeigteKette = kette;
  }
  // Beim Ruck des Schubs verwischt der Bildrand (am Handy nicht – das kostet dort zu viel Rechenzeit)
  const wisch = !TOUCH && state === 'run' ? Math.round(clamp(camRuck * 1.6, 0, 1) * 10) / 10 : 0;
  if (wisch !== gezeigterWisch) {
    gezeigterWisch = wisch;
    $('wisch').hidden = !wisch;
    $('wisch').style.opacity = wisch;
  }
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
  pl, camera, scene, figuren, waehleFigur, renderer, input, ladeLevel,
  get figur() { return figur; },
  get hind() { return hind; },
  get welt() { return welt; },
  get level() { return level; },
  get bruecken() { return BRUECKEN; },
  bahn: { frame, base, ort, randBei, height, kruemmung, get serpentinen() { return SERPENTINEN; } },
  gegner, schalteRennen,
  get rennen() { return rennen; },
  /** Nur zum Testen: Benni an eine Stelle der Strecke setzen und anhalten. */
  setze(d, lat = 0) {
    const f = frame(d);
    Object.assign(pl, { x: f.c + lat, z: -d, speed: 0, heading: Math.atan(f.s), hop: 0, vhop: 0, grounded: true, sturz: null });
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
  get stand() { return { zeit, sterne, rempler, stuerze, von: hind.stars.length, schild: pl.schild }; },
  zaehler, // wie oft es welchen Schub gab – nur zum Testen
  starte,
  get cd() { return cd; },
};
