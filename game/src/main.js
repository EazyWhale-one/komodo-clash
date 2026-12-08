// Komodo Clash — bootstrap, fixed-timestep loop, event -> sound/confetti
// wiring, responsive canvas scaling, and staged screenshot poses (?shot=).

import { createMatch, startMatch, updateMatch, kickoff, PITCH } from "./world.js";
import { draw, burstConfetti } from "./render.js";
import { initInput, input, pollInput, clearPresses } from "./input.js";
import { ensureAudio, toggleMute, sfx, muted } from "./audio.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const state = createMatch();
kickoff(state, 0);
state.phase = "title";

initInput(canvas, ensureAudio);

function fitCanvas() {
  const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 720);
  canvas.style.width = Math.floor(1280 * scale) + "px";
  canvas.style.height = Math.floor(720 * scale) + "px";
}
window.addEventListener("resize", fitCanvas);
fitCanvas();

// Staged poses for screenshots: same code and render, staged match state.
const shot = new URLSearchParams(location.search).get("shot");
if (shot) {
  startMatch(state);
  state.events.length = 0;
  if (shot === "start") {
    state.phase = "title";
    state.score = [0, 0]; state.time = 90; state.style = 0;
  } else if (shot === "play") {
    state.score = [1, 1]; state.time = 47; state.style = 640; state.combo = 3;
    const fw = state.players[3];
    fw.x = 820; fw.y = 430; fw.face = -0.35;
    state.players[2].x = 660; state.players[2].y = 300;
    state.players[1].x = 430; state.players[1].y = 500;
    state.players[6].x = 905; state.players[6].y = 360;
    state.players[5].x = 1010; state.players[5].y = 470;
    state.players[7].x = 760; state.players[7].y = 210;
    state.ball.owner = fw; state.ball.lastTouch = fw;
    state.ball.x = fw.x + 22; state.ball.y = fw.y - 8;
    state.controlled = fw;
    state.banner = "Sharp pass! +40"; state.bannerT = 2;
  } else if (shot === "goal") {
    state.score = [2, 1]; state.time = 31; state.style = 1180;
    state.phase = "goal"; state.goalTeam = 0; state.goalT = 2.4; state.scorer = "Arka";
    state.ball.owner = null;
    state.ball.x = PITCH.x1 + 18; state.ball.y = 382;
    state.players[3].x = 1040; state.players[3].y = 410;
    burstConfetti(PITCH.x1 - 60, 360, 0);
    burstConfetti(640, 300, 0);
  } else if (shot === "end") {
    state.score = [3, 2]; state.time = 0; state.style = 1745;
    state.shots = [7, 5]; state.passes = 14; state.tackles = 5;
    state.phase = "end";
    burstConfetti(640, 260, 0);
  }
}

function handleEvents() {
  for (const e of state.events) {
    if (e.type === "kick") sfx.kick(e.power || 0.5);
    else if (e.type === "pass") sfx.pass();
    else if (e.type === "tackle" || e.type === "slide") sfx.tackle();
    else if (e.type === "post") sfx.post();
    else if (e.type === "board") sfx.board();
    else if (e.type === "save") { sfx.kick(0.4); sfx.tackle(); }
    else if (e.type === "whistle") sfx.whistle(e.times || 1);
    else if (e.type === "goal") { sfx.goal(); burstConfetti(e.x - 40, e.y, 0); burstConfetti(640, 280, 0); }
    else if (e.type === "concede") sfx.concede();
  }
}

let last = performance.now();
let accumulator = 0;
const STEP = 1 / 120;

function frame(now) {
  requestAnimationFrame(frame);
  let dt = Math.min(0.1, (now - last) / 1000);
  last = now;

  pollInput();
  if (input.mutePressed) toggleMute();
  if (state.phase === "title" && (input.startPressed)) {
    ensureAudio(); sfx.ui(); startMatch(state);
  } else if (state.phase === "end" && (input.restartPressed || input.startPressed)) {
    ensureAudio(); sfx.ui(); startMatch(state);
  } else if (input.restartPressed && state.phase === "play") {
    startMatch(state);
  }
  if (input.pausePressed && state.phase === "play") state.paused = !state.paused;

  if (!shot) {
    accumulator += dt;
    while (accumulator >= STEP) {
      updateMatch(state, input, STEP);
      handleEvents();
      accumulator -= STEP;
      // One-frame presses are consumed by the first step only.
      input.passPressed = false;
      input.slidePressed = false;
      input.clickShot = false;
      input.shootReleased = false;
    }
  } else {
    state.clock += dt;
  }
  clearPresses();
  draw(ctx, state, input, muted, shot ? 0.016 : dt);
}
requestAnimationFrame(frame);

// Exposed for headless smoke tests.
window.__komodo = { state, startMatch };
