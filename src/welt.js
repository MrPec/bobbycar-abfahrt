// Die Welt: Boden, Weg, Bäume, Blumen, Start- und Zielbogen, Berge und Wolken.
// Farben und Bewuchs kommen aus dem „thema“ des Levels (siehe level.js).

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  LEN, HALF_W, D_MIN, D_MAX, BRUECKE, BRUECKEN, ABSCHNITTE, SERPENTINEN, HANG, brueckeBei, randBei, felsBei, cx, base, height, posAt, slopeAt,
  ort, bandBreite, hangBei, imBlick,
} from './bahn.js';
import { Builder, gradientMap, vertexToon, glutMat, outlineMat, biegeShader, fest, festMat, kugel, knubbel, zylinder, kegel } from './toon.js';
import { mulberry32, smoothstep, lerp } from './util.js';
import { MARKEN as MARKEN1, dekoWueste, dekoTropen } from './kulisse.js';
import { MARKEN2, dekoMond, dekoMeer, dekoNacht } from './kulisse2.js';

const MARKEN = { ...MARKEN1, ...MARKEN2 };

function canvasTex(w, h, draw, repeat = false) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

// ---------- Texturen ----------

function grasTex(B) {
  const rng = mulberry32(7);
  return canvasTex(
    256,
    256,
    (g, w, h) => {
      g.fillStyle = B.grund;
      g.fillRect(0, 0, w, h);
      g.fillStyle = B.streifen; // Streifen quer zur Fahrt – so sieht man das Tempo
      g.fillRect(0, 0, w, h / 2);
      // Halme – oder kleine Krater (Mond) oder Rippel im Sand (Meeresgrund)
      for (let i = 0; i < (B.muster === 'krater' ? 60 : B.muster === 'rippel' ? 90 : 260); i++) {
        const x = rng() * w;
        const y = rng() * h;
        g.strokeStyle = B.halme[rng() < 0.5 ? 0 : 1];
        g.lineWidth = 2;
        g.beginPath();
        if (B.muster === 'krater') {
          g.arc(x, y, 2.5 + rng() * 6, 0, 6.3);
        } else if (B.muster === 'rippel') {
          g.moveTo(x - 11, y);
          g.quadraticCurveTo(x, y - 5, x + 11, y);
        } else {
          g.moveTo(x - 3, y);
          g.lineTo(x, y - 6);
          g.lineTo(x + 3, y);
        }
        g.stroke();
      }
    },
    true,
  );
}

function wegTex(W) {
  const rng = mulberry32(11);
  return canvasTex(
    128,
    128,
    (g, w, h) => {
      g.fillStyle = W.grund;
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 150; i++) {
        g.fillStyle = W.flecken[rng() < 0.5 ? 0 : 1];
        const r = 1 + rng() * 2.5;
        g.beginPath();
        g.arc(rng() * w, rng() * h, r, 0, 6.3);
        g.fill();
      }
      for (let i = 0; i < 10; i++) {
        g.fillStyle = W.kiesel;
        g.beginPath();
        g.ellipse(14 + rng() * (w - 28), rng() * h, 3 + rng() * 2, 2 + rng() * 2, rng() * 3, 0, 6.3);
        g.fill();
      }
      g.fillStyle = W.rand; // Wegränder
      g.fillRect(0, 0, 9, h);
      g.fillRect(w - 9, 0, 9, h);
      g.fillStyle = W.kante;
      g.fillRect(9, 0, 2, h);
      g.fillRect(w - 11, 0, 2, h);
    },
    true,
  );
}

function karoTex(nx, ny) {
  return canvasTex(nx * 16, ny * 16, (g) => {
    for (let x = 0; x < nx; x++)
      for (let y = 0; y < ny; y++) {
        g.fillStyle = (x + y) % 2 ? '#2b2b33' : '#ffffff';
        g.fillRect(x * 16, y * 16, 16, 16);
      }
  });
}

function schildTex(text, { karo = false, bg = '#ff6b5e', w = 1024, h = 192, size = 130 } = {}) {
  return canvasTex(w, h, (g) => {
    if (karo) {
      const n = h / 4;
      for (let x = 0; x < w / n; x++)
        for (let y = 0; y < 4; y++) {
          g.fillStyle = (x + y) % 2 ? '#2b2b33' : '#ffffff';
          g.fillRect(x * n, y * n, n, n);
        }
    } else {
      g.fillStyle = bg;
      g.fillRect(0, 0, w, h);
    }
    g.font = `bold ${size}px "Arial Rounded MT Bold", "Trebuchet MS", Arial, sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineJoin = 'round';
    g.lineWidth = size * 0.2;
    g.strokeStyle = '#3a2418';
    g.strokeText(text, w / 2, h / 2 + size * 0.05);
    g.fillStyle = '#fff8d6';
    g.fillText(text, w / 2, h / 2 + size * 0.05);
  });
}

// ---------- Boden ----------

const FELS = 0xa9a297; // Felsfarbe, wenn das Level keine nennt

const COLS = (() => {
  const half = [2.6, 5.2, 6.4, 8, 9.5, 11, 14, 17, 20, 24, 28, 32, 37, 43, 50, 60, 72, 86, 102, 120]; // am Wegrand dichter: dort stehen Felswände
  return [...half.map((v) => -v).reverse(), 0, ...half];
})();
const ROW = 2;

/** Gras, das dort zu Fels wird, wo das Netz „fels“ setzt. */
function bodenMat(T) {
  const mat = new THREE.MeshToonMaterial({ map: grasTex(T.boden), vertexColors: true, gradientMap });
  const felsFarbe = new THREE.Color(T.fels ?? FELS);
  mat.onBeforeCompile = (shader) => {
    biegeShader(shader);
    shader.uniforms.felsFarbe = { value: felsFarbe };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', 'attribute float fels;\nvarying float vFels;\n#include <common>')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvFels = fels;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', 'uniform vec3 felsFarbe;\nvarying float vFels;\n#include <common>')
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = mix( diffuseColor.rgb, felsFarbe * vColor.rgb, smoothstep( 0.3, 0.7, vFels ) );');
  };
  mat.customProgramCacheKey = () => 'boden-mit-fels';
  return mat;
}

function buildTerrain(T, mat) {
  const fern = T.boden.fern;
  const rows = Math.round((D_MAX - D_MIN) / ROW) + 1;
  const nc = COLS.length;
  const pos = new Float32Array(rows * nc * 3);
  const uv = new Float32Array(rows * nc * 2);
  const col = new Float32Array(rows * nc * 3);
  const fels = new Float32Array(rows * nc); // 1 = Felswand oder Abhang: dort zeigt der Boden Stein statt Gras
  let i = 0;
  for (let r = 0; r < rows; r++) {
    const d = D_MIN + r * ROW;
    const c = cx(d);
    const lim = bandBreite(d);
    for (let k = 0; k < nc; k++, i++) {
      let lat = COLS[k];
      let mauer = false;
      if (Math.abs(lat) > lim) {
        // In den Serpentinen ist das Band schmal: Die erste Spalte jenseits der Grenze bildet die Kante,
        // alle weiteren hängen als Stützmauer senkrecht darunter. Den Berg daneben baut buildHang().
        mauer = Math.abs(COLS[k - Math.sign(lat)]) > lim;
        lat = Math.sign(lat) * lim;
      }
      const x = c + lat;
      pos[i * 3] = x;
      pos[i * 3 + 1] = height(x, -d, true) - (mauer ? 70 : 0);
      pos[i * 3 + 2] = -d;
      uv[i * 2] = x / 10;
      uv[i * 2 + 1] = d / 10;
      const far = smoothstep(14, 110, Math.abs(lat)); // die Hänge werden dunkler und kühler
      const f = mauer ? 1 : ABSCHNITTE.length ? felsBei(x, -d) : 0;
      fels[i] = f;
      // Fels ist geschichtet: je nach Höhe etwas heller oder dunkler
      const schicht = 0.84 + 0.2 * Math.sin(pos[i * 3 + 1] * 1.25 + x * 0.06);
      col[i * 3] = lerp(lerp(1, fern[0], far), schicht, f);
      col[i * 3 + 1] = lerp(lerp(1, fern[1], far), schicht, f);
      col[i * 3 + 2] = lerp(lerp(1, fern[2], far), schicht, f);
    }
  }
  const idx = new Uint32Array((rows - 1) * (nc - 1) * 6);
  let j = 0;
  for (let r = 0; r < rows - 1; r++)
    for (let k = 0; k < nc - 1; k++) {
      const a = r * nc + k;
      const b = a + 1;
      const c2 = a + nc;
      const d2 = c2 + 1;
      idx[j++] = a;
      idx[j++] = b;
      idx[j++] = c2;
      idx[j++] = b;
      idx[j++] = d2;
      idx[j++] = c2;
    }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setAttribute('fels', new THREE.BufferAttribute(fels, 1));
  geo.setIndex(new THREE.BufferAttribute(idx, 1));
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  return mesh;
}

/**
 * Der Berghang zwischen den Serpentinen: ein eigenes Netz, das fest in der Welt liegt (die Strecke darauf wird
 * vom Shader um die Kehren gebogen, der Hang nicht). Dazu Bäume, Büsche und Steine.
 */
function buildHang(Z, T, mat, geos) {
  const g = new THREE.Group();
  const S = Z.st;
  let x0 = Infinity;
  let x1 = -Infinity;
  for (let i = 0; i < S.n; i++) {
    x0 = Math.min(x0, S.x[i]);
    x1 = Math.max(x1, S.x[i]);
  }
  x0 -= 220;
  x1 += 220;
  // der Länge nach reicht er so weit, dass seine Enden unter dem breiten Band der Strecke verschwinden
  const za = ort(0, -Math.max(D_MIN, Z.st.von + 110)).z;
  const zb = ort(0, -Math.min(D_MAX - 20, Z.eng1 + 330)).z;
  const z0 = Math.min(za, zb);
  const z1 = Math.max(za, zb);
  const M = 6;
  const nx = Math.ceil((x1 - x0) / M) + 1;
  const nz = Math.ceil((z1 - z0) / M) + 1;
  const pos = new Float32Array(nx * nz * 3);
  const uv = new Float32Array(nx * nz * 2);
  const col = new Float32Array(nx * nz * 3);
  const fels = new Float32Array(nx * nz);
  const fern = T.boden.fern;
  let i = 0;
  for (let iz = 0; iz < nz; iz++)
    for (let ix = 0; ix < nx; ix++, i++) {
      const x = x0 + ix * M;
      const z = z0 + iz * M;
      pos[i * 3] = x;
      pos[i * 3 + 1] = hangBei(Z, x, z);
      pos[i * 3 + 2] = z;
      uv[i * 2] = x / 10;
      uv[i * 2 + 1] = z / 10;
      fels[i] = smoothstep(14, 110, HANG.nah); // vorerst: wie weit vom Weg
    }
  const idx = new Uint32Array((nx - 1) * (nz - 1) * 6);
  let j = 0;
  for (let iz = 0; iz < nz - 1; iz++)
    for (let ix = 0; ix < nx - 1; ix++) {
      const a = iz * nx + ix;
      idx.set([a, a + nx, a + 1, a + 1, a + nx, a + nx + 1], j);
      j += 6;
    }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setIndex(new THREE.BufferAttribute(idx, 1));
  geo.computeVertexNormals();
  // Wo es steil ist, zeigt der Hang Fels
  const nor = geo.attributes.normal;
  for (i = 0; i < nx * nz; i++) {
    const far = fels[i];
    const f = 1 - smoothstep(0.6, 0.78, nor.getY(i));
    fels[i] = f;
    const schicht = 0.84 + 0.2 * Math.sin(pos[i * 3 + 1] * 1.25 + pos[i * 3] * 0.06);
    for (let k = 0; k < 3; k++) col[i * 3 + k] = lerp(lerp(1, fern[k], far), schicht, f);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setAttribute('fels', new THREE.BufferAttribute(fels, 1));
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  g.add(mesh);

  // Bewuchs: nicht am Wegrand, nicht an steilen Stellen und nicht dort, wo noch das Band der Strecke darüberliegt
  // In Feldern von 200 m gesammelt: So zeichnet three.js nur die, die gerade im Bild (oder im Schatten) liegen.
  const rng = mulberry32(31337);
  const FELD = 200;
  const felder = new Map();
  const n = Math.round(((x1 - x0) * (z1 - z0)) / 200);
  for (let k = 0; k < n; k++) {
    const x = lerp(x0 + 8, x1 - 8, rng());
    const z = lerp(z0 + 8, z1 - 8, rng());
    const wahl = rng();
    const gross = rng();
    const rot = rng() * 6.28;
    const tint = T.baumTon[Math.floor(rng() * T.baumTon.length)];
    const h = hangBei(Z, x, z);
    if (HANG.nah < 9.5 || HANG.nah > 170 || HANG.nah < bandBreite(HANG.d) + 4) continue;
    const steil = Math.hypot(hangBei(Z, x + 2, z) - h, hangBei(Z, x, z + 2) - h) / 2;
    if (steil > 0.85) continue;
    const type = wahl < 0.1 ? 'stein' : wahl < 0.28 ? 'busch' : wahl < 0.28 + 0.72 * (T.laubAnteil ?? 0.58) ? 'laub' : 'tanne';
    const s = type === 'stein' ? 0.8 + gross * 1.6 : type === 'busch' ? 0.8 + gross * 0.8 : 0.9 + gross * 0.8;
    const feld = Math.floor(x / FELD) + ':' + Math.floor(z / FELD);
    if (!felder.has(feld)) felder.set(feld, { laub: [], tanne: [], busch: [], stein: [] });
    felder.get(feld)[type].push({ x, y: h - 0.1 - steil * 0.5, z, s, rot, tint: type === 'stein' ? 0xffffff : tint });
  }
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const p = new THREE.Vector3();
  const s = new THREE.Vector3();
  const c = new THREE.Color();
  for (const lists of felder.values())
  for (const type of Object.keys(lists)) {
    const items = lists[type];
    if (!items.length || !geos[type]) continue;
    const stil = DEKO_STIL[type];
    const baeume = new THREE.InstancedMesh(geos[type], (geos.hell || []).includes(type) ? glutMat : vertexToon, items.length);
    items.forEach((it, k) => {
      q.setFromEuler(e.set(0, it.rot, 0));
      m.compose(p.set(it.x, it.y, it.z), q, s.setScalar(it.s));
      baeume.setMatrixAt(k, m);
      baeume.setColorAt(k, c.set(it.tint));
    });
    baeume.castShadow = stil.shadow;
    g.add(baeume);
    if (stil.outline) {
      const o = new THREE.InstancedMesh(geos[type], outlineMat(stil.outline), items.length);
      o.instanceMatrix = baeume.instanceMatrix;
      g.add(o);
    }
  }
  return fest(g); // tauscht die Materialien gegen ihre weltfesten Zwillinge
}

/** Band, das dem Weg folgt – für den Weg selbst und für Start- und Ziellinie. */
function stripGeo(d0, d1, step, halfW, lift, vPerMeter, ohne = () => false) {
  const rows = Math.round((d1 - d0) / step) + 1;
  const pos = new Float32Array(rows * 2 * 3);
  const uv = new Float32Array(rows * 2 * 2);
  for (let r = 0; r < rows; r++) {
    const d = d0 + r * step;
    for (let side = 0; side < 2; side++) {
      const p = posAt(d, side ? halfW : -halfW);
      const i = r * 2 + side;
      pos[i * 3] = p.x;
      pos[i * 3 + 1] = base(-p.z) + lift;
      pos[i * 3 + 2] = p.z;
      uv[i * 2] = side;
      uv[i * 2 + 1] = (d - d0) * vPerMeter;
    }
  }
  const idx = [];
  for (let r = 0; r < rows - 1; r++) {
    if (ohne(d0 + (r + 0.5) * step)) continue;
    const a = r * 2;
    idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

function buildPath(T) {
  const mesh = new THREE.Mesh(
    stripGeo(D_MIN, D_MAX, 1, HALF_W, 0.05, 1 / 8, (d) => !!brueckeBei(d)), // auf Brücken liegen Planken
    new THREE.MeshToonMaterial({ map: wegTex(T.weg), gradientMap }),
  );
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  return mesh;
}

function line(d, tex) {
  const mesh = new THREE.Mesh(stripGeo(d - 0.8, d + 0.8, 0.8, HALF_W, 0.075, 1 / 1.6), new THREE.MeshBasicMaterial({ map: tex }));
  return mesh;
}

// ---------- Bäume, Büsche, Blumen ----------

function dekoGeosWinter() {
  const schnee = 0xffffff;
  const tanne = new Builder().add(zylinder(0.18, 0.24, 2.0, 8), 0x7a5236, { p: [0, 0.2, 0] });
  // Jede Etage der Tanne trägt eine Schneehaube
  for (const [r, h, y, farbe] of [[1.4, 1.9, 1.95, 0x2c8a55], [1.1, 1.7, 2.95, 0x33965c], [0.75, 1.5, 3.9, 0x3ba366]]) {
    tanne.add(kegel(r, h), farbe, { p: [0, y, 0] });
    tanne.add(kegel(r * 0.74, h * 0.74), schnee, { p: [0, y + h * 0.16, 0] });
  }
  return {
    // Laubbaum im Winter: kahle Äste unter dicken Schneepolstern
    laub: new Builder()
      .add(zylinder(0.2, 0.32, 3.2, 8), 0x7a5236, { p: [0, 0.8, 0] })
      .add(zylinder(0.08, 0.12, 1.5, 6), 0x7a5236, { p: [0.55, 2.5, 0.1], r: [0, 0, -0.8] })
      .add(zylinder(0.08, 0.12, 1.4, 6), 0x7a5236, { p: [-0.5, 2.6, -0.1], r: [0, 0, 0.75] })
      .add(knubbel(1.35), 0xf4f9ff, { p: [0, 3.4, 0], s: [1, 0.8, 1] })
      .add(knubbel(0.95), schnee, { p: [0.95, 2.85, 0.3], s: [1, 0.75, 1] })
      .add(knubbel(0.85), 0xe6f1fb, { p: [-0.85, 3.0, -0.35], s: [1, 0.75, 1] })
      .geometry(),
    tanne: tanne.geometry(),
    // Schneehaufen
    busch: new Builder()
      .add(knubbel(0.8), schnee, { p: [0, 0.2, 0], s: [1, 0.6, 1] })
      .add(knubbel(0.5), 0xeaf4ff, { p: [0.6, 0.12, 0.1], s: [1, 0.6, 1] })
      .add(knubbel(0.45), 0xf4f9ff, { p: [-0.55, 0.1, -0.15], s: [1, 0.6, 1] })
      .geometry(),
    // statt Blumen: kleine Schneeklümpchen
    blume: new Builder().add(knubbel(0.17), schnee, { p: [0, 0.05, 0], s: [1, 0.55, 1] }).geometry(),
    pilz: new Builder().add(knubbel(0.1), schnee).geometry(), // wächst im Winter nicht
    stein: new Builder()
      .add(knubbel(0.5), 0x99a3b0, { p: [0, 0.2, 0], s: [1, 0.7, 0.9] })
      .add(knubbel(0.42), schnee, { p: [0, 0.42, 0], s: [1, 0.4, 0.9] })
      .add(knubbel(0.25), 0xb1bbc7, { p: [0.5, 0.1, 0.2] })
      .geometry(),
  };
}

function dekoGeos(art) {
  if (art === 'winter') return dekoGeosWinter();
  if (art === 'wueste') return dekoWueste();
  if (art === 'tropen') return dekoTropen();
  if (art === 'mond') return dekoMond();
  if (art === 'meer') return dekoMeer();
  if (art === 'nacht') return dekoNacht();
  return {
    laub: new Builder()
      .add(zylinder(0.2, 0.32, 3.2, 8), 0x9b6b43, { p: [0, 0.8, 0] })
      .add(knubbel(1.5), 0x58b947, { p: [0, 3.3, 0] })
      .add(knubbel(1.05), 0x4dab3f, { p: [0.95, 2.7, 0.3] })
      .add(knubbel(0.95), 0x66c655, { p: [-0.85, 2.9, -0.35] })
      .add(kugel(0.15, 8, 6), 0xe8392b, { p: [0.5, 3.0, 1.25] })
      .add(kugel(0.15, 8, 6), 0xe8392b, { p: [-0.7, 3.8, 1.05] })
      .add(kugel(0.15, 8, 6), 0xe8392b, { p: [1.35, 3.1, 0.8] })
      .geometry(),
    tanne: new Builder()
      .add(zylinder(0.18, 0.24, 2.0, 8), 0x8a5c3a, { p: [0, 0.2, 0] })
      .add(kegel(1.4, 1.9), 0x2f9a5a, { p: [0, 1.95, 0] })
      .add(kegel(1.1, 1.7), 0x38a963, { p: [0, 2.95, 0] })
      .add(kegel(0.75, 1.5), 0x43b76e, { p: [0, 3.9, 0] })
      .geometry(),
    busch: new Builder()
      .add(knubbel(0.7), 0x4cab3f, { p: [0, 0.4, 0] })
      .add(knubbel(0.5), 0x5cbc4c, { p: [0.55, 0.3, 0.1] })
      .add(knubbel(0.45), 0x45a03a, { p: [-0.5, 0.25, -0.15] })
      .geometry(),
    blume: new Builder()
      .add(zylinder(0.02, 0.02, 0.36, 5), 0x8fd47a, { p: [0, 0.18, 0] })
      .add(kugel(0.1, 8, 6), 0xffffff, { p: [0, 0.38, 0], s: [1, 0.55, 1] })
      .geometry(),
    pilz: new Builder()
      .add(zylinder(0.09, 0.12, 0.32, 8), 0xfff3dd, { p: [0, 0.16, 0] })
      .add(new THREE.SphereGeometry(0.27, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), 0xe8402f, { p: [0, 0.28, 0], s: [1, 0.85, 1] })
      .add(kugel(0.05, 6, 5), 0xffffff, { p: [0.12, 0.44, 0.1] })
      .add(kugel(0.05, 6, 5), 0xffffff, { p: [-0.13, 0.42, 0.02] })
      .add(kugel(0.05, 6, 5), 0xffffff, { p: [0.02, 0.4, -0.18] })
      .add(kugel(0.045, 6, 5), 0xffffff, { p: [0, 0.5, 0] })
      .geometry(),
    stein: new Builder()
      .add(knubbel(0.5), 0xa3abb5, { p: [0, 0.2, 0], s: [1, 0.7, 0.9] })
      .add(knubbel(0.25), 0xb8c0c9, { p: [0.5, 0.1, 0.2] })
      .geometry(),
  };
}

const DEKO_STIL = {
  laub: { outline: 0.05, shadow: true },
  tanne: { outline: 0.05, shadow: true },
  busch: { outline: 0.035, shadow: true },
  blume: { outline: 0, shadow: false },
  pilz: { outline: 0.02, shadow: false },
  stein: { outline: 0.03, shadow: true },
};

const BUCKET = 120;

function buildDeko(scene, T) {
  const rng = mulberry32(4711);
  const geos = dekoGeos(T.deko);
  const GRUEN = T.baumTon;
  const BLUMEN = T.blumenTon;
  const pilze = T.pilze ?? (T.deko === 'winter' ? 0 : 0.06);
  const hell = geos.hell || []; // diese Sorten leuchten von selbst
  const nBuckets = Math.ceil((D_MAX - D_MIN) / BUCKET);
  const lists = Array.from({ length: nBuckets }, () => ({ laub: [], tanne: [], busch: [], blume: [], pilz: [], stein: [] }));
  const trees = new Map(); // Kollisionskreise der Stämme, nach Strecke sortiert

  // In der Schlucht unter einer Brücke wächst nichts – und auch nicht dort, wo ein Bau steht
  const imTal = (d, off) => BRUECKEN.some((b) => Math.abs(d - b.mitte) < BRUECKE.lang / 2 && off < 95);
  const plaetze = markenOrte(T).map((m) => ({ x: m.x, z: m.z, r: m.platz + 1.2 }));

  function put(type, d, side, off, s, tint, ueberall = false) {
    if (!ueberall && imTal(d, off)) return null;
    const x = cx(d) + side * off;
    const z = -d;
    if (SERPENTINEN.length) {
      // Neben dem schmalen Band der Serpentinen liegt der Berghang – der hat seinen eigenen Bewuchs
      const lim = bandBreite(d);
      if (off > lim - 0.4) return null;
      if (lim < 1e9 && height(x, z) > height(x, z, true) + 0.05) return null; // hier ragt der Hang über das Band
    }
    if (ABSCHNITTE.length && felsBei(x, z) > 0.2) return null; // an Felswand und Abhang wächst nichts
    if (plaetze.some((p) => Math.hypot(x - p.x, z - p.z) < p.r)) return null;
    const b = Math.min(nBuckets - 1, Math.floor((d - D_MIN) / BUCKET));
    lists[b][type].push({ x, y: height(x, z) - 0.06, z, s, rot: rng() * 6.28, tint });
    return { x, z };
  }

  for (let d = D_MIN; d < D_MAX; d += 2.2) {
    for (const side of [-1, 1]) {
      const dd = d + rng() * 2;
      if (rng() < (T.dichte ?? 0.42)) {
        const off = HALF_W + 3.6 + Math.pow(rng(), 1.6) * 100;
        const type = rng() < (T.laubAnteil ?? 0.58) ? 'laub' : 'tanne';
        const s = 0.8 + rng() * 0.6 + off * 0.006;
        const p = put(type, dd, side, off, s, GRUEN[Math.floor(rng() * GRUEN.length)]);
        if (p) {
          const key = Math.floor(dd / 20);
          if (!trees.has(key)) trees.set(key, []);
          trees.get(key).push({ x: p.x, z: p.z, r: 0.42 * s });
        }
      }
      if (rng() < (T.buesche ?? 0.22)) put('busch', dd, side, HALF_W + 1.9 + rng() * 45, 0.7 + rng() * 0.7, GRUEN[Math.floor(rng() * GRUEN.length)]);
      const blumen = rng() < 0.3 ? 3 : 1;
      for (let i = 0; i < blumen; i++)
        put('blume', dd + rng() * 2, side, HALF_W + 0.5 + Math.pow(rng(), 2) * 26, 0.8 + rng() * 0.7, BLUMEN[Math.floor(rng() * BLUMEN.length)]);
      if (rng() < pilze) put('pilz', dd, side, HALF_W + 0.7 + rng() * 6, 0.8 + rng() * 0.8, 0xffffff);
      if (rng() < 0.05) put('stein', dd, side, HALF_W + 2.2 + rng() * 50, 0.7 + rng() * 1.1, 0xffffff);
    }
  }

  // … außer ein paar Felsbrocken im Bachbett
  for (const b of BRUECKEN)
    for (let i = 0; i < 16; i++) {
      const off = HALF_W + 2.5 + rng() * 42;
      put('stein', b.mitte + (rng() - 0.5) * 20, rng() < 0.5 ? -1 : 1, off, 1.1 + rng() * 1.6, 0xffffff, true);
    }

  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const p = new THREE.Vector3();
  const s = new THREE.Vector3();
  const c = new THREE.Color();
  const buckets = [];
  lists.forEach((list, b) => {
    const group = new THREE.Group();
    group.userData.d0 = D_MIN + b * BUCKET;
    group.userData.d1 = group.userData.d0 + BUCKET;
    for (const type of Object.keys(list)) {
      const items = list[type];
      if (!items.length) continue;
      const stil = DEKO_STIL[type];
      const mesh = new THREE.InstancedMesh(geos[type], hell.includes(type) ? glutMat : vertexToon, items.length);
      items.forEach((it, i) => {
        q.setFromEuler(e.set(0, it.rot, 0));
        m.compose(p.set(it.x, it.y, it.z), q, s.setScalar(it.s));
        mesh.setMatrixAt(i, m);
        mesh.setColorAt(i, c.set(it.tint));
      });
      mesh.castShadow = stil.shadow;
      group.add(mesh);
      if (stil.outline) {
        const o = new THREE.InstancedMesh(geos[type], outlineMat(stil.outline), items.length);
        o.instanceMatrix = mesh.instanceMatrix;
        group.add(o);
      }
    }
    scene.add(group);
    buckets.push(group);
  });
  return { buckets, trees, geos };
}

// ---------- Bauten am Wegrand ----------

/** Wo die Bauten eines Levels stehen: [Art, Anteil der Strecke, Seite, Abstand vom Weg, Größe, Drehung]. */
function markenOrte(T) {
  // Zwischen Felswänden und am Abgrund ist kein Platz für Bauten – nur weit draußen bleiben sie stehen
  const eng = (d) => ABSCHNITTE.some((A) => A.art !== 'steil' && d > A.von - 8 && d < A.bis + 8);
  const schmal = (m) => bandBreite(m[1] * LEN) < m[3] + 16; // in den Serpentinen ist neben dem Weg kein Platz
  return (T.marken || []).filter((m) => (m[3] >= 60 || !eng(m[1] * LEN)) && !schmal(m)).map(([art, anteil, seite, weg, gross = 1, dreh = 0]) => {
    const d = anteil * LEN;
    return { art, d, seite, gross, dreh, x: cx(d) + seite * weg, z: -d, platz: MARKEN[art].platz * gross };
  });
}

function buildMarken(T, deko) {
  const drehend = [];
  for (const m of markenOrte(T)) {
    const M = MARKEN[m.art];
    const g = new THREE.Group();
    let y = height(m.x, m.z);
    if (M.liegt) {
      // flache Bauten (Krater, Landeplatz) schmiegen sich an den Hang
      g.rotation.order = 'XYZ';
      g.rotation.x = -Math.atan(slopeAt(m.d));
      y += 0.25;
    } else {
      // so tief setzen, dass am Hang keine Ecke in der Luft hängt
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) y = Math.min(y, height(m.x + dx * m.platz * 0.7, m.z + dz * m.platz * 0.7));
    }
    g.position.set(m.x, y - 0.25 + (M.hebt || 0) * m.gross, m.z);
    g.rotation.y = (m.seite * Math.PI) / 2 + m.dreh; // die Vorderseite schaut zum Weg
    g.scale.setScalar(m.gross);
    const mesh = M.bau(new Builder()).mesh({ outline: M.kontur });
    mesh.receiveShadow = true;
    g.add(mesh);
    if (M.licht) g.add(new THREE.Mesh(M.licht(new Builder()).geometry(), glutMat)); // Fenster, Lampen: leuchten von selbst
    if (M.dreht) {
      const teil = M.dreht.bau(new Builder()).mesh({ outline: M.kontur });
      teil.position.set(...M.dreht.p);
      g.add(teil);
      drehend.push({ teil, bewege: M.dreht.bewege });
    }
    const eimer = deko.buckets[Math.min(deko.buckets.length - 1, Math.max(0, Math.floor((m.d - D_MIN) / BUCKET)))];
    eimer.add(g);
    // Kreise, an denen man abprallt – wie bei den Baumstämmen
    const cos = Math.cos(g.rotation.y);
    const sin = Math.sin(g.rotation.y);
    for (const [kx, kz, kr] of M.kreise || []) {
      const x = m.x + (kx * cos + kz * sin) * m.gross;
      const z = m.z + (-kx * sin + kz * cos) * m.gross;
      // große Bauten reichen über mehrere Abschnitte der Tabelle
      const kreis = { x, z, r: kr * m.gross };
      for (let key = Math.floor((-z - kreis.r) / 20); key <= Math.floor((-z + kreis.r) / 20); key++) {
        if (!deko.trees.has(key)) deko.trees.set(key, []);
        deko.trees.get(key).push(kreis);
      }
    }
  }
  return drehend;
}

// ---------- Wegrand: Pfosten und Wimpelketten ----------
// Nah am Weg muss etwas vorbeihuschen – daran spürt man das Tempo, nicht an den Bergen in der Ferne.

export const WEGRAND = {
  pfosten: 8, // alle so viele Meter steht an beiden Seiten ein Pfosten
  wimpel: 150, // ungefähr alle so viele Meter hängt eine Wimpelkette über dem Weg
  hoch: 6.2, // so hoch hängt sie an den Masten (Meter) – in der Mitte hängt sie durch
};
const WIMPEL_FARBEN = [0xff5d73, 0xffd23a, 0x4fc3ff, 0x8be36b, 0xffffff];

const eimerBei = (deko, d) => deko.buckets[Math.min(deko.buckets.length - 1, Math.max(0, Math.floor((d - D_MIN) / BUCKET)))];
const inKehren = (d, vor, nach) => SERPENTINEN.some((Z) => d > Z.eng0 - vor && d < Z.eng1 + nach);

/** Blau-weiße Pfosten im gleichen Takt an beiden Seiten – überall dort, wo nicht schon Planken, Felsen oder ein Geländer stehen. */
function buildPfosten(deko) {
  const geo = new Builder()
    .add(zylinder(0.07, 0.09, 1.2, 8), 0xffffff, { p: [0, 0.52, 0] })
    .add(zylinder(0.1, 0.1, 0.24, 8), 0x3aa0f0, { p: [0, 0.84, 0] })
    .geometry();
  const listen = new Map();
  for (let d = 16; d < LEN + 70; d += WEGRAND.pfosten) {
    if (Math.abs(d - LEN) < 5 || inKehren(d, 6, 6) || BRUECKEN.some((b) => d > b.von - 4 && d < b.bis + 4)) continue;
    for (const seite of [-1, 1]) {
      if (randBei(d, seite)) continue;
      const o = posAt(d, seite * (HALF_W + 0.6));
      if (ABSCHNITTE.length && felsBei(o.x, o.z) > 0.2) continue;
      const eimer = eimerBei(deko, d);
      if (!listen.has(eimer)) listen.set(eimer, []);
      listen.get(eimer).push(o);
    }
  }
  const m = new THREE.Matrix4();
  for (const [eimer, liste] of listen) {
    const mesh = new THREE.InstancedMesh(geo, vertexToon, liste.length);
    liste.forEach((o, i) => mesh.setMatrixAt(i, m.makeTranslation(o.x, height(o.x, o.z) - 0.06, o.z)));
    mesh.castShadow = true;
    const kontur = new THREE.InstancedMesh(geo, outlineMat(0.025), liste.length);
    kontur.instanceMatrix = mesh.instanceMatrix;
    eimer.add(mesh, kontur);
  }
}

/** Zwei Masten und dazwischen ein Seil mit bunten Wimpeln – man fährt unten durch. */
function wimpelkette(d) {
  const p = posAt(d, 0);
  const g = new THREE.Group();
  g.position.set(p.x, base(d), p.z);
  g.rotation.y = p.yaw;
  const w = HALF_W + 1.0;
  const H = WEGRAND.hoch;
  const b = new Builder();
  for (const sx of [-1, 1]) {
    b.add(zylinder(0.09, 0.12, H + 1.6, 8), 0xfff3d0, { p: [sx * w, H / 2 - 0.8, 0] });
    b.add(kugel(0.2, 10, 8), 0xffd23a, { p: [sx * w, H + 0.12, 0] });
  }
  const N = 14;
  const seil = (u) => new THREE.Vector3((u * 2 - 1) * w, H - 0.1 - 2.8 * u * (1 - u), 0);
  const q = new THREE.Quaternion();
  const quer = new THREE.Vector3(1, 0, 0);
  for (let i = 0; i < N; i++) {
    const a = seil(i / N);
    const e = seil((i + 1) / N);
    const mitte = a.clone().add(e).multiplyScalar(0.5);
    const richtung = e.clone().sub(a);
    const lang = richtung.length();
    q.setFromUnitVectors(quer, richtung.normalize());
    b.add(new THREE.BoxGeometry(lang + 0.02, 0.035, 0.035), 0x8a6a4a, { p: mitte.toArray(), q });
    // der Wimpel: eine flache Pyramide, die mit der Spitze nach unten am Seil hängt
    const neigung = Math.atan2(richtung.y, richtung.x);
    b.add(kegel(0.3, 0.58, 4), WIMPEL_FARBEN[i % WIMPEL_FARBEN.length], { p: [mitte.x, mitte.y - 0.31, 0], r: [Math.PI, 0, -neigung], s: [1, 1, 0.14] });
  }
  g.add(b.mesh({ outline: 0.03 }));
  return g;
}

// ---------- Brücke ----------

const VOR = new THREE.Vector3(0, 0, -1); // Fahrtrichtung

/** Holzbrücke entlang des Wegs: Planken, Geländer, Längsbalken und Stützen bis auf den Grund der Schlucht. */
function buildBruecke(b, S) {
  const B = new Builder();
  const pkt = (d, lat, hoch) => {
    const p = posAt(d, lat);
    return new THREE.Vector3(p.x, base(-p.z) + hoch, p.z);
  };
  // Balken von a nach b
  const balken = (a, z, breit, hoch, farbe) => {
    const q = new THREE.Quaternion().setFromUnitVectors(VOR, z.clone().sub(a).normalize());
    B.add(new THREE.BoxGeometry(breit, hoch, a.distanceTo(z) + 0.02), farbe, { p: a.clone().add(z).multiplyScalar(0.5).toArray(), q });
  };

  // Planken quer, in drei Holztönen. Jede liegt an beiden Enden auf Höhe des Wegs – in einer Kurve
  // ist das Gelände quer leicht geneigt, eine waagerechte Planke würde dort im Boden stecken.
  const SCHRITT = 0.8;
  const BREIT = HALF_W + 0.35;
  for (let d = b.von, i = 0; d < b.bis - 0.01; d += SCHRITT, i++) {
    const links = pkt(d + SCHRITT / 2, -BREIT, -0.02);
    const rechts = pkt(d + SCHRITT / 2, BREIT, -0.02);
    const a = pkt(d + 0.03, 0, -0.02);
    const z = pkt(d + SCHRITT - 0.03, 0, -0.02);
    const quer = rechts.clone().sub(links).normalize();
    const zurueck = a.clone().sub(z).normalize();
    const hoch = new THREE.Vector3().crossVectors(zurueck, quer).normalize();
    zurueck.crossVectors(quer, hoch);
    const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(quer, hoch, zurueck));
    B.add(new THREE.BoxGeometry(BREIT * 2, 0.16, a.distanceTo(z)), S.planken[(i * 7) % 3], { p: links.add(rechts).multiplyScalar(0.5).toArray(), q });
  }

  // Geländer und Längsbalken
  const FELD = 4;
  for (const seite of [-1, 1]) {
    const lat = seite * (HALF_W + 0.2);
    for (let d = b.von; d <= b.bis + 0.01; d += FELD) {
      const fuss = pkt(d, lat, -0.1);
      B.add(new THREE.BoxGeometry(0.26, 1.45, 0.26), S.gelaender, { p: [fuss.x, fuss.y + 0.72, fuss.z] });
      B.add(kugel(0.2, 10, 8), 0xffd23a, { p: [fuss.x, fuss.y + 1.52, fuss.z] });
      if (d + FELD > b.bis + 0.01) continue;
      balken(pkt(d, lat, 1.12), pkt(d + FELD, lat, 1.12), 0.16, 0.2, S.gelaender);
      balken(pkt(d, lat, 0.58), pkt(d + FELD, lat, 0.58), 0.12, 0.16, S.gelaender);
      if (S.schnee) balken(pkt(d, lat, 1.27), pkt(d + FELD, lat, 1.27), 0.24, 0.12, 0xffffff);
      balken(pkt(d, seite * (HALF_W - 0.5), -0.3), pkt(d + FELD, seite * (HALF_W - 0.5), -0.3), 0.3, 0.4, S.balken);
    }
  }

  // Stützen: je zwei Pfosten mit Querbalken und Streben
  for (const d of [b.mitte - 10, b.mitte, b.mitte + 10]) {
    const oben = base(d) - 0.5;
    const l = posAt(d, -(HALF_W - 0.5));
    const r = posAt(d, HALF_W - 0.5);
    for (const p of [l, r]) {
      const unten = height(p.x, p.z) - 0.6;
      B.add(zylinder(0.24, 0.3, oben - unten, 8), S.balken, { p: [p.x, (oben + unten) / 2, p.z] });
    }
    const a = new THREE.Vector3(l.x, oben - 0.1, l.z);
    const z = new THREE.Vector3(r.x, oben - 0.1, r.z);
    balken(a, z, 0.3, 0.34, S.balken);
    const tief = Math.min(2.6, oben - height(l.x, l.z) - 0.4);
    if (tief > 1) {
      balken(new THREE.Vector3(l.x, oben - tief, l.z), z, 0.16, 0.2, S.balken);
      balken(new THREE.Vector3(r.x, oben - tief, r.z), a, 0.16, 0.2, S.balken);
    }
  }
  const mesh = B.mesh({ outline: 0.04 });
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  // Dunkle Bahn unter den Planken: Durch die Ritzen sieht man Schatten statt Wiese
  const unten = new THREE.Mesh(
    stripGeo(b.von, b.bis, 1, BREIT - 0.05, 0.02, 1),
    new THREE.MeshBasicMaterial({ color: 0x3a2418, side: THREE.DoubleSide }),
  );
  unten.frustumCulled = false;
  mesh.add(unten);
  return mesh;
}

/** Der Bach: eine ebene Fläche auf dem Grund der Schlucht. Das Gelände schneidet sie an den Ufern ab. */
function buildWasser(b, W) {
  const tex = canvasTex(
    256,
    128,
    (g, w, h) => {
      const rng = mulberry32(21);
      g.fillStyle = W.farbe;
      g.fillRect(0, 0, w, h);
      g.strokeStyle = W.wellen;
      g.lineCap = 'round';
      for (let i = 0; i < (W.eis ? 9 : 16); i++) {
        const x = rng() * w;
        const y = 8 + rng() * (h - 16);
        const l = 18 + rng() * 34;
        g.lineWidth = W.eis ? 2 : (3 + rng() * 2) * (W.lava ? 2.2 : 1);
        g.globalAlpha = W.eis ? 0.55 : 0.75;
        g.beginPath();
        if (W.eis) {
          // Risse und Schlittschuhspuren
          g.moveTo(x, y);
          g.lineTo(x + l * 0.5, y + (rng() - 0.5) * 22);
          g.lineTo(x + l, y + (rng() - 0.5) * 22);
        } else {
          g.moveTo(x, y);
          g.quadraticCurveTo(x + l / 2, y - 7, x + l, y);
        }
        g.stroke();
      }
    },
    true,
  );
  tex.repeat.set(14, 2);
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(210, BRUECKE.lang).rotateX(-Math.PI / 2),
    // Lava leuchtet von selbst, Wasser und Eis nehmen Licht und Schatten an
    W.lava || W.leuchtet ? new THREE.MeshBasicMaterial({ map: tex }) : new THREE.MeshToonMaterial({ map: tex, gradientMap }),
  );
  mesh.position.set(cx(b.mitte), b.wasser, -b.mitte);
  mesh.receiveShadow = true;
  mesh.userData.fliesst = W.eis ? 0 : W.lava ? 0.02 : 0.05;
  return mesh;
}

// ---------- Bögen und Schilder ----------

function bogen(d, tex, pfostenFarbe, ballons) {
  const p = posAt(d, 0);
  const g = new THREE.Group();
  g.position.set(p.x, base(d), p.z);
  g.rotation.y = p.yaw;
  const w = HALF_W + 0.9;
  const b = new Builder();
  for (const sx of [-1, 1]) {
    b.add(zylinder(0.16, 0.16, 5.4, 10), pfostenFarbe, { p: [sx * w, 2.3, 0] });
    b.add(kugel(0.28, 12, 8), 0xffd23a, { p: [sx * w, 5.1, 0] });
  }
  g.add(b.mesh({ outline: 0.04 }));
  const mat = new THREE.MeshBasicMaterial({ map: tex });
  const plane = new THREE.PlaneGeometry(w * 2, 1.5);
  const vorn = new THREE.Mesh(plane, mat);
  vorn.position.set(0, 4.2, 0.02);
  const hinten = new THREE.Mesh(plane, mat);
  hinten.position.set(0, 4.2, -0.02);
  hinten.rotation.y = Math.PI;
  g.add(vorn, hinten);
  if (ballons) {
    const farben = [0xff5d73, 0xffd23a, 0x4fc3ff, 0x8be36b];
    const bb = new Builder();
    let i = 0;
    for (const sx of [-1, 1])
      for (const dx of [-0.45, 0.05, 0.5]) {
        const h = 5.9 + (i % 3) * 0.45;
        bb.add(kugel(0.36, 12, 10), farben[i % 4], { p: [sx * w + dx, h, (i % 2) * 0.3], s: [1, 1.15, 1] });
        bb.add(zylinder(0.012, 0.012, h - 5.2, 4), 0xffffff, { p: [sx * w + dx * 0.5, (h + 5.2) / 2 - 0.2, (i % 2) * 0.15] });
        i++;
      }
    g.add(bb.mesh({ outline: 0.035 }));
  }
  return g;
}

function schild(d, text, { size = 82, bg = '#fff3d0', lat = HALF_W + 3.2 } = {}) {
  const p = posAt(d, lat);
  const g = new THREE.Group();
  g.position.set(p.x, height(p.x, p.z), p.z);
  g.rotation.y = p.yaw - 0.25;
  g.add(
    new Builder()
      .add(zylinder(0.07, 0.07, 2.2, 8), 0x9b6b43, { p: [0, 1.0, 0] })
      .add(new THREE.BoxGeometry(2.3, 1.0, 0.1), 0xfff3d0, { p: [0, 2.2, 0] })
      .mesh({ outline: 0.035 }),
  );
  const t = new THREE.Mesh(
    new THREE.PlaneGeometry(2.15, 0.86),
    new THREE.MeshBasicMaterial({ map: schildTex(text, { w: 512, h: 204, size, bg }) }),
  );
  t.position.set(0, 2.2, 0.06);
  g.add(t);
  return g;
}

// ---------- Felswände, Abgründe, Steilstücke ----------

const WARNUNG = { klippe: ['Abgrund!', 96], steil: ['Steil bergab!', 64], schlucht: ['Enge Kurve!', 74] };

/** Felsbrocken an den Wänden, Leitpfosten an der Kante und ein Warnschild vor jedem besonderen Abschnitt. */
function buildAbschnitte(T) {
  const g = new THREE.Group();
  if (!ABSCHNITTE.length) return g;
  const rng = mulberry32(8123);
  const farbe = new THREE.Color(T.fels ?? FELS);
  const ton = (k) => farbe.clone().offsetHSL(0, 0, k).getHex();
  const B = new Builder()
    .add(knubbel(1), ton(0), { s: [1, 0.85, 0.9] })
    .add(knubbel(0.62), ton(0.06), { p: [0.75, -0.25, 0.3], r: [0.4, 0.7, 0] })
    .add(knubbel(0.5), ton(-0.06), { p: [-0.6, -0.3, -0.45], r: [1, 0.2, 0.5] });
  if (T.deko === 'winter') B.add(knubbel(0.72), 0xffffff, { p: [0, 0.5, 0], s: [1.15, 0.5, 1.05] }); // Schneehaube
  const brocken = B.geometry();
  const pfosten = new Builder()
    .add(zylinder(0.08, 0.1, 0.95, 8), 0xffffff, { p: [0, 0.42, 0] })
    .add(zylinder(0.105, 0.105, 0.22, 8), 0xe5483a, { p: [0, 0.68, 0] })
    .geometry();

  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const p = new THREE.Vector3();
  const s = new THREE.Vector3();
  const setze = (geo, liste, kontur) => {
    if (!liste.length) return;
    const mesh = new THREE.InstancedMesh(geo, vertexToon, liste.length);
    liste.forEach((it, i) => {
      q.setFromEuler(e.set(...it.rot));
      m.compose(p.set(it.x, it.y, it.z), q, s.setScalar(it.s));
      mesh.setMatrixAt(i, m);
    });
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    const rand = new THREE.InstancedMesh(geo, outlineMat(kontur), liste.length);
    rand.instanceMatrix = mesh.instanceMatrix;
    g.add(mesh, rand);
  };

  for (const A of ABSCHNITTE) {
    const [text, size] = WARNUNG[A.art];
    g.add(schild(A.von - 26, text, { size, bg: '#ff9d2e' }));
    const felsen = [];
    const stangen = [];
    for (const seite of [-1, 1]) {
      const art = seite > 0 ? A.rechts : A.links;
      if (art === 'wand') {
        for (let d = A.von + 2; d < A.bis - 2; d += 2.3 + rng() * 1.5) {
          const w = randBei(d, seite).w;
          if (w < 0.1) continue;
          // vorn eine Reihe dicht am Weg, dahinter größere Brocken weiter oben in der Wand
          for (const hinten of rng() < 0.55 ? [0, 1] : [0]) {
            const gross = (hinten ? 1.7 + rng() * 1.3 : 1.0 + rng() * 0.9) * (0.45 + 0.55 * w);
            const lat = seite * (HALF_W + 0.35 + gross * 0.95 + (1 - w) * 7 + rng() * 0.7 + hinten * (2.2 + rng() * 2));
            const o = posAt(d + rng() * 1.5, lat);
            felsen.push({ x: o.x, y: height(o.x, o.z) + gross * 0.15, z: o.z, s: gross, rot: [rng() * 0.6 - 0.3, rng() * 6.28, rng() * 0.6 - 0.3] });
          }
        }
      } else if (art === 'abgrund') {
        for (let d = A.von + 5; d < A.bis - 3; d += 7) {
          if (randBei(d, seite).w < 0.3) continue;
          const o = posAt(d, seite * (HALF_W + 0.7));
          stangen.push({ x: o.x, y: height(o.x, o.z) - 0.05, z: o.z, s: 1, rot: [0, 0, 0] });
        }
      }
    }
    setze(brocken, felsen, 0.025);
    setze(pfosten, stangen, 0.025);
  }
  return g;
}

// ---------- Serpentinen ----------

/** Leitplanken an der Bergseite und in den Kehren (dort rot-weiß), Leitpfosten an der Talseite und ein Warnschild. */
function buildKehren() {
  const g = new THREE.Group();
  for (const Z of SERPENTINEN) {
    g.add(schild(Z.oben - 28, 'Serpentinen!', { size: 62, bg: '#ff9d2e', lat: HALF_W + 1.5 }));
    const b = new Builder();
    let teile = 0;
    for (let d = Z.eng0, nr = 0; d < Z.eng1; d += 3, nr++) {
      const nick = -Math.atan(slopeAt(d + 1.5));
      const kehre = Z.boegen.some((K) => d > K.von - 8 && d < K.bis + 8);
      for (const seite of [-1, 1]) {
        const r = randBei(d + 1.5, seite);
        if (r?.planke && r.w > 0.5) {
          const p = posAt(d, seite * (HALF_W + 0.5));
          const mitte = posAt(d + 1.5, seite * (HALF_W + 0.5));
          b.add(zylinder(0.07, 0.08, 0.8, 6), 0x8a8f98, { p: [p.x, base(d) + 0.36, p.z] });
          b.add(new THREE.BoxGeometry(0.08, 0.3, 3.04), kehre ? (nr % 2 ? 0xe5483a : 0xffffff) : 0xdfe3e8, {
            p: [mitte.x, base(d + 1.5) + 0.58, mitte.z], r: [nick, mitte.yaw, 0],
          });
          teile++;
        } else if (r?.art === 'abgrund' && r.w > 0.3 && nr % 2 === 0) {
          const p = posAt(d, seite * (HALF_W + 0.7));
          b.add(zylinder(0.08, 0.1, 0.95, 8), 0xffffff, { p: [p.x, base(d) + 0.4, p.z] });
          b.add(zylinder(0.105, 0.105, 0.22, 8), 0xe5483a, { p: [p.x, base(d) + 0.66, p.z] });
          teile++;
        }
      }
    }
    if (teile) {
      const mesh = b.mesh({ outline: 0.03 });
      mesh.receiveShadow = true;
      g.add(mesh);
    }
  }
  return g;
}

// ---------- Himmel, Berge, Wolken ----------

function buildBackdrop(T) {
  // Berge, Schneekappen und Wolken werden je zu einem Netz verschmolzen: drei Zeichenaufrufe statt achtzig.
  const g = new THREE.Group();
  const rng = mulberry32(99);
  const fogC = new THREE.Color(T.nebel);
  const blau = new THREE.Color(T.berge);
  const weiss = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false });
  const berge = [];
  const kappen = [];
  const c = new THREE.Color();

  // In den Serpentinen dreht man sich einmal ganz um: Dort stehen die Berge rundherum, sonst nur voraus
  const rundum = SERPENTINEN.length > 0;
  const nBerge = rundum ? 22 : 13;
  for (let i = 0; i < nBerge; i++) {
    const ang = (rundum ? (i / nBerge) * Math.PI * 2 : lerp(-1.9, 1.9, i / 12)) + (rng() - 0.5) * 0.2;
    const dist = 1000 + rng() * 500;
    const h = 420 + rng() * 300;
    const r = 380 + rng() * 260;
    const dreh = rng() * 6;
    const x = Math.sin(ang) * dist;
    const z = -Math.cos(ang) * dist;
    const y = -300 + h / 2;
    const geo = new THREE.ConeGeometry(r, h, 7, 1, true);
    const pos = geo.attributes.position;
    const col = new Float32Array(pos.count * 3);
    const farbe = blau.clone().offsetHSL((rng() - 0.5) * 0.04, 0, (rng() - 0.5) * 0.08);
    for (let k = 0; k < pos.count; k++) {
      c.copy(fogC).lerp(farbe, smoothstep(-0.2, 0.5, pos.getY(k) / h + 0.5)); // unten im Dunst
      col.set([c.r, c.g, c.b], k * 3);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    berge.push(geo.rotateY(dreh).translate(x, y, z));
    if (T.kappe > 0) kappen.push(new THREE.ConeGeometry(r * T.kappe, h * T.kappe, 7).rotateY(dreh).translate(x, y + h * (0.5 - T.kappe / 2) + 1, z)); // Schnee
  }
  const bunt = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false });
  g.add(new THREE.Mesh(mergeGeometries(berge), bunt));
  if (kappen.length) g.add(new THREE.Mesh(mergeGeometries(kappen), weiss));

  /** Färbt eine Form für die Ferne: unten im Dunst, die Flächen je nach Richtung heller oder dunkler. */
  const faerbe = (geo, farbe, hoehe) => {
    const flach = geo.toNonIndexed();
    flach.computeVertexNormals();
    const pos = flach.attributes.position;
    const nor = flach.attributes.normal;
    const col = new Float32Array(pos.count * 3);
    const f = new THREE.Color(farbe);
    for (let k = 0; k < pos.count; k++) {
      c.copy(f).multiplyScalar(0.86 - nor.getX(k) * 0.16 + nor.getY(k) * 0.1);
      c.lerpColors(fogC, c.clone(), smoothstep(-0.25, 0.35, pos.getY(k) / hoehe));
      col.set([c.r, c.g, c.b], k * 3);
    }
    flach.setAttribute('color', new THREE.BufferAttribute(col, 3));
    flach.deleteAttribute('uv');
    flach.deleteAttribute('normal');
    return flach;
  };
  /** Sterne: Punkte weit draußen über dem ganzen Himmel. */
  const sternenhimmel = (n, groesse, saat) => {
    const zufall = mulberry32(saat);
    const pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const y = -0.08 + zufall() * 1.05;
      const r = Math.sqrt(Math.max(0, 1 - y * y));
      const a = zufall() * Math.PI * 2;
      pos.set([Math.cos(a) * r * 2300, Math.min(1, y) * 2300, Math.sin(a) * r * 2300], i * 3);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    return new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xffffff, size: groesse * Math.min(devicePixelRatio, 2), sizeAttenuation: false, fog: false }));
  };
  /** Planet: Kugel, deren Farbe „farbeAt“ je Stelle bestimmt; die der Sonne abgewandte Seite liegt im Schatten. */
  const planet = (r, zurSonne, farbeAt) => {
    const geo = new THREE.SphereGeometry(r, 48, 32);
    const pos = geo.attributes.position;
    const col = new Float32Array(pos.count * 3);
    const v = new THREE.Vector3();
    for (let k = 0; k < pos.count; k++) {
      v.fromBufferAttribute(pos, k).normalize();
      c.set(farbeAt(v)).multiplyScalar(0.3 + 0.8 * Math.max(0, v.dot(zurSonne)));
      col.set([c.r, c.g, c.b], k * 3);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return new THREE.Mesh(geo, bunt);
  };
  const rauch = [];
  if (T.kulisse === 'pyramiden') {
    // drei riesige Pyramiden am Horizont
    const teile = [];
    for (const [ang, dist, h] of [[-0.62, 1150, 330], [-0.36, 1350, 430], [0.7, 1250, 360]])
      teile.push(faerbe(new THREE.ConeGeometry(h * 1.05, h, 4, 1, true), 0xe6bf7c, h).rotateY(Math.PI / 4 - ang).translate(Math.sin(ang) * dist, -210 + h / 2, -Math.cos(ang) * dist));
    g.add(new THREE.Mesh(mergeGeometries(teile), bunt));
  } else if (T.kulisse === 'vulkan') {
    // ein großer Vulkan voraus: Lava läuft den Hang hinunter, aus dem Krater steigt Rauch
    const ang = 0.42;
    const dist = 1250;
    const h = 560;
    const r = 600;
    const ort = new THREE.Vector3(Math.sin(ang) * dist, -300 + h / 2, -Math.cos(ang) * dist);
    g.add(new THREE.Mesh(faerbe(new THREE.CylinderGeometry(r * 0.2, r, h, 11, 1, true), 0x6a5560, h).translate(ort.x, ort.y, ort.z), bunt));
    const glut = new THREE.MeshBasicMaterial({ color: 0xff7a1f, fog: false, side: THREE.DoubleSide });
    const lava = [new THREE.SphereGeometry(r * 0.2, 14, 8).scale(1, 0.45, 1).translate(ort.x, ort.y + h / 2 - 8, ort.z)];
    for (const [versatz, lang, breit] of [[-0.25, 0.62, 0.1], [0.3, 0.4, 0.08], [0.75, 0.75, 0.07], [-0.85, 0.5, 0.07]]) {
      // schmale Streifen auf dem Hang, zur Kamera gewandt
      const unten = r * 0.2 + (r - r * 0.2) * lang;
      lava.push(
        new THREE.CylinderGeometry(r * 0.2 + 3, unten + 3, h * lang, 4, 1, true, -ang + versatz - breit / 2, breit).translate(ort.x, ort.y + (h / 2) * (1 - lang), ort.z),
      );
    }
    g.add(new THREE.Mesh(mergeGeometries(lava), glut));
    const grau = new THREE.MeshBasicMaterial({ color: 0xe9e2df, fog: false });
    for (let i = 0; i < 6; i++) {
      const wolke = new THREE.Mesh(knubbel(1, 2), grau);
      wolke.userData.p = i / 6;
      g.add(wolke);
      rauch.push(wolke);
    }
    g.userData.update = (dt) => {
      for (const wolke of rauch) {
        const p = (wolke.userData.p = (wolke.userData.p + dt * 0.035) % 1);
        wolke.position.set(ort.x + p * 190, ort.y + h / 2 + 10 + p * 330, ort.z);
        wolke.scale.setScalar((36 + p * 90) * Math.min(1, p * 8, (1 - p) * 4));
      }
    };
    g.userData.update(0);
  } else if (T.kulisse === 'weltall') {
    // Sterne, die Erde und ein Ringplanet
    g.add(sternenhimmel(520, 2.2, 31), sternenhimmel(70, 4.2, 32));
    const zurSonne = new THREE.Vector3(-0.6, 0.5, 0.3).normalize();
    const erde = planet(170, zurSonne, (v) => {
      if (Math.abs(v.y) > 0.88) return 0xffffff; // Polkappen
      const land = Math.sin(v.x * 4.1 + 1) + Math.sin(v.y * 5.3 + v.x * 2) + Math.sin(v.z * 4.7 + v.y * 3 + 2);
      return land > 0.75 ? 0x58b84a : 0x2f7fe0;
    });
    erde.position.set(560, 235, -1300);
    const wolken = [];
    const zufall = mulberry32(8);
    for (let i = 0; i < 9; i++) {
      const v = new THREE.Vector3(zufall() - 0.5, (zufall() - 0.5) * 0.8, zufall() + 0.2).normalize().multiplyScalar(172);
      wolken.push(knubbel(1, 1).scale(26 + zufall() * 22, 5, 12 + zufall() * 8).lookAt(v).translate(v.x, v.y, v.z));
    }
    erde.add(new THREE.Mesh(mergeGeometries(wolken), weiss));
    const dunst = new THREE.Mesh(
      new THREE.CircleGeometry(196, 40),
      new THREE.MeshBasicMaterial({ color: 0x7fc4ff, fog: false, transparent: true, opacity: 0.22, depthWrite: false }),
    );
    dunst.position.copy(erde.position).multiplyScalar(1.02);
    dunst.lookAt(0, 0, 0);
    const ringplanet = planet(60, zurSonne, (v) => (Math.sin(v.y * 9) > 0.2 ? 0xf0b878 : 0xe09a5a));
    ringplanet.position.set(-900, 260, -1000);
    const ringe = new THREE.Mesh(
      new THREE.RingGeometry(78, 118, 48),
      new THREE.MeshBasicMaterial({ color: 0xf5d9a8, fog: false, side: THREE.DoubleSide, transparent: true, opacity: 0.8 }),
    );
    ringe.rotation.set(-1.25, 0.3, 0);
    ringplanet.add(ringe);
    g.add(dunst, erde, ringplanet);
  } else if (T.kulisse === 'nacht') {
    g.add(sternenhimmel(420, 2.2, 41), sternenhimmel(50, 4, 42));
  } else if (T.kulisse === 'meer') {
    // Lichtstrahlen von der Wasseroberfläche …
    const strahlTex = canvasTex(64, 256, (k, w, h) => {
      const laengs = k.createLinearGradient(0, 0, 0, h);
      laengs.addColorStop(0, 'rgba(255,255,255,1)');
      laengs.addColorStop(1, 'rgba(255,255,255,0)');
      k.fillStyle = laengs;
      k.fillRect(0, 0, w, h);
      const quer = k.createLinearGradient(0, 0, w, 0);
      quer.addColorStop(0, 'rgba(255,255,255,0)');
      quer.addColorStop(0.5, 'rgba(255,255,255,1)');
      quer.addColorStop(1, 'rgba(255,255,255,0)');
      k.globalCompositeOperation = 'destination-in';
      k.fillStyle = quer;
      k.fillRect(0, 0, w, h);
    });
    const strahlMat = new THREE.MeshBasicMaterial({
      map: strahlTex, color: 0xcff6ff, transparent: true, opacity: 0.3, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    });
    for (let i = 0; i < 8; i++) {
      const ang = lerp(-1.4, 1.4, i / 7) + (rng() - 0.5) * 0.2;
      const dist = 240 + rng() * 380;
      const strahl = new THREE.Mesh(new THREE.PlaneGeometry(50 + rng() * 70, 640), strahlMat);
      strahl.position.set(Math.sin(ang) * dist, 210, -Math.cos(ang) * dist);
      strahl.rotation.set(0, -ang, 0.22 + rng() * 0.25);
      g.add(strahl);
    }
    // … und in der Ferne zieht ein Wal vorbei
    const blau = 0x1667a0;
    const wal = new THREE.Mesh(
      new Builder()
        .add(kugel(1, 18, 12), blau, { s: [16, 15, 46] })
        .add(kugel(1, 14, 10), 0x3a94c8, { p: [0, -5, -6], s: [13, 10.5, 37] }) // heller Bauch
        .add(kugel(1, 10, 8), blau, { p: [0, 2, 52], s: [5, 4.5, 16] })
        .add(kugel(1, 10, 6), blau, { p: [9, 3, 68], s: [11, 1.6, 6], r: [0, -0.4, 0] }) // Fluke
        .add(kugel(1, 10, 6), blau, { p: [-9, 3, 68], s: [11, 1.6, 6], r: [0, 0.4, 0] })
        .add(kugel(1, 10, 6), blau, { p: [17, -8, -12], s: [10, 1.5, 5], r: [0, 0.5, -0.5] }) // Flossen
        .add(kugel(1, 10, 6), blau, { p: [-17, -8, -12], s: [10, 1.5, 5], r: [0, -0.5, 0.5] })
        .add(kugel(1.6, 8, 6), 0x0d3f66, { p: [13.2, 1, -26] }) // Auge
        .geometry(),
      bunt,
    );
    g.add(wal);
    let schwimmt = 0;
    g.userData.update = (dt) => {
      schwimmt += dt;
      const a = -0.85 + schwimmt * 0.018;
      wal.position.set(Math.sin(a) * 470, 95 + Math.sin(schwimmt * 0.3) * 8, -Math.cos(a) * 470);
      wal.rotation.set(Math.sin(schwimmt * 0.6) * 0.06, -Math.PI / 2 - a, 0);
    };
    g.userData.update(0);
  }

  const puffs = [];
  if (T.wolken !== false)
  for (let i = 0; i < (rundum ? 20 : 12); i++) {
    const n = 3 + Math.floor(rng() * 3);
    const ang = rundum ? lerp(-Math.PI, Math.PI, rng()) : lerp(-2.2, 2.2, rng());
    const dist = 600 + rng() * 500;
    const hoch = 190 + rng() * 170;
    for (let k = 0; k < n; k++) {
      const s = 22 + rng() * 22;
      puffs.push(
        knubbel(1, 2)
          .scale(s * 1.3, s * 0.75, s)
          .translate((k - n / 2) * 30 + rng() * 8, hoch + rng() * 8, -dist + rng() * 10)
          .rotateY(-ang),
      );
    }
  }
  if (puffs.length) g.add(new THREE.Mesh(mergeGeometries(puffs), T.wolken ? new THREE.MeshBasicMaterial({ color: T.wolken, fog: false }) : weiss));

  // Sonne – oder der Mond, oder (unter Wasser) gar nichts
  if (T.gestirn !== false) {
    const G = T.gestirn || {};
    const gross = G.gross ?? 1;
    const sonne = new THREE.Mesh(new THREE.CircleGeometry(55 * gross, 32), new THREE.MeshBasicMaterial({ color: G.farbe ?? 0xfff2a8, fog: false }));
    sonne.position.set(...(G.ort ?? [-420, 520, -1100]));
    sonne.lookAt(0, 0, 0);
    const hof = new THREE.Mesh(
      new THREE.CircleGeometry(90 * gross, 32),
      new THREE.MeshBasicMaterial({ color: G.hof ?? 0xfff6c9, fog: false, transparent: true, opacity: 0.35, depthWrite: false }),
    );
    hof.position.copy(sonne.position).multiplyScalar(1.01);
    hof.lookAt(0, 0, 0);
    // Mondkrater
    for (const [x, y, r] of G.flecken || []) {
      const fleck = new THREE.Mesh(new THREE.CircleGeometry(r * gross, 20), new THREE.MeshBasicMaterial({ color: G.fleckFarbe ?? 0xe3dab8, fog: false }));
      fleck.position.set(x * gross, y * gross, 2);
      sonne.add(fleck);
    }
    g.add(hof, sonne);
  }

  for (const o of g.children) o.frustumCulled = false;
  return fest(g); // Berge, Wolken und Gestirn stehen fest in der Welt und werden nicht mit der Strecke gebogen
}

export function himmelTex(T) {
  return canvasTex(4, 256, (g, w, h) => {
    const grd = g.createLinearGradient(0, 0, 0, h);
    grd.addColorStop(0, T.himmel[0]);
    grd.addColorStop(0.45, T.himmel[1]);
    grd.addColorStop(0.7, T.himmel[2]);
    grd.addColorStop(1, T.himmel[2]);
    g.fillStyle = grd;
    g.fillRect(0, 0, w, h);
  });
}

// ---------- Schneeflocken, Pusteblumen ----------

/**
 * Kleine Punkte, die durch die Luft treiben. Sie stehen fest in der Welt und werden in einem
 * Kasten um den Spieler herum immer wieder verwendet – so fährt man wirklich durch sie hindurch.
 */
function buildFlocken(F) {
  const KASTEN = [56, 24, 56];
  const rng = mulberry32(5);
  const start = new Float32Array(F.n * 3);
  for (let i = 0; i < F.n * 3; i++) start[i] = rng() * KASTEN[i % 3];
  const pos = new Float32Array(F.n * 3);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const rund = canvasTex(32, 32, (g) => {
    g.fillStyle = '#fff';
    g.beginPath();
    g.arc(16, 16, 14, 0, 6.3);
    g.fill();
  });
  const pts = new THREE.Points(
    geo,
    new THREE.PointsMaterial({ color: F.farbe, size: F.groesse, map: rund, alphaTest: 0.5, sizeAttenuation: true, fog: false }),
  );
  pts.frustumCulled = false;
  const mod = (a, m) => ((a % m) + m) % m;
  let zeit = 0;
  pts.userData.update = (dt, x, y, z) => {
    zeit += dt;
    for (let i = 0; i < F.n; i++) {
      const k = i * 3;
      const wx = start[k] + Math.sin(zeit * 0.8 + i) * 0.6 + zeit * F.wind * 0.4;
      const wy = start[k + 1] - zeit * F.fall * (0.7 + (i % 5) * 0.12);
      pos[k] = x + mod(wx - x, KASTEN[0]) - KASTEN[0] / 2;
      pos[k + 1] = y + mod(wy - y, KASTEN[1]) - KASTEN[1] / 2;
      pos[k + 2] = z + mod(start[k + 2] - z, KASTEN[2]) - KASTEN[2] / 2;
    }
    geo.attributes.position.needsUpdate = true;
  };
  return pts;
}

// ---------- alles zusammen ----------

export function buildWorld(szene, T) {
  const scene = new THREE.Group(); // alles in einer Gruppe, damit sich das Level austauschen lässt
  szene.add(scene);
  const boden = bodenMat(T);
  scene.add(buildTerrain(T, boden));
  scene.add(buildPath(T));
  const deko = buildDeko(scene, T);
  for (const Z of SERPENTINEN) scene.add(buildHang(Z, T, boden, deko.geos));
  scene.add(buildKehren());
  const wasser = BRUECKEN.map((b) => buildWasser(b, T.wasser));
  for (const b of BRUECKEN) scene.add(buildBruecke(b, T.bruecke));
  scene.add(...wasser);

  scene.add(line(0, karoTex(16, 2)));
  scene.add(line(LEN, karoTex(16, 2)));
  scene.add(bogen(0, schildTex('START'), 0xff6b5e, false));
  scene.add(bogen(LEN, schildTex('ZIEL', { karo: true }), 0x4fc3ff, true));
  for (const rest of [1000, 500, 250]) scene.add(schild(LEN - rest, `Ziel ${rest} m`));

  scene.add(buildAbschnitte(T));
  buildPfosten(deko);
  const drehend = buildMarken(T, deko);
  const backdrop = buildBackdrop(T);
  scene.add(backdrop);
  let zeit = 0;
  const flocken = buildFlocken(T.flocken);
  scene.add(flocken);

  /** Blendet weit entfernte Abschnitte aus, zieht Berge und Wolken mit und lässt die Flocken treiben. */
  const wo = {};
  function update(d, x, y, z, dt = 0) {
    for (const b of deko.buckets) b.visible = (b.userData.d1 > d - 60 && b.userData.d0 < d + 430) || imBlick(b.userData.d0, d) || imBlick(b.userData.d1, d);
    ort(x, z, wo);
    backdrop.position.set(wo.x, y, wo.z);
    backdrop.userData.update?.(dt);
    zeit += dt;
    for (const { teil, bewege } of drehend) {
      if (bewege) bewege(teil, zeit); // Untertasse, U-Boot, Fischschwarm …
      else teil.rotation.z = zeit * 0.9; // Windmühlenflügel
    }
    flocken.userData.update(dt, x, y + 7, z - 14);
    for (const w of wasser) w.material.map.offset.x += w.userData.fliesst * dt; // der Bach fließt
  }

  /**
   * Hängt die Wimpelketten auf – erst wenn die Hindernisse stehen, denn hinter einer Schanze fliegt man hoch hinaus:
   * „gesperrt“ sind die Stücke [von, bis] der Strecke, über denen nichts hängen darf.
   */
  const tore = [];
  function schmuecke(gesperrt = []) {
    const plaetze = markenOrte(T).map((m) => ({ x: m.x, z: m.z, r: m.platz + 0.8 }));
    const frei = (d) => {
      if (d > LEN - 70 || inKehren(d, 45, 25)) return false;
      if (BRUECKEN.some((b) => d > b.von - 22 && d < b.bis + 22)) return false;
      if (gesperrt.some(([von, bis]) => d > von && d < bis)) return false;
      for (const seite of [-1, 1]) {
        for (const dd of [d - 6, d, d + 6]) if (randBei(dd, seite)) return false;
        const o = posAt(d, seite * (HALF_W + 1.0));
        if (plaetze.some((p) => Math.hypot(o.x - p.x, o.z - p.z) < p.r)) return false;
      }
      return true;
    };
    for (let soll = 100; soll < LEN - 70; soll += WEGRAND.wimpel) {
      for (let d = soll; d < soll + WEGRAND.wimpel - 40; d += 10) {
        if (!frei(d) || d - (tore.at(-1) ?? -1e9) < 100) continue;
        eimerBei(deko, d).add(wimpelkette(d));
        tore.push(d);
        break;
      }
    }
  }

  /** Baumstämme in der Nähe von Strecke d. */
  function treesNear(d) {
    const k = Math.floor(d / 20);
    // ein großer Bau steht in mehreren Abschnitten – deshalb jeden Kreis nur einmal
    return [...new Set([...(deko.trees.get(k - 1) || []), ...(deko.trees.get(k) || []), ...(deko.trees.get(k + 1) || [])])];
  }

  /** Räumt das Level wieder ab. */
  function dispose() {
    szene.remove(scene);
    scene.traverse((o) => {
      o.geometry?.dispose();
      if (o.material?.map) {
        o.material.map.dispose();
        o.material.dispose();
      }
    });
  }

  return { update, treesNear, dispose, schmuecke, tore };
}
