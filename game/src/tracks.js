// Closed-circuit geometry, biome palettes, elevation profiles, braking zones, and minimap paths.

export const SEGMENT_LENGTH = 200;
export const ROAD_HALF_WIDTH = 650;
export const TOTAL_LAPS = 3;

export const TRACKS = [
  {
    id: 'solstice',
    name: 'Solstice Switchback',
    region: 'Coastal Sunrise',
    lengthKm: '4.8 km',
    surfaceGrip: 1.02,
    difficulty: 'Balanced GT',
    skyTop: '#163b6e',
    skyMid: '#3a7cb8',
    skyHorizon: '#f5b87a',
    sunColor: '#fff1b8',
    asphaltA: '#2b3240',
    asphaltB: '#323a4a',
    shoulderA: '#c9a66b',
    shoulderB: '#b99357',
    grassA: '#2d6a4f',
    grassB: '#255a42',
    curbA: '#e63946',
    curbB: '#f6f7fb',
    railColor: '#d0d7e3',
    fogColor: 'rgba(245, 184, 122, 0.25)',
    minimapColor: '#ff7a45',
    sections: [
      { type: 'straight', len: 120, curve: 0, hill: 0 },
      { type: 'sweeper', len: 140, curve: 1.8, hill: 1800, apexDir: 1 },
      { type: 'straight', len: 90, curve: 0, hill: -600 },
      { type: 'hairpin', len: 130, curve: -4.2, hill: 1200, apexDir: -1, hasBrakeBoards: true },
      { type: 'straight', len: 80, curve: 0, hill: 1400 },
      { type: 'chicane', len: 80, curve: 2.7, hill: 400, apexDir: 1 },
      { type: 'chicane', len: 85, curve: -2.8, hill: -1200, apexDir: -1 },
      { type: 'bridge', len: 130, curve: 0.7, hill: -2600, isBridge: true },
      { type: 'hairpin', len: 140, curve: 4.5, hill: -800, apexDir: 1, hasBrakeBoards: true },
      { type: 'straight', len: 110, curve: 0, hill: 900 },
      { type: 'sweeper', len: 145, curve: -2.1, hill: -400, apexDir: -1 },
      { type: 'straight', len: 150, curve: 0, hill: 1100 },
    ],
  },
  {
    id: 'caldera',
    name: 'Obsidian Caldera',
    region: 'Volcanic Canyon',
    lengthKm: '5.1 km',
    surfaceGrip: 0.96,
    difficulty: 'Technical Elevation',
    skyTop: '#1c1026',
    skyMid: '#592038',
    skyHorizon: '#ee6c30',
    sunColor: '#ffba52',
    asphaltA: '#23232b',
    asphaltB: '#2a2a34',
    shoulderA: '#5f3728',
    shoulderB: '#4f2c20',
    grassA: '#3b2421',
    grassB: '#2e1b18',
    curbA: '#ff8c24',
    curbB: '#f4efe6',
    railColor: '#98a0b0',
    fogColor: 'rgba(238, 108, 48, 0.24)',
    minimapColor: '#ffaa38',
    sections: [
      { type: 'straight', len: 115, curve: 0, hill: 2200 },
      { type: 'crest', len: 110, curve: 2.3, hill: 3400, apexDir: 1 },
      { type: 'dip', len: 120, curve: -3.2, hill: -3800, apexDir: -1, hasBrakeBoards: true },
      { type: 'straight', len: 85, curve: 0, hill: -1200 },
      { type: 'hairpin', len: 150, curve: 4.9, hill: 800, apexDir: 1, hasBrakeBoards: true },
      { type: 'chicane', len: 90, curve: -3.1, hill: 1800, apexDir: -1 },
      { type: 'chicane', len: 90, curve: 2.9, hill: -900, apexDir: 1 },
      { type: 'sweeper', len: 160, curve: -2.0, hill: -2100, apexDir: -1 },
      { type: 'hairpin', len: 135, curve: -4.4, hill: 1500, apexDir: -1, hasBrakeBoards: true },
      { type: 'straight', len: 125, curve: 0, hill: -1700 },
      { type: 'sweeper', len: 110, curve: 1.9, hill: 900, apexDir: 1 },
      { type: 'straight', len: 130, curve: 0, hill: -900 },
    ],
  },
  {
    id: 'viaduct',
    name: 'Kuroshio Viaduct',
    region: 'Neon Harbor Expressway',
    lengthKm: '5.6 km',
    surfaceGrip: 0.90,
    difficulty: 'High-Speed Damp',
    skyTop: '#060a18',
    skyMid: '#0f1f42',
    skyHorizon: '#1d4d7a',
    sunColor: '#6cf0ff',
    asphaltA: '#1d2433',
    asphaltB: '#232c3e',
    shoulderA: '#2f3d56',
    shoulderB: '#27344a',
    grassA: '#0b182e',
    grassB: '#081326',
    curbA: '#00d9ff',
    curbB: '#ff3b7f',
    railColor: '#7eb7e6',
    fogColor: 'rgba(29, 77, 122, 0.28)',
    minimapColor: '#3ce3ff',
    sections: [
      { type: 'bridge', len: 170, curve: 0, hill: 0, isBridge: true },
      { type: 'sweeper', len: 150, curve: 2.1, hill: 1100, apexDir: 1, isBridge: true },
      { type: 'straight', len: 120, curve: 0, hill: -1100, isBridge: true },
      { type: 'hairpin', len: 125, curve: -4.6, hill: 600, apexDir: -1, hasBrakeBoards: true },
      { type: 'straight', len: 110, curve: 0, hill: -600 },
      { type: 'chicane', len: 75, curve: 3.5, hill: 0, apexDir: 1, hasBrakeBoards: true },
      { type: 'chicane', len: 75, curve: -3.5, hill: 0, apexDir: -1 },
      { type: 'bridge', len: 185, curve: 1.4, hill: 1600, apexDir: 1, isBridge: true },
      { type: 'hairpin', len: 130, curve: 4.3, hill: -1600, apexDir: 1, hasBrakeBoards: true },
      { type: 'sweeper', len: 145, curve: -2.2, hill: 400, apexDir: -1 },
      { type: 'straight', len: 155, curve: 0, hill: -400, isBridge: true },
    ],
  },
];

export const TRACK_BY_ID = Object.fromEntries(TRACKS.map((track) => [track.id, track]));

function smoothStep(a, b, t) {
  const s = t * t * (3 - 2 * t);
  return a + (b - a) * s;
}

function buildSectionProps(track, segIndex, totalSegs, sec) {
  const props = [];
  if (segIndex < 22 || segIndex > totalSegs - 18) {
    if (segIndex % 6 === 0) {
      props.push({ kind: 'grandstand', side: 1, offset: 1.65 });
    }
    if (segIndex % 8 === 0) {
      props.push({ kind: 'banner', side: -1, offset: 1.35 });
    }
  }

  if (sec.isBridge) {
    if (segIndex % 10 === 0) {
      props.push({ kind: 'pylon', side: -1, offset: 1.18 });
      props.push({ kind: 'pylon', side: 1, offset: 1.18 });
    }
    if (track.id === 'viaduct' && segIndex % 7 === 0) {
      props.push({ kind: 'lamp', side: -1, offset: 1.12 });
      props.push({ kind: 'lamp', side: 1, offset: 1.12 });
    }
    return props;
  }

  if (track.id === 'solstice') {
    if (segIndex % 7 === 0) props.push({ kind: 'cypress', side: 1, offset: 1.55 + (segIndex % 3) * 0.45 });
    if (segIndex % 13 === 0) props.push({ kind: 'palm', side: -1, offset: 1.45 + (segIndex % 2) * 0.4 });
    if (segIndex % 28 === 10) props.push({ kind: 'grandstand', side: 1, offset: 1.8 });
  } else if (track.id === 'caldera') {
    if (segIndex % 6 === 0) props.push({ kind: 'basalt', side: -1, offset: 1.5 + (segIndex % 4) * 0.35 });
    if (segIndex % 8 === 0) props.push({ kind: 'basalt', side: 1, offset: 1.55 + (segIndex % 3) * 0.45 });
    if (segIndex % 19 === 0) props.push({ kind: 'beacon', side: -1, offset: 1.25 });
  } else if (track.id === 'viaduct') {
    if (segIndex % 6 === 0) {
      props.push({ kind: 'lamp', side: -1, offset: 1.14 });
      props.push({ kind: 'lamp', side: 1, offset: 1.14 });
    }
    if (segIndex % 16 === 0) props.push({ kind: 'tower', side: (segIndex % 32 === 0 ? -1 : 1), offset: 2.3 });
  }
  return props;
}

export function buildTrackGeometry(track) {
  const segments = [];
  let cursorY = 0;

  for (const sec of track.sections) {
    const startY = cursorY;
    const endY = cursorY + sec.hill;
    const enterLen = Math.floor(sec.len * 0.25);
    const exitStart = Math.floor(sec.len * 0.72);

    for (let i = 0; i < sec.len; i += 1) {
      let curveFactor = 0;
      if (sec.curve !== 0) {
        if (i < enterLen) {
          curveFactor = smoothStep(0, 1, i / Math.max(1, enterLen));
        } else if (i > exitStart) {
          curveFactor = smoothStep(1, 0, (i - exitStart) / Math.max(1, sec.len - exitStart));
        } else {
          curveFactor = 1;
        }
      }

      const y1 = smoothStep(startY, endY, i / sec.len);
      const y2 = smoothStep(startY, endY, (i + 1) / sec.len);
      const segCurve = sec.curve * curveFactor;
      const apexDir = sec.apexDir || (segCurve > 0.4 ? 1 : segCurve < -0.4 ? -1 : 0);

      segments.push({
        index: segments.length,
        curve: segCurve,
        y1,
        y2,
        apexDir,
        sectionType: sec.type,
        isBridge: Boolean(sec.isBridge),
        isFinish: false,
        isGrid: false,
        brakeBoard: null,
        chevronDir: 0,
        racingLineX: apexDir !== 0 ? apexDir * Math.min(0.68, Math.abs(segCurve) * 0.16) : 0,
        props: [],
      });
    }
    cursorY = endY;
  }

  // Close elevation loop cleanly over the final straight so lap wrap has zero step.
  const driftY = segments[segments.length - 1].y2 - segments[0].y1;
  const fixSpan = Math.min(140, Math.floor(segments.length * 0.14));
  for (let i = 0; i < fixSpan; i += 1) {
    const idx = segments.length - fixSpan + i;
    const prevY = idx > 0 ? segments[idx - 1].y2 : 0;
    segments[idx].y1 = prevY;
    segments[idx].y2 = smoothStep(prevY, segments[0].y1, (i + 1) / fixSpan);
  }
  if (Math.abs(driftY) > 1 && segments.length > 0) {
    segments[segments.length - 1].y2 = segments[0].y1;
  }

  const totalSegs = segments.length;
  for (let i = 0; i < totalSegs; i += 1) {
    const seg = segments[i];
    if (i < 4) seg.isFinish = true;
    if (i >= totalSegs - 26 && i < totalSegs - 3) seg.isGrid = true;

    seg.props = buildSectionProps(track, i, totalSegs, {
      isBridge: seg.isBridge,
      type: seg.sectionType,
    });
  }

  // Place 150m / 100m / 50m brake boards before heavy corners and outer apex chevrons.
  let idx = 0;
  for (const sec of track.sections) {
    const secStart = idx;
    const secEnd = idx + sec.len;
    if (sec.hasBrakeBoards && sec.curve !== 0) {
      const boardSide = sec.curve > 0 ? -1 : 1;
      const offsets = [
        { dist: 36, label: '150' },
        { dist: 24, label: '100' },
        { dist: 12, label: '50' },
      ];
      for (const b of offsets) {
        const bIdx = (secStart - b.dist + totalSegs) % totalSegs;
        segments[bIdx].brakeBoard = { label: b.label, side: boardSide };
      }
      for (let k = secStart + 8; k < secEnd - 10; k += 12) {
        segments[k % totalSegs].chevronDir = sec.curve > 0 ? 1 : -1;
      }
    }
    if (sec.curve !== 0) {
      // Mark outer brake-entry window for early-braking detection.
      for (let k = -24; k < Math.floor(sec.len * 0.58); k += 1) {
        const segPtr = segments[(secStart + k + totalSegs) % totalSegs];
        segPtr.cornerSeverity = Math.max(segPtr.cornerSeverity || 0, Math.abs(sec.curve));
        segPtr.cornerPhase = k < 0 ? 'entry' : 'apex';
      }
    }
    idx = secEnd;
  }

  const minimap = buildTrackMinimap(segments);
  return {
    track,
    segments,
    segmentCount: totalSegs,
    totalLength: totalSegs * SEGMENT_LENGTH,
    minimap,
  };
}

export function buildTrackMinimap(segments) {
  // Integrate curvature into a closed 2D circuit loop by subtracting mean heading drift.
  const raw = [];
  let angle = 0;
  let px = 0;
  let py = 0;
  const stepCurve = 0.0115;

  for (let i = 0; i < segments.length; i += 1) {
    angle += segments[i].curve * stepCurve;
    px += Math.cos(angle);
    py += Math.sin(angle);
    raw.push({ x: px, y: py });
  }

  const end = raw[raw.length - 1];
  const closed = raw.map((pt, i) => {
    const t = (i + 1) / raw.length;
    return {
      x: pt.x - end.x * t,
      y: pt.y - end.y * t,
    };
  });

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const pt of closed) {
    if (pt.x < minX) minX = pt.x;
    if (pt.x > maxX) maxX = pt.x;
    if (pt.y < minY) minY = pt.y;
    if (pt.y > maxY) maxY = pt.y;
  }

  const spanX = Math.max(1, maxX - minX);
  const spanY = Math.max(1, maxY - minY);
  const scale = 1 / Math.max(spanX, spanY);
  const cx = (minX + maxX) * 0.5;
  const cy = (minY + maxY) * 0.5;

  const points = closed.map((pt) => ({
    x: 0.5 + (pt.x - cx) * scale * 0.86,
    y: 0.5 + (pt.y - cy) * scale * 0.86,
  }));

  const sampled = [];
  const stride = Math.max(1, Math.floor(points.length / 96));
  for (let i = 0; i < points.length; i += stride) {
    sampled.push(points[i]);
  }
  return { points, sampled };
}
