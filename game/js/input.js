// Keyboard and mouse flight controls. Held keys become pitch, roll
// and throttle inputs; taps become actions (drop, gear, flaps,
// camera, pause, restart). Mouse drag steers like a stick.

export function createInput() {
  return {
    keys: new Set(),
    mouse: { down: false, dx: 0, dy: 0, x: 0, y: 0 },
    actions: [],
  };
}

const ACTION_KEYS = {
  Space: 'drop',
  KeyG: 'gear',
  KeyF: 'flaps',
  KeyC: 'camera',
  KeyP: 'pause',
  KeyR: 'restart',
  Enter: 'confirm',
};

export function attachInput(input, canvas, onFirstTouch) {
  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
    if (!event.repeat && ACTION_KEYS[event.code]) input.actions.push(ACTION_KEYS[event.code]);
    input.keys.add(event.code);
    onFirstTouch();
  });
  window.addEventListener('keyup', (event) => input.keys.delete(event.code));
  window.addEventListener('blur', () => input.keys.clear());

  canvas.addEventListener('pointerdown', (event) => {
    input.mouse.down = true;
    input.mouse.x = event.clientX;
    input.mouse.y = event.clientY;
    input.actions.push('confirm');
    onFirstTouch();
  });
  window.addEventListener('pointermove', (event) => {
    if (!input.mouse.down) return;
    input.mouse.dx += event.clientX - input.mouse.x;
    input.mouse.dy += event.clientY - input.mouse.y;
    input.mouse.x = event.clientX;
    input.mouse.y = event.clientY;
  });
  window.addEventListener('pointerup', () => {
    input.mouse.down = false;
  });
}

// Fold the held keys and mouse drag into one frame of flight input.
export function readFlightInput(input) {
  const keys = input.keys;
  let pitch = 0;
  let roll = 0;
  let throttleDelta = 0;
  if (keys.has('ArrowUp')) pitch += 1;
  if (keys.has('ArrowDown')) pitch -= 1;
  if (keys.has('ArrowLeft') || keys.has('KeyA')) roll -= 1;
  if (keys.has('ArrowRight') || keys.has('KeyD')) roll += 1;
  if (keys.has('KeyW')) throttleDelta += 1;
  if (keys.has('KeyS')) throttleDelta -= 1;
  if (input.mouse.down) {
    roll += Math.max(-1, Math.min(1, input.mouse.dx / 90));
    pitch += Math.max(-1, Math.min(1, -input.mouse.dy / 90));
    input.mouse.dx *= 0.55;
    input.mouse.dy *= 0.55;
  }
  return {
    pitch: Math.max(-1, Math.min(1, pitch)),
    roll: Math.max(-1, Math.min(1, roll)),
    throttleDelta,
  };
}

export function drainActions(input) {
  const actions = input.actions;
  input.actions = [];
  return actions;
}
