// Komodo Clash — keyboard, mouse and touch input.
// Desktop: WASD/arrows move, Shift turbo, X pass, hold Space to charge a shot,
// C slide tackle, P pause, M mute, R restart, Enter start.
// Touch: left-half virtual joystick, on-screen PASS / SHOOT / TURBO / SLIDE
// buttons drawn by the renderer; this module only tracks the pointer state.

export const input = {
  moveX: 0, moveY: 0,
  turbo: false,
  passPressed: false,
  shootHeld: false,
  shootReleased: false,
  slidePressed: false,
  startPressed: false,
  pausePressed: false,
  mutePressed: false,
  restartPressed: false,
  aimX: null, aimY: null,      // mouse aim point in canvas coordinates
  clickShot: false,
  joyActive: false, joyId: null, joyBaseX: 0, joyBaseY: 0, joyX: 0, joyY: 0,
  touchButtons: {},            // name -> pointerId currently holding it
  anyGesture: false,
};

const keys = new Set();
let canvasEl = null;

const BUTTONS = [
  { name: "shoot", x: 1175, y: 600, r: 52 },
  { name: "pass", x: 1062, y: 640, r: 44 },
  { name: "turbo", x: 1175, y: 478, r: 40 },
  { name: "slide", x: 1062, y: 530, r: 40 },
];
export function touchButtonLayout() { return BUTTONS; }

function toCanvas(e) {
  const rect = canvasEl.getBoundingClientRect();
  return {
    x: (e.clientX - rect.left) * (1280 / rect.width),
    y: (e.clientY - rect.top) * (720 / rect.height),
  };
}

export function initInput(canvas, onGesture) {
  canvasEl = canvas;
  const gesture = () => { input.anyGesture = true; if (onGesture) onGesture(); };

  window.addEventListener("keydown", (e) => {
    gesture();
    const k = e.key.toLowerCase();
    if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(k)) e.preventDefault();
    if (e.repeat) return;
    keys.add(k);
    if (k === "x" || k === "j") input.passPressed = true;
    if (k === " " || k === "k") input.shootHeld = true;
    if (k === "c" || k === "l") input.slidePressed = true;
    if (k === "enter") input.startPressed = true;
    if (k === "p") input.pausePressed = true;
    if (k === "m") input.mutePressed = true;
    if (k === "r") input.restartPressed = true;
  });
  window.addEventListener("keyup", (e) => {
    const k = e.key.toLowerCase();
    keys.delete(k);
    if ((k === " " || k === "k") && input.shootHeld) {
      input.shootHeld = false;
      input.shootReleased = true;
    }
  });

  canvas.addEventListener("mousemove", (e) => {
    const p = toCanvas(e); input.aimX = p.x; input.aimY = p.y;
  });
  canvas.addEventListener("mousedown", (e) => {
    gesture();
    const p = toCanvas(e); input.aimX = p.x; input.aimY = p.y;
    input.clickShot = true;
    input.startPressed = true;
  });

  canvas.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "mouse") return;
    gesture();
    const p = toCanvas(e);
    for (const b of BUTTONS) {
      if (Math.hypot(p.x - b.x, p.y - b.y) <= b.r + 14) {
        input.touchButtons[b.name] = e.pointerId;
        if (b.name === "pass") input.passPressed = true;
        if (b.name === "slide") input.slidePressed = true;
        if (b.name === "shoot") input.shootHeld = true;
        input.startPressed = true;
        return;
      }
    }
    if (p.x < 640 && !input.joyActive) {
      input.joyActive = true; input.joyId = e.pointerId;
      input.joyBaseX = p.x; input.joyBaseY = p.y; input.joyX = p.x; input.joyY = p.y;
    }
    input.startPressed = true;
  });
  canvas.addEventListener("pointermove", (e) => {
    if (input.joyActive && e.pointerId === input.joyId) {
      const p = toCanvas(e); input.joyX = p.x; input.joyY = p.y;
    }
  });
  const release = (e) => {
    if (input.joyActive && e.pointerId === input.joyId) input.joyActive = false;
    for (const name of Object.keys(input.touchButtons)) {
      if (input.touchButtons[name] === e.pointerId) {
        delete input.touchButtons[name];
        if (name === "shoot" && input.shootHeld) {
          input.shootHeld = false; input.shootReleased = true;
        }
      }
    }
  };
  canvas.addEventListener("pointerup", release);
  canvas.addEventListener("pointercancel", release);
}

// Called once per frame before the world update.
export function pollInput() {
  let x = 0, y = 0;
  if (keys.has("a") || keys.has("arrowleft")) x -= 1;
  if (keys.has("d") || keys.has("arrowright")) x += 1;
  if (keys.has("w") || keys.has("arrowup")) y -= 1;
  if (keys.has("s") || keys.has("arrowdown")) y += 1;
  if (input.joyActive) {
    const dx = input.joyX - input.joyBaseX;
    const dy = input.joyY - input.joyBaseY;
    const d = Math.hypot(dx, dy);
    if (d > 12) { x = dx / Math.max(d, 60); y = dy / Math.max(d, 60); }
  }
  const len = Math.hypot(x, y);
  if (len > 1) { x /= len; y /= len; }
  input.moveX = x; input.moveY = y;
  input.turbo = keys.has("shift") || !!input.touchButtons.turbo;
}

// Called after the world update so one-frame presses do not repeat.
export function clearPresses() {
  input.passPressed = false;
  input.shootReleased = false;
  input.slidePressed = false;
  input.startPressed = false;
  input.pausePressed = false;
  input.mutePressed = false;
  input.restartPressed = false;
  input.clickShot = false;
}
