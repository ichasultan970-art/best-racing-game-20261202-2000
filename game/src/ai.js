// Rival AI racers: corner braking foresight, overtaking lines, competitive pack rubber-banding, and positions.

import { CAR_BY_ID, RIVAL_ROSTER } from './cars.js';
import { SEGMENT_LENGTH, TOTAL_LAPS } from './tracks.js';

export function createRivalField(world, playerStartRank = 4) {
  const totalLength = world.totalLength;
  const rivals = [];
  const slots = [1, 2, 3, 5, 6];

  for (let i = 0; i < RIVAL_ROSTER.length; i += 1) {
    const info = RIVAL_ROSTER[i];
    const spec = CAR_BY_ID[info.carId];
    const rank = slots[i] >= playerStartRank ? slots[i] : slots[i];
    const row = Math.floor((rank - 1) / 2);
    const side = rank % 2 === 1 ? -0.36 : 0.36;
    const zStart = (totalLength - 420 - row * 460) % totalLength;

    rivals.push({
      id: `rival-${i}`,
      name: info.name,
      tag: info.tag,
      spec,
      skill: info.skill,
      aggression: info.aggression,
      z: zStart,
      x: side,
      targetX: side,
      speed: 0,
      lap: 1,
      hasCrossedStart: false,
      totalProgress: zStart - totalLength,
      braking: false,
      driftAngle: 0,
      offRoad: false,
      laneTimer: 0.4 + i * 0.25,
      mistakeTimer: 0,
      finished: false,
      finishTime: null,
    });
  }
  return rivals;
}

export function planCornerBrakingPoint(rival, world) {
  const { segments, segmentCount } = world;
  const baseIdx = Math.floor(rival.z / SEGMENT_LENGTH) % segmentCount;
  let maxCurve = 0;
  let curveDir = 0;

  for (let look = 1; look <= 22; look += 1) {
    const seg = segments[(baseIdx + look) % segmentCount];
    const absCurve = Math.abs(seg.curve);
    if (absCurve > maxCurve) {
      maxCurve = absCurve;
      curveDir = seg.curve > 0 ? 1 : -1;
    }
  }

  if (maxCurve < 1.3) {
    return { targetRatio: 1.0, braking: false, apexLine: 0 };
  }

  const cornerCap = Math.max(0.56, 1.04 - maxCurve * 0.095);
  const currentRatio = rival.speed / rival.spec.maxSpeed;
  const braking = currentRatio > cornerCap + 0.04;
  return {
    targetRatio: cornerCap,
    braking,
    apexLine: curveDir * Math.min(0.62, maxCurve * 0.14),
  };
}

export function chooseOvertakeLine(rival, allCars, totalLength, defaultLine) {
  let blocked = false;
  let blockerX = 0;

  for (const other of allCars) {
    if (other === rival) continue;
    let dz = other.z - rival.z;
    if (dz < 0) dz += totalLength;
    if (dz > 40 && dz < 950 && Math.abs(other.x - rival.x) < 0.42) {
      blocked = true;
      blockerX = other.x;
      break;
    }
  }

  if (!blocked) return defaultLine;
  const preferredSide = blockerX > 0 ? -0.58 : 0.58;
  return Math.max(-0.82, Math.min(0.82, preferredSide));
}

export function computeRubberBandPace(rival, playerProgress, totalLength) {
  const gap = rival.totalProgress - playerProgress;
  // Keep rivals genuinely competitive and packed close across all 3 laps.
  if (gap > totalLength * 0.16) {
    return 0.91;
  }
  if (gap > 2800) {
    return 0.955;
  }
  if (gap < -2600) {
    return 1.085;
  }
  if (gap < -850) {
    return 1.035;
  }
  return 1.0;
}

export function resolveCarCollisions(rivals, totalLength) {
  for (let i = 0; i < rivals.length; i += 1) {
    for (let j = i + 1; j < rivals.length; j += 1) {
      const a = rivals[i];
      const b = rivals[j];
      let dz = Math.abs(a.z - b.z);
      if (dz > totalLength * 0.5) dz = totalLength - dz;
      if (dz < 170 && Math.abs(a.x - b.x) < 0.34) {
        const sign = a.x >= b.x ? 1 : -1;
        a.x = Math.max(-0.92, Math.min(0.92, a.x + sign * 0.05));
        b.x = Math.max(-0.92, Math.min(0.92, b.x - sign * 0.05));
      }
    }
  }
}

export function stepRivalAI(rivals, player, world, dt, raceClock) {
  const { segments, segmentCount, totalLength } = world;
  const allCars = [player, ...rivals];

  for (let i = 0; i < rivals.length; i += 1) {
    const rival = rivals[i];
    const seg = segments[Math.floor(rival.z / SEGMENT_LENGTH) % segmentCount];
    const cornerPlan = planCornerBrakingPoint(rival, world);
    const rubber = computeRubberBandPace(rival, player.totalProgress, totalLength);
    const targetSpeed = rival.spec.maxSpeed * rival.skill * cornerPlan.targetRatio * rubber;

    rival.braking = cornerPlan.braking;
    if (rival.speed < targetSpeed) {
      rival.speed = Math.min(targetSpeed, rival.speed + rival.spec.accel * 0.92 * dt);
    } else {
      const decel = rival.braking ? rival.spec.braking * 0.72 : rival.spec.accel * 0.4;
      rival.speed = Math.max(targetSpeed, rival.speed - decel * dt);
    }

    rival.laneTimer -= dt;
    if (rival.laneTimer <= 0) {
      rival.laneTimer = 0.25 + (i % 3) * 0.15;
      const baseLine = cornerPlan.apexLine !== 0 ? cornerPlan.apexLine : ((i % 2 === 0 ? -0.25 : 0.25) + seg.racingLineX * 0.6);
      rival.targetX = chooseOvertakeLine(rival, allCars, totalLength, baseLine);
    }

    const dx = rival.targetX - rival.x;
    rival.x += Math.max(-1.6 * dt, Math.min(1.6 * dt, dx * 3.1 * dt));
    rival.offRoad = Math.abs(rival.x) > 1.02;

    const targetYaw = Math.abs(seg.curve) > 1.8 ? Math.sign(seg.curve) * 0.22 : dx * 0.35;
    rival.driftAngle += (targetYaw - rival.driftAngle) * Math.min(1, 7 * dt);

    const prevZ = rival.z;
    rival.z += rival.speed * dt;
    if (rival.z >= totalLength) {
      rival.z -= totalLength;
      if (!rival.hasCrossedStart && prevZ > totalLength * 0.75) {
        rival.hasCrossedStart = true;
      } else if (prevZ > totalLength * 0.65) {
        if (rival.lap >= TOTAL_LAPS && !rival.finished) {
          rival.finished = true;
          rival.finishTime = raceClock;
        } else if (!rival.finished) {
          rival.lap += 1;
        }
      }
    }
    const lapBase = rival.hasCrossedStart ? rival.lap - 1 : -1;
    rival.totalProgress = lapBase * totalLength + rival.z;
  }

  resolveCarCollisions(rivals, totalLength);
}

export function computeStandings(player, rivals, totalLength) {
  const entries = [
    {
      isPlayer: true,
      name: 'YOU',
      carName: player.spec.name,
      carId: player.spec.id,
      progress: player.totalProgress,
      speed: player.speed,
      finished: player.finished,
      finishTime: player.totalRaceTime,
    },
    ...rivals.map((r) => ({
      isPlayer: false,
      name: r.name,
      carName: r.spec.name,
      carId: r.spec.id,
      progress: r.totalProgress,
      speed: r.speed,
      finished: r.finished,
      finishTime: r.finishTime,
    })),
  ];

  entries.sort((a, b) => b.progress - a.progress);
  const leaderProgress = entries[0].progress;
  const leaderSpeed = Math.max(12000, entries[0].speed);

  return entries.map((entry, idx) => {
    const gapDist = Math.max(0, leaderProgress - entry.progress);
    const gapSec = idx === 0 ? 0 : gapDist / leaderSpeed;
    return {
      ...entry,
      rank: idx + 1,
      gapSec,
      gapMeters: gapDist / 25,
      totalLength,
    };
  });
}
