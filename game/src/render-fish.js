// Procedural fish portraits: every species drawn from its silhouette kind
// + pattern, so a perch reads as a perch and the golden koi glows.
import { TAU, clamp } from './config.js';

// Body outline for a kind, in unit space: x -0.5 (tail) .. 0.5 (nose),
// y -0.5..0.5 scaled by body depth. Returns height factor.
function bodyPath(ctx, kind, L) {
  const depth = { small: 0.30, perch: 0.44, round: 0.62, trout: 0.34, bass: 0.42,
    pike: 0.26, catfish: 0.36, eel: 0.17, koi: 0.38, sturgeon: 0.34, carp: 0.44 }[kind] || 0.36;
  const h = L * depth;
  ctx.beginPath();
  if (kind === 'eel') {
    ctx.moveTo(-L * 0.5, 0);
    ctx.bezierCurveTo(-L * 0.28, -h * 0.9, L * 0.05, -h * 0.75, L * 0.38, -h * 0.34);
    ctx.quadraticCurveTo(L * 0.52, 0, L * 0.38, h * 0.34);
    ctx.bezierCurveTo(L * 0.05, h * 0.75, -L * 0.28, h * 0.9, -L * 0.5, 0);
  } else if (kind === 'pike' || kind === 'sturgeon') {
    ctx.moveTo(-L * 0.46, 0);
    ctx.bezierCurveTo(-L * 0.2, -h * 0.62, L * 0.18, -h * 0.55, L * 0.34, -h * 0.30);
    ctx.lineTo(L * 0.54, -h * 0.06);           // long jaw / snout
    ctx.lineTo(L * 0.54, h * 0.10);
    ctx.lineTo(L * 0.32, h * 0.34);
    ctx.bezierCurveTo(L * 0.05, h * 0.6, -L * 0.25, h * 0.55, -L * 0.46, 0);
  } else if (kind === 'round') {
    ctx.ellipse(0, 0, L * 0.46, h * 0.52, 0, 0, TAU);
  } else if (kind === 'catfish') {
    ctx.moveTo(-L * 0.48, 0);
    ctx.bezierCurveTo(-L * 0.2, -h * 0.55, L * 0.16, -h * 0.6, L * 0.4, -h * 0.42);
    ctx.quadraticCurveTo(L * 0.56, 0, L * 0.4, h * 0.42);
    ctx.bezierCurveTo(L * 0.1, h * 0.62, -L * 0.25, h * 0.5, -L * 0.48, 0);
  } else {
    ctx.moveTo(-L * 0.48, 0);
    ctx.bezierCurveTo(-L * 0.22, -h * 0.72, L * 0.2, -h * 0.66, L * 0.42, -h * 0.3);
    ctx.quadraticCurveTo(L * 0.55, 0, L * 0.42, h * 0.3);
    ctx.bezierCurveTo(L * 0.18, h * 0.68, -L * 0.25, h * 0.66, -L * 0.48, 0);
  }
  ctx.closePath();
  return h;
}

function drawPattern(ctx, sp, L, h, t) {
  ctx.save();
  bodyPath(ctx, sp.kind, L);
  ctx.clip();
  // Belly shading for every fish.
  const grad = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  grad.addColorStop(0, 'rgba(255,255,255,0.20)');
  grad.addColorStop(0.55, 'rgba(255,255,255,0)');
  grad.addColorStop(1, sp.belly);
  ctx.fillStyle = grad;
  ctx.fillRect(-L * 0.6, -h * 0.6, L * 1.2, h * 1.2);
  ctx.fillStyle = sp.accent;
  if (sp.pattern === 'stripes') {           // perch: bold vertical bars
    for (let i = 0; i < 5; i++) {
      const x = -L * 0.34 + i * L * 0.17;
      ctx.beginPath();
      ctx.moveTo(x, -h * 0.55); ctx.lineTo(x + L * 0.07, -h * 0.55);
      ctx.lineTo(x + L * 0.03, h * 0.4); ctx.lineTo(x - L * 0.04, h * 0.4);
      ctx.closePath(); ctx.globalAlpha = 0.75; ctx.fill(); ctx.globalAlpha = 1;
    }
  } else if (sp.pattern === 'stripe-side') { // bass: dark lateral stripe
    ctx.globalAlpha = 0.8;
    ctx.beginPath();
    ctx.ellipse(0, 0, L * 0.48, h * 0.13, 0, 0, TAU);
    ctx.fill(); ctx.globalAlpha = 1;
  } else if (sp.pattern === 'speckle' || sp.pattern === 'dots') {
    for (let i = 0; i < 42; i++) {
      const x = -L * 0.45 + ((i * 37) % 90) / 90 * L * 0.9;
      const y = -h * 0.42 + ((i * 53) % 80) / 80 * h * 0.84;
      ctx.globalAlpha = 0.55;
      ctx.beginPath(); ctx.arc(x, y, L * 0.016 + (i % 3), 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
    if (sp.id === 'trout') { // rainbow flank band
      ctx.fillStyle = sp.accent; ctx.globalAlpha = 0.5;
      ctx.fillRect(-L * 0.5, -h * 0.1, L, h * 0.2);
      ctx.globalAlpha = 1;
    }
  } else if (sp.pattern === 'spots-light') { // pike: pale bean spots
    for (let i = 0; i < 30; i++) {
      const x = -L * 0.44 + ((i * 41) % 88) / 88 * L * 0.88;
      const y = -h * 0.4 + ((i * 29) % 76) / 76 * h * 0.8;
      ctx.globalAlpha = 0.8;
      ctx.beginPath(); ctx.ellipse(x, y, L * 0.035, h * 0.09, 0.4, 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
  } else if (sp.pattern === 'patches') {     // koi: red ink patches
    const patches = [[-0.3, -0.18, 0.16], [-0.02, 0.12, 0.2], [0.24, -0.2, 0.15], [0.38, 0.14, 0.1]];
    for (const [px, py, pr] of patches) {
      ctx.beginPath();
      ctx.ellipse(px * L, py * h * 1.6, pr * L, pr * L * 0.72, 0.5, 0, TAU);
      ctx.fill();
    }
  } else if (sp.pattern === 'gold') {        // legendary: shimmering scales
    for (let row = 0; row < 4; row++) {
      for (let i = 0; i < 9; i++) {
        const x = -L * 0.42 + i * L * 0.105 + (row % 2) * L * 0.05;
        const y = -h * 0.34 + row * h * 0.22;
        ctx.strokeStyle = 'rgba(255,243,196,0.85)';
        ctx.lineWidth = Math.max(1, L * 0.012);
        ctx.beginPath(); ctx.arc(x, y, L * 0.055, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
      }
    }
    const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, L * 0.62);
    glow.addColorStop(0, 'rgba(255,220,120,0.35)');
    glow.addColorStop(1, 'rgba(255,220,120,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(-L * 0.65, -h, L * 1.3, h * 2);
  } else if (sp.pattern === 'scales' || sp.pattern === 'scutes') {
    ctx.strokeStyle = sp.accent;
    ctx.globalAlpha = sp.pattern === 'scutes' ? 0.9 : 0.45;
    ctx.lineWidth = Math.max(1, L * 0.014);
    const rows = sp.pattern === 'scutes' ? 2 : 4;
    for (let row = 0; row < rows; row++) {
      for (let i = 0; i < 8; i++) {
        const x = -L * 0.4 + i * L * 0.11 + (row % 2) * L * 0.05;
        const y = -h * 0.3 + row * h * (0.6 / rows);
        ctx.beginPath(); ctx.arc(x, y, L * 0.06, 0.1 * Math.PI, 0.9 * Math.PI); ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

// Draw one fish centred at (x,y), facing dir (+1 right, -1 left).
// opts: {alpha, flash, angle, wag} — wag is tail-beat phase.
export function drawFish(ctx, sp, x, y, len, dir, t, opts = {}) {
  const L = len;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(opts.angle || 0);
  ctx.scale(dir, 1);
  ctx.globalAlpha = opts.alpha ?? 1;
  const wag = Math.sin(t * 7 + (opts.phase || 0)) * (opts.wagAmp ?? 1);
  const depthF = { small: 0.30, perch: 0.44, round: 0.62, trout: 0.34, bass: 0.42,
    pike: 0.26, catfish: 0.36, eel: 0.17, koi: 0.38, sturgeon: 0.34, carp: 0.44 }[sp.kind] || 0.36;
  const Hh = L * depthF;

  // Tail fin (forked, wagging).
  ctx.save();
  ctx.translate(-L * 0.46, 0);
  ctx.rotate(wag * 0.28);
  ctx.fillStyle = sp.fin;
  ctx.beginPath();
  if (sp.kind === 'eel') {
    ctx.ellipse(-L * 0.05, 0, L * 0.09, Hh * 0.42, 0, 0, TAU);
  } else if (sp.kind === 'koi' || sp.id === 'aurum') {
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(-L * 0.2, -Hh * 0.75, -L * 0.3, -Hh * 0.5, -L * 0.26, 0);
    ctx.bezierCurveTo(-L * 0.3, Hh * 0.5, -L * 0.2, Hh * 0.75, 0, 0);
  } else {
    ctx.moveTo(0, 0);
    ctx.lineTo(-L * 0.2, -Hh * 0.62);
    ctx.lineTo(-L * 0.13, 0);
    ctx.lineTo(-L * 0.2, Hh * 0.62);
    ctx.closePath();
  }
  ctx.fill();
  ctx.restore();

  // Dorsal fin (perch gets the spiky sail).
  ctx.fillStyle = sp.fin;
  ctx.beginPath();
  if (sp.kind === 'perch') {
    const spikes = 7;
    ctx.moveTo(-L * 0.3, -Hh * 0.38);
    for (let i = 0; i < spikes; i++) {
      const x0 = -L * 0.3 + (i / spikes) * L * 0.55;
      ctx.lineTo(x0 + L * 0.03, -Hh * (0.78 - i * 0.045));
      ctx.lineTo(x0 + L * 0.07, -Hh * 0.42);
    }
    ctx.closePath();
  } else if (sp.kind !== 'eel') {
    ctx.moveTo(-L * 0.28, -Hh * 0.4);
    ctx.quadraticCurveTo(-L * 0.02, -Hh * 0.85, L * 0.22, -Hh * 0.42);
    ctx.quadraticCurveTo(-L * 0.02, -Hh * 0.52, -L * 0.28, -Hh * 0.4);
  }
  ctx.fill();

  // Body + pattern.
  bodyPath(ctx, sp.kind, L);
  ctx.fillStyle = opts.flash ? '#ffffff' : sp.body;
  ctx.fill();
  if (!opts.flash) drawPattern(ctx, sp, L, Hh, t);
  bodyPath(ctx, sp.kind, L);
  ctx.strokeStyle = 'rgba(10,25,35,0.35)';
  ctx.lineWidth = Math.max(1, L * 0.012);
  ctx.stroke();

  // Pectoral fin.
  ctx.save();
  ctx.translate(L * 0.18, Hh * 0.18);
  ctx.rotate(0.7 + wag * 0.3);
  ctx.fillStyle = sp.fin;
  ctx.globalAlpha *= 0.9;
  ctx.beginPath();
  ctx.ellipse(L * 0.05, 0, L * 0.11, Hh * 0.16, 0.5, 0, TAU);
  ctx.fill();
  ctx.restore();

  // Gill curve + eye + mouth.
  ctx.strokeStyle = 'rgba(10,25,35,0.4)';
  ctx.lineWidth = Math.max(1, L * 0.014);
  ctx.beginPath();
  ctx.arc(L * 0.26, 0, Hh * 0.34, -1.1, 1.1);
  ctx.stroke();
  const eyeX = sp.kind === 'pike' || sp.kind === 'sturgeon' ? L * 0.3 : L * 0.36;
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(eyeX, -Hh * 0.14, Math.max(2.4, L * 0.045), 0, TAU); ctx.fill();
  ctx.fillStyle = '#14202a';
  ctx.beginPath(); ctx.arc(eyeX + L * 0.012, -Hh * 0.14, Math.max(1.4, L * 0.026), 0, TAU); ctx.fill();
  ctx.strokeStyle = 'rgba(10,25,35,0.55)';
  ctx.beginPath();
  const mouthX = sp.kind === 'pike' || sp.kind === 'sturgeon' ? L * 0.53 : L * 0.5;
  ctx.moveTo(mouthX, Hh * 0.06);
  ctx.quadraticCurveTo(L * 0.42, Hh * 0.14, L * 0.38, Hh * 0.08);
  ctx.stroke();

  // Catfish whiskers / koi barbels.
  if (sp.kind === 'catfish' || sp.kind === 'koi' || sp.kind === 'carp') {
    ctx.strokeStyle = sp.accent;
    ctx.lineWidth = Math.max(1.2, L * 0.016);
    const n = sp.kind === 'catfish' ? 3 : 1;
    for (let i = 0; i < n; i++) {
      const sway = Math.sin(t * 3 + i * 1.4 + (opts.phase || 0)) * L * 0.03;
      ctx.beginPath();
      ctx.moveTo(L * 0.48, Hh * (0.02 + i * 0.1));
      ctx.quadraticCurveTo(L * 0.6, Hh * (0.08 + i * 0.16) + sway, L * 0.68, Hh * (0.22 + i * 0.2) + sway);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(L * 0.48, -Hh * (0.02 + i * 0.06));
      ctx.quadraticCurveTo(L * 0.58, -Hh * (0.1 + i * 0.12) - sway, L * 0.66, -Hh * (0.04 + i * 0.14) - sway);
      ctx.stroke();
    }
  }
  ctx.restore();
  return Hh;
}
export function fishHeight(sp, len) {
  const depthF = { small: 0.30, perch: 0.44, round: 0.62, trout: 0.34, bass: 0.42,
    pike: 0.26, catfish: 0.36, eel: 0.17, koi: 0.38, sturgeon: 0.34, carp: 0.44 }[sp.kind] || 0.36;
  return len * depthF;
}
export { clamp };
