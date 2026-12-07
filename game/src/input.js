// Keyboard and mouse state, kept apart from the match rules so the match
// can be driven by real input or, in tests, by scripted calls to the same flags.

export function createInput(canvas) {
  const input = {
    up: false,
    down: false,
    left: false,
    right: false,
    sprint: false,
    shootPressed: false,
    passPressed: false,
    pausePressed: false,
    restartPressed: false,
    mouseX: 640,
    mouseY: 360,
    mouseDown: false,
  };

  const keyMap = {
    KeyW: 'up', ArrowUp: 'up',
    KeyS: 'down', ArrowDown: 'down',
    KeyA: 'left', ArrowLeft: 'left',
    KeyD: 'right', ArrowRight: 'right',
    ShiftLeft: 'sprint', ShiftRight: 'sprint',
  };

  function onKeyDown(event) {
    const flag = keyMap[event.code];
    if (flag) {
      input[flag] = true;
      event.preventDefault();
      return;
    }
    if (event.code === 'Space') { input.shootPressed = true; event.preventDefault(); }
    if (event.code === 'KeyP') input.pausePressed = true;
    if (event.code === 'KeyR') input.restartPressed = true;
    if (event.code === 'KeyJ') input.passPressed = true;
    if (event.code === 'KeyK') input.shootPressed = true;
  }

  function onKeyUp(event) {
    const flag = keyMap[event.code];
    if (flag) input[flag] = false;
  }

  function onMouseMove(event) {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = ((event.clientX - rect.left) / rect.width) * canvas.width;
    input.mouseY = ((event.clientY - rect.top) / rect.height) * canvas.height;
  }

  function onMouseDown(event) {
    onMouseMove(event);
    input.mouseDown = true;
    input.passPressed = true;
    event.preventDefault();
  }

  function onMouseUp() { input.mouseDown = false; }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mousedown', onMouseDown);
  window.addEventListener('mouseup', onMouseUp);
  return input;
}

// Read the current movement direction as a unit vector (0,0 when idle).
export function movementDirection(input) {
  const x = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const y = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  if (x === 0 && y === 0) return { x: 0, y: 0 };
  const len = Math.hypot(x, y);
  return { x: x / len, y: y / len };
}

// Aim direction from a player to the mouse, for passes and shots.
export function aimDirection(input, fromX, fromY) {
  const dx = input.mouseX - fromX;
  const dy = input.mouseY - fromY;
  const len = Math.hypot(dx, dy);
  if (len < 1) return { x: 1, y: 0 };
  return { x: dx / len, y: dy / len };
}
