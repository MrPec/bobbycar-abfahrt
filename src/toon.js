// Comic-Look: Stufen-Schattierung, dunkle Kontur und ein Baukasten,
// der viele einfache Formen zu einem einzigen Netz verschmilzt.

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { BIEGUNG } from './bahn.js';

export const KONTUR = 0x3a2418;

// ---------- Serpentinen: Die Welt wird erst beim Zeichnen um die Kehren gebogen ----------
// Alles im Spiel steht auf der geraden Strecke (siehe bahn.js). Jedes Material bekommt deshalb denselben Zusatz
// im Shader: Er legt jeden Eckpunkt an die Stelle, an der er in der gebogenen Welt liegt, und dreht die Normale mit.
// Ohne Serpentinen im Level (biegeN = 0) bleibt alles, wo es ist. Was fest in der Welt steht – der Berghang
// zwischen den Kehren, Berge und Wolken –, nimmt sich mit „WELTFEST“ davon aus (siehe fest()).

const BIEGE_FUNKTION = /* glsl */ `
uniform vec4 biegeA[ ${BIEGUNG.k.value.length} ]; // je Stück: Beginn d, Ort x, Ort z, Richtung
uniform float biegeK[ ${BIEGUNG.k.value.length} ]; // Krümmung (0 = gerade)
uniform int biegeN;
vec3 biege( vec3 w, out float psi ) {
	psi = 0.0;
	if ( biegeN == 0 ) return w;
	float d = - w.z;
	vec4 a = biegeA[ 0 ];
	float k = biegeK[ 0 ];
	for ( int i = 1; i < ${BIEGUNG.k.value.length}; i ++ ) {
		if ( i < biegeN && d >= biegeA[ i ].x ) { a = biegeA[ i ]; k = biegeK[ i ]; }
	}
	float s = d - a.x;
	vec2 m;
	if ( k == 0.0 ) {
		psi = a.w;
		m = a.yz + s * vec2( sin( psi ), - cos( psi ) );
	} else {
		psi = a.w + k * s;
		m = a.yz + vec2( cos( a.w ) - cos( psi ), sin( a.w ) - sin( psi ) ) / k;
	}
	return vec3( m.x + w.x * cos( psi ), w.y, m.y + w.x * sin( psi ) );
}
`;

const BIEGE_ORT = /* glsl */ `
vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
vec4 biegeWelt = modelMatrix * mvPosition;
#ifndef WELTFEST
	float biegePsi;
	biegeWelt.xyz = biege( biegeWelt.xyz, biegePsi );
#endif
mvPosition = viewMatrix * biegeWelt;
gl_Position = projectionMatrix * mvPosition;
`;

const BIEGE_WELTORT = /* glsl */ `
#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = biegeWelt;
#endif
`;

const BIEGE_NORMALE = /* glsl */ `
#ifndef WELTFEST
	if ( biegeN > 0 ) {
		vec4 biegeP = vec4( position, 1.0 );
		#ifdef USE_INSTANCING
			biegeP = instanceMatrix * biegeP;
		#endif
		float biegeW;
		biege( ( modelMatrix * biegeP ).xyz, biegeW );
		vec3 nw = transformedNormal * mat3( viewMatrix ); // zurück in die Welt …
		float bc = cos( biegeW );
		float bs = sin( biegeW );
		nw = vec3( nw.x * bc - nw.z * bs, nw.y, nw.x * bs + nw.z * bc ); // … mit der Strecke drehen …
		transformedNormal = mat3( viewMatrix ) * nw; // … und wieder vor die Kamera
	}
#endif
`;

/** Baut die Biegung in den Shader eines Materials ein. Wer ein eigenes onBeforeCompile hat, ruft dies darin auf. */
export function biegeShader(shader) {
  shader.uniforms.biegeA = BIEGUNG.a;
  shader.uniforms.biegeK = BIEGUNG.k;
  shader.uniforms.biegeN = BIEGUNG.n;
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', `#include <common>${BIEGE_FUNKTION}`)
    .replace('#include <project_vertex>', BIEGE_ORT)
    .replace('#include <worldpos_vertex>', BIEGE_WELTORT)
    .replace('#include <defaultnormal_vertex>', `#include <defaultnormal_vertex>${BIEGE_NORMALE}`);
}
// … und zwar bei allen, auch bei denen, die three.js selbst anlegt (etwa für die Schatten)
THREE.Material.prototype.onBeforeCompile = biegeShader;

const festCache = new WeakMap();
/** Dasselbe Material für Dinge, die fest in der Welt stehen und nicht mit der Strecke gebogen werden. */
export function festMat(m) {
  let f = festCache.get(m);
  if (!f) {
    f = m.clone();
    f.defines = { ...f.defines, WELTFEST: '' };
    if (Object.hasOwn(m, 'onBeforeCompile')) f.onBeforeCompile = m.onBeforeCompile;
    if (Object.hasOwn(m, 'customProgramCacheKey')) f.customProgramCacheKey = m.customProgramCacheKey;
    festCache.set(m, f);
  }
  return f;
}
/** Nimmt ein Objekt samt allem, was daran hängt, von der Biegung aus. */
export function fest(obj) {
  obj.traverse((o) => {
    if (o.material) o.material = festMat(o.material);
    o.userData.fest = true; // liegt wirklich dort, wo three.js es vermutet – darf also vorab aussortiert werden
  });
  return obj;
}

// Vier Helligkeitsstufen statt weichem Verlauf.
const grad = new THREE.DataTexture(new Uint8Array([150, 150, 212, 255]), 4, 1, THREE.RedFormat);
grad.minFilter = grad.magFilter = THREE.NearestFilter;
grad.needsUpdate = true;
export const gradientMap = grad;

const matCache = new Map();
export function toonMat(color, extra) {
  if (extra) return new THREE.MeshToonMaterial({ color, gradientMap: grad, ...extra });
  let m = matCache.get(color);
  if (!m) {
    m = new THREE.MeshToonMaterial({ color, gradientMap: grad });
    matCache.set(color, m);
  }
  return m;
}

/** Material für verschmolzene Netze: die Farbe steckt in den Eckpunkten. */
export const vertexToon = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: grad });

/** Für alles, was von selbst leuchtet (Fenster, Laternen, Kürbisgesichter): Farbe ohne Licht und Schatten. */
export const glutMat = new THREE.MeshBasicMaterial({ vertexColors: true });

/** Seifenblase: am Rand kräftiger als in der Mitte – für den Schutzschild und die Helme. */
export const blaseMat = (farbe) =>
  new THREE.ShaderMaterial({
    uniforms: { farbe: { value: new THREE.Color(farbe) }, kraft: { value: 1 } },
    vertexShader: `
      #include <common>
      varying vec3 vN;
      varying vec3 vV;
      void main() {
        vec3 transformed = position;
        #include <project_vertex>
        vN = normalize(normalMatrix * normal);
        vV = normalize(-mvPosition.xyz);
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

// Kontur: dieselbe Form noch einmal, aufgeblasen und von innen gezeichnet.
const outlineCache = new Map();
export function outlineMat(thickness = 0.03) {
  let m = outlineCache.get(thickness);
  if (!m) {
    m = new THREE.MeshBasicMaterial({ color: KONTUR, side: THREE.BackSide });
    m.onBeforeCompile = (shader) => {
      biegeShader(shader);
      shader.vertexShader = shader.vertexShader.replace(
        '#include <begin_vertex>',
        `vec3 transformed = position + normalize( normal ) * ${thickness.toFixed(4)};`,
      );
    };
    m.customProgramCacheKey = () => 'kontur' + thickness;
    outlineCache.set(thickness, m);
  }
  return m;
}

/** Netz mit Kontur. */
export function outlined(geo, material, { outline = 0.03, shadow = true } = {}) {
  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = shadow;
  if (outline > 0) mesh.add(new THREE.Mesh(geo, outlineMat(outline)));
  return mesh;
}

const _c = new THREE.Color();
const _m = new THREE.Matrix4();
const _p = new THREE.Vector3();
const _q = new THREE.Quaternion();
const _s = new THREE.Vector3();
const _e = new THREE.Euler();
const UP = new THREE.Vector3(0, 1, 0);

function bake(geo, color, matrix) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  g.applyMatrix4(matrix);
  for (const name of Object.keys(g.attributes)) {
    if (name !== 'position' && name !== 'normal') g.deleteAttribute(name);
  }
  const n = g.attributes.position.count;
  const col = new Float32Array(n * 3);
  _c.set(color);
  for (let i = 0; i < n; i++) {
    col[i * 3] = _c.r;
    col[i * 3 + 1] = _c.g;
    col[i * 3 + 2] = _c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}

/**
 * Baukasten: Formen mit Farbe, Position (p), Drehung (r) und Größe (s) sammeln
 * und am Ende als ein Netz ausgeben. Das spart sehr viele Zeichenaufrufe.
 */
export class Builder {
  constructor() {
    this.parts = [];
  }

  add(geo, color, t = {}) {
    const p = t.p || [0, 0, 0];
    const s = t.s ?? 1;
    _p.set(p[0], p[1], p[2]);
    if (t.q) _q.copy(t.q);
    else {
      const r = t.r || [0, 0, 0];
      _q.setFromEuler(_e.set(r[0], r[1], r[2]));
    }
    if (typeof s === 'number') _s.set(s, s, s);
    else _s.set(s[0], s[1], s[2]);
    _m.compose(_p, _q, _s);
    this.parts.push(bake(geo, color, _m));
    return this;
  }

  /** Runder Stab von a nach b – für Arme und Beine. */
  limb(a, b, radius, color) {
    const va = new THREE.Vector3(...a);
    const vb = new THREE.Vector3(...b);
    const len = va.distanceTo(vb);
    const q = new THREE.Quaternion().setFromUnitVectors(UP, vb.clone().sub(va).normalize());
    const mid = va.clone().add(vb).multiplyScalar(0.5);
    return this.add(new THREE.CapsuleGeometry(radius, len, 4, 10), color, { p: mid.toArray(), q });
  }

  geometry() {
    return mergeGeometries(this.parts);
  }

  mesh(opts) {
    return outlined(this.geometry(), vertexToon, opts);
  }
}

// Häufig gebrauchte Grundformen.
export const kugel = (r = 1, w = 18, h = 12) => new THREE.SphereGeometry(r, w, h);
export const knubbel = (r = 1, detail = 1) => new THREE.IcosahedronGeometry(r, detail);
export const zylinder = (r1, r2, h, seg = 12) => new THREE.CylinderGeometry(r1, r2, h, seg);
export const kegel = (r, h, seg = 10) => new THREE.ConeGeometry(r, h, seg);
