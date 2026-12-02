// Keyboard and mouse input, polled once per simulation step.
export function createInput(canvas) {
  const keys = new Set();
  const state = { mx: 640, my: 360, mouseDown: false, pressed: new Set() };
  window.addEventListener('keydown', (e) => {
    if (!keys.has(e.code)) state.pressed.add(e.code);
    keys.add(e.code);
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));
  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    state.mx = ((e.clientX - r.left) / r.width) * canvas.width;
    state.my = ((e.clientY - r.top) / r.height) * canvas.height;
  });
  canvas.addEventListener('mousedown', () => { state.mouseDown = true; state.pressed.add('Mouse'); });
  window.addEventListener('mouseup', () => { state.mouseDown = false; });
  return {
    read() {
      let dx = 0, dy = 0;
      if (keys.has('KeyA') || keys.has('ArrowLeft')) dx -= 1;
      if (keys.has('KeyD') || keys.has('ArrowRight')) dx += 1;
      if (keys.has('KeyW') || keys.has('ArrowUp')) dy -= 1;
      if (keys.has('KeyS') || keys.has('ArrowDown')) dy += 1;
      const dash = keys.has('Space') || state.mouseDown;
      const out = {
        dx, dy, dash,
        mx: state.mx, my: state.my,
        useMouse: dx === 0 && dy === 0 && state.mouseDown,
        start: state.pressed.has('Enter') || state.pressed.has('Mouse'),
        restart: state.pressed.has('KeyR'),
        pause: state.pressed.has('KeyP'),
        pick: state.pressed.has('Digit1') ? 0 : state.pressed.has('Digit2') ? 1 : state.pressed.has('Digit3') ? 2 : -1,
      };
      state.pressed.clear();
      return out;
    },
  };
}

export const IDLE_INPUT = { dx: 0, dy: 0, dash: false, mx: 640, my: 360, useMouse: false, start: false, restart: false, pause: false, pick: -1 };
