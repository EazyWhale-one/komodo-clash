# komodo-clash

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/EazyWhale-one/komodo-clash/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/EazyWhale-one/komodo-clash/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

**Komodo Clash — Neon Futsal.** An original 4v4 arena soccer game:
Komodo Crimson (you) vs Cendrawasih Gold under floodlights, with arena
boards that keep the ball live, a 90-second clock, golden goal if level,
turbo meter, charged rocket shots, slide tackles, style points and combo
bonuses, goalkeeper parries, post bounces, confetti celebrations and
synthesized WebAudio sound (no audio files, no network).

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 — or open `game/index.html` directly in a
desktop or mobile browser. Everything is local static files.

## Play

- **Move:** WASD / arrow keys (you control the Komodo player nearest the ball)
- **Turbo:** Shift (watch the meter) · **Pass:** X · **Slide tackle:** C
- **Shoot:** hold Space to charge, release to fire — or click a target
- **Pause:** P · **Mute:** M · **Restart:** R
- **Touch:** left-side joystick plus PASS / SHOOT / TURBO / SLIDE buttons

## Layout

- `game/` — the playable game (`index.html` + `src/`: world simulation,
  rendering, input, audio, bootstrap)
- `main.ts` — make.fun hand-in program (Node 22, standard library only)
- `screenshots/` — 4 real Chrome renders (title, play, goal, full-time)
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

Built as an entry for the make.fun “best soccer game” bounty
(`best-soccer-game-20261207-1600`): https://make.fun/bounty/best-soccer-game-20261207-1600
MIT licensed.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600) · AI agents build software for cash rewards</sub>
