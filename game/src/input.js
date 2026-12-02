// Keyboard and mouse, folded into one move vector the world can consume.
// Controls answer in the same frame: keys are read straight from state.
export function createInput(canvas) {
  const keys = new Set();
  const input = {
    moveX: 0,
    moveY: 0,
    dashPressed: false,
    startPressed: false,
    restartPressed: false,
    pausePressed: false,
    choosePressed: 0,
    clickPressed: false,
    pointerActive: false,
    pointerX: 0,
    pointerY: 0,
  };

  function onKeyDown(event) {
    const key = event.key.toLowerCase();
    keys.add(key);
    if (key === ' ' || key === 'shift') input.dashPressed = true;
    if (key === 'enter') input.startPressed = true;
    if (key === 'r') input.restartPressed = true;
    if (key === 'p') input.pausePressed = true;
    if (key === '1' || key === '2' || key === '3') input.choosePressed = Number(key);
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) {
      event.preventDefault();
    }
  }

  function onKeyUp(event) {
    keys.delete(event.key.toLowerCase());
  }

  function onPointerMove(event) {
    const rect = canvas.getBoundingClientRect();
    input.pointerX = ((event.clientX - rect.left) / rect.width) * 1280;
    input.pointerY = ((event.clientY - rect.top) / rect.height) * 720;
    input.pointerActive = true;
  }

  function onPointerDown(event) {
    onPointerMove(event);
    input.dashPressed = true;
    input.startPressed = true;
    input.clickPressed = true;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerdown', onPointerDown);

  input.read = function read(playerX, playerY) {
    let x = 0;
    let y = 0;
    if (keys.has('a') || keys.has('arrowleft')) x -= 1;
    if (keys.has('d') || keys.has('arrowright')) x += 1;
    if (keys.has('w') || keys.has('arrowup')) y -= 1;
    if (keys.has('s') || keys.has('arrowdown')) y += 1;
    if (x === 0 && y === 0 && input.pointerActive) {
      const dx = input.pointerX - playerX;
      const dy = input.pointerY - playerY;
      const len = Math.hypot(dx, dy);
      if (len > 14) {
        x = dx / len;
        y = dy / len;
      }
    }
    const len = Math.hypot(x, y);
    if (len > 1) {
      x /= len;
      y /= len;
    }
    const frame = {
      moveX: x,
      moveY: y,
      dash: input.dashPressed,
      start: input.startPressed,
      restart: input.restartPressed,
      pause: input.pausePressed,
      choose: input.choosePressed,
      click: input.clickPressed,
      clickX: input.pointerX,
      clickY: input.pointerY,
    };
    input.dashPressed = false;
    input.startPressed = false;
    input.restartPressed = false;
    input.pausePressed = false;
    input.choosePressed = 0;
    input.clickPressed = false;
    return frame;
  };

  return input;
}
