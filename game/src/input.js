// Keyboard and mouse input: movement keys, fire, chain-dash, menu clicks.

export function createInput(canvas) {
  const input = {
    keys: new Set(),
    mouse: { x: 480, y: 470, down: false, clicked: false },
    pressed: new Set(),
  };

  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if (!input.keys.has(key)) input.pressed.add(key);
    input.keys.add(key);
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) event.preventDefault();
  });
  window.addEventListener('keyup', (event) => input.keys.delete(event.key.toLowerCase()));

  const toCanvas = (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouse.x = ((event.clientX - rect.left) / rect.width) * canvas.width;
    input.mouse.y = ((event.clientY - rect.top) / rect.height) * canvas.height;
  };
  canvas.addEventListener('mousemove', toCanvas);
  canvas.addEventListener('mousedown', (event) => {
    toCanvas(event);
    input.mouse.down = true;
    input.mouse.clicked = true;
  });
  window.addEventListener('mouseup', () => {
    input.mouse.down = false;
  });

  return input;
}

export function consumeFrameInput(input) {
  const frame = { pressed: new Set(input.pressed), clicked: input.mouse.clicked };
  input.pressed.clear();
  input.mouse.clicked = false;
  return frame;
}

export function moveVector(input) {
  let x = 0;
  let y = 0;
  if (input.keys.has('a') || input.keys.has('arrowleft')) x -= 1;
  if (input.keys.has('d') || input.keys.has('arrowright')) x += 1;
  if (input.keys.has('w') || input.keys.has('arrowup')) y -= 1;
  if (input.keys.has('s') || input.keys.has('arrowdown')) y += 1;
  const len = Math.hypot(x, y) || 1;
  return { x: x / len, y: y / len };
}
