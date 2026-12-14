// All drawing. The ledger panel (right) is always on screen during
// play: catch count, creel value and the day's log never hide behind
// a menu, so any single frame shows water, line, fish, counted catch
// and what the day is worth.

import {
  W, H, WATER_Y, PANEL_X, DOCK_X, phase, creelCap, creelValue,
  tensionCap, goal, upgradePrice,
} from './engine.js';
import {
  SPOTS, BAITS, UPGRADES, CAMPAIGN, SPECIES, RARITY_NAMES, RARITY_COLOURS,
  spotById, baitById, speciesById,
} from './data.js';

export const buttons = [];   // {x,y,w,h,id,label} rebuilt every frame

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function text(ctx, s, x, y, size, colour, align, bold) {
  ctx.font = `${bold ? '700 ' : ''}${size}px "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif`;
  ctx.fillStyle = colour || '#fff';
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}
// Label drawn over a coloured bar: dark outline keeps it readable
// whatever fraction of the bar is filled behind it.
function barLabel(ctx, s, x, y) {
  ctx.font = '700 12.5px "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.strokeStyle = 'rgba(6,12,28,0.9)'; ctx.lineWidth = 3.5;
  ctx.strokeText(s, x, y);
  ctx.fillStyle = '#fff3d6';
  ctx.fillText(s, x, y);
}
function button(ctx, x, y, w, h, id, label, active, colour) {
  buttons.push({ x, y, w, h, id });
  ctx.fillStyle = active ? (colour || '#ff9e45') : 'rgba(16,28,52,0.82)';
  rr(ctx, x, y, w, h, 8); ctx.fill();
  ctx.strokeStyle = active ? '#ffd54f' : 'rgba(255,213,79,0.45)';
  ctx.lineWidth = 1.5; ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + 1, 15, active ? '#241505' : '#ffe9c4', 'center', true);
}

function sky(ctx, g) {
  const ph = phase(g);
  const grad = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  grad.addColorStop(0, ph.sky[0]); grad.addColorStop(1, ph.sky[1]);
  ctx.fillStyle = grad; ctx.fillRect(0, 0, PANEL_X, WATER_Y);
  // stars at night / dusk
  if (ph.glow > 0.5) {
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    for (let i = 0; i < 90; i++) {
      const x = (i * 173.3) % PANEL_X, y = (i * 97.7) % 300;
      const tw = 0.4 + 0.6 * Math.abs(Math.sin(g.time * 1.4 + i));
      ctx.globalAlpha = tw * (ph.glow - 0.4);
      ctx.fillRect(x, y, 2, 2);
    }
    ctx.globalAlpha = 1;
  }
  // sun / moon
  const orbX = 770, orbY = ph.id === 'noon' ? 92 : ph.id === 'dawn' ? 300 : ph.id === 'dusk' ? 330 : 105;
  const orbGrad = ctx.createRadialGradient(orbX, orbY, 4, orbX, orbY, 90);
  const orbColour = ph.id === 'night' ? 'rgba(240,244,255,' : 'rgba(255,190,90,';
  orbGrad.addColorStop(0, orbColour + '0.95)');
  orbGrad.addColorStop(0.35, orbColour + '0.35)');
  orbGrad.addColorStop(1, orbColour + '0)');
  ctx.fillStyle = orbGrad;
  ctx.beginPath(); ctx.arc(orbX, orbY, 90, 0, 6.29); ctx.fill();
  ctx.fillStyle = ph.id === 'night' ? '#f4f6ff' : '#ffe3a3';
  ctx.beginPath(); ctx.arc(orbX, orbY, ph.id === 'night' ? 26 : 34, 0, 6.29); ctx.fill();
  if (ph.id === 'night') {
    ctx.fillStyle = 'rgba(190,200,230,0.5)';
    ctx.beginPath(); ctx.arc(orbX - 9, orbY - 6, 6, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.arc(orbX + 11, orbY + 9, 4.5, 0, 6.29); ctx.fill();
  }
  // distant hills + the Ninth Tower silhouette
  ctx.fillStyle = 'rgba(10,18,40,0.55)';
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y);
  for (let x = 0; x <= PANEL_X; x += 40) ctx.lineTo(x, WATER_Y - 46 - Math.sin(x * 0.008 + 2) * 34 - Math.sin(x * 0.021) * 12);
  ctx.lineTo(PANEL_X, WATER_Y); ctx.closePath(); ctx.fill();
  drawTower(ctx, 845, WATER_Y - 40, ph.glow);
  drawTower(ctx, 120, WATER_Y - 26, ph.glow * 0.7, 0.55);
  // bamboo silhouettes at the edges
  ctx.strokeStyle = 'rgba(8,26,24,0.85)'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    const bx = 18 + i * 26, lean = Math.sin(g.time * 0.6 + i) * 5;
    ctx.beginPath(); ctx.moveTo(bx, WATER_Y + 6);
    ctx.quadraticCurveTo(bx + lean, WATER_Y - 170, bx + lean * 2.2, WATER_Y - 300 - i * 14); ctx.stroke();
    ctx.lineWidth = 3;
    for (let j = 0; j < 4; j++) {
      const ly = WATER_Y - 190 - j * 42 - i * 8;
      ctx.beginPath(); ctx.moveTo(bx + lean, ly);
      ctx.quadraticCurveTo(bx + 34, ly - 12, bx + 52, ly + 8); ctx.stroke();
    }
    ctx.lineWidth = 7;
  }
  if (g.spot === 'bridge') drawBridge(ctx, g);
  if (g.weather.id === 'fog') {
    ctx.fillStyle = 'rgba(200,215,235,0.20)';
    for (let i = 0; i < 5; i++) {
      const fy = 210 + i * 52 + Math.sin(g.time * 0.24 + i * 2) * 9;
      ctx.beginPath(); ctx.ellipse(480 + Math.sin(g.time * 0.1 + i) * 60, fy, 520, 30, 0, 0, 6.29); ctx.fill();
    }
  }
}

function drawTower(ctx, x, baseY, glow, scale) {
  const s = scale || 1;
  ctx.save(); ctx.translate(x, baseY); ctx.scale(s, s);
  ctx.fillStyle = 'rgba(9,14,34,0.92)';
  const tiers = 5;
  for (let i = 0; i < tiers; i++) {
    const wdt = 74 - i * 11, y = -i * 44;
    ctx.fillRect(-wdt / 2, y - 40, wdt, 40);
    ctx.beginPath();                       // upturned eaves
    ctx.moveTo(-wdt / 2 - 16, y - 38);
    ctx.quadraticCurveTo(0, y - 58, wdt / 2 + 16, y - 38);
    ctx.quadraticCurveTo(0, y - 46, -wdt / 2 - 16, y - 38);
    ctx.fill();
    // lit windows
    ctx.fillStyle = `rgba(255,190,90,${0.35 + glow * 0.6})`;
    ctx.fillRect(-13, y - 30, 9, 13); ctx.fillRect(5, y - 30, 9, 13);
    ctx.fillStyle = 'rgba(9,14,34,0.92)';
  }
  ctx.fillRect(-2.5, -tiers * 44 - 34, 5, 36);
  ctx.fillStyle = `rgba(255,170,70,${0.5 + glow * 0.5})`;
  ctx.beginPath(); ctx.arc(0, -tiers * 44 - 40, 6, 0, 6.29); ctx.fill();
  ctx.restore();
}

function drawBridge(ctx, g) {
  ctx.fillStyle = 'rgba(14,20,42,0.88)';
  ctx.beginPath();
  ctx.moveTo(430, WATER_Y + 4);
  ctx.quadraticCurveTo(660, WATER_Y - 128, 900, WATER_Y + 4);
  ctx.lineTo(900, WATER_Y + 4);
  ctx.quadraticCurveTo(660, WATER_Y - 62, 430, WATER_Y + 4);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,190,90,0.5)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(430, WATER_Y - 2);
  ctx.quadraticCurveTo(660, WATER_Y - 130, 900, WATER_Y - 2); ctx.stroke();
  for (let i = 0; i < 7; i++) {
    const t = i / 6, x = 455 + t * 420;
    const y = WATER_Y - 8 - Math.sin(t * Math.PI) * 92;
    lantern(ctx, x, y - 16, 0.75, g.time + i);
  }
}

function lantern(ctx, x, y, s, t) {
  const sway = Math.sin(t * 1.3) * 2.5;
  ctx.save(); ctx.translate(x + sway, y); ctx.scale(s, s);
  const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 44);
  glow.addColorStop(0, 'rgba(255,186,84,0.85)');
  glow.addColorStop(1, 'rgba(255,186,84,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(0, 0, 44, 0, 6.29); ctx.fill();
  ctx.strokeStyle = 'rgba(60,30,10,0.9)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, -26); ctx.lineTo(0, -14); ctx.stroke();
  ctx.fillStyle = '#ffdf9e';
  ctx.beginPath(); ctx.ellipse(0, 0, 15, 17, 0, 0, 6.29); ctx.fill();
  ctx.strokeStyle = 'rgba(190,90,30,0.75)'; ctx.lineWidth = 1.4;
  for (const k of [-0.62, -0.3, 0, 0.3, 0.62]) {
    ctx.beginPath(); ctx.ellipse(0, 0, Math.max(2, 15 * Math.cos(k * 1.35)), 17, 0, 0, 6.29); ctx.stroke();
  }
  ctx.fillStyle = '#8a3b12';
  ctx.fillRect(-7, -19, 14, 5); ctx.fillRect(-7, 14, 14, 5);
  ctx.strokeStyle = '#c0392b'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(0, 19); ctx.lineTo(0, 30); ctx.stroke();
  ctx.restore();
}

function water(ctx, g) {
  const ph = phase(g);
  const grad = ctx.createLinearGradient(0, WATER_Y, 0, H);
  grad.addColorStop(0, ph.water[0]); grad.addColorStop(1, ph.water[1]);
  ctx.fillStyle = grad; ctx.fillRect(0, WATER_Y, PANEL_X, H - WATER_Y);
  // light column under sun/moon
  ctx.fillStyle = ph.id === 'night' ? 'rgba(220,230,255,0.10)' : 'rgba(255,200,120,0.13)';
  for (let i = 0; i < 26; i++) {
    const y = WATER_Y + 8 + i * 10.5;
    const wdt = 26 + i * 5.5 + Math.sin(g.time * 2 + i * 1.7) * 16;
    ctx.fillRect(770 - wdt / 2, y, wdt, 3.2);
  }
  // surface shimmer
  ctx.strokeStyle = 'rgba(255,255,255,0.28)'; ctx.lineWidth = 1.6;
  for (let i = 0; i < 22; i++) {
    const y = WATER_Y + 5 + (i % 5) * 9;
    const x = ((i * 211 + g.time * (14 + i * 2)) % (PANEL_X + 120)) - 60;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 34 + (i % 4) * 12, y); ctx.stroke();
  }
  // reeds at Reed Bay
  if (g.spot === 'reed') {
    ctx.strokeStyle = 'rgba(24,64,44,0.95)'; ctx.lineCap = 'round';
    for (let i = 0; i < 26; i++) {
      const x = 300 + i * 25 + Math.sin(i * 7.3) * 9;
      const hgt = 52 + ((i * 37) % 46);
      const sway = Math.sin(g.time * 1.1 + i) * 4;
      ctx.lineWidth = 3.4;
      ctx.beginPath(); ctx.moveTo(x, WATER_Y + 16);
      ctx.quadraticCurveTo(x + sway, WATER_Y - hgt * 0.6, x + sway * 1.8, WATER_Y - hgt); ctx.stroke();
      if (i % 4 === 0) {
        ctx.fillStyle = '#6d4c2f';
        ctx.beginPath(); ctx.ellipse(x + sway * 1.8, WATER_Y - hgt - 7, 4, 11, sway * 0.02, 0, 6.29); ctx.fill();
      }
    }
  }
  if (g.spot === 'deep') {
    ctx.fillStyle = 'rgba(4,10,24,0.35)';
    ctx.beginPath(); ctx.ellipse(640, H - 40, 330, 95, 0, 0, 6.29); ctx.fill();
  }
  // ripples
  for (const r of g.ripples) {
    ctx.strokeStyle = `rgba(255,255,255,${Math.max(0, r.life) * 0.4})`;
    ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.ellipse(r.x, r.y, r.r, r.r * 0.28, 0, 0, 6.29); ctx.stroke();
  }
  if (g.weather.id === 'rain') {
    ctx.strokeStyle = 'rgba(190,215,255,0.5)'; ctx.lineWidth = 1.4;
    for (let i = 0; i < 70; i++) {
      const x = (i * 137 + g.time * 260) % PANEL_X;
      const y = (i * 89 + g.time * 620) % H;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 5, y + 15); ctx.stroke();
    }
  }
}

function fishShape(ctx, x, y, size, dir, wiggle, colour, alpha, glowFish, turtle) {
  ctx.save();
  ctx.translate(x, y); ctx.scale(dir * size, size);
  ctx.globalAlpha = alpha;
  if (glowFish) {
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 46);
    glow.addColorStop(0, 'rgba(255,190,90,0.55)');
    glow.addColorStop(1, 'rgba(255,190,90,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(0, 0, 46, 0, 6.29); ctx.fill();
  }
  const tail = Math.sin(wiggle) * 7;
  ctx.fillStyle = colour;
  if (turtle) {
    ctx.beginPath(); ctx.ellipse(0, 0, 30, 17, 0, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.arc(34, -3, 9, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.ellipse(-16, 14, 11, 5, 0.6 + tail * 0.02, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.ellipse(18, 14, 11, 5, -0.6 - tail * 0.02, 0, 6.29); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(0, -2, 19, 11, 0, 0, 6.29); ctx.stroke();
  } else {
    ctx.beginPath();                                   // tail
    ctx.moveTo(-24, 0);
    ctx.quadraticCurveTo(-42, -13 + tail, -46, -16 + tail);
    ctx.quadraticCurveTo(-38, 0, -46, 16 + tail);
    ctx.quadraticCurveTo(-42, 13 + tail, -24, 0);
    ctx.fill();
    ctx.beginPath();                                   // body
    ctx.moveTo(-28, 0);
    ctx.quadraticCurveTo(-6, -15, 20, -8);
    ctx.quadraticCurveTo(36, -2, 36, 0);
    ctx.quadraticCurveTo(36, 3, 20, 9);
    ctx.quadraticCurveTo(-6, 15, -28, 0);
    ctx.fill();
    // pale belly + scale arcs so the fish reads as a fish, not a
    // flat silhouette, even at cover-frame size
    ctx.globalAlpha = alpha * 0.35;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(-22, 4);
    ctx.quadraticCurveTo(2, 14, 26, 5);
    ctx.quadraticCurveTo(2, 8, -22, 4);
    ctx.fill();
    ctx.globalAlpha = alpha * 0.4;
    ctx.strokeStyle = 'rgba(20,30,50,0.55)'; ctx.lineWidth = 1.3;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.arc(-14 + i * 9, 0, 7.5, -1.15, 1.15);
      ctx.stroke();
    }
    if (glowFish) {                                    // lantern patches
      ctx.globalAlpha = alpha * 0.55;
      ctx.fillStyle = '#fff3d6';
      for (const [px, py, pr] of [[-10, -5, 5], [6, 3, 6], [18, -4, 4]]) {
        ctx.beginPath(); ctx.ellipse(px, py, pr, pr * 0.62, 0.4, 0, 6.29); ctx.fill();
      }
    }
    ctx.globalAlpha = alpha;
    ctx.fillStyle = colour;
    ctx.globalAlpha = alpha * 0.75;                    // dorsal fin
    ctx.beginPath();
    ctx.moveTo(-8, -11); ctx.quadraticCurveTo(4, -22, 14, -10);
    ctx.quadraticCurveTo(2, -8, -8, -11); ctx.fill();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = 'rgba(10,16,30,0.9)';              // eye
    ctx.beginPath(); ctx.arc(26, -3, 2.6, 0, 6.29); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(19, 0, 8, -1.1, 1.1); ctx.stroke();   // gill
  }
  ctx.restore();
}

function dockAndAngler(ctx, g) {
  // dock planks
  ctx.fillStyle = '#4a3220';
  ctx.fillRect(0, WATER_Y + 26, 300, 15);
  ctx.fillStyle = '#5d4028';
  for (let x = 6; x < 300; x += 42) ctx.fillRect(x, WATER_Y + 26, 36, 15);
  ctx.fillStyle = '#3a2716';
  ctx.fillRect(38, WATER_Y + 41, 14, 90); ctx.fillRect(238, WATER_Y + 41, 14, 90);
  // lantern posts
  for (const lx of [52, 282]) {
    ctx.strokeStyle = '#2c1c0e'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(lx, WATER_Y + 28); ctx.lineTo(lx, WATER_Y - 128); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(lx, WATER_Y - 128); ctx.lineTo(lx + (lx < 150 ? 30 : -30), WATER_Y - 128); ctx.stroke();
    lantern(ctx, lx + (lx < 150 ? 30 : -30), WATER_Y - 104, 1.05, g.time + lx);
  }
  // creel basket on the dock, fills with catch
  const fill = g.creel.length / Math.max(1, creelCap(g));
  ctx.fillStyle = '#7a5a34';
  ctx.beginPath();
  ctx.moveTo(96, WATER_Y + 26); ctx.lineTo(104, WATER_Y - 8);
  ctx.lineTo(146, WATER_Y - 8); ctx.lineTo(154, WATER_Y + 26);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(40,24,10,0.6)'; ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(100 + i * 2, WATER_Y + 14 - i * 9);
    ctx.lineTo(150 - i * 2, WATER_Y + 14 - i * 9); ctx.stroke();
  }
  if (fill > 0) {
    ctx.fillStyle = '#cfd8dc';
    const n = Math.min(5, Math.ceil(fill * 5));
    for (let i = 0; i < n; i++) {
      ctx.save(); ctx.translate(112 + i * 8, WATER_Y - 12 - (i % 2) * 5); ctx.rotate(-0.5 + i * 0.24);
      ctx.beginPath(); ctx.ellipse(0, 0, 13, 5, 0, 0, 6.29); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-12, 0); ctx.lineTo(-19, -6); ctx.lineTo(-19, 6); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
  }
  // angler silhouette
  const ax = DOCK_X, ay = WATER_Y + 26;
  const lean = g.mode === 'fighting' ? -7 : g.mode === 'charging' ? -4 : 0;
  ctx.strokeStyle = '#141c33'; ctx.fillStyle = '#141c33'; ctx.lineCap = 'round';
  ctx.lineWidth = 13;
  ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(ax - 4, ay - 52); ctx.stroke();      // legs
  ctx.beginPath(); ctx.moveTo(ax - 4, ay - 52); ctx.lineTo(ax + lean, ay - 104); ctx.stroke(); // torso
  ctx.lineWidth = 9;
  ctx.beginPath(); ctx.moveTo(ax + lean, ay - 96); ctx.lineTo(ax + 34, ay - 78); ctx.stroke(); // arm
  ctx.beginPath(); ctx.arc(ax + lean + 3, ay - 118, 14, 0, 6.29); ctx.fill();          // head
  ctx.beginPath();                                                                     // straw hat
  ctx.ellipse(ax + lean + 3, ay - 128, 30, 7, -0.06, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.ellipse(ax + lean + 3, ay - 134, 15, 8, 0, Math.PI, 6.29); ctx.fill();
  // rod, bending with tension
  const handX = ax + 34, handY = ay - 78;
  const bend = g.mode === 'fighting' ? Math.min(46, g.fight.tension * 0.42)
             : g.mode === 'charging' ? g.power * 0.3 : 6;
  const tipX = handX + 118, tipY = handY - 96 + bend * 0.55;
  ctx.strokeStyle = '#6d4c2f'; ctx.lineWidth = 4.5;
  ctx.beginPath(); ctx.moveTo(handX - 16, handY + 12);
  ctx.quadraticCurveTo(handX + 62, handY - 74 + bend * 0.2, tipX, tipY); ctx.stroke();
  return { tipX, tipY };
}

function lineAndBobber(ctx, g, tip) {
  let end = null;
  if (g.mode === 'fighting' && g.fight) end = { x: g.fight.fishX, y: g.fight.fishY };
  else if (g.bobber) end = { x: g.bobber.x, y: g.bobber.y + (g.bobber.dip || 0) };
  if (!end) return;
  const sag = g.mode === 'fighting' ? Math.max(2, 42 - g.fight.tension * 0.4) : 30;
  ctx.strokeStyle = 'rgba(240,246,255,0.85)'; ctx.lineWidth = 1.7;
  ctx.beginPath(); ctx.moveTo(tip.tipX, tip.tipY);
  ctx.quadraticCurveTo((tip.tipX + end.x) / 2, Math.max(tip.tipY, end.y) + sag, end.x, end.y);
  ctx.stroke();
  if (g.bobber && g.mode !== 'fighting') {
    const b = g.bobber, bob = Math.sin(g.time * 2.6) * 2.4 + (b.dip || 0);
    ctx.fillStyle = '#e53935';
    ctx.beginPath(); ctx.arc(b.x, b.y + bob - 4, 7, Math.PI, 6.29); ctx.fill();
    ctx.fillStyle = '#fafafa';
    ctx.beginPath(); ctx.arc(b.x, b.y + bob - 4, 7, 0, Math.PI); ctx.fill();
    ctx.strokeStyle = '#37474f'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(b.x, b.y + bob - 11); ctx.lineTo(b.x, b.y + bob - 21); ctx.stroke();
    ctx.fillStyle = '#ffd54f';
    ctx.beginPath(); ctx.arc(b.x, b.y + bob - 23, 3.4, 0, 6.29); ctx.fill();
  }
  if (g.mode === 'bite') {
    const pulse = 1 + Math.sin(g.time * 16) * 0.16;
    ctx.save(); ctx.translate(g.bobber.x, WATER_Y - 74); ctx.scale(pulse, pulse);
    ctx.fillStyle = '#ff5252';
    ctx.beginPath(); ctx.arc(0, 0, 24, 0, 6.29); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.stroke();
    text(ctx, '!', 0, 2, 34, '#fff', 'center', true);
    ctx.restore();
    // shrinking bite window ring
    ctx.strokeStyle = '#ffd54f'; ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(g.bobber.x, WATER_Y - 74, 31, -Math.PI / 2,
      -Math.PI / 2 + 6.283 * Math.max(0, g.biteTimer / g.biteWindow));
    ctx.stroke();
  }
}

function fightHud(ctx, g) {
  const f = g.fight, cap = tensionCap(g);
  const x = 330, y = 44, w = 560;
  ctx.fillStyle = 'rgba(8,14,32,0.78)';
  rr(ctx, x - 16, y - 30, w + 32, 118, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(255,213,79,0.5)'; ctx.lineWidth = 1.5; ctx.stroke();
  text(ctx, `${f.sp.name} ${f.sp.cn} · ${f.weight} kg`, x, y - 8, 21, RARITY_COLOURS[f.sp.rarity], 'left', true);
  text(ctx, f.state === 'run' ? 'RUN! Ease off! 冲刺！松线！'
        : f.state === 'shake' ? 'Shaking… 甩头中…' : 'Resting — reel now! 休息中，收线！',
    x + w, y - 8, 18, f.state === 'run' ? '#ff8a80' : '#a5d6a7', 'right', true);
  // tension bar with green zone
  const ty = y + 22;
  ctx.fillStyle = '#263238'; rr(ctx, x, ty, w, 22, 6); ctx.fill();
  ctx.fillStyle = 'rgba(105,240,174,0.5)';
  ctx.fillRect(x + w * 0.35, ty, w * (0.78 - 0.35), 22);
  ctx.fillStyle = 'rgba(255,82,82,0.55)';
  ctx.fillRect(x + w * 0.86, ty, w * 0.14, 22);
  const frac = Math.min(1, f.tension / cap);
  ctx.fillStyle = frac > 0.86 ? '#ff5252' : frac > 0.35 ? '#69f0ae' : '#90caf9';
  rr(ctx, x, ty, Math.max(10, w * frac), 22, 6); ctx.fill();
  barLabel(ctx, `TENSION 张力 ${Math.round(f.tension)}/${cap}`, x + 8, ty + 12);
  // distance + stamina
  const dy = ty + 34;
  ctx.fillStyle = '#263238'; rr(ctx, x, dy, w * 0.62, 15, 5); ctx.fill();
  ctx.fillStyle = '#4fc3f7';
  rr(ctx, x, dy, Math.max(8, w * 0.62 * (1 - f.dist / 105)), 15, 5); ctx.fill();
  barLabel(ctx, `DISTANCE 距离 ${f.dist.toFixed(0)}m`, x + 8, dy + 8);
  const sx = x + w * 0.66;
  ctx.fillStyle = '#263238'; rr(ctx, sx, dy, w * 0.34, 15, 5); ctx.fill();
  ctx.fillStyle = '#ffb74d';
  const stamMax = 55 + f.sp.fight * 42 + f.weight * 6;
  rr(ctx, sx, dy, Math.max(8, w * 0.34 * Math.max(0, f.stamina / stamMax)), 15, 5); ctx.fill();
  barLabel(ctx, 'FISH STAMINA 体力', sx + 8, dy + 8);
}

function chargeHud(ctx, g) {
  const x = 400, y = 66, w = 420;
  ctx.fillStyle = 'rgba(8,14,32,0.78)';
  rr(ctx, x - 14, y - 34, w + 28, 76, 12); ctx.fill();
  text(ctx, 'CAST POWER 抛竿力度 — release in the gold! 金区松手', x + w / 2, y - 14, 16, '#ffe9c4', 'center', true);
  ctx.fillStyle = '#263238'; rr(ctx, x, y, w, 24, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,213,79,0.55)';
  ctx.fillRect(x + w * 0.62, y, w * 0.24, 24);
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#4fc3f7'); grad.addColorStop(0.65, '#69f0ae'); grad.addColorStop(1, '#ff8a65');
  ctx.fillStyle = grad;
  rr(ctx, x, y, Math.max(12, w * g.power / 100), 24, 7); ctx.fill();
}

function ledgerPanel(ctx, g) {
  ctx.fillStyle = '#0d1730';
  ctx.fillRect(PANEL_X, 0, W - PANEL_X, H);
  ctx.strokeStyle = 'rgba(255,190,90,0.55)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(PANEL_X, 0); ctx.lineTo(PANEL_X, H); ctx.stroke();
  const x = PANEL_X + 20, w = W - PANEL_X - 40;
  text(ctx, '纸灯笼·夜钓', x, 34, 25, '#ffd54f', 'left', true);
  text(ctx, 'PAPER LANTERN NIGHT FISHING', x, 60, 11.5, '#90a4c8', 'left', true);
  const camp = CAMPAIGN[g.day - 1];
  text(ctx, `Day ${g.day}/3 · ${phase(g).name}`, x, 92, 17, '#fff', 'left', true);
  // today's weather and tomorrow's forecast, so bait/spot plans can
  // be made a day ahead (rain bites fast, fog hides rarities)
  text(ctx, `${g.weather.name} → ${g.weatherNext.name}`, x + w, 92, 12.5, '#b3c6e8', 'right');
  // goal progress
  const earned = g.earnedTotal + creelValue(g);
  ctx.fillStyle = '#1c2b4d'; rr(ctx, x, 108, w, 20, 6); ctx.fill();
  ctx.fillStyle = earned >= goal(g) ? '#69f0ae' : '#ffb74d';
  rr(ctx, x, 108, Math.max(10, w * Math.min(1, earned / goal(g))), 20, 6); ctx.fill();
  text(ctx, `Goal 目标 ${earned}/${goal(g)} coins`, x + 9, 119, 13.5, '#fff3d6', 'left', true);
  // key numbers — the counted catch and the day's worth
  const stats = [
    ['Coins 金币', `${g.coins}`],
    ['Casts left 剩余竿数', `${g.castsLeft}`],
    ['Creel 鱼篓', `${g.creel.length}/${creelCap(g)} fish`],
    ['Creel value 篓中价值', `${creelValue(g)} coins`],
    ['Streak 连钓', `${g.streak}${g.streak >= 3 ? '  (+' + Math.min(30, (g.streak - 1) * 3) + '% value)' : ''}`],
  ];
  if (g.bounty) {
    const bsp = speciesById(g.bounty.species);
    stats.push(['Bounty 悬赏', g.bounty.done ? `${bsp.cn} ✓ claimed`
      : `${bsp.cn} +${g.bounty.bonus}c`]);
  }
  let y = 150;
  for (const [label, val] of stats) {
    text(ctx, label, x, y, 15, '#b3c6e8');
    text(ctx, val, x + w, y, 16, '#fff', 'right', true);
    y += 24.5;
  }
  // spot + bait selectors
  y += 4;
  text(ctx, 'SPOT 钓点 (1/2/3)', x, y, 12.5, '#90a4c8', 'left', true); y += 20;
  SPOTS.forEach((s, i) => {
    button(ctx, x + i * ((w - 12) / 3 + 6), y, (w - 12) / 3, 34, 'spot:' + s.id,
      s.name.split(' ')[0] + ' ' + s.name.split(' ')[1], g.spot === s.id);
  });
  y += 44;
  text(ctx, 'BAIT 鱼饵 (Q cycles)', x, y, 12.5, '#90a4c8', 'left', true); y += 20;
  BAITS.forEach((b, i) => {
    const stock = b.id === 'worm' ? '∞' : g.baitStock[b.id];
    button(ctx, x + i * ((w - 12) / 3 + 6), y, (w - 12) / 3, 34, 'bait:' + b.id,
      `${b.name.split(' ')[1]} ×${stock}`, g.bait === b.id, '#81c784');
  });
  y += 50;
  // day log
  text(ctx, "TODAY'S LOG 今日渔获", x, y, 12.5, '#90a4c8', 'left', true); y += 20;
  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  rr(ctx, x - 6, y - 13, w + 12, 196, 10); ctx.fill();
  if (g.log.length === 0) text(ctx, 'No catch yet — the pond is waiting.', x, y + 8, 14, '#7d90b8');
  g.log.slice(0, 8).forEach((line, i) => {
    text(ctx, line.text, x, y + 8 + i * 23, 14.5, line.colour);
  });
  y += 208;
  button(ctx, x, y, (w - 12) / 3, 40, 'shop', 'Shop 商店', false);
  button(ctx, x + (w - 12) / 3 + 6, y, (w - 12) / 3, 40, 'journal', 'Journal 图鉴', false);
  button(ctx, x + 2 * ((w - 12) / 3 + 6), y, (w - 12) / 3, 40, 'help', 'Help 帮助', false);
}

function messageBar(ctx, g) {
  ctx.fillStyle = 'rgba(8,14,32,0.82)';
  rr(ctx, 190, H - 52, 570, 38, 10); ctx.fill();
  ctx.strokeStyle = 'rgba(255,213,79,0.4)'; ctx.lineWidth = 1.2; ctx.stroke();
  text(ctx, g.message, 475, H - 32, 16.5, '#ffe9c4', 'center', true);
}

function catchCard(ctx, g) {
  const c = g.lastCatch;
  if (!c) return;
  const x = 300, y = 150, w = 380, h = 210;
  const pop = Math.min(1, (2.8 - g.catchTimer) * 4);
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2);
  ctx.scale(0.85 + pop * 0.15, 0.85 + pop * 0.15);
  ctx.translate(-w / 2, -h / 2);
  ctx.fillStyle = 'rgba(10,18,40,0.94)';
  rr(ctx, 0, 0, w, h, 16); ctx.fill();
  ctx.strokeStyle = RARITY_COLOURS[c.sp.rarity]; ctx.lineWidth = 3; ctx.stroke();
  text(ctx, c.sp.turtle ? 'RELEASED 放生' : 'CAUGHT! 钓到了！', w / 2, 30, 17, '#ffd54f', 'center', true);
  fishShape(ctx, w / 2, 92, 1.9, 1, g.time * 8, c.sp.hue, 1, c.sp.glow, c.sp.turtle);
  text(ctx, `${c.sp.name} ${c.sp.cn}`, w / 2, 140, 23, '#fff', 'center', true);
  text(ctx, `${'★'.repeat(c.sp.rarity)} ${RARITY_NAMES[c.sp.rarity]} · ${c.weight} kg` +
    (c.sp.turtle ? ' · luck +1' : ` · ${c.value} coins`) +
    (c.perfect ? ' · PERFECT +10%' : '') + (c.streak >= 2 ? ` · streak ×${c.streak}` : ''),
    w / 2, 168, 15.5, RARITY_COLOURS[c.sp.rarity], 'center', true);
  text(ctx, c.sp.note, w / 2, 192, 13, '#b3c6e8', 'center');
  ctx.restore();
}

function bannerDraw(ctx, g) {
  if (!g.banner || g.bannerTimer <= 0) return;
  const a = Math.min(1, g.bannerTimer / 0.5, (2.6 - g.bannerTimer) / 0.25 + 0.2);
  ctx.save(); ctx.globalAlpha = Math.max(0, Math.min(1, a));
  ctx.fillStyle = 'rgba(8,14,32,0.85)';
  rr(ctx, 215, 168, 520, g.banner.sub ? 92 : 64, 14); ctx.fill();
  ctx.strokeStyle = g.banner.colour; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, g.banner.text, 475, 196, 26, g.banner.colour, 'center', true);
  if (g.banner.sub) text(ctx, g.banner.sub, 475, 230, 15.5, '#dbe7ff', 'center');
  ctx.restore();
}

function titleScreen(ctx, g) {
  ctx.fillStyle = 'rgba(5,9,24,0.45)';
  ctx.fillRect(0, 0, PANEL_X, H);
  lantern(ctx, 180, 150, 1.7, g.time);
  lantern(ctx, 770, 130, 1.4, g.time + 2);
  lantern(ctx, 480, 96, 1.1, g.time + 4);
  text(ctx, '纸灯笼 · 夜钓', 475, 218, 64, '#ffd54f', 'center', true);
  text(ctx, 'PAPER LANTERN NIGHT FISHING', 475, 272, 25, '#ffe9c4', 'center', true);
  text(ctx, 'Three days to earn the tower festival fee. Cast, read the bobber,', 475, 318, 17.5, '#dbe7ff', 'center');
  text(ctx, 'fight the run-and-rest rhythm, sell the creel, upgrade your gear.', 475, 344, 17.5, '#dbe7ff', 'center');
  text(ctx, '三天赚够塔会会费：抛竿、读漂、拉锯、卖鱼、升级装备。', 475, 372, 16.5, '#b3c6e8', 'center');
  button(ctx, 365, 408, 220, 56, 'start', '▶  Start Fishing 开始', true);
  button(ctx, 365, 478, 220, 44, 'help', 'How to play 玩法', false);
  text(ctx, 'SPACE / mouse: charge · release · hook · reel    1/2/3 spots · Q bait · B shop · J journal',
    475, 556, 14.5, '#90a4c8', 'center');
}

function helpScreen(ctx, g) {
  ctx.fillStyle = 'rgba(6,10,26,0.93)';
  ctx.fillRect(0, 0, PANEL_X, H);
  text(ctx, 'How to fish 玩法', 475, 56, 34, '#ffd54f', 'center', true);
  const lines = [
    ['1. CAST 抛竿', 'Hold SPACE / mouse to charge, release to cast. Gold zone = the rare lane; short = shallows.'],
    ['2. WAIT 等漂', 'Fish shadows circle the bobber. Small dips are nibbles — do not strike yet.'],
    ['3. HOOK 刺鱼', 'On the red ! and the big dip, press SPACE / click at once. Early = perfect +10%.'],
    ['4. FIGHT 拉锯', 'Hold to reel. When the fish RUNS, release or tension snaps the line.'],
    ['', 'Keep tension in the green to tire it fast. Slack line too long = it shakes free.'],
    ['5. SELL & UPGRADE 卖鱼升级', 'The ledger on the right always shows your catch and its worth.'],
    ['', 'Shop (B): sell the creel, buy rod / line / creel / lantern and better bait.'],
    ['SPOTS & TIME 钓点与时段', 'Reed Bay bites fast, Deep Pool hides rarities, Bridge Arch ambushes.'],
    ['', 'Dawn→Noon→Dusk→Night changes what swims. Epic fish after dark need lantern light.'],
    ['', 'The ledger forecasts tomorrow\u2019s weather: rain bites fast, fog hides rarities.'],
    ['GOAL 目标', '14 casts a day, 3 days. Earn 140 → 380 → 760 coins in total to win.'],
    ['', 'Streaks +3% each. Daily bounty fish pays a bonus. M mutes. Click skips the catch card.'],
  ];
  let y = 112;
  for (const [head, body] of lines) {
    if (head) { text(ctx, head, 110, y, 17, '#ffb74d', 'left', true); y += 25; }
    text(ctx, body, 132, y, 15.5, '#dbe7ff');
    y += 27;
  }
  button(ctx, 375, y + 12, 200, 46, 'back', '← Back 返回', true);
}

function shopScreen(ctx, g) {
  ctx.fillStyle = 'rgba(6,10,26,0.93)';
  ctx.fillRect(0, 0, PANEL_X, H);
  text(ctx, 'Lantern Shop 灯笼商店', 475, 52, 32, '#ffd54f', 'center', true);
  text(ctx, `Coins 金币: ${g.coins}    Creel 鱼篓: ${g.creel.length}/${creelCap(g)} fish · ${creelValue(g)} coins`,
    475, 90, 17, '#dbe7ff', 'center', true);
  button(ctx, 315, 112, 320, 48, 'sell', `Sell all fish 卖掉全部 (+${creelValue(g)})`, g.creel.length > 0);
  let y = 188;
  for (const up of UPGRADES) {
    const lvl = g.upgrades[up.id], price = upgradePrice(g, up.id);
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    rr(ctx, 90, y - 24, 770, 62, 10); ctx.fill();
    text(ctx, `${up.name} — ${up.tiers[lvl]}`, 112, y - 6, 17.5, '#fff', 'left', true);
    text(ctx, up.blurb + (lvl < up.max ? `  Next: ${up.tiers[lvl + 1]}` : '  MAX'), 112, y + 18, 13.5, '#90a4c8');
    for (let i = 0; i < up.max; i++) {
      ctx.fillStyle = i < lvl ? '#ffd54f' : '#33415e';
      ctx.beginPath(); ctx.arc(560 + i * 24, y + 2, 7, 0, 6.29); ctx.fill();
    }
    if (price !== null) button(ctx, 712, y - 17, 128, 40, 'up:' + up.id, `${price} coins`, g.coins >= price);
    else text(ctx, 'MAX 满级', 776, y + 3, 15, '#69f0ae', 'center', true);
    y += 74;
  }
  y += 6;
  text(ctx, 'BAIT 鱼饵 (pack of 5)', 90, y, 14, '#90a4c8', 'left', true); y += 30;
  BAITS.slice(1).forEach((b, i) => {
    const x = 90 + i * 395;
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    rr(ctx, x, y - 22, 375, 58, 10); ctx.fill();
    text(ctx, `${b.name}  ×${g.baitStock[b.id]}`, x + 18, y - 4, 16.5, '#fff', 'left', true);
    text(ctx, b.blurb, x + 18, y + 18, 12, '#90a4c8');
    button(ctx, x + 252, y - 14, 106, 38, 'baitbuy:' + b.id, `${b.price} coins`, g.coins >= b.price);
  });
  button(ctx, 375, y + 66, 200, 46, 'back', '← Back to pond 返回', true);
}

function journalScreen(ctx, g) {
  ctx.fillStyle = 'rgba(6,10,26,0.93)';
  ctx.fillRect(0, 0, PANEL_X, H);
  const found = Object.keys(g.journal).length;
  text(ctx, `Fish Journal 鱼类图鉴  ${found}/${SPECIES.length}`, 475, 48, 30, '#ffd54f', 'center', true);
  SPECIES.forEach((sp, i) => {
    const col = i % 4, row = Math.floor(i / 4);
    const x = 62 + col * 222, y = 92 + row * 128, w = 206, h = 116;
    const j = g.journal[sp.id];
    ctx.fillStyle = j ? 'rgba(255,255,255,0.07)' : 'rgba(255,255,255,0.03)';
    rr(ctx, x, y, w, h, 12); ctx.fill();
    ctx.strokeStyle = j ? RARITY_COLOURS[sp.rarity] : 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 1.6; ctx.stroke();
    fishShape(ctx, x + w / 2, y + 40, 1.05, 1, g.time * 5 + i,
      j ? sp.hue : '#26324e', j ? 1 : 0.85, j && sp.glow, sp.turtle);
    text(ctx, j ? `${sp.name}` : '???', x + w / 2, y + 78, 14.5, j ? '#fff' : '#5c6f96', 'center', true);
    // undiscovered fish still hint where and when they swim, so the
    // journal is a plan, not just a trophy shelf
    const hintSpot = SPOTS.reduce((a, s) => (sp.spots[s.id] ?? 0) > (sp.spots[a.id] ?? 0) ? s : a, SPOTS[0]);
    const hintPhase = Object.entries(sp.phases).sort((a, b) => b[1] - a[1])[0][0];
    text(ctx, j ? `${sp.cn} · ${'★'.repeat(sp.rarity)} · ×${j.count} · best ${j.best}kg`
               : `${'★'.repeat(sp.rarity)} ${hintSpot.name.split(' ')[0]} · ${hintPhase}`,
      x + w / 2, y + 99, 12, j ? RARITY_COLOURS[sp.rarity] : '#7d90b8', 'center');
  });
  button(ctx, 375, H - 66, 200, 46, 'back', '← Back 返回', true);
}

function dayEndScreen(ctx, g) {
  ctx.fillStyle = 'rgba(6,10,26,0.9)';
  ctx.fillRect(0, 0, PANEL_X, H);
  lantern(ctx, 475, 120, 1.5, g.time);
  text(ctx, `Day ${g.day} done 第${g.day}天结束`, 475, 196, 36, '#ffd54f', 'center', true);
  const total = g.earnedTotal + creelValue(g);
  const lines = [
    `Creel to sell 篓中渔获: ${g.creel.length} fish · ${creelValue(g)} coins`,
    `Earned so far 累计收入: ${total} / ${goal(g)} coins (today's goal)`,
    `Total caught 总渔获: ${g.totalCaught} · Best streak 最佳连钓: ${g.bestStreak}`,
    `Snapped 断线: ${g.snapped} · Escaped 跑鱼: ${g.escaped}`,
    total >= goal(g) ? 'Goal met! The lanterns burn brighter. 目标达成！'
                      : 'Short of the goal — tomorrow, fish smarter. 还差一点，明天再战。',
    g.day < 3 ? `Tomorrow 明日天气: ${g.weatherNext.name}` : '',
  ];
  lines.forEach((s, i) => text(ctx, s, 475, 252 + i * 38, 18, '#dbe7ff', 'center', i === 4));
  button(ctx, 340, 478, 270, 54, 'nextday',
    g.day >= 3 ? 'See the result 查看结果' : `▶ Day ${g.day + 1} 第${g.day + 1}天`, true);
}

function endScreen(ctx, g, won) {
  ctx.fillStyle = 'rgba(6,10,26,0.9)';
  ctx.fillRect(0, 0, PANEL_X, H);
  for (let i = 0; i < 5; i++) lantern(ctx, 150 + i * 165, 110 + (i % 2) * 34, 1.25, g.time + i * 1.7);
  text(ctx, won ? 'The tower festival is funded! 塔会办成了！' : 'The lanterns dim… 灯火暗了…',
    475, 238, 34, won ? '#ffd54f' : '#90a4c8', 'center', true);
  text(ctx, won ? 'Three days of night fishing paid the fee. The whole pond glows.'
                : `You earned ${g.earnedTotal} of ${CAMPAIGN[2].goal} coins. The fish will wait for you.`,
    475, 288, 17.5, '#dbe7ff', 'center');
  const found = Object.keys(g.journal).length;
  text(ctx, `Earned 累计: ${g.earnedTotal} coins · Caught 渔获: ${g.totalCaught} · Journal 图鉴: ${found}/${SPECIES.length} · Best streak: ${g.bestStreak}`,
    475, 336, 16.5, '#b3c6e8', 'center');
  button(ctx, 365, 396, 220, 54, 'restart', '↻ Fish again 再来一局', true);
}

export function draw(ctx, g) {
  buttons.length = 0;
  ctx.save();
  if (g.shake > 0) ctx.translate((Math.random() - 0.5) * g.shake, (Math.random() - 0.5) * g.shake);
  sky(ctx, g);
  water(ctx, g);
  // ambient shadows + suitor under the surface
  for (const s of g.shadows) {
    fishShape(ctx, s.x, s.y, s.size, s.dir, s.wiggle, s.sp.hue, 0.34, s.sp.glow, s.sp.turtle);
  }
  if (g.suitor && (g.mode === 'waiting' || g.mode === 'bite')) {
    const s = g.suitor;
    fishShape(ctx, s.x, s.y, s.size, g.bobber.x >= s.x ? 1 : -1, s.wiggle, s.sp.hue, 0.62, s.sp.glow, s.sp.turtle);
  }
  const tip = dockAndAngler(ctx, g);
  lineAndBobber(ctx, g, tip);
  if (g.mode === 'fighting' && g.fight) {
    const f = g.fight;
    fishShape(ctx, f.fishX, f.fishY, 0.75 + Math.min(1.5, f.weight / 3.4),
      -1, g.time * 11, f.sp.hue, f.leap > 0.15 ? 0.98 : 0.72, f.sp.glow, f.sp.turtle);
    fightHud(ctx, g);
  }
  if (g.mode === 'charging') chargeHud(ctx, g);
  // particles + floaters
  for (const p of g.particles) {
    ctx.fillStyle = `rgba(220,240,255,${Math.max(0, p.life)})`;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.29); ctx.fill();
  }
  for (const f of g.floaters) {
    text(ctx, f.text, f.x, f.y, 20, f.colour, 'center', true);
  }
  if (g.mode === 'caught') catchCard(ctx, g);
  bannerDraw(ctx, g);
  if (g.screen === 'play') messageBar(ctx, g);
  ctx.restore();

  ledgerPanel(ctx, g);
  if (g.screen === 'title') titleScreen(ctx, g);
  else if (g.screen === 'help') helpScreen(ctx, g);
  else if (g.screen === 'shop') shopScreen(ctx, g);
  else if (g.screen === 'journal') journalScreen(ctx, g);
  else if (g.screen === 'dayend') dayEndScreen(ctx, g);
  else if (g.screen === 'win') endScreen(ctx, g, true);
  else if (g.screen === 'lose') endScreen(ctx, g, false);
}
