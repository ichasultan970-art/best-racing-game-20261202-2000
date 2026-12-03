// Road-anchored skid marks and screen/world particle effects (smoke, sparks, dust, flame, confetti).

const MAX_SKID_MARKS = 260;
const MAX_PARTICLES = 240;

export class ParticleSystem {
  constructor() {
    this.particles = [];
    this.skidMarks = [];
    this.rngState = 1337;
  }

  reset(seed = 1337) {
    this.particles.length = 0;
    this.skidMarks.length = 0;
    this.rngState = seed >>> 0 || 1337;
  }

  nextRand() {
    let x = this.rngState;
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    this.rngState = x >>> 0;
    return this.rngState / 4294967296;
  }

  spawn(particle) {
    if (this.particles.length >= MAX_PARTICLES) {
      this.particles.shift();
    }
    this.particles.push(particle);
  }

  step(dt) {
    for (let i = this.particles.length - 1; i >= 0; i -= 1) {
      const p = this.particles[i];
      p.age += dt;
      if (p.age >= p.life) {
        this.particles.splice(i, 1);
        continue;
      }
      p.sx += p.vx * dt;
      p.sy += p.vy * dt;
      p.vy += (p.gravity || 0) * dt;
      p.size += (p.grow || 0) * dt;
    }
  }
}

export function recordSkidMark(system, z, x, driftAngle) {
  const spread = 0.145;
  system.skidMarks.push({
    z,
    leftX: x - spread,
    rightX: x + spread,
    alpha: Math.min(0.72, 0.25 + Math.abs(driftAngle) * 0.9),
  });
  if (system.skidMarks.length > MAX_SKID_MARKS) {
    system.skidMarks.shift();
  }
}

export function emitDriftSmoke(system, carX, carY, sideSign = 1, count = 2) {
  for (let i = 0; i < count; i += 1) {
    const r1 = system.nextRand();
    const r2 = system.nextRand();
    const wheelSide = i % 2 === 0 ? -1 : 1;
    system.spawn({
      kind: 'smoke',
      layer: 'behind',
      sx: carX + wheelSide * 56 + sideSign * (18 + r1 * 24),
      sy: carY + 3 + (r2 - 0.5) * 8,
      vx: sideSign * (95 + r1 * 80) + wheelSide * 22,
      vy: -14 - r2 * 26,
      size: 10 + r1 * 10,
      grow: 28,
      age: 0,
      life: 0.48 + r2 * 0.2,
      color: 'rgba(241, 246, 255, 0.64)',
    });
  }
}

export function emitScrapeSparks(system, originX, originY, sideSign = 1, count = 10) {
  for (let i = 0; i < count; i += 1) {
    const r1 = system.nextRand();
    const r2 = system.nextRand();
    const dir = sideSign >= 0 ? -1 : 1;
    system.spawn({
      kind: 'spark',
      layer: 'front',
      sx: originX + (r1 - 0.5) * 10,
      sy: originY + (r2 - 0.5) * 14,
      vx: dir * (190 + r1 * 320) + (r2 - 0.5) * 110,
      vy: -165 - r2 * 220,
      gravity: 560,
      size: 2.6 + r1 * 2.2,
      grow: -1.2,
      age: 0,
      life: 0.34 + r1 * 0.22,
      color: r2 > 0.55 ? '#fff7c2' : r2 > 0.25 ? '#ffd159' : '#ff7b29',
    });
  }
}

export function emitGravelDust(system, originX, originY, count = 2) {
  for (let i = 0; i < count; i += 1) {
    const r1 = system.nextRand();
    const r2 = system.nextRand();
    system.spawn({
      kind: 'dust',
      layer: 'behind',
      sx: originX + (r1 - 0.5) * 24,
      sy: originY + 2 + (r2 - 0.5) * 8,
      vx: (r1 - 0.5) * 75,
      vy: -24 - r2 * 36,
      size: 11 + r1 * 10,
      grow: 26,
      age: 0,
      life: 0.44 + r2 * 0.18,
      color: 'rgba(210, 170, 114, 0.58)',
    });
  }
}

export function emitExhaustFlame(system, carX, carY) {
  const r1 = system.nextRand();
  const r2 = system.nextRand();
  system.spawn({
    kind: 'flame',
    layer: 'front',
    sx: carX + (r1 > 0.5 ? -16 : 16),
    sy: carY - 12 + r2 * 2,
    vx: (r1 - 0.5) * 14,
    vy: 55 + r2 * 55,
    size: 7 + r1 * 4,
    grow: -12,
    age: 0,
    life: 0.15 + r2 * 0.06,
    color: r1 > 0.38 ? '#58ecff' : '#ff9f2e',
  });
}

export function emitFinishConfetti(system, count = 12) {
  const palette = ['#ff4d4d', '#ffd34e', '#3ce3ff', '#58f0b8', '#ffffff', '#ff7b3b'];
  for (let i = 0; i < count; i += 1) {
    const r1 = system.nextRand();
    const r2 = system.nextRand();
    const r3 = system.nextRand();
    system.spawn({
      kind: 'confetti',
      layer: 'front',
      sx: 120 + r1 * 1040,
      sy: -20 + r2 * 210,
      vx: (r3 - 0.5) * 140,
      vy: 90 + r2 * 170,
      gravity: 110,
      size: 5 + r1 * 5,
      grow: 0,
      age: 0,
      life: 1.5 + r3 * 0.8,
      color: palette[Math.floor(r3 * palette.length) % palette.length],
    });
  }
}
