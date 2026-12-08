// Komodo Clash — all drawing. A floodlit neon futsal arena: crowd, LED
// boards, striped teal pitch, two netted goals, striped kits with numbers,
// scoreboard + clock HUD, turbo/charge meters, touch controls, confetti.

import { PITCH } from "./world.js";
import { touchButtonLayout } from "./input.js";

const HOME = { main: "#e63950", dark: "#8f1d33", trim: "#ffd166", name: "KOMODO", full: "Komodo Crimson" };
const AWAY = { main: "#12b5a5", dark: "#0a6e66", trim: "#f4f1de", name: "CENDRA", full: "Cendrawasih Gold" };
const TEAMS = [HOME, AWAY];

const crowd = [];
for (let i = 0; i < 420; i++) {
  crowd.push({
    x: 20 + Math.random() * 1240,
    y: 6 + Math.random() * 62,
    r: 1.8 + Math.random() * 2.0,
    hue: [350, 45, 175, 215, 280][Math.floor(Math.random() * 5)],
    phase: Math.random() * 6.28,
  });
}

export const particles = [];
export function burstConfetti(x, y, team) {
  const colors = team === 0
    ? ["#e63950", "#ffd166", "#ffffff", "#ff8fa3"]
    : ["#12b5a5", "#f4f1de", "#ffd166", "#7bf1e3"];
  for (let i = 0; i < 130; i++) {
    particles.push({
      x, y,
      vx: (Math.random() - 0.5) * 620,
      vy: -Math.random() * 520 - 60,
      life: 1.4 + Math.random() * 0.9,
      size: 4 + Math.random() * 6,
      color: colors[Math.floor(Math.random() * colors.length)],
      rot: Math.random() * 6.28,
    });
  }
}
function updateParticles(ctx, dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life -= dt;
    if (p.life <= 0) { particles.splice(i, 1); continue; }
    p.vy += 640 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += dt * 7;
    ctx.save();
    ctx.translate(p.x, p.y); ctx.rotate(p.rot);
    ctx.globalAlpha = Math.min(1, p.life);
    ctx.fillStyle = p.color;
    ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawArena(ctx, state) {
  const sky = ctx.createLinearGradient(0, 0, 0, 720);
  sky.addColorStop(0, "#101c4e"); sky.addColorStop(0.35, "#0a1233"); sky.addColorStop(1, "#060a20");
  ctx.fillStyle = sky; ctx.fillRect(0, 0, 1280, 720);

  // Crowd tiers with a gentle bounce; faster after a home goal.
  const excitement = state.phase === "goal" && state.goalTeam === 0 ? 7 : 2.2;
  for (const c of crowd) {
    const bounce = Math.abs(Math.sin(state.clock * excitement + c.phase)) * 3;
    ctx.fillStyle = `hsla(${c.hue} 60% ${38 + (c.phase * 7) % 20}% / 0.55)`;
    ctx.beginPath(); ctx.arc(c.x, c.y - bounce, c.r, 0, 6.29); ctx.fill();
  }
  // Floodlight glows.
  for (const fx of [130, 640, 1150]) {
    const glow = ctx.createRadialGradient(fx, 40, 4, fx, 40, 260);
    glow.addColorStop(0, "rgba(210,230,255,0.5)"); glow.addColorStop(1, "rgba(210,230,255,0)");
    ctx.fillStyle = glow; ctx.fillRect(fx - 260, 0, 520, 320);
    ctx.fillStyle = "#eaf4ff"; ctx.beginPath(); ctx.arc(fx, 34, 7, 0, 6.29); ctx.fill();
  }
  // LED boards.
  const boards = ["KOMODO CLASH", "NEON FUTSAL", "GOAL!", "KOMODO CLASH", "NEON FUTSAL"];
  ctx.font = "800 19px 'Segoe UI', Arial, sans-serif"; ctx.textAlign = "center";
  boards.forEach((text, i) => {
    const x = 96 + i * 220;
    ctx.fillStyle = i % 2 ? "#0e2a5c" : "#5c0e2a";
    roundRect(ctx, x, 84, 208, 26, 5); ctx.fill();
    ctx.strokeStyle = "rgba(140,200,255,0.55)"; ctx.stroke();
    ctx.fillStyle = "#cfe8ff"; ctx.fillText(text, x + 104, 103);
  });
}

function drawPitch(ctx) {
  const { x0, x1, y0, y1 } = PITCH;
  // Apron + boards.
  ctx.fillStyle = "#083b46"; roundRect(ctx, x0 - 44, y0 - 8, (x1 - x0) + 88, (y1 - y0) + 16, 14); ctx.fill();
  // Striped teal turf.
  const stripes = 12;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 ? "#0d7a6d" : "#0a6b5f";
    ctx.fillRect(x0 + (i * (x1 - x0)) / stripes, y0, (x1 - x0) / stripes + 1, y1 - y0);
  }
  const sheen = ctx.createLinearGradient(0, y0, 0, y1);
  sheen.addColorStop(0, "rgba(255,255,255,0.13)"); sheen.addColorStop(0.5, "rgba(255,255,255,0)");
  sheen.addColorStop(1, "rgba(0,0,0,0.22)");
  ctx.fillStyle = sheen; ctx.fillRect(x0, y0, x1 - x0, y1 - y0);

  ctx.strokeStyle = "rgba(240,255,250,0.92)"; ctx.lineWidth = 3;
  ctx.strokeRect(x0, y0, x1 - x0, y1 - y0);
  ctx.beginPath(); ctx.moveTo(640, y0); ctx.lineTo(640, y1); ctx.stroke();
  ctx.beginPath(); ctx.arc(640, 382, 74, 0, 6.29); ctx.stroke();
  ctx.fillStyle = "#f0fffa"; ctx.beginPath(); ctx.arc(640, 382, 5, 0, 6.29); ctx.fill();
  // Boxes and arcs.
  for (const side of [0, 1]) {
    const gx = side === 0 ? x0 : x1;
    const dir = side === 0 ? 1 : -1;
    ctx.strokeRect(Math.min(gx, gx + dir * 132), 262, 132, 240);
    ctx.strokeRect(Math.min(gx, gx + dir * 52), 322, 52, 120);
    ctx.beginPath();
    ctx.arc(gx + dir * 132, 382, 52, side === 0 ? -1.1 : Math.PI - 1.1, side === 0 ? 1.1 : Math.PI + 1.1);
    ctx.stroke();
    ctx.beginPath(); ctx.arc(gx + dir * 96, 382, 4, 0, 6.29); ctx.fill();
  }
  // Corner arcs.
  for (const [cx, cy, a0] of [[x0, y0, 0], [x1, y0, 1.57], [x1, y1, 3.14], [x0, y1, 4.71]]) {
    ctx.beginPath(); ctx.arc(cx, cy, 18, a0, a0 + 1.57); ctx.stroke();
  }
}

function drawGoalFrame(ctx, side) {
  const { x0, x1, goalY0, goalY1, goalDepth } = PITCH;
  const gx = side === 0 ? x0 : x1;
  const dir = side === 0 ? -1 : 1;
  const bx = gx + dir * goalDepth;
  // Net.
  ctx.fillStyle = "rgba(220,240,255,0.16)";
  ctx.fillRect(Math.min(gx, bx), goalY0, goalDepth, goalY1 - goalY0);
  ctx.strokeStyle = "rgba(220,240,255,0.45)"; ctx.lineWidth = 1;
  for (let i = 1; i < 5; i++) {
    const x = gx + (dir * goalDepth * i) / 5;
    ctx.beginPath(); ctx.moveTo(x, goalY0); ctx.lineTo(x, goalY1); ctx.stroke();
  }
  for (let i = 1; i < 8; i++) {
    const y = goalY0 + ((goalY1 - goalY0) * i) / 8;
    ctx.beginPath(); ctx.moveTo(gx, y); ctx.lineTo(bx, y); ctx.stroke();
  }
  // Frame and posts.
  ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(gx, goalY0); ctx.lineTo(bx, goalY0); ctx.lineTo(bx, goalY1); ctx.lineTo(gx, goalY1);
  ctx.stroke();
  ctx.fillStyle = "#ffd166";
  for (const py of [goalY0, goalY1]) { ctx.beginPath(); ctx.arc(gx, py, 7, 0, 6.29); ctx.fill(); }
}

function drawPlayer(ctx, p, state) {
  const kit = TEAMS[p.team];
  const speed = Math.hypot(p.vx, p.vy);
  const bob = Math.sin(p.runPhase) * clamp(speed / 300, 0, 1) * 2.4;
  // Shadow.
  ctx.fillStyle = "rgba(0,0,0,0.35)";
  ctx.beginPath(); ctx.ellipse(p.x + 3, p.y + 15, 17, 7, 0, 0, 6.29); ctx.fill();
  // Controlled marker.
  if (p === state.controlled && state.phase === "play") {
    ctx.strokeStyle = "#ffd166"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(p.x, p.y + 14, 21, 9, 0, 0, 6.29); ctx.stroke();
    ctx.fillStyle = "#ffd166";
    ctx.beginPath();
    ctx.moveTo(p.x - 7, p.y - 34 + Math.sin(state.clock * 6) * 2);
    ctx.lineTo(p.x + 7, p.y - 34 + Math.sin(state.clock * 6) * 2);
    ctx.lineTo(p.x, p.y - 24 + Math.sin(state.clock * 6) * 2);
    ctx.closePath(); ctx.fill();
  }
  // Legs (animated strides).
  ctx.strokeStyle = kit.dark; ctx.lineWidth = 6; ctx.lineCap = "round";
  const stride = Math.sin(p.runPhase) * clamp(speed / 260, 0, 1) * 10;
  const fx = Math.cos(p.face), fy = Math.sin(p.face);
  const px = -fy, py = fx;
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(p.x + px * 6 * s, p.y + 6 + py * 6 * s);
    ctx.lineTo(p.x + px * 8 * s + fx * stride * s, p.y + 16 + py * 8 * s + fy * stride * s);
    ctx.stroke();
  }
  // Body: striped kit disc.
  const bodyY = p.y + bob * 0.4;
  ctx.save();
  ctx.beginPath(); ctx.arc(p.x, bodyY, 16, 0, 6.29); ctx.clip();
  ctx.fillStyle = kit.main; ctx.fillRect(p.x - 16, bodyY - 16, 32, 32);
  ctx.fillStyle = kit.trim;
  for (let i = -2; i <= 2; i++) ctx.fillRect(p.x + i * 9 - 2, bodyY - 16, 4, 32);
  if (p.role === "GK") { ctx.fillStyle = "#ffd60a"; ctx.fillRect(p.x - 16, bodyY - 16, 32, 32); }
  ctx.restore();
  ctx.strokeStyle = kit.dark; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(p.x, bodyY, 16, 0, 6.29); ctx.stroke();
  // Number.
  ctx.fillStyle = p.role === "GK" ? "#222" : "#ffffff";
  ctx.font = "800 13px Arial, sans-serif"; ctx.textAlign = "center";
  ctx.fillText(String(p.number), p.x, bodyY + 4.5);
  // Head.
  ctx.fillStyle = "#f2c49b";
  ctx.beginPath(); ctx.arc(p.x + fx * 3, bodyY - 13 + fy * 2, 7.5, 0, 6.29); ctx.fill();
  ctx.fillStyle = "#26221f";
  ctx.beginPath(); ctx.arc(p.x + fx * 3, bodyY - 15.5 + fy * 2, 7.5, Math.PI, 6.29); ctx.fill();
  if (p.stun > 0) {
    ctx.fillStyle = "#ffd166"; ctx.font = "bold 15px Arial";
    ctx.fillText("✦", p.x + 13, bodyY - 16);
  }
}

function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

function drawBall(ctx, state) {
  const b = state.ball;
  const speed = Math.hypot(b.vx, b.vy);
  if (speed > 380 && !b.owner) {
    ctx.strokeStyle = "rgba(255,255,255,0.35)"; ctx.lineWidth = 5; ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(b.x - b.vx * 0.045, b.y - b.vy * 0.045);
    ctx.lineTo(b.x, b.y); ctx.stroke();
  }
  ctx.fillStyle = "rgba(0,0,0,0.35)";
  ctx.beginPath(); ctx.ellipse(b.x + 2, b.y + 9, 10, 4.5, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.beginPath(); ctx.arc(b.x, b.y, 10.5, 0, 6.29); ctx.fill();
  ctx.strokeStyle = "#c9d4e0"; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.fillStyle = "#1b2432";
  for (let i = 0; i < 5; i++) {
    const a = b.spin + (i * 6.283) / 5;
    ctx.beginPath();
    ctx.arc(b.x + Math.cos(a) * 6, b.y + Math.sin(a) * 6, 2.7, 0, 6.29);
    ctx.fill();
  }
  ctx.beginPath(); ctx.arc(b.x, b.y, 3.1, 0, 6.29); ctx.fill();
}

function fmtClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
}

function drawHUD(ctx, state, muted) {
  // Scoreboard pill.
  ctx.fillStyle = "rgba(5,10,32,0.88)";
  roundRect(ctx, 392, 12, 496, 58, 12); ctx.fill();
  ctx.strokeStyle = "rgba(140,200,255,0.6)"; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.textAlign = "center";
  ctx.font = "800 21px 'Segoe UI', Arial, sans-serif";
  ctx.fillStyle = HOME.main; ctx.fillText(HOME.name, 486, 38);
  ctx.fillStyle = AWAY.main; ctx.fillText(AWAY.name, 794, 38);
  ctx.fillStyle = "#ffffff"; ctx.font = "900 34px 'Segoe UI', Arial, sans-serif";
  ctx.fillText(state.score[0] + " – " + state.score[1], 640, 46);
  ctx.font = "700 16px 'Segoe UI', Arial, sans-serif";
  ctx.fillStyle = state.goldenGoal ? "#ffd166" : "#bcd8ff";
  ctx.fillText((state.goldenGoal ? "GOLDEN GOAL " : "") + fmtClock(state.time), 640, 65);
  // Style points + combo.
  ctx.textAlign = "left"; ctx.font = "800 18px 'Segoe UI', Arial, sans-serif";
  ctx.fillStyle = "#ffd166";
  ctx.fillText("STYLE " + state.style, 108, 40);
  if (state.combo > 1) { ctx.fillStyle = "#ff8fa3"; ctx.fillText("COMBO ×" + state.combo, 108, 63); }
  ctx.textAlign = "right"; ctx.fillStyle = "#8fb8e8"; ctx.font = "700 14px Arial, sans-serif";
  ctx.fillText(muted ? "M: sound off" : "P pause · M mute", 1172, 40);
  // Turbo + charge meters.
  ctx.textAlign = "left"; ctx.font = "700 12px Arial, sans-serif"; ctx.fillStyle = "#bcd8ff";
  ctx.fillText("TURBO", 108, 678);
  ctx.fillStyle = "rgba(255,255,255,0.18)"; roundRect(ctx, 160, 666, 180, 13, 6); ctx.fill();
  ctx.fillStyle = state.turbo > 0.25 ? "#37e0c8" : "#e63950";
  roundRect(ctx, 160, 666, 180 * state.turbo, 13, 6); ctx.fill();
  if (state.charging) {
    ctx.fillStyle = "#ffd166"; ctx.fillText("POWER", 108, 706);
    ctx.fillStyle = "rgba(255,255,255,0.18)"; roundRect(ctx, 160, 694, 180, 13, 6); ctx.fill();
    ctx.fillStyle = state.charge > 0.85 ? "#ff5964" : "#ffd166";
    roundRect(ctx, 160, 694, 180 * state.charge, 13, 6); ctx.fill();
  }
  if (state.bannerT > 0 && state.banner) {
    ctx.textAlign = "center"; ctx.font = "800 26px 'Segoe UI', Arial, sans-serif";
    ctx.fillStyle = "rgba(5,10,32,0.75)";
    const w = ctx.measureText(state.banner).width + 44;
    roundRect(ctx, 640 - w / 2, 122, w, 42, 10); ctx.fill();
    ctx.fillStyle = "#ffd166"; ctx.fillText(state.banner, 640, 151);
  }
}

function drawTouchControls(ctx, input) {
  if (!input.anyGesture && !("ontouchstart" in window)) return;
  if (!("ontouchstart" in window)) return;
  for (const b of touchButtonLayout()) {
    const held = !!input.touchButtons[b.name];
    ctx.fillStyle = held ? "rgba(255,209,102,0.75)" : "rgba(10,20,50,0.55)";
    ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, 6.29); ctx.fill();
    ctx.strokeStyle = "rgba(180,220,255,0.8)"; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = "#ffffff"; ctx.font = "800 15px Arial, sans-serif"; ctx.textAlign = "center";
    ctx.fillText(b.name.toUpperCase(), b.x, b.y + 5);
  }
  if (input.joyActive) {
    ctx.strokeStyle = "rgba(180,220,255,0.7)"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(input.joyBaseX, input.joyBaseY, 56, 0, 6.29); ctx.stroke();
    ctx.fillStyle = "rgba(255,209,102,0.8)";
    ctx.beginPath(); ctx.arc(input.joyX, input.joyY, 24, 0, 6.29); ctx.fill();
  }
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = "rgba(6,11,36,0.88)";
  roundRect(ctx, x, y, w, h, 18); ctx.fill();
  ctx.strokeStyle = "rgba(255,209,102,0.85)"; ctx.lineWidth = 2.5; ctx.stroke();
}

function drawTitle(ctx, state) {
  panel(ctx, 300, 168, 680, 372);
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffd166"; ctx.font = "900 58px 'Segoe UI', Arial, sans-serif";
  ctx.fillText("KOMODO CLASH", 640, 248);
  ctx.fillStyle = "#7bf1e3"; ctx.font = "800 25px 'Segoe UI', Arial, sans-serif";
  ctx.fillText("N E O N   F U T S A L", 640, 286);
  ctx.font = "700 20px 'Segoe UI', Arial, sans-serif";
  ctx.fillStyle = HOME.main; ctx.fillText(HOME.full + "  (you)", 640, 330);
  ctx.fillStyle = "#ffffff"; ctx.font = "700 16px Arial, sans-serif"; ctx.fillText("vs", 640, 356);
  ctx.fillStyle = AWAY.main; ctx.fillText(AWAY.full, 640, 384);
  ctx.fillStyle = "#dbe9ff"; ctx.font = "600 17px 'Segoe UI', Arial, sans-serif";
  ctx.fillText("90 seconds · arena boards keep the ball live · golden goal if level", 640, 422);
  ctx.fillText("WASD / arrows move · Shift turbo · X pass · hold Space to shoot · C slide", 640, 450);
  ctx.fillText("Touch: left joystick + PASS / SHOOT / TURBO / SLIDE buttons", 640, 476);
  const pulse = 0.72 + Math.sin(state.clock * 4) * 0.28;
  ctx.globalAlpha = pulse;
  ctx.fillStyle = "#ffd166"; ctx.font = "900 27px 'Segoe UI', Arial, sans-serif";
  ctx.fillText("PRESS ENTER OR TAP TO KICK OFF", 640, 522);
  ctx.globalAlpha = 1;
}

function drawGoal(ctx, state) {
  ctx.textAlign = "center";
  const home = state.goalTeam === 0;
  ctx.font = "900 92px 'Segoe UI', Arial, sans-serif";
  ctx.lineWidth = 10; ctx.strokeStyle = "rgba(5,10,32,0.85)";
  const text = home ? "GOOOAL!" : "GOAL";
  ctx.strokeText(text, 640, 330);
  ctx.fillStyle = home ? "#ffd166" : "#7bf1e3";
  ctx.fillText(text, 640, 330);
  ctx.font = "800 30px 'Segoe UI', Arial, sans-serif"; ctx.fillStyle = "#ffffff";
  ctx.fillText(
    (home ? HOME.full : AWAY.full) + (state.scorer ? " · " + state.scorer : "") +
    "   " + state.score[0] + " – " + state.score[1],
    640, 382);
}

function drawEnd(ctx, state) {
  panel(ctx, 320, 178, 640, 356);
  ctx.textAlign = "center";
  const won = state.score[0] > state.score[1];
  const drew = state.score[0] === state.score[1];
  ctx.fillStyle = "#ffd166"; ctx.font = "900 54px 'Segoe UI', Arial, sans-serif";
  ctx.fillText(drew ? "FULL TIME — DRAW" : won ? "🏆 KOMODO WIN!" : "FULL TIME", 640, 256);
  ctx.fillStyle = "#ffffff"; ctx.font = "900 64px 'Segoe UI', Arial, sans-serif";
  ctx.fillText(state.score[0] + " – " + state.score[1], 640, 336);
  ctx.font = "700 20px 'Segoe UI', Arial, sans-serif"; ctx.fillStyle = "#dbe9ff";
  ctx.fillText(HOME.full + " vs " + AWAY.full, 640, 374);
  ctx.fillText(
    "Style " + state.style + " · Shots " + state.shots[0] + "–" + state.shots[1] +
    " · Passes " + state.passes + " · Tackles " + state.tackles, 640, 412);
  ctx.fillStyle = "#ffd166"; ctx.font = "800 24px 'Segoe UI', Arial, sans-serif";
  ctx.fillText("PRESS R OR TAP FOR A REMATCH", 640, 482);
}

export function draw(ctx, state, input, muted, dt) {
  drawArena(ctx, state);
  drawPitch(ctx);
  drawGoalFrame(ctx, 0);
  drawGoalFrame(ctx, 1);
  const sorted = [...state.players].sort((a, b) => a.y - b.y);
  for (const p of sorted) drawPlayer(ctx, p, state);
  drawBall(ctx, state);
  updateParticles(ctx, dt);
  drawHUD(ctx, state, muted);
  if (state.phase === "title") drawTitle(ctx, state);
  if (state.phase === "goal") drawGoal(ctx, state);
  if (state.phase === "end") drawEnd(ctx, state);
  if (state.paused && state.phase === "play") {
    ctx.textAlign = "center"; ctx.fillStyle = "#ffffff";
    ctx.font = "900 48px 'Segoe UI', Arial, sans-serif";
    ctx.fillText("PAUSED", 640, 380);
  }
  drawTouchControls(ctx, input);
}
