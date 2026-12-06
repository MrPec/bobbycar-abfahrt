// Staub, Spritzer, Funken und Konfetti: viele kleine Klümpchen in einem einzigen Netz.

import * as THREE from 'three';

const _m = new THREE.Matrix4();
const _p = new THREE.Vector3();
const _q = new THREE.Quaternion();
const _s = new THREE.Vector3();
const _c = new THREE.Color();

export class Partikel {
  constructor(scene, n = 260) {
    this.n = n;
    this.items = Array.from({ length: n }, () => ({ life: 0, max: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, size: 0.1, g: 0, drag: 0 }));
    this.next = 0;
    this.mesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial(), n);
    this.mesh.frustumCulled = false;
    _m.makeScale(0, 0, 0);
    for (let i = 0; i < n; i++) {
      this.mesh.setMatrixAt(i, _m);
      this.mesh.setColorAt(i, _c.set(0xffffff));
    }
    scene.add(this.mesh);
  }

  spawn(x, y, z, vx, vy, vz, { color = 0xffffff, size = 0.12, life = 0.6, g = 12, drag = 1.5 } = {}) {
    const i = this.next;
    this.next = (this.next + 1) % this.n;
    Object.assign(this.items[i], { life, max: life, x, y, z, vx, vy, vz, size, g, drag });
    this.mesh.setColorAt(i, _c.set(color));
    this.mesh.instanceColor.needsUpdate = true;
  }

  /** Wolke aus n Teilchen, zufällig in alle Richtungen. */
  burst(n, x, y, z, speed, up, opts = {}) {
    const farben = opts.colors;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.283;
      const v = speed * (0.4 + Math.random() * 0.6);
      this.spawn(x, y, z, Math.cos(a) * v, up * (0.5 + Math.random() * 0.7), Math.sin(a) * v, {
        ...opts,
        color: farben ? farben[Math.floor(Math.random() * farben.length)] : opts.color,
        size: (opts.size || 0.12) * (0.7 + Math.random() * 0.6),
      });
    }
  }

  update(dt) {
    _q.identity();
    for (let i = 0; i < this.n; i++) {
      const p = this.items[i];
      if (p.life <= 0) continue;
      p.life -= dt;
      p.vy -= p.g * dt;
      const k = Math.exp(-p.drag * dt);
      p.vx *= k;
      p.vz *= k;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      const s = p.life > 0 ? p.size * Math.min(1, (p.life / p.max) * 2.5) : 0;
      _m.compose(_p.set(p.x, p.y, p.z), _q, _s.set(s, s, s));
      this.mesh.setMatrixAt(i, _m);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
