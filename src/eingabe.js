// Tastatur, Touch-Knöpfe und Neigen des Handys. Am Handy wird nur gelenkt und gesprungen –
// wer den Finger nach dem Sprung liegen lässt und dabei lenkt, driftet.
// An der Tastatur kommen Ducken (schneller), Aufrichten (bremsen) und eine eigene Drift-Taste dazu.

export const input = {
  left: false,
  right: false,
  jumpBuf: 0, // ein Sprung wird kurz vorgemerkt, falls man einen Tick zu früh drückt
  halten: false, // die Drift-Taste (oder der Finger nach dem Sprung) ist unten: so wird gedriftet
  ducken: false, // Pfeil hoch: geduckt geht es schneller, aber die Lenkung wird träger
  bremsen: false, // Pfeil runter: aufrichten und bremsen
  tilt: 0, // Lenkung durch Neigen des Handys, -1 … 1
  tiltAktiv: false,
  get steer() {
    const tasten = (this.right ? 1 : 0) - (this.left ? 1 : 0);
    return tasten !== 0 ? tasten : this.tilt;
  },
};

export const TOUCH = matchMedia('(pointer: coarse)').matches;

// Neigungssteuerung: ab TOT Grad wird gelenkt, bei VOLL Grad ist der Einschlag voll.
const TOT = 2.5;
const VOLL = 20;
let neigungAn = false;

/**
 * Schaltet die Lenkung durch Neigen ein. Muss direkt aus einem Tipp heraus aufgerufen werden,
 * weil das iPhone erst dann nach der Erlaubnis für die Bewegungssensoren fragt.
 */
export async function neigungStarten() {
  if (neigungAn || !TOUCH || !('DeviceOrientationEvent' in window)) return;
  try {
    if (typeof DeviceOrientationEvent.requestPermission === 'function') {
      if ((await DeviceOrientationEvent.requestPermission()) !== 'granted') return;
    }
  } catch {
    return;
  }
  neigungAn = true;
  const RAD = Math.PI / 180;
  addEventListener('deviceorientation', (e) => {
    if (e.beta == null || e.gamma == null) return;
    // Wohin zeigt „unten“ aus Sicht des Geräts? (x = rechte Kante, y = Oberkante)
    const b = e.beta * RAD;
    const g = e.gamma * RAD;
    const gx = Math.cos(b) * Math.sin(g);
    const gy = -Math.sin(b);
    // … und davon der Anteil nach „rechts auf dem Bildschirm“, je nachdem, wie das Handy gedreht ist.
    // So funktioniert es hochkant wie quer, flach wie aufrecht gehalten.
    const dreh = (((screen.orientation?.angle ?? window.orientation ?? 0) % 360) + 360) % 360;
    const rechts = dreh === 90 ? -gy : dreh === 270 ? gy : dreh === 180 ? -gx : gx;
    const grad = Math.asin(Math.max(-1, Math.min(1, rechts))) / RAD;
    input.tilt = Math.sign(grad) * Math.max(0, Math.min(1, (Math.abs(grad) - TOT) / (VOLL - TOT)));
    if (!input.tiltAktiv) {
      input.tiltAktiv = true;
      document.body.classList.add('neigung'); // blendet die Lenk-Knöpfe aus
    }
  });
}

const TASTEN = {
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  ArrowUp: 'ducken',
  KeyW: 'ducken',
  ArrowDown: 'bremsen',
  KeyS: 'bremsen',
  ControlLeft: 'halten',
  ControlRight: 'halten',
  ShiftLeft: 'halten', // für alle, die mit WASD fahren: Strg+W würde das Browserfenster schließen
};

/** onKey bekommt 'jump' oder den Tastencode (für Start, Pause, Ton …). */
export function initInput(onKey) {
  addEventListener('keydown', (e) => {
    if (TASTEN[e.code]) {
      input[TASTEN[e.code]] = true;
      e.preventDefault();
      if (!e.repeat) onKey(e.code); // vor dem Start wählen die Pfeiltasten die Figur
    } else if (e.code === 'Space') {
      e.preventDefault();
      if (!e.repeat) {
        input.jumpBuf = 0.18;
        onKey('jump');
      }
    } else {
      // Wer gerade driftet, hält Strg: Dann sollen P, M und G nicht Drucken, Verkleinern oder Suchen auslösen
      if (e.ctrlKey && /^Key[GMP]$/.test(e.code)) e.preventDefault();
      if (!e.repeat) onKey(e.code);
    }
  });
  addEventListener('keyup', (e) => {
    if (TASTEN[e.code]) input[TASTEN[e.code]] = false;
    if (e.code === 'Space') e.preventDefault();
  });
  addEventListener('blur', () => {
    input.left = input.right = input.halten = input.ducken = input.bremsen = false;
  });
  // Der Finger, der gesprungen ist, hält den Drift – bis genau dieser Finger wieder loslässt
  let finger = null;
  const fingerAb = (e) => {
    input.halten = true;
    finger = e.pointerId;
  };
  const fingerAuf = (e) => {
    if (e.pointerId === finger) {
      finger = null;
      input.halten = false;
    }
  };
  addEventListener('pointerup', fingerAuf);
  addEventListener('pointercancel', fingerAuf);

  const halten = (id, name) => {
    const el = document.getElementById(id);
    if (!el) return;
    const an = (e) => {
      e.preventDefault();
      input[name] = true;
    };
    const aus = (e) => {
      e.preventDefault();
      input[name] = false;
    };
    el.addEventListener('pointerdown', an);
    el.addEventListener('pointerup', aus);
    el.addEventListener('pointercancel', aus);
    el.addEventListener('pointerleave', aus);
  };
  halten('t-links', 'left');
  halten('t-rechts', 'right');
  // Bei Neigungssteuerung: irgendwo aufs Bild tippen = springen
  document.getElementById('spiel').addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse') return;
    e.preventDefault();
    input.jumpBuf = 0.18;
    fingerAb(e);
    onKey('jump-tipp');
  });
  const sprung = document.getElementById('t-sprung');
  if (sprung)
    sprung.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      input.jumpBuf = 0.18;
      fingerAb(e);
      onKey('jump');
    });
}
