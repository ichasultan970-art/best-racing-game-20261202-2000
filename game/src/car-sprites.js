// Procedural multi-part rear-3/4 racing silhouettes for 4 distinct car classes + garage thumbnails.

function roundedRect(ctx, x, y, w, h, r) {
  const rad = Math.min(r, Math.abs(w) * 0.5, Math.abs(h) * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function drawBrakeGlow(ctx, x, y, radius, braking) {
  if (!braking) return;
  const g = ctx.createRadialGradient(x, y, 1, x, y, radius);
  g.addColorStop(0, 'rgba(255, 65, 55, 0.95)');
  g.addColorStop(0.5, 'rgba(255, 30, 20, 0.45)');
  g.addColorStop(1, 'rgba(255, 0, 0, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
}

function drawDriftFlank(ctx, yawShift, bodyW, bodyH, primary, secondary) {
  if (Math.abs(yawShift) < 0.08) return;
  // In rear-3/4 perspective, yaw shifts the nose toward yawShift so the opposite flank reveals inward,
  // tapering cleanly into the front fender & front wheel instead of jutting outward.
  const rearSide = yawShift > 0 ? -1 : 1;
  const edgeX = rearSide * bodyW * 0.44;
  const noseX = edgeX - rearSide * Math.min(0.24, Math.abs(yawShift) * 0.34) * bodyW;

  // Exposed front wheel tucked slightly inward along the drift angle
  ctx.fillStyle = '#0d1017';
  roundedRect(
    ctx,
    Math.min(edgeX, noseX) - (rearSide < 0 ? bodyW * 0.06 : 0),
    -bodyH * 0.58,
    bodyW * 0.12,
    bodyH * 0.22,
    3,
  );
  ctx.fill();

  // Sleek side door flank connecting rear fender to front fender
  ctx.fillStyle = primary;
  ctx.beginPath();
  ctx.moveTo(edgeX, -bodyH * 0.52);
  ctx.lineTo(noseX, -bodyH * 0.68);
  ctx.lineTo(noseX, -bodyH * 0.36);
  ctx.lineTo(edgeX, -bodyH * 0.22);
  ctx.closePath();
  ctx.fill();

  // Side accent stripe & window trim
  ctx.fillStyle = secondary;
  ctx.beginPath();
  ctx.moveTo(edgeX, -bodyH * 0.38);
  ctx.lineTo(noseX, -bodyH * 0.5);
  ctx.lineTo(noseX, -bodyH * 0.44);
  ctx.lineTo(edgeX, -bodyH * 0.32);
  ctx.closePath();
  ctx.fill();
}

export function drawKestrelGT(ctx, spec, state) {
  const { width: w, height: h, yawShift, braking } = state;
  const roofShift = yawShift * w * 0.16;

  drawDriftFlank(ctx, yawShift, w, h, spec.primaryColor, spec.secondaryColor);

  // Rear wide slick tires
  ctx.fillStyle = '#0e1118';
  roundedRect(ctx, -w * 0.48, -h * 0.24, w * 0.19, h * 0.25, 4);
  ctx.fill();
  roundedRect(ctx, w * 0.29, -h * 0.24, w * 0.19, h * 0.25, 4);
  ctx.fill();

  // Lower diffuser
  ctx.fillStyle = spec.trimColor;
  roundedRect(ctx, -w * 0.43, -h * 0.26, w * 0.86, h * 0.18, 5);
  ctx.fill();

  // Sculpted fastback rear body
  const bodyGrad = ctx.createLinearGradient(0, -h * 0.68, 0, -h * 0.16);
  bodyGrad.addColorStop(0, spec.primaryColor);
  bodyGrad.addColorStop(1, '#8c1514');
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(-w * 0.47, -h * 0.24);
  ctx.lineTo(-w * 0.44, -h * 0.56);
  ctx.lineTo(-w * 0.3 + roofShift, -h * 0.68);
  ctx.lineTo(w * 0.3 + roofShift, -h * 0.68);
  ctx.lineTo(w * 0.44, -h * 0.56);
  ctx.lineTo(w * 0.47, -h * 0.24);
  ctx.closePath();
  ctx.fill();

  // Ivory racing stripes
  ctx.fillStyle = spec.secondaryColor;
  ctx.fillRect(-w * 0.08 + roofShift * 0.4, -h * 0.67, w * 0.06, h * 0.42);
  ctx.fillRect(w * 0.02 + roofShift * 0.4, -h * 0.67, w * 0.06, h * 0.42);

  // Sloped fastback rear windshield & cabin
  ctx.fillStyle = '#182436';
  ctx.beginPath();
  ctx.moveTo(-w * 0.28 + roofShift, -h * 0.65);
  ctx.lineTo(-w * 0.22 + roofShift * 1.1, -h * 0.92);
  ctx.lineTo(w * 0.22 + roofShift * 1.1, -h * 0.92);
  ctx.lineTo(w * 0.28 + roofShift, -h * 0.65);
  ctx.closePath();
  ctx.fill();

  // Roof cap
  ctx.fillStyle = spec.primaryColor;
  roundedRect(ctx, -w * 0.21 + roofShift * 1.15, -h * 0.96, w * 0.42, h * 0.08, 4);
  ctx.fill();

  // Integrated ducktail spoiler
  ctx.fillStyle = spec.trimColor;
  ctx.fillRect(-w * 0.42 + roofShift * 0.2, -h * 0.63, w * 0.84, h * 0.06);

  // Quad round GT taillights + brake bloom
  const tailOffsets = [-0.36, -0.25, 0.25, 0.36];
  for (const tx of tailOffsets) {
    drawBrakeGlow(ctx, w * tx, -h * 0.44, w * 0.11, braking);
    ctx.fillStyle = braking ? '#ff4f45' : '#b81d1a';
    ctx.beginPath();
    ctx.arc(w * tx, -h * 0.44, w * 0.042, 0, Math.PI * 2);
    ctx.fill();
  }

  // Twin center exhaust tips
  ctx.fillStyle = '#9aa6ba';
  ctx.beginPath();
  ctx.arc(-w * 0.07, -h * 0.18, w * 0.032, 0, Math.PI * 2);
  ctx.arc(w * 0.07, -h * 0.18, w * 0.032, 0, Math.PI * 2);
  ctx.fill();
}

export function drawBoraRS(ctx, spec, state) {
  const { width: w, height: h, yawShift, braking } = state;
  const roofShift = yawShift * w * 0.18;

  drawDriftFlank(ctx, yawShift, w, h, spec.primaryColor, spec.secondaryColor);

  // Mudflaps & chunky rally tires
  ctx.fillStyle = spec.accentColor;
  ctx.fillRect(-w * 0.47, -h * 0.21, w * 0.14, h * 0.18);
  ctx.fillRect(w * 0.33, -h * 0.21, w * 0.14, h * 0.18);

  ctx.fillStyle = '#11151d';
  roundedRect(ctx, -w * 0.46, -h * 0.29, w * 0.19, h * 0.29, 3);
  ctx.fill();
  roundedRect(ctx, w * 0.27, -h * 0.29, w * 0.19, h * 0.29, 3);
  ctx.fill();

  // Boxy Group-B flared rear quarters
  ctx.fillStyle = spec.secondaryColor;
  roundedRect(ctx, -w * 0.43, -h * 0.28, w * 0.86, h * 0.18, 3);
  ctx.fill();

  ctx.fillStyle = spec.primaryColor;
  roundedRect(ctx, -w * 0.44, -h * 0.66, w * 0.88, h * 0.42, 5);
  ctx.fill();

  // Tall hatchback greenhouse
  ctx.fillStyle = spec.primaryColor;
  ctx.beginPath();
  ctx.moveTo(-w * 0.38 + roofShift * 0.5, -h * 0.64);
  ctx.lineTo(-w * 0.31 + roofShift * 1.2, -h * 1.08);
  ctx.lineTo(w * 0.31 + roofShift * 1.2, -h * 1.08);
  ctx.lineTo(w * 0.38 + roofShift * 0.5, -h * 0.64);
  ctx.closePath();
  ctx.fill();

  // Hatch rear glass
  ctx.fillStyle = '#1a2538';
  roundedRect(ctx, -w * 0.25 + roofShift, -h * 0.99, w * 0.5, h * 0.3, 4);
  ctx.fill();

  // Roof intake scoop
  ctx.fillStyle = spec.trimColor;
  roundedRect(ctx, -w * 0.1 + roofShift * 1.25, -h * 1.15, w * 0.2, h * 0.09, 3);
  ctx.fill();

  // High rally wing on twin struts
  ctx.fillStyle = spec.secondaryColor;
  ctx.fillRect(-w * 0.3 + roofShift * 1.1, -h * 1.16, w * 0.05, h * 0.14);
  ctx.fillRect(w * 0.25 + roofShift * 1.1, -h * 1.16, w * 0.05, h * 0.14);
  roundedRect(ctx, -w * 0.44 + roofShift * 1.1, -h * 1.24, w * 0.88, h * 0.1, 3);
  ctx.fill();

  // Rectangular rally lamps
  drawBrakeGlow(ctx, -w * 0.31, -h * 0.48, w * 0.12, braking);
  drawBrakeGlow(ctx, w * 0.31, -h * 0.48, w * 0.12, braking);
  ctx.fillStyle = braking ? '#ff4a3d' : '#cc2920';
  ctx.fillRect(-w * 0.39, -h * 0.53, w * 0.18, h * 0.1);
  ctx.fillRect(w * 0.21, -h * 0.53, w * 0.18, h * 0.1);
  ctx.fillStyle = '#ffe082';
  ctx.fillRect(-w * 0.21, -h * 0.53, w * 0.05, h * 0.1);
  ctx.fillRect(w * 0.16, -h * 0.53, w * 0.05, h * 0.1);
}

export function drawVortexF14(ctx, spec, state) {
  const { width: w, height: h, yawShift, braking } = state;
  const topShift = yawShift * w * 0.15;

  // Massive exposed open-wheel rear slicks outside fuselage
  ctx.fillStyle = '#0d1016';
  roundedRect(ctx, -w * 0.55, -h * 0.48, w * 0.23, h * 0.48, 7);
  ctx.fill();
  roundedRect(ctx, w * 0.32, -h * 0.48, w * 0.23, h * 0.48, 7);
  ctx.fill();

  // Subtle rubber shoulder highlight instead of neon outline boxes
  ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
  roundedRect(ctx, -w * 0.51, -h * 0.44, w * 0.15, h * 0.1, 3);
  ctx.fill();
  roundedRect(ctx, w * 0.36, -h * 0.44, w * 0.15, h * 0.1, 3);
  ctx.fill();

  // Suspension wishbones
  ctx.strokeStyle = '#6f7c91';
  ctx.lineWidth = Math.max(2, h * 0.04);
  ctx.beginPath();
  ctx.moveTo(-w * 0.34, -h * 0.28);
  ctx.lineTo(-w * 0.12, -h * 0.34);
  ctx.moveTo(w * 0.34, -h * 0.28);
  ctx.lineTo(w * 0.12, -h * 0.34);
  ctx.stroke();

  // Narrow tapered formula engine cover & sidepods
  ctx.fillStyle = spec.primaryColor;
  ctx.beginPath();
  ctx.moveTo(-w * 0.26, -h * 0.16);
  ctx.lineTo(-w * 0.29, -h * 0.46);
  ctx.lineTo(-w * 0.1 + topShift, -h * 0.84);
  ctx.lineTo(w * 0.1 + topShift, -h * 0.84);
  ctx.lineTo(w * 0.29, -h * 0.46);
  ctx.lineTo(w * 0.26, -h * 0.16);
  ctx.closePath();
  ctx.fill();

  // Gold aero stripes + airbox intake
  ctx.fillStyle = spec.secondaryColor;
  ctx.beginPath();
  ctx.moveTo(-w * 0.07 + topShift, -h * 0.84);
  ctx.lineTo(w * 0.07 + topShift, -h * 0.84);
  ctx.lineTo(w * 0.04, -h * 0.26);
  ctx.lineTo(-w * 0.04, -h * 0.26);
  ctx.closePath();
  ctx.fill();

  // Driver helmet & halo
  ctx.fillStyle = '#f8f9fc';
  ctx.beginPath();
  ctx.arc(topShift * 1.1, -h * 0.78, w * 0.055, 0, Math.PI * 2);
  ctx.fill();

  // Elevated twin-element formula rear wing with side endplates
  ctx.fillStyle = spec.trimColor;
  ctx.fillRect(-w * 0.42 + topShift * 0.4, -h * 1.06, w * 0.06, h * 0.64);
  ctx.fillRect(w * 0.36 + topShift * 0.4, -h * 1.06, w * 0.06, h * 0.64);
  ctx.fillStyle = spec.primaryColor;
  ctx.fillRect(-w * 0.42 + topShift * 0.4, -h * 1.05, w * 0.84, h * 0.14);
  ctx.fillStyle = spec.secondaryColor;
  ctx.fillRect(-w * 0.4 + topShift * 0.4, -h * 0.88, w * 0.8, h * 0.08);

  // Center F1 rain/brake beacon
  drawBrakeGlow(ctx, 0, -h * 0.28, w * 0.13, braking);
  ctx.fillStyle = braking ? '#ff3b30' : '#b21f18';
  ctx.fillRect(-w * 0.04, -h * 0.34, w * 0.08, h * 0.12);
}

export function drawSpectreV12(ctx, spec, state) {
  const { width: w, height: h, yawShift, braking } = state;
  const finShift = yawShift * w * 0.2;

  drawDriftFlank(ctx, yawShift, w, h, spec.primaryColor, spec.accentColor);

  // Rear prototype tires tucked inside sculpted wheel pods
  ctx.fillStyle = '#0d1018';
  roundedRect(ctx, -w * 0.51, -h * 0.23, w * 0.2, h * 0.23, 4);
  ctx.fill();
  roundedRect(ctx, w * 0.31, -h * 0.23, w * 0.2, h * 0.23, 4);
  ctx.fill();

  // Wide twin-tunnel carbon rear diffuser
  ctx.fillStyle = spec.trimColor;
  roundedRect(ctx, -w * 0.48, -h * 0.26, w * 0.96, h * 0.18, 4);
  ctx.fill();
  ctx.fillStyle = '#2b3648';
  ctx.fillRect(-w * 0.32, -h * 0.22, w * 0.06, h * 0.12);
  ctx.fillRect(-w * 0.12, -h * 0.22, w * 0.06, h * 0.12);
  ctx.fillRect(w * 0.06, -h * 0.22, w * 0.06, h * 0.12);
  ctx.fillRect(w * 0.26, -h * 0.22, w * 0.06, h * 0.12);

  // Ultra-low wide Le Mans wedge deck
  const wedgeGrad = ctx.createLinearGradient(0, -h * 0.56, 0, -h * 0.2);
  wedgeGrad.addColorStop(0, spec.primaryColor);
  wedgeGrad.addColorStop(1, '#0e2d8a');
  ctx.fillStyle = wedgeGrad;
  ctx.beginPath();
  ctx.moveTo(-w * 0.52, -h * 0.24);
  ctx.lineTo(-w * 0.47, -h * 0.54);
  ctx.lineTo(-w * 0.21 + finShift * 0.4, -h * 0.62);
  ctx.lineTo(w * 0.21 + finShift * 0.4, -h * 0.62);
  ctx.lineTo(w * 0.47, -h * 0.54);
  ctx.lineTo(w * 0.52, -h * 0.24);
  ctx.closePath();
  ctx.fill();

  // Bubble canopy + tall dorsal shark fin spine
  ctx.fillStyle = '#142038';
  ctx.beginPath();
  ctx.ellipse(finShift * 0.7, -h * 0.68, w * 0.18, h * 0.16, 0, Math.PI, 0);
  ctx.fill();

  ctx.fillStyle = spec.secondaryColor;
  ctx.beginPath();
  ctx.moveTo(-w * 0.03, -h * 0.54);
  ctx.lineTo(-w * 0.02 + finShift, -h * 0.94);
  ctx.lineTo(w * 0.02 + finShift, -h * 0.94);
  ctx.lineTo(w * 0.03, -h * 0.54);
  ctx.closePath();
  ctx.fill();

  // Full-width prototype swan-neck wing
  ctx.fillStyle = spec.trimColor;
  ctx.fillRect(-w * 0.5 + finShift * 0.3, -h * 0.86, w * 0.04, h * 0.36);
  ctx.fillRect(w * 0.46 + finShift * 0.3, -h * 0.86, w * 0.04, h * 0.36);
  ctx.fillRect(-w * 0.51 + finShift * 0.3, -h * 0.88, w * 1.02, h * 0.09);

  // Razor-thin continuous full-width LED tail bar
  if (braking) {
    drawBrakeGlow(ctx, -w * 0.28, -h * 0.37, w * 0.14, true);
    drawBrakeGlow(ctx, w * 0.28, -h * 0.37, w * 0.14, true);
  }
  ctx.fillStyle = braking ? '#ff4a45' : '#d62839';
  ctx.fillRect(-w * 0.45, -h * 0.39, w * 0.9, h * 0.05);
  ctx.fillStyle = spec.accentColor;
  ctx.fillRect(-w * 0.16, -h * 0.39, w * 0.32, h * 0.03);
}

export function drawCarSilhouette(ctx, spec, options) {
  const {
    cx,
    baseY,
    width,
    driftAngle = 0,
    steerInput = 0,
    braking = false,
    speedRatio = 0,
    tag = null,
    roll = 0,
  } = options;

  const height = width * 0.54;
  const bounce = speedRatio > 0.15 ? Math.sin(speedRatio * 19 + cx * 0.05) * height * 0.014 : 0;

  ctx.save();
  ctx.translate(cx, baseY + bounce);

  // Undercarriage contact shadow
  const shadowGrad = ctx.createRadialGradient(0, 2, width * 0.1, 0, 2, width * 0.62);
  shadowGrad.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
  shadowGrad.addColorStop(0.7, 'rgba(0, 0, 0, 0.36)');
  shadowGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = shadowGrad;
  ctx.beginPath();
  ctx.ellipse(0, 2, width * 0.58, height * 0.22, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.rotate(roll * 0.08 + driftAngle * 0.12);

  const drawState = {
    width,
    height,
    yawShift: driftAngle + steerInput * 0.12,
    braking,
  };

  if (spec.id === 'bora-rs') {
    drawBoraRS(ctx, spec, drawState);
  } else if (spec.id === 'vortex-f14') {
    drawVortexF14(ctx, spec, drawState);
  } else if (spec.id === 'spectre-v12') {
    drawSpectreV12(ctx, spec, drawState);
  } else {
    drawKestrelGT(ctx, spec, drawState);
  }

  if (tag && width >= 46) {
    ctx.font = `800 ${Math.max(9, Math.round(width * 0.11))}px "Segoe UI", Arial, sans-serif`;
    ctx.textAlign = 'center';
    const pillW = Math.max(30, width * 0.38);
    const pillH = Math.max(14, height * 0.25);
    const pillY = -height * 1.44;
    ctx.fillStyle = 'rgba(10, 15, 24, 0.82)';
    roundedRect(ctx, -pillW * 0.5, pillY, pillW, pillH, 4);
    ctx.fill();
    ctx.fillStyle = '#e8effc';
    ctx.fillText(tag, 0, pillY + pillH * 0.72);
  }

  ctx.restore();
}

export function drawCarPreview(canvas, spec) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#101829');
  bg.addColorStop(1, '#1b263d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = '#25314a';
  ctx.fillRect(0, h * 0.72, w, h * 0.28);

  drawCarSilhouette(ctx, spec, {
    cx: w * 0.5,
    baseY: h * 0.82,
    width: w * 0.58,
    driftAngle: 0.22,
    braking: true,
    speedRatio: 0,
  });
}
