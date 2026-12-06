// Tastatur und Touch-Knöpfe.

export const input = {
  left: false,
  right: false,
  up: false,
  down: false,
  jumpBuf: 0, // ein Sprung wird kurz vorgemerkt, falls man einen Tick zu früh drückt
  get steer() {
    return (this.right ? 1 : 0) - (this.left ? 1 : 0);
  },
};

const TASTEN = {
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  ArrowUp: 'up',
  KeyW: 'up',
  ArrowDown: 'down',
  KeyS: 'down',
};

/** onKey bekommt 'jump' oder den Tastencode (für Start, Pause, Ton …). */
export function initInput(onKey) {
  addEventListener('keydown', (e) => {
    if (TASTEN[e.code]) {
      input[TASTEN[e.code]] = true;
      e.preventDefault();
    } else if (e.code === 'Space') {
      e.preventDefault();
      if (!e.repeat) {
        input.jumpBuf = 0.18;
        onKey('jump');
      }
    } else if (!e.repeat) {
      onKey(e.code);
    }
  });
  addEventListener('keyup', (e) => {
    if (TASTEN[e.code]) input[TASTEN[e.code]] = false;
    if (e.code === 'Space') e.preventDefault();
  });
  addEventListener('blur', () => {
    input.left = input.right = input.up = input.down = false;
  });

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
  const sprung = document.getElementById('t-sprung');
  if (sprung)
    sprung.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      input.jumpBuf = 0.18;
      onKey('jump');
    });
}
