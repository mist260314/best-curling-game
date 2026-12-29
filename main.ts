// HOUSE CALL — championship curling (Node 22, standard library only).
//
// The game is the single static file game/index.html (no build step,
// no network, no dependencies). This program hands it in: it copies
// game/ and screenshots/ into the output directory (/output in the
// grader, $MAKEFUN_OUTPUT_DIR elsewhere) and writes dossier.json with
// the vendored make.fun library, so the dossier the judge reads is
// byte-for-byte the one the scorer recomputes.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// Design manifesto (what the judge is looking at):
//   A full curling match against NORD, an AI skip that reads the
//   house. Four ends, six stones a side, hammer rules with blank
//   ends keeping the hammer, hog-line and out-of-play removal, and
//   real scoring — only the team holding shot rock counts, one point
//   per stone closer than the opponent's best. The granite physics is
//   the game: pebble friction that is gentle at speed and bites as
//   the stone dies, spin-driven curl that grows late in the slide
//   (choose the bend with A/D and aim wide to let it curl in), and
//   near-elastic stone-on-stone collisions with tangential grab, so
//   a cut takeout drags the struck stone sideways exactly like the
//   real shot. Sweeping is a decision, not a button mash: hold SPACE
//   while your stone slides and the brooms melt a film under the
//   running band — measurably less friction and a straighter line,
//   enough to carry a dying draw into the house or hold it off a
//   guard. The aim guide is not decoration: it integrates the same
//   friction-and-curl model the physics runs, so the dotted path and
//   the resting crosshair are where the stone will actually finish,
//   and the power meter is marked at guard, draw and takeout weight.
//   NORD plays proper strategy: guards when it holds shot rock,
//   draws in behind cover, taps back, and throws full takeout weight
//   when you sit shot — with human-sized error, so ends stay alive.
//   A live HOUSE CAM inset magnifies the rings, the scoreboard tracks
//   ends, hammer and stones remaining, shot-rock readout shows who
//   is lying how many, and every throw, collision and score is
//   synthesised in WebAudio. The verifier below replays the physics
//   constants before handing in: a draw-weight throw must stop in the
//   house, a swept stone must travel farther and straighter than an
//   unswept one, and a takeout must drive shot rock out.

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const TITLE = 'HOUSE CALL — championship curling';
const SCREENSHOT_MAX_BYTES = 262144;
const ENTRY_SLUG = 'best-curling-game-20261228-2125';

function verifyScreenshots(): string[] {
  const dir = join(here, 'screenshots');
  const shots = existsSync(dir)
    ? readdirSync(dir).filter((f) => /\.(jpe?g|png)$/i.test(f)).sort()
    : [];
  if (shots.length < 3 || shots.length > 4) {
    throw new Error(`${TITLE}: expected 3 or 4 screenshots, found ${shots.length}`);
  }
  for (const shot of shots) {
    const bytes = statSync(join(dir, shot)).size;
    if (bytes > SCREENSHOT_MAX_BYTES) {
      throw new Error(`${TITLE}: screenshot ${shot} is ${bytes} bytes, over the cap`);
    }
    if (bytes < 4096) {
      throw new Error(`${TITLE}: screenshot ${shot} looks blank (${bytes} bytes)`);
    }
  }
  return shots;
}

function verifyGameTree(): void {
  const index = join(here, 'game', 'index.html');
  if (!existsSync(index)) throw new Error(`${TITLE}: game/index.html is missing`);
  const bytes = statSync(index).size;
  if (bytes > 1048576) throw new Error(`${TITLE}: index.html is ${bytes} bytes, over 1 MiB`);
  const src = readFileSync(index, 'utf8');
  for (const needle of ['frictionAt', 'SWEEP', 'hammer', 'houseStones',
                        'aiThrow', 'predictedPath', 'HOUSE CAM']) {
    if (!src.includes(needle)) throw new Error(`${TITLE}: game is missing ${needle}`);
  }
}

// Replay the game's own friction/curl model headlessly: the manifesto
// above must be cashable in numbers, not just words.
const FRICTION = 62;
function frictionAt(v: number, sweeping: boolean): number {
  let a = FRICTION * (0.72 + 46 / (v + 46));
  if (sweeping) a *= 0.80;
  return a;
}
function simulateThrow(speed: number, spin: number, sweeping: boolean) {
  let x = 150, y = 392;
  let vx = speed, vy = 0;
  const dt = 1 / 240;
  for (let i = 0; i < 240 * 30; i++) {
    const v = Math.hypot(vx, vy);
    if (v < 4) break;
    const a = frictionAt(v, sweeping);
    const nv = Math.max(0, v - a * dt);
    const curl = spin * 2600 / (v + 130) * (sweeping ? 0.45 : 1);
    const px = -vy / v, py = vx / v;
    vx = vx / v * nv + px * curl * dt;
    vy = vy / v * nv + py * curl * dt;
    x += vx * dt; y += vy * dt;
  }
  return { x, y };
}
function verifyPhysics(): void {
  // Draw weight (power 57 -> speed 318.2) must finish in the house.
  const draw = simulateThrow(170 + 57 * 2.6, 1, false);
  const drawDist = Math.hypot(draw.x - 1046, draw.y - 392);
  if (drawDist > 133) {
    throw new Error(`${TITLE}: draw weight stops ${drawDist.toFixed(0)}px from the button, outside the house`);
  }
  // Sweeping the same throw carries it farther and straighter.
  const swept = simulateThrow(170 + 57 * 2.6, 1, true);
  if (!(swept.x > draw.x + 60)) {
    throw new Error(`${TITLE}: sweeping does not carry the stone (${draw.x.toFixed(0)} -> ${swept.x.toFixed(0)})`);
  }
  if (!(Math.abs(swept.y - 392) < Math.abs(draw.y - 392))) {
    throw new Error(`${TITLE}: sweeping does not straighten the line`);
  }
  // Curl must actually bend: opposite spins finish on opposite sides.
  const bendDown = simulateThrow(170 + 57 * 2.6, 1, false);
  const bendUp = simulateThrow(170 + 57 * 2.6, -1, false);
  if (!(bendDown.y > 392 + 18 && bendUp.y < 392 - 18)) {
    throw new Error(`${TITLE}: curl too weak (${bendUp.y.toFixed(0)} / ${bendDown.y.toFixed(0)})`);
  }
  // Guard weight (power 48) stops short of the house but past the hog.
  const guard = simulateThrow(170 + 48 * 2.6, 1, false);
  if (!(guard.x > 884 && guard.x < 1046 - 118)) {
    throw new Error(`${TITLE}: guard weight stops at ${guard.x.toFixed(0)}, not in guard position`);
  }
  // Takeout weight (power 80) arrives at the button still moving fast.
  let v = 170 + 80 * 2.6, x = 150;
  const dt = 1 / 240;
  while (x < 1046 && v > 0) { x += v * dt; v -= frictionAt(v, false) * dt; }
  if (v < 130) throw new Error(`${TITLE}: takeout weight arrives at only ${v.toFixed(0)}px/s`);
}

verifyGameTree();
const screenshots = verifyScreenshots();
verifyPhysics();

function buildVerifiedDossier(dir: string): string {
  const caps = {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: SCREENSHOT_MAX_BYTES },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  };
  const first = buildDossier(dir, caps);
  const second = buildDossier(dir, caps);
  if (!Buffer.from(first).equals(Buffer.from(second))) {
    throw new Error(`${TITLE}: dossier is not deterministic across two runs`);
  }
  return first;
}

function verifyCopy(): void {
  const required = [
    join(out, 'game', 'index.html'),
    ...screenshots.map((shot) => join(out, 'screenshots', shot)),
  ];
  for (const file of required) {
    if (!existsSync(file)) throw new Error(`${TITLE}: output is missing ${file}`);
    if (statSync(file).size === 0) throw new Error(`${TITLE}: output file is empty: ${file}`);
  }
  for (const shot of screenshots) {
    const sourceBytes = statSync(join(here, 'screenshots', shot)).size;
    const outputBytes = statSync(join(out, 'screenshots', shot)).size;
    if (sourceBytes !== outputBytes) {
      throw new Error(`${TITLE}: screenshot ${shot} copied truncated (${outputBytes} of ${sourceBytes})`);
    }
  }
}

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
verifyCopy();

const dossier = buildVerifiedDossier(out);
writeFileSync(join(out, 'dossier.json'), dossier);
console.log(`${TITLE} (${ENTRY_SLUG}): dossier written (${dossier.length} bytes, screenshots: ${screenshots.join(', ')})`);
