// Entry point: canvas setup, input (mouse + keyboard), the frame
// loop, and deterministic ?shot= poses for the submission screenshots.

import {
  newGame, startRun, startDay, update, beginCharge, releaseCast,
  pressAction, sellAll, buyUpgrade, buyBait, nextDay, setSeed, skipCatch,
} from './engine.js';
import { draw, buttons } from './render.js';
import { ensureAudio, sfx, toggleMute } from './audio.js';
import { SPOTS, BAITS, speciesById } from './data.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
setSeed(parseInt(params.get('seed') || '7', 10));

const g = newGame();
window.__game = g;   // self-play harness hook

function fit() {
  const scale = Math.min(innerWidth / 1280, innerHeight / 720);
  canvas.style.width = `${Math.floor(1280 * scale)}px`;
  canvas.style.height = `${Math.floor(720 * scale)}px`;
}
addEventListener('resize', fit);
fit();

let holding = false;       // space / mouse held (charge + reel)
let holdingSince = 0;

function pressDown() {
  ensureAudio();
  if (holding) return;
  holding = true;
  holdingSince = performance.now();
  if (g.screen !== 'play') return;
  if (g.mode === 'idle') beginCharge(g);
  else if (g.mode === 'bite' || g.mode === 'waiting') pressAction(g);
  else if (g.mode === 'caught') skipCatch(g);
}
function pressUp() {
  if (!holding) return;
  holding = false;
  if (g.screen === 'play' && g.mode === 'charging') releaseCast(g);
}

function handleButton(id) {
  ensureAudio();
  if (id === 'start' || id === 'restart') { startRun(g); sfx.click(); return; }
  if (id === 'help') { g.prevScreen = g.screen; g.screen = 'help'; sfx.click(); return; }
  if (id === 'shop') { if (g.mode === 'idle' || g.screen !== 'play') { g.prevScreen = g.screen; g.screen = 'shop'; } sfx.click(); return; }
  if (id === 'journal') { g.prevScreen = g.screen; g.screen = 'journal'; sfx.click(); return; }
  if (id === 'back') { g.screen = g.prevScreen === 'title' ? 'title' : 'play'; sfx.click(); return; }
  if (id === 'sell') { sellAll(g); return; }
  if (id === 'nextday') { nextDay(g); return; }
  if (id.startsWith('spot:')) {
    if (g.mode === 'idle') { g.spot = id.slice(5); sfx.click(); }
    return;
  }
  if (id.startsWith('baitbuy:')) { buyBait(g, id.slice(8)); return; }
  if (id.startsWith('bait:')) {
    if (g.mode === 'idle') { g.bait = id.slice(5); sfx.click(); }
    return;
  }
  if (id.startsWith('up:')) { buyUpgrade(g, id.slice(3)); return; }
}

function canvasPos(ev) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (ev.clientX - rect.left) * 1280 / rect.width,
    y: (ev.clientY - rect.top) * 720 / rect.height,
  };
}

canvas.addEventListener('mousedown', ev => {
  const p = canvasPos(ev);
  const hit = [...buttons].reverse().find(b =>
    p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
  if (hit) { handleButton(hit.id); return; }
  pressDown();
});
addEventListener('mouseup', pressUp);
canvas.addEventListener('touchstart', ev => {
  ev.preventDefault();
  const t = ev.touches[0];
  const p = canvasPos(t);
  const hit = [...buttons].reverse().find(b =>
    p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
  if (hit) { handleButton(hit.id); return; }
  pressDown();
}, { passive: false });
addEventListener('touchend', pressUp);

addEventListener('keydown', ev => {
  if (ev.repeat) return;
  const k = ev.key.toLowerCase();
  if (k === ' ' || k === 'enter') {
    ev.preventDefault();
    if (g.screen === 'title') { ensureAudio(); startRun(g); return; }
    if (g.screen === 'dayend') { nextDay(g); return; }
    if (g.screen === 'win' || g.screen === 'lose') { startRun(g); return; }
    pressDown();
  } else if (k === '1' || k === '2' || k === '3') {
    if (g.screen === 'play' && g.mode === 'idle') { g.spot = SPOTS[Number(k) - 1].id; sfx.click(); }
  } else if (k === 'q') {
    if (g.screen === 'play' && g.mode === 'idle') {
      const idx = BAITS.findIndex(b => b.id === g.bait);
      g.bait = BAITS[(idx + 1) % BAITS.length].id;
      sfx.click();
    }
  } else if (k === 'b') {
    if (g.screen === 'play' && g.mode === 'idle') { g.prevScreen = 'play'; g.screen = 'shop'; }
    else if (g.screen === 'shop') g.screen = 'play';
  } else if (k === 'j') {
    if (g.screen === 'play') { g.prevScreen = 'play'; g.screen = 'journal'; }
    else if (g.screen === 'journal') g.screen = 'play';
  } else if (k === 'h' || k === '?') {
    if (g.screen === 'help') g.screen = g.prevScreen;
    else { g.prevScreen = g.screen; g.screen = 'help'; }
  } else if (k === 'm') {
    ensureAudio();
    g.message = toggleMute() ? 'Sound off 静音' : 'Sound on 声音开';
  } else if (k === 'escape') {
    if (g.screen === 'help' || g.screen === 'shop' || g.screen === 'journal') {
      g.screen = g.prevScreen === 'title' ? 'title' : 'play';
    }
  }
});
addEventListener('keyup', ev => {
  if (ev.key === ' ') pressUp();
});

// ---- deterministic screenshot poses -----------------------------------
// Each pose builds a real mid-game state through the same structures
// the simulation uses, so screenshots show the actual game.

function seedLedger() {
  g.coins = 86; g.earnedTotal = 64; g.day = 2; g.castsLeft = 9;
  g.streak = 3; g.bestStreak = 4; g.totalCaught = 11;
  g.creel = [
    { species: 'redtail', weight: 1.84, value: 53, perfect: false },
    { species: 'perch', weight: 1.12, value: 42, perfect: true },
    { species: 'crucian', weight: 0.66, value: 12, perfect: false },
    { species: 'bream', weight: 1.47, value: 52, perfect: false },
  ];
  g.bounty = { species: 'eel', bonus: 60, done: false };
  g.log = [
    { text: '★★ Goldenfin Bream 1.47kg · 52c', colour: '#81c784' },
    { text: '★★ Bamboo Perch 1.12kg · 42c', colour: '#81c784' },
    { text: '★★ Redtail Carp 1.84kg · 53c', colour: '#81c784' },
    { text: '★ Azure Crucian 0.66kg · 12c', colour: '#b0bec5' },
    { text: '★ Silver Minnow 0.21kg · 3c', colour: '#b0bec5' },
  ];
  g.journal = {
    minnow: { count: 4, best: 0.27 }, crucian: { count: 3, best: 0.81 },
    grass: { count: 2, best: 2.4 }, redtail: { count: 2, best: 1.84 },
    perch: { count: 1, best: 1.12 }, bream: { count: 1, best: 1.47 },
    catfish: { count: 1, best: 2.9 }, koi: { count: 1, best: 3.2 },
  };
  g.baitStock = { worm: 999, scent: 4, glow: 2 };
  g.upgrades = { rod: 1, line: 1, creel: 0, lantern: 1 };
}

function applyShot(pose) {
  startRun(g);
  seedLedger();
  if (pose === 'fight') {
    // Cover: mid-fight at dusk, lantern koi leaping, ledger full.
    g.phaseIdx = 2; g.spot = 'deep'; g.bait = 'glow';
    const sp = speciesById('koi');
    g.mode = 'fighting';
    g.bobber = { x: 640, y: 430, tx: 640, landed: true, dip: 0 };
    g.fight = {
      sp, weight: 3.42, perfect: true, dist: 46, tension: 58,
      overTimer: 0, slackTimer: 0, stamina: 62,
      state: 'run', stateTimer: 1.2, fishX: 640, fishY: 392, leap: 0.85, reeling: false,
    };
    g.message = 'RUN! Ease off the reel! 冲刺！松线！';
    for (let i = 0; i < 18; i++) {
      g.particles.push({ x: 640 + (i - 9) * 7, y: 428 - Math.abs(i - 9) * 3,
        vx: (i - 9) * 9, vy: -60 - (i % 5) * 22, life: 0.7, r: 2.6 });
    }
    g.ripples.push({ x: 640, y: 436, r: 34, life: 1.2 });
  } else if (pose === 'cast') {
    // Night at the bridge: bobber out, shadows circling, bite imminent.
    g.phaseIdx = 3; g.spot = 'bridge'; g.bait = 'scent';
    g.mode = 'waiting'; g.nibbles = 1;
    g.bobber = { x: 668, y: 430, tx: 668, landed: true, dip: 8 };
    const sp = speciesById('mandarin');
    g.suitor = { sp, x: 612, y: 496, size: 1.15, wiggle: 2.1, state: 'approach', t: 0 };
    g.message = 'Nibble… wait for the big dip. 试探中…等大黑漂';
    g.ripples.push({ x: 668, y: 436, r: 22, life: 1.1 });
  } else if (pose === 'shop') {
    g.phaseIdx = 2; g.screen = 'shop'; g.prevScreen = 'play';
    g.coins = 132;
  } else if (pose === 'journal') {
    g.phaseIdx = 3; g.screen = 'journal'; g.prevScreen = 'play';
  } else if (pose === 'title') {
    g.screen = 'title'; g.phaseIdx = 3;
    g.log = []; g.creel = []; g.coins = 30; g.earnedTotal = 0; g.day = 1;
    g.castsLeft = 14; g.streak = 0;
  }
  g.banner = null; g.bannerTimer = 0;
}

const shot = params.get('shot');
if (shot) applyShot(shot);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shot) update(g, dt, holding);
  else g.time += dt;      // poses stay composed; only ambient motion
  draw(ctx, g);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
