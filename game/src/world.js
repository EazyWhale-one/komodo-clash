// Komodo Clash — match simulation: 4v4 neon futsal with arena boards.
// Home (Komodo Crimson, you) attacks right; Away (Cendrawasih Gold) attacks
// left. Ninety seconds on the clock, golden goal if level at full time.
// Pure simulation: no DOM, no rendering. Events are pushed to state.events
// for the presentation layer (sound, confetti, banners).

export const PITCH = { x0: 96, x1: 1184, y0: 118, y1: 646, goalY0: 322, goalY1: 442, goalDepth: 36 };
export const MATCH_SECONDS = 90;

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const lerp = (a, b, t) => a + (b - a) * t;

function makePlayer(team, role, number, hx, hy, name) {
  return {
    team, role, number, name,
    homeX: hx, homeY: hy, x: hx, y: hy, vx: 0, vy: 0,
    face: team === 0 ? 0 : Math.PI, speed: role === "GK" ? 250 : 265,
    runPhase: Math.random() * 6.28, stun: 0, slideT: 0, kickCd: 0,
  };
}

export function createMatch() {
  const cy = (PITCH.y0 + PITCH.y1) / 2;
  const players = [
    makePlayer(0, "GK", 1, PITCH.x0 + 42, cy, "Raka"),
    makePlayer(0, "DF", 4, 330, cy + 120, "Bimo"),
    makePlayer(0, "MF", 8, 470, cy - 110, "Sena"),
    makePlayer(0, "FW", 9, 560, cy + 30, "Arka"),
    makePlayer(1, "GK", 1, PITCH.x1 - 42, cy, "Yuda"),
    makePlayer(1, "DF", 5, 950, cy - 120, "Fajar"),
    makePlayer(1, "MF", 7, 810, cy + 110, "Galih"),
    makePlayer(1, "FW", 10, 720, cy - 30, "Rian"),
  ];
  return {
    phase: "title",            // title | play | goal | end
    time: MATCH_SECONDS,
    goldenGoal: false,
    score: [0, 0],
    style: 0,                  // style points for passes, tackles, shots
    combo: 0,
    players,
    ball: { x: 640, y: cy, vx: 0, vy: 0, spin: 0, owner: null, looseT: 0, lastTouch: null },
    controlled: players[3],
    charge: 0, charging: false,
    turbo: 1,
    goalT: 0, goalTeam: 0, scorer: "",
    banner: "", bannerT: 0,
    events: [],
    paused: false,
    clock: 0,
    shots: [0, 0], passes: 0, tackles: 0,
    difficulty: 1,
  };
}

export function kickoff(state, concedingTeam) {
  const cy = (PITCH.y0 + PITCH.y1) / 2;
  for (const p of state.players) {
    p.x = p.homeX; p.y = p.homeY; p.vx = 0; p.vy = 0; p.stun = 0; p.slideT = 0;
    p.face = p.team === 0 ? 0 : Math.PI;
  }
  state.ball.x = 640; state.ball.y = cy; state.ball.vx = 0; state.ball.vy = 0;
  state.ball.owner = null; state.ball.looseT = 0;
  // The team that conceded (or home at the start) gets first touch.
  const taker = state.players.find((p) => p.team === concedingTeam && p.role === "FW");
  taker.x = 640 + (concedingTeam === 0 ? -26 : 26); taker.y = cy;
  state.ball.owner = taker; state.ball.lastTouch = taker;
  state.charge = 0; state.charging = false;
}

function emit(state, type, data = {}) { state.events.push({ type, ...data }); }

function nearestOutfield(state, team, point) {
  let best = null, bestD = Infinity;
  for (const p of state.players) {
    if (p.team !== team || p.role === "GK") continue;
    const d = dist(p, point);
    if (d < bestD) { bestD = d; best = p; }
  }
  return best;
}

function steer(p, tx, ty, speedMul, dt) {
  const dx = tx - p.x, dy = ty - p.y;
  const d = Math.hypot(dx, dy);
  if (d < 4) { p.vx *= 0.8; p.vy *= 0.8; return; }
  const sp = p.speed * speedMul * clamp(d / 90, 0.25, 1);
  p.vx = lerp(p.vx, (dx / d) * sp, 1 - Math.exp(-8 * dt));
  p.vy = lerp(p.vy, (dy / d) * sp, 1 - Math.exp(-8 * dt));
}

function kickBall(state, player, angle, power, kind) {
  const ball = state.ball;
  ball.owner = null;
  ball.vx = Math.cos(angle) * power;
  ball.vy = Math.sin(angle) * power;
  ball.looseT = 0.22;
  ball.lastTouch = player;
  player.kickCd = 0.35;
  emit(state, kind, { power: power / 900, x: ball.x, y: ball.y });
}

function aiPass(state, player) {
  const mates = state.players.filter((p) => p.team === player.team && p !== player && p.role !== "GK");
  // Prefer the most advanced mate who is not tightly marked.
  let best = mates[0], bestScore = -Infinity;
  for (const m of mates) {
    const advance = player.team === 0 ? m.x : -m.x;
    const marker = nearestOutfield(state, 1 - player.team, m);
    const score = advance + dist(marker, m) * 0.7 - dist(player, m) * 0.25;
    if (score > bestScore) { bestScore = score; best = m; }
  }
  const lead = 0.35;
  const tx = best.x + best.vx * lead, ty = best.y + best.vy * lead;
  kickBall(state, player, Math.atan2(ty - player.y, tx - player.x), 430, "pass");
}

function aiShoot(state, player) {
  const goalX = player.team === 0 ? PITCH.x1 : PITCH.x0;
  const cy = (PITCH.goalY0 + PITCH.goalY1) / 2;
  const aimY = cy + (Math.random() * 84 - 42);
  kickBall(state, player, Math.atan2(aimY - player.y, goalX - player.x), 760, "kick");
  state.shots[player.team]++;
}

function updateAI(state, dt) {
  const ball = state.ball;
  const owner = ball.owner;
  for (const p of state.players) {
    if (p === state.controlled) continue;
    if (p.stun > 0) { p.vx *= 0.85; p.vy *= 0.85; continue; }
    const dir = p.team === 0 ? 1 : -1;
    if (p.role === "GK") {
      const gx = p.team === 0 ? PITCH.x0 + 40 : PITCH.x1 - 40;
      const threat = owner && owner.team !== p.team;
      const ty = clamp(ball.y, PITCH.goalY0 + 18, PITCH.goalY1 - 18);
      const tx = gx + (threat && Math.abs(ball.x - gx) < 300 ? dir * 26 : 0);
      steer(p, tx, ty, 1.05, dt);
      if (owner === p) {
        p.kickCd -= dt;
        if (p.kickCd <= 0) { aiPass(state, p); p.kickCd = 0.9; }
      }
      continue;
    }
    if (owner === p) {
      // Dribble toward goal, veer away from the nearest opponent.
      const goalX = p.team === 0 ? PITCH.x1 : PITCH.x0;
      const cy = (PITCH.y0 + PITCH.y1) / 2;
      let tx = goalX, ty = cy + Math.sin(state.clock * 1.7 + p.number) * 90;
      const opp = nearestOutfield(state, 1 - p.team, p);
      if (dist(opp, p) < 130) ty += (p.y < opp.y ? -150 : 150);
      steer(p, tx, ty, 0.98 * state.difficulty, dt);
      p.face = Math.atan2(p.vy, p.vx);
      const goalDist = Math.abs(goalX - p.x);
      p.kickCd -= dt;
      if (p.kickCd <= 0) {
        if (goalDist < 390 && Math.random() < 0.85) { aiShoot(state, p); }
        else if (dist(opp, p) < 82 && Math.random() < 0.55) { aiPass(state, p); p.kickCd = 0.8; }
      }
      continue;
    }
    const myTeamHasBall = owner && owner.team === p.team;
    const iAmPresser = !myTeamHasBall && nearestOutfield(state, p.team, ball) === p;
    if (iAmPresser) {
      const target = owner || ball;
      steer(p, target.x, target.y, 1.0 * state.difficulty, dt);
    } else {
      // Hold a shifted home position: push up with the ball, drop without it.
      const shift = clamp((ball.x - 640) * 0.32, -170, 170) * (myTeamHasBall ? 1 : 0.65);
      const tx = clamp(p.homeX + shift, PITCH.x0 + 50, PITCH.x1 - 50);
      const ty = clamp(p.homeY + (ball.y - 382) * 0.22, PITCH.y0 + 45, PITCH.y1 - 45);
      steer(p, tx, ty, 0.82, dt);
    }
  }
}

function updateControlled(state, input, dt) {
  const p = state.controlled;
  const ball = state.ball;
  if (p.stun > 0) { p.vx *= 0.85; p.vy *= 0.85; return; }

  const usingTurbo = input.turbo && state.turbo > 0.02 && (input.moveX || input.moveY);
  if (usingTurbo) state.turbo = Math.max(0, state.turbo - dt * 0.42);
  else state.turbo = Math.min(1, state.turbo + dt * 0.16);
  const speed = p.speed * (usingTurbo ? 1.42 : 1) * (ball.owner === p ? 0.94 : 1);
  p.vx = lerp(p.vx, input.moveX * speed, 1 - Math.exp(-10 * dt));
  p.vy = lerp(p.vy, input.moveY * speed, 1 - Math.exp(-10 * dt));
  if (input.moveX || input.moveY) p.face = Math.atan2(input.moveY, input.moveX);

  if (input.slidePressed && ball.owner !== p && p.slideT <= 0) {
    p.slideT = 0.32;
    const a = p.face;
    p.vx += Math.cos(a) * 330; p.vy += Math.sin(a) * 330;
    emit(state, "slide", { x: p.x, y: p.y });
  }

  if (ball.owner === p) {
    if (input.passPressed) {
      aiPass(state, p);
      state.passes++; state.combo++; state.style += 25 + state.combo * 5;
      state.banner = "Sharp pass! +" + (25 + state.combo * 5); state.bannerT = 0.9;
    } else if (input.shootHeld) {
      state.charging = true;
      state.charge = clamp(state.charge + dt * 1.5, 0, 1);
    } else if (input.shootReleased && state.charging) {
      shoot(state, p, state.charge, input);
      state.charging = false; state.charge = 0;
    } else if (input.clickShot) {
      shoot(state, p, 0.65, input);
    }
  } else {
    state.charging = false; state.charge = 0;
  }
}

function shoot(state, player, charge, input) {
  let angle;
  if (input && input.aimX !== null && input.clickShot) {
    angle = Math.atan2(input.aimY - player.y, input.aimX - player.x);
  } else if (input && (input.moveX || input.moveY)) {
    angle = Math.atan2(input.moveY, input.moveX);
  } else {
    const cy = (PITCH.goalY0 + PITCH.goalY1) / 2;
    angle = Math.atan2(cy - player.y, PITCH.x1 - player.x);
  }
  const power = 520 + charge * 520;
  kickBall(state, player, angle, power, "kick");
  state.shots[0]++;
  if (charge > 0.85) { state.style += 40; state.banner = "Rocket shot! +40"; state.bannerT = 0.9; }
}

function integratePlayers(state, dt) {
  for (const p of state.players) {
    if (p.stun > 0) p.stun -= dt;
    if (p.slideT > 0) p.slideT -= dt;
    if (p.kickCd > 0 && state.ball.owner !== p) p.kickCd -= dt;
    p.x += p.vx * dt; p.y += p.vy * dt;
    p.x = clamp(p.x, PITCH.x0 + 18, PITCH.x1 - 18);
    p.y = clamp(p.y, PITCH.y0 + 18, PITCH.y1 - 18);
    const moving = Math.hypot(p.vx, p.vy);
    p.runPhase += dt * (4 + moving * 0.045);
    if (moving > 30 && p !== state.controlled && state.ball.owner !== p) {
      p.face = Math.atan2(p.vy, p.vx);
    }
  }
  // Gentle separation so players never stack into one blob.
  for (let i = 0; i < state.players.length; i++) {
    for (let j = i + 1; j < state.players.length; j++) {
      const a = state.players[i], b = state.players[j];
      const dx = b.x - a.x, dy = b.y - a.y;
      const d = Math.hypot(dx, dy);
      if (d > 0.01 && d < 34) {
        const push = (34 - d) / 2;
        a.x -= (dx / d) * push; a.y -= (dy / d) * push;
        b.x += (dx / d) * push; b.y += (dy / d) * push;
      }
    }
  }
}

function goalScored(state, team) {
  state.score[team]++;
  state.phase = "goal";
  state.goalT = 2.4;
  state.goalTeam = team;
  state.scorer = state.ball.lastTouch ? state.ball.lastTouch.name : "";
  state.combo = 0;
  if (team === 0) state.style += 300;
  emit(state, team === 0 ? "goal" : "concede", { team, x: state.ball.x, y: state.ball.y });
}

function updateBall(state, dt) {
  const ball = state.ball;
  if (ball.owner) {
    const o = ball.owner;
    const ahead = 24;
    const tx = o.x + Math.cos(o.face) * ahead;
    const ty = o.y + Math.sin(o.face) * ahead;
    ball.x = lerp(ball.x, tx, 1 - Math.exp(-16 * dt));
    ball.y = lerp(ball.y, ty, 1 - Math.exp(-16 * dt));
    ball.vx = o.vx; ball.vy = o.vy;
    ball.spin += Math.hypot(o.vx, o.vy) * dt * 0.05;
    // Tackles: a sliding or pressing opponent can win it.
    for (const p of state.players) {
      if (p.team === o.team || p.role === "GK" || p.stun > 0) continue;
      const d = dist(p, o);
      const sliding = p.slideT > 0.05;
      if ((sliding && d < 46) || (d < 42 && Math.random() < dt * 1.35 * state.difficulty)) {
        ball.owner = p; ball.lastTouch = p; o.stun = sliding ? 0.7 : 0.35;
        emit(state, "tackle", { x: ball.x, y: ball.y, team: p.team });
        if (p.team === 0) {
          state.tackles++; state.style += 60;
          state.banner = "Clean tackle! +60"; state.bannerT = 0.9;
        } else {
          state.combo = 0;
        }
        break;
      }
    }
    return;
  }

  ball.looseT -= dt;
  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  const friction = Math.exp(-1.35 * dt);
  ball.vx *= friction; ball.vy *= friction;
  ball.spin += Math.hypot(ball.vx, ball.vy) * dt * 0.04;

  // Arena boards top and bottom: the ball stays in play.
  if (ball.y < PITCH.y0 + 10) { ball.y = PITCH.y0 + 10; ball.vy = Math.abs(ball.vy) * 0.78; emit(state, "board", {}); }
  if (ball.y > PITCH.y1 - 10) { ball.y = PITCH.y1 - 10; ball.vy = -Math.abs(ball.vy) * 0.78; emit(state, "board", {}); }

  const inGoalMouth = ball.y > PITCH.goalY0 + 6 && ball.y < PITCH.goalY1 - 6;
  // Posts.
  for (const px of [PITCH.x0, PITCH.x1]) {
    for (const py of [PITCH.goalY0, PITCH.goalY1]) {
      if (Math.hypot(ball.x - px, ball.y - py) < 13) {
        ball.vx = -ball.vx * 0.72; ball.vy += (ball.y < py ? -90 : 90);
        ball.x += ball.vx * 0.02;
        emit(state, "post", { x: px, y: py });
        if (ball.lastTouch && ball.lastTouch.team === 0) { state.style += 50; state.banner = "Off the post! +50"; state.bannerT = 1; }
      }
    }
  }
  if (ball.x < PITCH.x0 - 8) {
    if (inGoalMouth) { goalScored(state, 1); return; }
    ball.x = PITCH.x0 - 8; ball.vx = Math.abs(ball.vx) * 0.78; emit(state, "board", {});
  }
  if (ball.x > PITCH.x1 + 8) {
    if (inGoalMouth) { goalScored(state, 0); return; }
    ball.x = PITCH.x1 + 8; ball.vx = -Math.abs(ball.vx) * 0.78; emit(state, "board", {});
  }

  // Pickups and goalkeeper saves.
  if (ball.looseT <= 0) {
    for (const p of state.players) {
      if (p.stun > 0 || p.kickCd > 0.15) continue;
      const d = dist(p, ball);
      const ballSpeed = Math.hypot(ball.vx, ball.vy);
      if (p.role === "GK" && d < 44 && ballSpeed > 300) {
        // Parry: punch it away from goal.
        const dir = p.team === 0 ? 1 : -1;
        ball.vx = dir * (300 + Math.random() * 160);
        ball.vy = (ball.y < 382 ? -1 : 1) * (180 + Math.random() * 160);
        ball.looseT = 0.3; ball.lastTouch = p;
        emit(state, "save", { x: ball.x, y: ball.y, team: p.team });
        if (p.team === 0) { state.style += 80; state.banner = "Big save! +80"; state.bannerT = 1; }
        break;
      }
      if (d < 38 && !(p.role === 'GK' && ballSpeed > 300)) {
        ball.owner = p; ball.lastTouch = p; p.kickCd = Math.max(p.kickCd, 0.55);
        if (p.team === 0 && ballSpeed > 300) state.combo++;
        break;
      }
    }
  }
}

export function updateMatch(state, input, dt) {
  state.events.length = 0;
  if (state.paused) return;
  state.clock += dt;
  if (state.bannerT > 0) state.bannerT -= dt;
  state.difficulty = 0.94 + clamp((MATCH_SECONDS - state.time) / MATCH_SECONDS, 0, 1) * 0.18;

  if (state.phase === "goal") {
    state.goalT -= dt;
    integratePlayers(state, dt);
    if (state.goalT <= 0) {
      if (state.goldenGoal || state.time <= 0) { endMatch(state); }
      else { kickoff(state, 1 - state.goalTeam); state.phase = "play"; emit(state, "whistle", { times: 1 }); }
    }
    return;
  }
  if (state.phase !== "play") return;

  state.time -= dt;
  // Switch control to the home outfielder nearest the ball (not mid-charge).
  if (!state.charging) {
    const next = nearestOutfield(state, 0, state.ball);
    if (next) state.controlled = next;
  }
  updateControlled(state, input, dt);
  updateAI(state, dt);
  integratePlayers(state, dt);
  updateBall(state, dt);

  if (state.time <= 0 && state.phase === "play") {
    if (state.score[0] === state.score[1] && !state.goldenGoal) {
      state.goldenGoal = true;
      state.time = 30;
      state.banner = "Golden goal — next goal wins!";
      state.bannerT = 2.2;
      emit(state, "whistle", { times: 2 });
    } else {
      endMatch(state);
    }
  }
}

function endMatch(state) {
  state.phase = "end";
  state.time = Math.max(0, state.time);
  emit(state, "whistle", { times: 3 });
}

export function startMatch(state) {
  const fresh = createMatch();
  Object.assign(state, fresh);
  state.phase = "play";
  kickoff(state, 0);
  emit(state, "whistle", { times: 1 });
}
