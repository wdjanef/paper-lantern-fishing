// Game state and simulation. Pure logic: rendering reads this state,
// input writes intents into it. One update(dt) advances everything.

import {
  PHASES, SPOTS, BAITS, SPECIES, UPGRADES, WEATHERS, CAMPAIGN,
  CASTS_PER_DAY, CREEL_BASE, speciesById, spotById, baitById,
} from './data.js';
import { sfx } from './audio.js';

export const W = 1280, H = 720;
export const WATER_Y = 430;          // surface line
export const PANEL_X = 950;          // right ledger panel starts here
export const DOCK_X = 250;           // angler stands here

let seed = 1;
export function setSeed(s) { seed = (s >>> 0) || 1; }
export function rand() {           // mulberry32, deterministic for shots
  seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const rr = (a, b) => a + rand() * (b - a);
const pick = arr => arr[Math.floor(rand() * arr.length)];

export function newGame() {
  return {
    screen: 'title',        // title | play | help | shop | journal | dayend | win | lose
    prevScreen: 'title',
    time: 0,
    day: 1, castsLeft: CASTS_PER_DAY, phaseIdx: 0,
    coins: 30, earnedTotal: 0,
    spot: 'reed', bait: 'worm',
    baitStock: { worm: 999, scent: 3, glow: 1 },
    upgrades: { rod: 0, line: 0, creel: 0, lantern: 0 },
    creel: [],              // {species, weight, value, perfect}
    log: [],                // display lines, newest first
    journal: {},            // speciesId -> {count, best}
    streak: 0, bestStreak: 0, totalCaught: 0, snapped: 0, escaped: 0,
    bounty: null,           // {species, bonus, done} daily target fish
    weather: WEATHERS[0], weatherNext: WEATHERS[1],
    // cast / fight state
    mode: 'idle',           // idle | charging | flying | waiting | bite | fighting | caught
    power: 0, powerDir: 1, castRareBoost: 1, castQuality: '',
    bobber: null,           // {x, y, vx, vy, landed, dip}
    shadows: [],            // ambient fish silhouettes
    suitor: null,           // the fish investigating the bobber
    nibbles: 0, biteTimer: 0, waitTimer: 0,
    fight: null,            // see startFight
    lastCatch: null, catchTimer: 0,
    banner: null, bannerTimer: 0,
    particles: [], ripples: [], floaters: [],
    message: 'Hold SPACE or mouse to charge your cast. 按住空格/鼠标蓄力抛竿',
    shake: 0,
  };
}

export function phase(g) { return PHASES[g.phaseIdx]; }
export function creelCap(g) { return CREEL_BASE + g.upgrades.creel * 6; }
export function creelValue(g) { return g.creel.reduce((s, c) => s + c.value, 0); }
export function tensionCap(g) { return 100 + g.upgrades.line * 14; }
export function reelSpeed(g) { return 16.5 * (1 + g.upgrades.rod * 0.18); }
export function goal(g) { return CAMPAIGN[g.day - 1].goal; }

function banner(g, text, sub, colour) {
  g.banner = { text, sub: sub || '', colour: colour || '#ffd54f' };
  g.bannerTimer = 2.6;
}
function floater(g, x, y, text, colour) {
  g.floaters.push({ x, y, text, colour: colour || '#fff', life: 1.6 });
}
function splash(g, x, y, n, power) {
  for (let i = 0; i < n; i++) {
    g.particles.push({
      x, y, vx: rr(-70, 70) * (power || 1), vy: rr(-190, -40) * (power || 1),
      life: rr(0.35, 0.8), r: rr(1.5, 3.5),
    });
  }
  g.ripples.push({ x, y: WATER_Y + 4, r: 6, life: 1.4 });
}

// Weighted species table for the current spot / phase / bait / weather.
// Affinities are square-root compressed and the rare multiplier is
// capped, so no single setup (deep pool + night + glow bait + fog)
// can multiply its way to an epic-only pond. Epic fish after dark
// also need lantern light: a paper lantern barely draws them, the
// towerlight does. Cast quality (gold zone) feeds in via
// g.castRareBoost, set when the cast is released.
export function speciesWeights(g) {
  const spot = spotById(g.spot), bait = baitById(g.bait), ph = phase(g).id;
  const rareMult = Math.min(2.2, spot.rare * bait.rare * g.weather.rare);
  return SPECIES.map(sp => {
    let w = Math.pow(0.34, sp.rarity - 1) * 100;
    w *= Math.sqrt(sp.spots[g.spot] ?? 0.22);
    w *= Math.sqrt(sp.phases[ph] ?? 0.22);
    if (sp.rarity >= 3) w *= rareMult * (g.castRareBoost || 1);
    if (sp.glow && bait.id === 'glow') w *= 1.6;
    if (sp.rarity >= 4 && ph === 'night') w *= 0.35 + 0.22 * g.upgrades.lantern;
    if (sp.rarity >= 4 && ph === 'dusk') w *= 0.7 + 0.1 * g.upgrades.lantern;
    if (sp.id === 'dragon') w *= 0.35;
    return { sp, w };
  });
}
function rollSpecies(g) {
  const table = speciesWeights(g);
  let total = table.reduce((s, t) => s + t.w, 0), roll = rand() * total;
  for (const t of table) { roll -= t.w; if (roll <= 0) return t.sp; }
  return table[0].sp;
}

function spawnShadows(g) {
  g.shadows = [];
  const n = 5 + Math.floor(rand() * 3);
  for (let i = 0; i < n; i++) {
    const sp = rollSpecies(g);
    g.shadows.push({
      sp, x: rr(330, 920), y: rr(WATER_Y + 45, H - 70),
      dir: rand() < 0.5 ? -1 : 1, speed: rr(14, 34),
      size: 0.55 + Math.min(1.5, sp.weight[1] / 4) + rand() * 0.3,
      wiggle: rr(0, 6.28), interest: 0,
    });
  }
}

export function startDay(g, day) {
  g.day = day;
  g.castsLeft = CASTS_PER_DAY;
  g.phaseIdx = 0;
  g.weather = pick(WEATHERS);
  g.weatherNext = pick(WEATHERS);
  g.mode = 'idle'; g.bobber = null; g.fight = null; g.suitor = null;
  // Daily bounty: one fine/rare species pays a bonus the first time
  // it is landed today, so each day has a named quarry.
  const quarry = SPECIES.filter(s => s.rarity === 2 || s.rarity === 3);
  const bsp = pick(quarry);
  g.bounty = { species: bsp.id, bonus: bsp.rarity * 20, done: false };
  spawnShadows(g);
  banner(g, CAMPAIGN[day - 1].label,
    `Goal ${goal(g)} coins · Bounty: ${bsp.name} ${bsp.cn} +${g.bounty.bonus}c`);
  g.message = 'Hold SPACE or mouse to charge your cast. 按住空格/鼠标蓄力抛竿';
}

export function startRun(g) {
  const fresh = newGame();
  Object.assign(g, fresh);
  g.screen = 'play';
  startDay(g, 1);
}

// ---- casting ----------------------------------------------------------

export function beginCharge(g) {
  if (g.screen !== 'play' || g.mode !== 'idle') return;
  if (g.castsLeft <= 0) { endDay(g); return; }
  if (g.creel.length >= creelCap(g)) {
    g.message = 'Creel full! Open the shop (B) and sell. 鱼篓满了，去商店卖鱼 (B)';
    banner(g, 'CREEL FULL 鱼篓满了', 'Sell in the shop (B) to keep fishing. 去商店卖鱼再继续', '#ef9a9a');
    sfx.denied(); return;
  }
  if (g.baitStock[g.bait] <= 0) {
    g.message = 'Out of that bait — switching to earthworm. 该饵用完了，换蚯蚓';
    g.bait = 'worm';
  }
  g.mode = 'charging'; g.power = 0; g.powerDir = 1;
}

export function releaseCast(g) {
  if (g.mode !== 'charging') return;
  const dist = 120 + (g.power / 100) * 520;         // px from the dock
  const tx = Math.min(PANEL_X - 40, DOCK_X + 60 + dist);
  // Cast quality is real: the gold zone reaches the deep lane where
  // rare fish cruise; a short cast only finds shallows commons, and
  // an overpowered cast splashes past them and bites slower.
  if (g.power >= 62 && g.power <= 86) { g.castQuality = 'gold'; g.castRareBoost = 1.55; }
  else if (g.power > 86) { g.castQuality = 'far'; g.castRareBoost = 1.25; }
  else if (g.power < 35) { g.castQuality = 'short'; g.castRareBoost = 0.65; }
  else { g.castQuality = 'mid'; g.castRareBoost = 1; }
  g.bobber = { x: DOCK_X + 90, y: WATER_Y - 150, tx, t: 0, dur: 0.55 + g.power / 160, landed: false, dip: 0 };
  g.mode = 'flying';
  g.castsLeft--;
  if (g.bait !== 'worm') g.baitStock[g.bait]--;
  sfx.cast();
  g.message = g.castQuality === 'gold' ? 'Gold-zone cast! Rare lane. 金区抛竿！稀有鱼道'
    : g.castQuality === 'short' ? 'Short cast — shallows only. 抛近了，只有浅水小鱼'
    : 'Watch the bobber… 盯住浮漂…';
}

function landBobber(g) {
  const b = g.bobber;
  b.landed = true; b.x = b.tx; b.y = WATER_Y;
  splash(g, b.x, WATER_Y, 16, 0.8);
  sfx.splash();
  g.mode = 'waiting';
  g.nibbles = 0;
  const spot = spotById(g.spot), bait = baitById(g.bait);
  let biteRate = spot.bite * bait.bite * g.weather.bite;
  if (phase(g).id === 'night' || phase(g).id === 'dusk') biteRate *= 1 + g.upgrades.lantern * 0.2;
  if (g.castQuality === 'gold') biteRate *= 1.15;
  if (g.castQuality === 'far') biteRate *= 0.88;
  if (g.castQuality === 'short') biteRate *= 1.25;
  g.waitTimer = rr(1.5, 4.4) / biteRate;
  // Choose the suitor: a shadow that will come and investigate.
  const sp = rollSpecies(g);
  g.suitor = {
    sp, x: b.x + rr(-260, 260), y: rr(WATER_Y + 60, H - 90),
    size: 0.6 + Math.min(1.6, sp.weight[1] / 3.6), wiggle: rr(0, 6.28),
    state: 'approach', t: 0,
  };
  g.suitor.x = Math.max(320, Math.min(920, g.suitor.x));
}

// ---- hooking & fighting ----------------------------------------------

export function pressAction(g) {
  // The one-button verb: hook during the bite window.
  if (g.screen !== 'play') return;
  if (g.mode === 'bite') {
    const perfect = g.biteTimer > g.biteWindow * 0.55;
    startFight(g, perfect);
  } else if (g.mode === 'waiting') {
    // Struck too early: scare the fish off.
    g.streak = 0;
    splash(g, g.bobber.x, WATER_Y, 10, 0.7);
    g.message = 'Too early! You scared it off. 太早了，把鱼吓跑了';
    sfx.escape();
    finishCast(g);
  }
}

function startFight(g, perfect) {
  const sp = g.suitor.sp;
  const weight = +(sp.weight[0] + Math.pow(rand(), 1.4) * (sp.weight[1] - sp.weight[0])).toFixed(2);
  g.fight = {
    sp, weight, perfect,
    dist: Math.max(26, (g.bobber.x - DOCK_X) / 7.6),   // metres-ish 0..100
    tension: 34, overTimer: 0, slackTimer: 0,
    stamina: 55 + sp.fight * 42 + weight * 6,
    state: 'rest', stateTimer: rr(0.7, 1.4),
    fishX: g.bobber.x, fishY: WATER_Y + 70, leap: 0,
    reeling: false,
  };
  g.mode = 'fighting';
  g.shake = 5;
  splash(g, g.bobber.x, WATER_Y, 26, 1.2);
  sfx.hook();
  g.message = perfect ? 'PERFECT HOOK! 完美刺鱼！ Hold to reel, ease off when it runs.'
                      : 'Hooked! Hold to reel — release while it runs. 上钩！按住收线，鱼冲刺时松手';
}

function fightStep(g, dt, holding) {
  const f = g.fight, cap = tensionCap(g);
  f.reeling = holding;
  f.stateTimer -= dt;
  if (f.stateTimer <= 0) {
    // Run/rest rhythm: stronger fish run longer and more often.
    const runChance = 0.34 + f.sp.fight * 0.11;
    f.state = rand() < runChance ? 'run' : (rand() < 0.22 ? 'shake' : 'rest');
    f.stateTimer = f.state === 'run' ? rr(0.8, 1.7) * (0.7 + f.sp.fight * 0.25)
                 : f.state === 'shake' ? rr(0.5, 0.9) : rr(0.9, 1.9);
    if (f.state === 'run') { sfx.run(); splash(g, f.fishX, WATER_Y, 8, 0.8); }
  }
  const pull = f.sp.fight * (5.5 + f.weight * 1.1);
  if (holding) {
    f.dist -= reelSpeed(g) * dt * (f.state === 'run' ? 0.25 : 1);
    f.tension += (f.state === 'run' ? pull * 2.5 : f.state === 'shake' ? pull * 1.5 : pull * 0.55) * dt * 2.6;
    if (rand() < dt * 14) sfx.reel();
  } else {
    f.tension -= 46 * dt;
    // Run distance gain is capped: even the dragon cannot cross the
    // whole pond in one surge, so a well-played fight stays winnable.
    if (f.state === 'run') f.dist += Math.min(pull, 26) * 0.5 * dt;
  }
  // Keeping tension in the green zone tires the fish fastest.
  const inGreen = f.tension > cap * 0.35 && f.tension < cap * 0.78;
  f.stamina -= dt * (inGreen ? 11 : holding ? 6 : 2.6);
  if (f.stamina <= 0) { f.stamina = 0; f.state = 'rest'; f.stateTimer = Math.max(f.stateTimer, 0.4); }
  f.tension = Math.max(0, f.tension);
  f.dist = Math.min(112, f.dist);
  // Fish position follows distance; leaps when it shakes near surface.
  f.fishX = DOCK_X + 60 + f.dist * 5.6;
  f.leap = Math.max(0, f.leap - dt * 2.2);
  if (f.state === 'shake' && rand() < dt * 1.6) { f.leap = 1; splash(g, f.fishX, WATER_Y, 14, 1); }
  f.fishY = WATER_Y + 62 + Math.sin(g.time * 3.1) * 12 - f.leap * 95;

  if (f.tension >= cap) {
    f.overTimer += dt;
    g.shake = Math.max(g.shake, 3);
    if (f.overTimer > 0.55) return snapLine(g);
  } else f.overTimer = Math.max(0, f.overTimer - dt * 2);

  if (f.tension < 5 && f.dist > 12) {
    f.slackTimer += dt;
    if (f.slackTimer > 3.2) return escapeFish(g, 'Slack line — it shook the hook. 线太松，脱钩了');
  } else f.slackTimer = 0;

  if (f.dist > 110) return escapeFish(g, 'It ran to the deep and was gone. 它冲进深水跑了');
  if (f.dist <= 2.5) return landFish(g);
}

function snapLine(g) {
  g.snapped++; g.streak = 0;
  sfx.snap(); g.shake = 8;
  banner(g, 'LINE SNAPPED! 断线了', 'Ease off while the fish runs. 鱼冲刺时要松线', '#ef9a9a');
  g.log.unshift({ text: `✂ Snapped by a ${g.fight.sp.name}`, colour: '#ef9a9a' });
  finishCast(g);
}
function escapeFish(g, why) {
  g.escaped++; g.streak = 0;
  sfx.escape();
  banner(g, 'It got away… 跑了', why, '#b0bec5');
  g.log.unshift({ text: `≈ Escaped: ${g.fight.sp.name}`, colour: '#b0bec5' });
  finishCast(g);
}

function landFish(g) {
  const f = g.fight, sp = f.sp;
  g.streak++; g.bestStreak = Math.max(g.bestStreak, g.streak); g.totalCaught++;
  const streakBonus = 1 + Math.min(10, g.streak - 1) * 0.03;
  let value = Math.round(sp.value * f.weight * streakBonus * (f.perfect ? 1.1 : 1));
  if (sp.turtle) value = 0;
  let bountyHit = false;
  if (g.bounty && !g.bounty.done && g.bounty.species === sp.id) {
    value += g.bounty.bonus;
    g.bounty.done = true;
    bountyHit = true;
  }
  const entry = { species: sp.id, weight: f.weight, value, perfect: f.perfect };
  if (!sp.turtle) g.creel.push(entry);
  const j = g.journal[sp.id] || { count: 0, best: 0 };
  j.count++; j.best = Math.max(j.best, f.weight); g.journal[sp.id] = j;
  g.lastCatch = { ...entry, sp, streak: g.streak };
  g.catchTimer = 2.8;
  g.mode = 'caught';
  splash(g, DOCK_X + 90, WATER_Y, 30, 1.3);
  sfx.caught(sp.rarity);
  g.log.unshift({
    text: sp.turtle ? `Released ${sp.name} (+luck)` :
      `${'★'.repeat(sp.rarity)} ${sp.name} ${f.weight}kg · ${value}c${bountyHit ? ' BOUNTY!' : ''}`,
    colour: ['#fff', '#b0bec5', '#81c784', '#64b5f6', '#ce93d8', '#ffb300'][sp.rarity],
  });
  g.log = g.log.slice(0, 9);
  g.message = sp.turtle ? 'You release Grandpa Turtle. Streak kept! 放生老龟，连钓不断'
    : `${sp.name} ${sp.cn} — ${f.weight} kg, worth ${value} coins.`;
}

// Click / space during the catch card skips straight to the next cast.
export function skipCatch(g) {
  if (g.screen === 'play' && g.mode === 'caught') finishCast(g);
}

function finishCast(g) {
  g.mode = 'idle'; g.bobber = null; g.fight = null; g.suitor = null;
  g.castRareBoost = 1; g.castQuality = '';
  advanceClock(g);
  spawnShadows(g);
  if (g.castsLeft <= 0 && g.screen === 'play') endDay(g);
  else if (g.mode === 'idle') {
    g.message = 'Hold SPACE or mouse to charge your cast. 按住空格/鼠标蓄力抛竿';
  }
}

function advanceClock(g) {
  // 14 casts span dawn -> noon -> dusk -> night.
  const used = CASTS_PER_DAY - g.castsLeft;
  const idx = Math.min(3, Math.floor(used / (CASTS_PER_DAY / 4)));
  if (idx !== g.phaseIdx) {
    g.phaseIdx = idx;
    banner(g, phase(g).name, phase(g).id === 'night' ? 'Lantern light draws the rare ones. 灯光引稀有鱼' : '');
    if (idx === 2) { g.weather = g.weatherNext; }
  }
}

function endDay(g) {
  g.screen = 'dayend';
  sfx.dayEnd();
}

// ---- shop -------------------------------------------------------------

export function sellAll(g) {
  const v = creelValue(g);
  if (v <= 0) { sfx.denied(); return 0; }
  g.coins += v; g.earnedTotal += v;
  g.creel = [];
  sfx.coin();
  floater(g, PANEL_X + 160, 300, `+${v} coins`, '#ffd54f');
  return v;
}

export function upgradePrice(g, id) {
  const up = UPGRADES.find(u => u.id === id);
  const lvl = g.upgrades[id];
  if (lvl >= up.max) return null;
  return Math.round(up.base * Math.pow(1.85, lvl));
}
export function buyUpgrade(g, id) {
  const price = upgradePrice(g, id);
  if (price === null || g.coins < price) { sfx.denied(); return false; }
  g.coins -= price; g.upgrades[id]++;
  sfx.buy();
  return true;
}
export function buyBait(g, id) {
  const bait = baitById(id);
  if (bait.price === 0) return false;
  if (g.coins < bait.price) { sfx.denied(); return false; }
  g.coins -= bait.price; g.baitStock[id] += 5;
  sfx.buy();
  return true;
}

export function nextDay(g) {
  sellAll(g);
  if (g.earnedTotal >= CAMPAIGN[2].goal) { g.screen = 'win'; sfx.win(); return; }
  if (g.day >= 3) {
    g.screen = g.earnedTotal >= goal(g) ? 'win' : 'lose';
    if (g.screen === 'win') sfx.win(); else sfx.lose();
    return;
  }
  g.screen = 'play';
  startDay(g, g.day + 1);
}

// ---- per-frame update -------------------------------------------------

export function update(g, dt, holding) {
  g.time += dt;
  g.shake = Math.max(0, g.shake - dt * 14);
  if (g.bannerTimer > 0) g.bannerTimer -= dt;
  g.particles = g.particles.filter(p => {
    p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 520 * dt;
    return p.life > 0;
  });
  g.ripples = g.ripples.filter(r => { r.life -= dt; r.r += 46 * dt; return r.life > 0; });
  g.floaters = g.floaters.filter(f => { f.life -= dt; f.y -= 34 * dt; return f.life > 0; });
  if (rand() < dt * 2.2) g.ripples.push({ x: rr(320, 930), y: WATER_Y + rr(6, 60), r: 4, life: 1.6 });

  // Ambient shadows always drift.
  for (const s of g.shadows) {
    s.x += s.dir * s.speed * dt;
    s.wiggle += dt * 6;
    if (s.x < 315) { s.x = 315; s.dir = 1; }
    if (s.x > 925) { s.x = 925; s.dir = -1; }
  }
  if (g.screen !== 'play') return;

  if (g.mode === 'charging') {
    g.power += g.powerDir * dt * 95;
    if (g.power >= 100) { g.power = 100; g.powerDir = -1; }
    if (g.power <= 0) { g.power = 0; g.powerDir = 1; }
  } else if (g.mode === 'flying') {
    const b = g.bobber;
    b.t += dt / b.dur;
    const t = Math.min(1, b.t);
    b.x = (DOCK_X + 90) + (b.tx - DOCK_X - 90) * t;
    b.y = (WATER_Y - 150) + (WATER_Y - (WATER_Y - 150)) * t - Math.sin(t * Math.PI) * 130;
    if (t >= 1) landBobber(g);
  } else if (g.mode === 'waiting' || g.mode === 'bite') {
    const b = g.bobber, s = g.suitor;
    b.dip = Math.max(0, b.dip - dt * 26);
    if (s) {
      s.wiggle += dt * 7;
      const targetX = b.x + Math.sin(g.time * 0.9) * 46;
      const targetY = WATER_Y + 58 + Math.cos(g.time * 0.7) * 16;
      s.x += (targetX - s.x) * Math.min(1, dt * 0.85);
      s.y += (targetY - s.y) * Math.min(1, dt * 0.85);
    }
    if (g.mode === 'waiting') {
      g.waitTimer -= dt;
      if (g.waitTimer <= 0) {
        if (g.nibbles < 2 && rand() < 0.6) {
          g.nibbles++;
          b.dip = 9; sfx.nibble();
          g.ripples.push({ x: b.x, y: WATER_Y + 4, r: 5, life: 1.1 });
          g.message = 'Nibble… wait for the big dip. 试探中…等大黑漂';
          g.waitTimer = rr(0.55, 1.35);
        } else {
          g.mode = 'bite';
          g.biteWindow = Math.max(0.62, 1.12 - g.suitor.sp.rarity * 0.09);
          g.biteTimer = g.biteWindow;
          b.dip = 22;
          splash(g, b.x, WATER_Y, 12, 0.9);
          sfx.bite();
          g.message = 'BITE! Press SPACE / click NOW! 咬钩了！立刻按空格/点击！';
        }
      }
    } else {
      g.biteTimer -= dt;
      if (g.biteTimer <= 0) {
        g.message = 'Too slow — it spat the bait. 慢了，它吐饵跑了';
        sfx.escape(); g.streak = 0;
        finishCast(g);
      }
    }
  } else if (g.mode === 'fighting') {
    fightStep(g, dt, holding);
  } else if (g.mode === 'caught') {
    g.catchTimer -= dt;
    if (g.catchTimer <= 0) finishCast(g);
  }
}

export { speciesById, spotById, baitById, SPOTS, BAITS, UPGRADES, CAMPAIGN, PHASES };
