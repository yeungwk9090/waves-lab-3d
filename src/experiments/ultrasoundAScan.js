import * as THREE from 'three';
import {
  LAB_CONSTANTS,
  clamp,
  lerp,
  acousticImpedance,
  acousticReflectionCoeff,
  makeAnodizedMat,
  makeMetalMat,
  makeBrassMat,
  makeGlassMat,
  makeEmissiveMat,
  createDragHandle,
  setDynamicLabel,
  disposeObject3D,
} from '../utils/waveMath.js';

// ─── Layout & Scale Constants ────────────────────────────────────────
const COL_X = -2.35;
const COL_Z = 0.0;
const COL_RADIUS = 1.08;
const COL_BOT_Y = 0.42;
const COL_TOP_Y = 4.02;
const COL_H = COL_TOP_Y - COL_BOT_Y; // 3.60 world units = 12.0 cm (0.30 u/cm)
const MAX_DEPTH_CM = 12.0;
const MAX_TIME_US = 165.0;
const MAX_LAYERS = 6;
const MAX_ECHO_WAVELETS = 7;
const CYCLE_SECONDS = 2.75;

function depthToY(dCm) {
  return COL_TOP_Y - (clamp(dCm, 0, MAX_DEPTH_CM) / MAX_DEPTH_CM) * COL_H;
}

function yToDepth(y) {
  return clamp(((COL_TOP_Y - y) / COL_H) * MAX_DEPTH_CM, 0, MAX_DEPTH_CM);
}

// ─── Authentic Acoustic Material Catalog (Z = rho * c) ───────────────
const MATERIALS = Object.freeze({
  air: {
    name: 'Air',
    rho: 1.29,
    c: 333,
    attenDbCmMHz: 12.0,
    color: 0xef4444,
    hex: '#ef4444',
  },
  gel: {
    name: 'Coupling Gel',
    rho: 1020,
    c: 1500,
    attenDbCmMHz: 0.05,
    color: 0x38bdf8,
    hex: '#38bdf8',
  },
  skin: {
    name: 'Skin',
    rho: 1100,
    c: 1540,
    attenDbCmMHz: 0.50,
    color: 0xd9a082,
    hex: '#d9a082',
  },
  fat: {
    name: 'Fat',
    rho: 950,
    c: 1450,
    attenDbCmMHz: 0.45,
    color: 0xe5b84b,
    hex: '#e5b84b',
  },
  muscle: {
    name: 'Muscle',
    rho: 1076,
    c: 1580,
    attenDbCmMHz: 0.55,
    color: 0xb43b44,
    hex: '#b43b44',
  },
  organ: {
    name: 'Organ Tissue',
    rho: 1060,
    c: 1540,
    attenDbCmMHz: 0.45,
    color: 0x8f3f4e,
    hex: '#8f3f4e',
  },
  organWall: {
    name: 'Organ Wall',
    rho: 1160,
    c: 1690,
    attenDbCmMHz: 0.55,
    color: 0xa14d5c,
    hex: '#a14d5c',
  },
  softTissue: {
    name: 'Soft Tissue / Brain',
    rho: 1058,
    c: 1540,
    attenDbCmMHz: 0.42,
    color: 0xc28a9c,
    hex: '#c28a9c',
  },
  brainRight: {
    name: 'Right Hemisphere',
    rho: 1058,
    c: 1540,
    attenDbCmMHz: 0.42,
    color: 0xb1788c,
    hex: '#b1788c',
  },
  falx: {
    name: 'Brain Midline (Falx)',
    rho: 1180,
    c: 1680,
    attenDbCmMHz: 0.55,
    color: 0xfbbf24,
    hex: '#fbbf24',
  },
  cornea: {
    name: 'Cornea',
    rho: 1055,
    c: 1580,
    attenDbCmMHz: 0.30,
    color: 0x7dd3fc,
    hex: '#7dd3fc',
  },
  aqueous: {
    name: 'Anterior Chamber',
    rho: 1000,
    c: 1480,
    attenDbCmMHz: 0.02,
    color: 0x38bdf8,
    hex: '#38bdf8',
  },
  lens: {
    name: 'Crystalline Lens',
    rho: 1120,
    c: 1640,
    attenDbCmMHz: 0.40,
    color: 0xf5c85c,
    hex: '#f5c85c',
  },
  vitreous: {
    name: 'Vitreous Humor',
    rho: 1006,
    c: 1510,
    attenDbCmMHz: 0.02,
    color: 0x0ea5e9,
    hex: '#0ea5e9',
  },
  retina: {
    name: 'Retina / Sclera',
    rho: 1460,
    c: 1680,
    attenDbCmMHz: 0.80,
    color: 0xd9534f,
    hex: '#d9534f',
  },
  bone: {
    name: 'Bone / Skull',
    rho: 1912,
    c: 4080,
    attenDbCmMHz: 1.20,
    color: 0xdbe3ee,
    hex: '#dbe3ee',
  },
});

function getZ(matKey) {
  const m = MATERIALS[matKey] || MATERIALS.softTissue;
  return acousticImpedance(m.rho, m.c);
}

// ─── Anatomy Layer Builder ───────────────────────────────────────────
function buildAnatomyLayers(anatomy, targetDepthCm) {
  const dTarget = clamp(Number(targetDepthCm) || 5.5, 2.5, 9.0);

  if (anatomy === 'eye') {
    return {
      presetLabel: 'Human Eye Biometry',
      targetLabel: 'Retina',
      layers: [
        { key: 'cornea', label: 'Cornea', d0: 0.0, d1: 0.45 },
        { key: 'aqueous', label: 'Anterior Chamber', d0: 0.45, d1: 1.05 },
        { key: 'lens', label: 'Lens', d0: 1.05, d1: 1.85 },
        { key: 'vitreous', label: 'Vitreous Humor', d0: 1.85, d1: dTarget },
        { key: 'retina', label: 'Retina / Orbital Wall', d0: dTarget, d1: MAX_DEPTH_CM, isTargetTop: true },
      ],
    };
  }

  if (anatomy === 'brain') {
    return {
      presetLabel: 'Echoencephalography',
      targetLabel: 'Midline Falx',
      layers: [
        { key: 'skin', label: 'Scalp', d0: 0.0, d1: 0.55 },
        { key: 'bone', label: 'Near Skull', d0: 0.55, d1: 1.25 },
        { key: 'softTissue', label: 'Left Hemisphere', d0: 1.25, d1: dTarget },
        {
          key: 'brainRight',
          label: 'Right Hemisphere',
          d0: dTarget,
          d1: 10.5,
          isTargetTop: true,
          interfaceMatKey: 'falx',
          interfaceName: 'Midline',
        },
        { key: 'bone', label: 'Far Skull', d0: 10.5, d1: MAX_DEPTH_CM },
      ],
    };
  }

  // Default: 'abdomen' (Skin -> Fat -> Muscle -> Organ Wall -> Bone)
  const boneDepth = 10.3;
  return {
    presetLabel: 'Abdominal Layers',
    targetLabel: 'Organ Wall',
    layers: [
      { key: 'skin', label: 'Skin', d0: 0.0, d1: 0.75 },
      { key: 'fat', label: 'Fat', d0: 0.75, d1: 1.9 },
      { key: 'muscle', label: 'Muscle', d0: 1.9, d1: dTarget },
      {
        key: 'organ',
        label: 'Organ (Liver/Fluid)',
        d0: dTarget,
        d1: boneDepth,
        isTargetTop: true,
        interfaceMatKey: 'organWall',
        interfaceName: 'Organ Wall',
      },
      { key: 'bone', label: 'Spine / Bone', d0: boneDepth, d1: MAX_DEPTH_CM },
    ],
  };
}

// ─── Full Pulse-Echo Physics Simulation ──────────────────────────────
function computeAScanPhysics(params) {
  const freqMHz = clamp(Number(params.freqMHz) || 5.0, 2.0, 12.0);
  const targetDepth = clamp(Number(params.targetDepth) || 5.5, 2.5, 9.0);
  const couplingGel = Boolean(params.couplingGel);
  const tgc = Boolean(params.tgc);

  const model = buildAnatomyLayers(params.anatomy || 'abdomen', targetDepth);
  const { layers } = model;

  const entryMatKey = couplingGel ? 'gel' : 'air';
  const zEntry = getZ(entryMatKey);
  const zFirst = getZ(layers[0].key);
  const alphaEntry = acousticReflectionCoeff(zEntry, zFirst);
  const transEntry = Math.max(0, 1 - alphaEntry);

  const echoes = [];
  // Interface 0: Entry boundary at d = 0 cm (t = 0.8 us main bang / entry echo)
  const entryAmp = couplingGel
    ? clamp(0.76 + Math.sqrt(alphaEntry) * 0.2, 0.72, 0.92)
    : 1.0;
  echoes.push({
    id: 'entry',
    name: couplingGel ? 'Entry / Skin' : 'AIR GAP (99.9%)',
    shortName: couplingGel ? 'Entry' : 'AIR!',
    depthCm: 0.0,
    oneWayUs: 0.0,
    timeUs: 1.2,
    alpha: alphaEntry,
    intensity: alphaEntry,
    rawAmp: entryAmp,
    dispAmp: entryAmp,
    isEntry: true,
    isTarget: false,
    isAirBlock: !couplingGel,
    colorHex: couplingGel ? '#38bdf8' : '#f87171',
    colorNum: couplingGel ? 0x38bdf8 : 0xf87171,
  });

  let cumOneWayUs = 0;
  let cumAttenDbOneWay = 0;
  let cumTransOneWay = transEntry;
  let targetEcho = echoes[0];

  // Segment travel table for exact speed-accurate animation mapping
  const segments = [];

  for (let i = 0; i < layers.length; i += 1) {
    const L = layers[i];
    const mat = MATERIALS[L.key];
    const thickCm = Math.max(0.05, L.d1 - L.d0);
    const segOneWayUs = ((thickCm * 0.01) / mat.c) * 1e6;
    const segAttenDb = mat.attenDbCmMHz * freqMHz * thickCm;

    segments.push({
      d0: L.d0,
      d1: L.d1,
      t0: cumOneWayUs,
      t1: cumOneWayUs + segOneWayUs,
      c: mat.c,
      transBefore: cumTransOneWay,
      attenDbBefore: cumAttenDbOneWay,
      attenDbRate: mat.attenDbCmMHz * freqMHz,
    });

    cumOneWayUs += segOneWayUs;
    cumAttenDbOneWay += segAttenDb;

    // Interface between layer i and layer i+1
    if (i < layers.length - 1) {
      const nextL = layers[i + 1];
      const z1 = getZ(L.key);
      const z2 = nextL.interfaceMatKey ? getZ(nextL.interfaceMatKey) : getZ(nextL.key);
      const alpha = acousticReflectionCoeff(z1, z2);
      const roundTripTrans = cumTransOneWay * cumTransOneWay;
      const attenIntensity = Math.pow(10, -(2 * cumAttenDbOneWay) / 10);
      const echoIntensity = roundTripTrans * alpha * attenIntensity;

      // Clinical 72 dB logarithmic ultrasound A-scan receiver:
      // Keeps air-gap echoes (-83 to -115 dB) strictly at 0 while showing realistic depth attenuation & TGC recovery!
      const echoDb = echoIntensity > 1e-12 ? 10 * Math.log10(echoIntensity) : -120;
      const rawVolt = clamp(Math.pow(Math.max(0, (echoDb + 72) / 68), 1.45), 0, 0.96);

      // Time-Gain Compensation (electronic depth-proportional dB boost up to +44 dB ceiling)
      const tgcBoostDb = tgc ? Math.min(44, 2 * 0.48 * freqMHz * L.d1) : 0;
      const dispAmp = couplingGel
        ? clamp(Math.pow(Math.max(0, (echoDb + tgcBoostDb + 72) / 68), 1.45), 0, 0.96)
        : 0;

      const isTarget = Boolean(nextL.isTargetTop);
      const isBone = nextL.key === 'bone';
      const labelName = nextL.interfaceName || nextL.label;

      const echoObj = {
        id: `if-${i + 1}`,
        name: labelName,
        shortName: isTarget ? model.targetLabel : nextL.label.split(' ')[0],
        depthCm: L.d1,
        oneWayUs: cumOneWayUs,
        timeUs: 2 * cumOneWayUs,
        alpha,
        intensity: echoIntensity,
        rawAmp: rawVolt,
        dispAmp,
        isEntry: false,
        isTarget,
        isBone,
        colorHex: isTarget ? '#fbbf24' : isBone ? '#e2e8f0' : '#34d399',
        colorNum: isTarget ? 0xfbbf24 : isBone ? 0xe2e8f0 : 0x34d399,
      };
      echoes.push(echoObj);
      if (isTarget) targetEcho = echoObj;

      // Update one-way transmission past interface i->i+1
      cumTransOneWay *= Math.max(0.05, 1 - alpha);
    }
  }

  return {
    model,
    layers,
    segments,
    echoes,
    entryAlpha: alphaEntry,
    targetEcho,
    freqMHz,
    couplingGel,
    tgc,
    totalOneWayUs: cumOneWayUs,
  };
}

/** Exact physical depth (cm) for a pulse travelling downward at one-way time tUs. */
function depthAtOneWayTime(segments, tUs) {
  if (tUs <= 0) return 0;
  for (let i = 0; i < segments.length; i += 1) {
    const s = segments[i];
    if (tUs <= s.t1) {
      const span = Math.max(1e-6, s.t1 - s.t0);
      const f = clamp((tUs - s.t0) / span, 0, 1);
      return lerp(s.d0, s.d1, f);
    }
  }
  return MAX_DEPTH_CM;
}

/** Approximate transmitted amplitude factor of downward pulse at one-way time tUs. */
function downAmpAtOneWayTime(segments, tUs) {
  for (let i = 0; i < segments.length; i += 1) {
    const s = segments[i];
    if (tUs <= s.t1) {
      const span = Math.max(1e-6, s.t1 - s.t0);
      const f = clamp((tUs - s.t0) / span, 0, 1);
      const dInto = f * (s.d1 - s.d0);
      const db = s.attenDbBefore + s.attenDbRate * dInto;
      return s.transBefore * Math.pow(10, -db / 20);
    }
  }
  return 0;
}

/** Evaluate continuous A-scan trace amplitude at time tUs (us). */
function evalAScanTrace(physics, tUs, useTgc) {
  const sigmaUs = clamp(5.2 / physics.freqMHz, 0.55, 2.8);
  let val = 0;
  for (let i = 0; i < physics.echoes.length; i += 1) {
    const e = physics.echoes[i];
    const amp = useTgc ? e.dispAmp : e.rawAmp;
    if (amp < 0.002) continue;
    const dt = tUs - e.timeUs;
    if (Math.abs(dt) > sigmaUs * 4.5) continue;
    const env = Math.exp(-(dt * dt) / (2 * sigmaUs * sigmaUs));
    val = Math.max(val, amp * env);

    // Air-gap ringing artifacts right behind t = 0 when coupling gel is OFF
    if (e.isAirBlock) {
      for (let r = 1; r <= 4; r += 1) {
        const dtR = tUs - (e.timeUs + r * 3.4);
        const envR = Math.exp(-(dtR * dtR) / (2 * (sigmaUs * 0.85) * (sigmaUs * 0.85)));
        val = Math.max(val, Math.pow(0.58, r) * envR);
      }
    }
  }
  return clamp(val, 0, 1.0);
}

// ─── Reference Impedance Table Rows ──────────────────────────────────
function buildImpedanceTableRows(anatomy) {
  const zSoft = getZ('softTissue');
  const items = [
    { key: 'air', label: 'Air', hl: false },
    { key: 'gel', label: 'Coupling Gel', hl: false },
    { key: 'fat', label: 'Fat', hl: anatomy === 'abdomen' },
    { key: 'aqueous', label: 'Water / Vitreous', hl: anatomy === 'eye' },
    { key: 'softTissue', label: 'Soft Tissue / Brain', hl: anatomy === 'brain' },
    { key: 'muscle', label: 'Muscle', hl: anatomy === 'abdomen' },
    { key: 'bone', label: 'Bone / Skull', hl: anatomy === 'abdomen' || anatomy === 'brain' },
  ];

  return items.map((it) => {
    const m = MATERIALS[it.key];
    const z = acousticImpedance(m.rho, m.c);
    const zMRayl = z / 1e6;
    const alphaPct = acousticReflectionCoeff(z, zSoft) * 100;
    const zStr = zMRayl < 0.01 ? '0.00043' : zMRayl.toFixed(2);
    const aStr = alphaPct > 99 ? '99.9%' : alphaPct < 0.01 ? '0.00%' : `${alphaPct.toFixed(2)}%`;
    const tone = it.key === 'air' ? 'rose' : it.key === 'bone' ? 'amber' : it.key === 'gel' ? 'emerald' : it.hl ? 'accent' : '';
    return [
      { text: it.label, tone },
      String(m.c),
      zStr,
      { text: aStr, tone },
    ];
  });
}

// ─── Monitor Canvas Renderer (Zero-GC per frame) ─────────────────────
function renderMonitorStaticBg(ctx, w, h) {
  ctx.fillStyle = '#04101a';
  ctx.fillRect(0, 0, w, h);

  const grad = ctx.createRadialGradient(w * 0.5, h * 0.5, w * 0.06, w * 0.5, h * 0.5, w * 0.65);
  grad.addColorStop(0, 'rgba(14, 116, 144, 0.14)');
  grad.addColorStop(1, 'rgba(2, 8, 16, 0.6)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Header bar
  ctx.fillStyle = 'rgba(12, 26, 42, 0.94)';
  ctx.fillRect(0, 0, w, 54);
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, 54);
  ctx.lineTo(w, 54);
  ctx.stroke();

  const pad = { left: 66, right: 26, top: 88, bottom: 64 };
  const pw = w - pad.left - pad.right;
  const ph = h - pad.top - pad.bottom;

  // Graticule grid
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.14)';
  ctx.lineWidth = 1;
  const xCols = 11; // 0 to 165 us (15 us per div)
  for (let i = 0; i <= xCols; i += 1) {
    const x = pad.left + (i / xCols) * pw;
    ctx.beginPath();
    ctx.moveTo(x, pad.top);
    ctx.lineTo(x, pad.top + ph);
    ctx.stroke();
  }
  const yRows = 5;
  for (let j = 0; j <= yRows; j += 1) {
    const y = pad.top + (j / yRows) * ph;
    ctx.beginPath();
    ctx.moveTo(pad.left, y);
    ctx.lineTo(pad.left + pw, y);
    ctx.stroke();
  }

  // Plot border
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.4)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(pad.left, pad.top, pw, ph);

  // Bottom time ticks (us)
  ctx.fillStyle = '#94a3b8';
  ctx.font = "600 15px 'JetBrains Mono', monospace";
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  for (let i = 0; i <= xCols; i += 2) {
    const tVal = Math.round((i / xCols) * MAX_TIME_US);
    const x = pad.left + (i / xCols) * pw;
    ctx.fillText(`${tVal}`, x, pad.top + ph + 8);
  }
  ctx.fillStyle = '#cbd5e1';
  ctx.font = "600 16px 'Inter', sans-serif";
  ctx.fillText('Echo Time t (µs)', pad.left + pw * 0.5, h - 24);

  // Top soft-tissue equivalent depth scale (d = ct/2, c=1540 m/s)
  ctx.fillStyle = '#7dd3fc';
  ctx.font = "600 14px 'JetBrains Mono', monospace";
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  for (let d = 0; d <= 12; d += 2) {
    const tEquiv = ((2 * d * 0.01) / 1540) * 1e6;
    if (tEquiv > MAX_TIME_US) continue;
    const x = pad.left + (tEquiv / MAX_TIME_US) * pw;
    ctx.fillText(`${d}cm`, x, pad.top - 6);
  }

  // Y-axis ticks
  ctx.fillStyle = '#94a3b8';
  ctx.font = "600 14px 'JetBrains Mono', monospace";
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  for (let j = 0; j <= yRows; j += 1) {
    const pct = Math.round(((yRows - j) / yRows) * 100);
    const y = pad.top + (j / yRows) * ph;
    ctx.fillText(`${pct}%`, pad.left - 8, y);
  }
}

function drawAScanMonitor(ctx, w, h, bgCanvas, physics, simTimeUs) {
  ctx.drawImage(bgCanvas, 0, 0, w, h);

  const pad = { left: 66, right: 26, top: 88, bottom: 64 };
  const pw = w - pad.left - pad.right;
  const ph = h - pad.top - pad.bottom;
  const toX = (tUs) => pad.left + (clamp(tUs, 0, MAX_TIME_US) / MAX_TIME_US) * pw;
  const toY = (amp) => pad.top + ph - clamp(amp, 0, 1.0) * ph;

  // Header readouts
  ctx.font = "700 19px 'JetBrains Mono', monospace";
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#38bdf8';
  ctx.fillText(`A-SCAN  ${physics.freqMHz.toFixed(1)} MHz`, 18, 28);

  ctx.font = "600 15px 'JetBrains Mono', monospace";
  ctx.textAlign = 'center';
  ctx.fillStyle = physics.tgc ? '#34d399' : '#64748b';
  ctx.fillText(physics.tgc ? 'TGC: ON' : 'TGC: OFF', w * 0.56, 28);

  ctx.textAlign = 'right';
  ctx.fillStyle = physics.couplingGel ? '#34d399' : '#f87171';
  ctx.fillText(physics.couplingGel ? 'GEL COUPLED' : 'AIR GAP! 99.9% REFL', w - 18, 28);

  // Optional TGC gain slope overlay
  if (physics.tgc && physics.couplingGel) {
    ctx.save();
    ctx.strokeStyle = 'rgba(52, 211, 153, 0.36)';
    ctx.lineWidth = 2;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    for (let i = 0; i <= 40; i += 1) {
      const u = i / 40;
      const tUs = u * MAX_TIME_US;
      const dEquiv = (1540 * tUs * 1e-6) * 50; // cm
      const gNorm = clamp(Math.log10(1 + (Math.pow(10, (0.58 * physics.freqMHz * dEquiv) / 20) - 1) * 0.25) / 1.4, 0.08, 0.92);
      const px = toX(tUs);
      const py = toY(gNorm);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.restore();
  }

  // Raw uncompensated ghost trace when TGC is ON
  if (physics.tgc && physics.couplingGel) {
    ctx.save();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    const nPts = 260;
    for (let i = 0; i <= nPts; i += 1) {
      const tUs = (i / nPts) * MAX_TIME_US;
      const amp = evalAScanTrace(physics, tUs, false);
      const px = toX(tUs);
      const py = toY(amp);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.restore();
  }

  // Main phosphor A-scan RF-enveloped voltage trace
  const samples = 360;
  ctx.save();
  ctx.beginPath();
  ctx.rect(pad.left, pad.top, pw, ph);
  ctx.clip();

  // Soft translucent fill under spikes
  ctx.beginPath();
  ctx.moveTo(toX(0), toY(0));
  for (let i = 0; i <= samples; i += 1) {
    const tUs = (i / samples) * MAX_TIME_US;
    const amp = evalAScanTrace(physics, tUs, physics.tgc);
    ctx.lineTo(toX(tUs), toY(amp));
  }
  ctx.lineTo(toX(MAX_TIME_US), toY(0));
  ctx.closePath();
  ctx.fillStyle = physics.couplingGel ? 'rgba(52, 211, 153, 0.16)' : 'rgba(248, 113, 113, 0.18)';
  ctx.fill();

  // Outer phosphor glow
  ctx.strokeStyle = physics.couplingGel ? 'rgba(52, 255, 175, 0.36)' : 'rgba(248, 113, 113, 0.42)';
  ctx.lineWidth = 6.5;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  for (let i = 0; i <= samples; i += 1) {
    const tUs = (i / samples) * MAX_TIME_US;
    const amp = evalAScanTrace(physics, tUs, physics.tgc);
    const px = toX(tUs);
    const py = toY(amp);
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();

  // Crisp bright core line
  ctx.strokeStyle = physics.couplingGel ? '#4ade80' : '#f87171';
  ctx.lineWidth = 2.4;
  ctx.stroke();

  // Live animated sweep cursor synchronized with 3D returning pulses
  const sweepX = toX(simTimeUs);
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.72)';
  ctx.lineWidth = 2;
  ctx.setLineDash([5, 4]);
  ctx.beginPath();
  ctx.moveTo(sweepX, pad.top);
  ctx.lineTo(sweepX, pad.top + ph);
  ctx.stroke();
  ctx.setLineDash([]);

  // Echo peak callout dots & labels
  for (let i = 0; i < physics.echoes.length; i += 1) {
    const e = physics.echoes[i];
    const amp = physics.tgc ? e.dispAmp : e.rawAmp;
    if (!e.isEntry && amp < 0.03) continue;
    const px = toX(e.timeUs);
    const py = toY(amp);
    const hitGlow = Math.abs(simTimeUs - e.timeUs) < 7.5;

    ctx.fillStyle = e.colorHex;
    ctx.beginPath();
    ctx.arc(px, py, hitGlow ? 7.5 : 4.5, 0, Math.PI * 2);
    ctx.fill();

    if (hitGlow) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // Peak label badge
    const lbl = e.isTarget
      ? `${e.shortName} (${e.timeUs.toFixed(0)}µs)`
      : e.shortName;
    ctx.font = e.isTarget ? "700 15px 'JetBrains Mono', monospace" : "600 13px 'JetBrains Mono', monospace";
    ctx.textAlign = px > pad.left + pw * 0.8 ? 'right' : px < pad.left + 44 ? 'left' : 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillStyle = e.colorHex;
    const ly = Math.max(pad.top + 18, py - 9);
    ctx.fillText(lbl, px, ly);
  }

  // Prominent air-gap warning banner inside screen if coupling gel is OFF
  if (!physics.couplingGel) {
    const bw = 420;
    const bh = 74;
    const bx = pad.left + pw * 0.5 - bw * 0.5 + 30;
    const by = pad.top + ph * 0.34;
    ctx.fillStyle = 'rgba(127, 29, 29, 0.88)';
    ctx.strokeStyle = '#f87171';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fecaca';
    ctx.font = "700 20px 'JetBrains Mono', monospace";
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('99.9% AIR-GAP REFLECTION', bx + bw * 0.5, by + 26);
    ctx.fillStyle = '#fca5a5';
    ctx.font = "600 14px 'Inter', sans-serif";
    ctx.fillText('Apply Coupling Gel to transmit echoes into tissue', bx + bw * 0.5, by + 52);
  }

  ctx.restore();

  // Target summary footer readout
  if (physics.targetEcho && physics.couplingGel) {
    const te = physics.targetEcho;
    ctx.fillStyle = '#fbbf24';
    ctx.font = "700 15px 'JetBrains Mono', monospace";
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText(
      `TARGET: d = ${te.depthCm.toFixed(1)} cm · t = ${te.timeUs.toFixed(1)} µs · α = ${(te.alpha * 100).toFixed(2)}%`,
      w - 22,
      h - 22
    );
  }
}

// ─── Experiment Module Export ────────────────────────────────────────
export default {
  id: 'ultrasoundAScan',
  title: 'Ultrasound A-Scan (Pulse-Echo & Impedance)',
  shortTitle: 'Ultrasound A-Scan',
  formulaPreview: 'Z = ρc, d = ct / 2',
  description:
    'Fire single-beam ultrasonic pulses into layered anatomical tissue to measure boundary depths via d = ct/2, compare acoustic impedance reflection α = [(Z₂−Z₁)/(Z₂+Z₁)]², and see why coupling gel eliminates 99.9% air-gap reflection.',
  benchChip: 'A-Scan Depth: 0 to 12 cm',
  hideLabTable: false,
  iconSvg: `<svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="2" y1="13.5" x2="16" y2="13.5"/><path d="M2.5 13.5 L4.2 13.5 L5.2 4.5 L6.2 13.5 L9.4 13.5 L10.3 7.5 L11.2 13.5 L13.4 13.5 L14.3 5.5 L15.2 13.5"/><rect x="7" y="1.5" width="4" height="2" rx="0.6"/></svg>`,
  cameraPreset: {
    pos3D: [0.5, 5.1, 13.9],
    target3D: [0.45, 2.45, 0.0],
    view2D: 'side',
    orthoHeight: 8.6,
    target2D: [0.45, 2.45, 0.0],
  },
  defaultParams: {
    anatomy: 'abdomen',
    couplingGel: true,
    freqMHz: 5.0,
    targetDepth: 5.5,
    tgc: false,
    paused: false,
  },
  controls: [
    {
      type: 'segmented',
      key: 'anatomy',
      label: 'Anatomical Target',
      options: [
        { value: 'abdomen', label: 'Abdomen' },
        { value: 'eye', label: 'Human Eye' },
        { value: 'brain', label: 'Brain Midline' },
      ],
      hint: 'Switch between abdominal layers, ocular biometry, and echoencephalography',
    },
    {
      type: 'toggle',
      key: 'couplingGel',
      label: 'Apply Coupling Gel',
      hint: 'Replaces trapped air (Z ≈ 430 Rayl) with impedance-matched gel',
    },
    {
      type: 'range',
      key: 'freqMHz',
      label: 'Transducer Frequency f',
      min: 2.0,
      max: 12.0,
      step: 0.5,
      unit: 'MHz',
      decimals: 1,
      hint: 'Higher frequency sharpens pulses but increases exponential tissue attenuation',
    },
    {
      type: 'range',
      key: 'targetDepth',
      label: 'Target Boundary Depth d',
      min: 2.5,
      max: 9.0,
      step: 0.1,
      unit: 'cm',
      decimals: 1,
      hint: 'Adjust organ / retina / midline depth (or drag gold marker on cutaway!)',
    },
    {
      type: 'toggle',
      key: 'tgc',
      label: 'Time-Gain Compensation (TGC)',
      hint: 'Applies depth-dependent receiver amplification to boost weak deep echoes',
    },
    {
      type: 'toggle',
      key: 'paused',
      label: 'Pause Pulse Animation',
      hint: 'Freeze travelling wavelets mid-flight for inspection',
    },
  ],

  _state: null,

  init(parentGroup, ui) {
    const root = new THREE.Group();
    root.name = 'ultrasoundAScanRoot';
    parentGroup.add(root);

    const labels = new Map();
    const darkMat = makeAnodizedMat(0x182234, 0.42, 0.72);
    const slateMat = makeAnodizedMat(0x243247, 0.38, 0.62);
    const chromeMat = makeMetalMat(0xcbd5e1, 0.22, 0.90);
    const brassMat = makeBrassMat(0xd4a950);
    const ceramicMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.28, metalness: 0.15 });
    const glassFrameMat = makeGlassMat({ color: 0xbce8ff, opacity: 0.22, roughness: 0.08, transmission: 0.78 });

    // ─── 1. Vertical Laboratory Gantry & Specimen Pedestal (x = -2.35) ──
    const benchGroup = new THREE.Group();
    root.add(benchGroup);

    const basePlate = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.18, 2.7), darkMat);
    basePlate.position.set(COL_X - 0.35, 0.09, COL_Z);
    basePlate.castShadow = true;
    basePlate.receiveShadow = true;
    benchGroup.add(basePlate);

    const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(COL_RADIUS + 0.12, COL_RADIUS + 0.18, 0.26, 36), slateMat);
    pedestal.position.set(COL_X, 0.29, COL_Z);
    pedestal.castShadow = true;
    benchGroup.add(pedestal);

    // Gantry vertical post & horizontal boom arm
    const gantryPost = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 5.4, 18), chromeMat);
    gantryPost.position.set(COL_X - 1.78, 2.86, -0.35);
    gantryPost.castShadow = true;
    benchGroup.add(gantryPost);

    const gantryBaseCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.25, 0.22, 20), darkMat);
    gantryBaseCollar.position.set(COL_X - 1.78, 0.28, -0.35);
    benchGroup.add(gantryBaseCollar);

    const gantryClamp = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.34, 0.36), darkMat);
    gantryClamp.position.set(COL_X - 1.78, 4.92, -0.35);
    benchGroup.add(gantryClamp);

    const thumbScrew = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.26, 14), brassMat);
    thumbScrew.rotation.z = Math.PI / 2;
    thumbScrew.position.set(COL_X - 2.02, 4.92, -0.35);
    benchGroup.add(thumbScrew);

    const boomArm = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.14, 0.16), chromeMat);
    boomArm.position.set(COL_X - 0.88, 4.92, -0.18);
    boomArm.castShadow = true;
    benchGroup.add(boomArm);

    const probeCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.24, 24), darkMat);
    probeCollar.position.set(COL_X, 4.92, COL_Z);
    benchGroup.add(probeCollar);

    // Calibrated depth scale bar (0 to 12 cm) beside left side of cutaway column
    const rulerBar = new THREE.Mesh(new THREE.BoxGeometry(0.08, COL_H + 0.12, 0.06), slateMat);
    rulerBar.position.set(COL_X - COL_RADIUS - 0.28, (COL_TOP_Y + COL_BOT_Y) * 0.5, 0.08);
    benchGroup.add(rulerBar);

    const tickMatMajor = new THREE.MeshBasicMaterial({ color: 0x7dd3fc, toneMapped: false });
    const tickMatMinor = new THREE.MeshBasicMaterial({ color: 0x64748b, toneMapped: false });
    const majorTickGeom = new THREE.BoxGeometry(0.18, 0.025, 0.04);
    const minorTickGeom = new THREE.BoxGeometry(0.10, 0.018, 0.03);
    for (let cm = 0; cm <= 12; cm += 1) {
      const isMajor = cm % 2 === 0;
      const tick = new THREE.Mesh(isMajor ? majorTickGeom : minorTickGeom, isMajor ? tickMatMajor : tickMatMinor);
      tick.position.set(COL_X - COL_RADIUS - 0.18, depthToY(cm), 0.10);
      benchGroup.add(tick);
    }

    // ─── 2. Cutaway Layered Tissue Column (Pooled 6 Layers) ──────────
    const columnGroup = new THREE.Group();
    root.add(columnGroup);

    // Outer acrylic back retaining rings at top & bottom
    const topRim = new THREE.Mesh(
      new THREE.TorusGeometry(COL_RADIUS + 0.03, 0.032, 10, 36, Math.PI),
      glassFrameMat
    );
    topRim.rotation.x = Math.PI / 2;
    topRim.rotation.z = Math.PI;
    topRim.position.set(COL_X, COL_TOP_Y + 0.01, COL_Z);
    columnGroup.add(topRim);

    // Half-cylinder geometry (curved back wall in -Z, flat cutaway at z = 0)
    const halfCylGeom = new THREE.CylinderGeometry(COL_RADIUS, COL_RADIUS, 1.0, 36, 1, false, Math.PI * 0.5, Math.PI);
    const cutawayFaceGeom = new THREE.PlaneGeometry(COL_RADIUS * 2.0, 1.0);
    const ifBarGeom = new THREE.BoxGeometry(COL_RADIUS * 2.02, 0.032, 0.06);

    const layerPool = [];
    for (let i = 0; i < MAX_LAYERS; i += 1) {
      const mat = new THREE.MeshStandardMaterial({
        color: 0xb43b44,
        roughness: 0.52,
        metalness: 0.06,
      });
      const faceMat = new THREE.MeshStandardMaterial({
        color: 0xc24952,
        roughness: 0.44,
        metalness: 0.05,
        side: THREE.DoubleSide,
      });

      const grp = new THREE.Group();
      grp.position.set(COL_X, COL_BOT_Y, COL_Z);
      const backMesh = new THREE.Mesh(halfCylGeom, mat);
      backMesh.castShadow = true;
      backMesh.receiveShadow = true;
      const frontMesh = new THREE.Mesh(cutawayFaceGeom, faceMat);
      frontMesh.position.z = 0.004;
      grp.add(backMesh, frontMesh);
      columnGroup.add(grp);

      const barMat = new THREE.MeshBasicMaterial({
        color: 0x34d399,
        transparent: true,
        opacity: 0.85,
        toneMapped: false,
      });
      const barMesh = new THREE.Mesh(ifBarGeom, barMat);
      barMesh.position.set(COL_X, COL_TOP_Y, 0.04);
      columnGroup.add(barMesh);

      layerPool.push({ grp, mat, faceMat, barMesh, barMat, baseBarOpacity: 0.72 });
    }

    // Translucent vertical 1D ultrasound beam guide ribbon on cutaway face
    const beamAxisMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.14,
      side: THREE.DoubleSide,
      depthWrite: false,
      toneMapped: false,
    });
    const beamAxisMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.46, COL_H), beamAxisMat);
    beamAxisMesh.position.set(COL_X, (COL_TOP_Y + COL_BOT_Y) * 0.5, 0.055);
    columnGroup.add(beamAxisMesh);

    // Anatomy-specific internal cutaway accents (pre-allocated, toggled in update)
    const eyeAccentGroup = new THREE.Group();
    const lensDisc = new THREE.Mesh(
      new THREE.SphereGeometry(0.55, 24, 16),
      new THREE.MeshPhysicalMaterial({
        color: 0xfde68a,
        roughness: 0.12,
        transmission: 0.55,
        transparent: true,
        opacity: 0.72,
      })
    );
    lensDisc.scale.set(1.35, 0.24, 0.45);
    lensDisc.position.set(COL_X, depthToY(1.45), 0.04);
    eyeAccentGroup.add(lensDisc);
    columnGroup.add(eyeAccentGroup);

    const brainAccentGroup = new THREE.Group();
    const falxBand = new THREE.Mesh(
      new THREE.BoxGeometry(COL_RADIUS * 2.04, 0.055, 0.08),
      makeEmissiveMat(0xfbbf24, 0.85, 0.3)
    );
    falxBand.position.set(COL_X, depthToY(5.5), 0.04);
    brainAccentGroup.add(falxBand);
    columnGroup.add(brainAccentGroup);

    const abdomenAccentGroup = new THREE.Group();
    const organCapsuleBand = new THREE.Mesh(
      new THREE.BoxGeometry(COL_RADIUS * 2.04, 0.05, 0.07),
      makeEmissiveMat(0xfbbf24, 0.75, 0.35)
    );
    organCapsuleBand.position.set(COL_X, depthToY(5.5), 0.04);
    abdomenAccentGroup.add(organCapsuleBand);
    columnGroup.add(abdomenAccentGroup);

    // ─── 3. Coupling Gel Layer vs. Air Gap (y = 4.02 to 4.18) ─────────
    const gelGroup = new THREE.Group();
    gelGroup.position.set(COL_X, COL_TOP_Y + 0.08, COL_Z);
    const gelBlob = new THREE.Mesh(
      new THREE.CylinderGeometry(0.68, 0.86, 0.16, 32),
      makeGlassMat({ color: 0x38bdf8, opacity: 0.62, roughness: 0.06, transmission: 0.72 })
    );
    const gelGlowRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.76, 0.028, 10, 32),
      new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.78, toneMapped: false })
    );
    gelGlowRing.rotation.x = Math.PI / 2;
    gelGlowRing.position.y = -0.05;
    gelGroup.add(gelBlob, gelGlowRing);
    root.add(gelGroup);

    const airGapGroup = new THREE.Group();
    airGapGroup.position.set(COL_X, COL_TOP_Y + 0.08, COL_Z);
    const airSlabMat = new THREE.MeshBasicMaterial({
      color: 0xef4444,
      transparent: true,
      opacity: 0.42,
      toneMapped: false,
      depthWrite: false,
    });
    const airSlab = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.84, 0.15, 28), airSlabMat);
    const airRingMat = new THREE.MeshBasicMaterial({
      color: 0xf87171,
      transparent: true,
      opacity: 0.95,
      toneMapped: false,
    });
    const airRing = new THREE.Mesh(new THREE.TorusGeometry(0.84, 0.036, 10, 32), airRingMat);
    airRing.rotation.x = Math.PI / 2;
    airRing.position.y = -0.07;
    airGapGroup.add(airSlab, airRing);
    root.add(airGapGroup);

    // ─── 4. Single-Element Piezoelectric Transducer Probe ────────────
    const probeGroup = new THREE.Group();
    probeGroup.position.set(COL_X, COL_TOP_Y + 0.17, COL_Z);
    root.add(probeGroup);

    // Acoustic matching face
    const matchFace = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.38, 0.10, 28), ceramicMat);
    matchFace.position.y = 0.05;
    probeGroup.add(matchFace);

    // Glowing Piezoelectric PZT Crystal (visible inside cutaway collar!)
    const pztMat = makeEmissiveMat(0x38bdf8, 0.9, 0.2);
    const pztCrystal = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.31, 0.16, 28), pztMat);
    pztCrystal.position.y = 0.19;
    probeGroup.add(pztCrystal);

    // Lower metallic housing bezel + upper ergonomic body
    const probeBody = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.35, 0.78, 28), darkMat);
    probeBody.position.y = 0.66;
    probeBody.castShadow = true;
    probeGroup.add(probeBody);

    const probeRing = new THREE.Mesh(new THREE.TorusGeometry(0.325, 0.026, 10, 28), chromeMat);
    probeRing.rotation.x = Math.PI / 2;
    probeRing.position.y = 0.32;
    probeGroup.add(probeRing);

    const probeTopCap = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.26, 0.22, 20), slateMat);
    probeTopCap.position.y = 1.15;
    probeGroup.add(probeTopCap);

    const bncTop = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.20, 16), brassMat);
    bncTop.position.y = 1.34;
    probeGroup.add(bncTop);

    // Flexible coaxial cable routing cleanly from probe to bedside oscilloscope
    const cableCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(COL_X, COL_TOP_Y + 1.58, COL_Z),
      new THREE.Vector3(COL_X + 0.35, COL_TOP_Y + 2.02, -0.45),
      new THREE.Vector3(0.15, 3.85, -0.95),
      new THREE.Vector3(0.42, 1.55, -0.55),
      new THREE.Vector3(0.58, 0.92, 0.18),
    ]);
    const cableMesh = new THREE.Mesh(
      new THREE.TubeGeometry(cableCurve, 44, 0.045, 10, false),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.72, metalness: 0.15 })
    );
    cableMesh.castShadow = true;
    root.add(cableMesh);

    // ─── 5. Draggable 3D Depth Marker Handle ─────────────────────────
    const depthHandleGroup = new THREE.Group();
    depthHandleGroup.position.set(COL_X + COL_RADIUS + 0.42, depthToY(5.5), 0.16);
    const dragMarker = createDragHandle(0xfbbf24, 0.21);
    const pointerShaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, 0.025, 0.42, 10),
      makeEmissiveMat(0xfbbf24, 0.8, 0.2)
    );
    pointerShaft.rotation.z = Math.PI / 2;
    pointerShaft.position.x = -0.22;
    depthHandleGroup.add(dragMarker, pointerShaft);
    root.add(depthHandleGroup);

    // ─── 6. Pooled Animated Incident & Returning Wavelets (Zero-GC!) ─
    // Downward incident pulse packet (3 closely-spaced glowing arcs)
    const downPacketGroup = new THREE.Group();
    downPacketGroup.position.set(COL_X, COL_TOP_Y, 0.12);
    const downArcMats = [];
    const downArcGeom = new THREE.BoxGeometry(0.84, 0.052, 0.04);
    for (let k = 0; k < 3; k += 1) {
      const m = new THREE.MeshBasicMaterial({
        color: k === 1 ? 0x7dd3fc : 0x38bdf8,
        transparent: true,
        opacity: k === 1 ? 0.95 : 0.58,
        toneMapped: false,
        depthWrite: false,
      });
      const arc = new THREE.Mesh(downArcGeom, m);
      arc.position.y = (k - 1) * 0.075;
      arc.scale.x = k === 1 ? 1.0 : 0.76;
      downPacketGroup.add(arc);
      downArcMats.push(m);
    }
    root.add(downPacketGroup);

    // Upward returning echo wavelets (1 per possible interface, pooled)
    const echoWavelets = [];
    const echoGeom = new THREE.BoxGeometry(0.76, 0.056, 0.045);
    for (let i = 0; i < MAX_ECHO_WAVELETS; i += 1) {
      const grp = new THREE.Group();
      grp.position.set(COL_X, COL_TOP_Y, 0.16);
      grp.visible = false;
      const mat = new THREE.MeshBasicMaterial({
        color: 0x34d399,
        transparent: true,
        opacity: 0.9,
        toneMapped: false,
        depthWrite: false,
      });
      const mainBar = new THREE.Mesh(echoGeom, mat);
      const trailBar = new THREE.Mesh(echoGeom, mat);
      trailBar.position.y = -0.07;
      trailBar.scale.set(0.72, 0.65, 1);
      grp.add(mainBar, trailBar);
      root.add(grp);
      echoWavelets.push({ grp, mat });
    }

    // ─── 7. Right-Side 3D Bedside A-Scan Oscilloscope Monitor (x=+3.15) ─
    const monX = 3.15;
    const monGroup = new THREE.Group();
    monGroup.position.set(monX, LAB_CONSTANTS.TABLE_Y, 0);
    root.add(monGroup);

    // Pedestal stand
    const monFoot = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.16, 1.9), darkMat);
    monFoot.position.y = 0.08;
    monFoot.castShadow = true;
    monFoot.receiveShadow = true;
    monGroup.add(monFoot);

    const monNeck = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.42, 0.62), slateMat);
    monNeck.position.set(0, 0.34, -0.1);
    monGroup.add(monNeck);

    // Main clinical monitor chassis
    const monChassis = new THREE.Mesh(new THREE.BoxGeometry(5.15, 3.65, 1.05), slateMat);
    monChassis.position.set(0, 2.34, -0.08);
    monChassis.castShadow = true;
    monChassis.receiveShadow = true;
    monGroup.add(monChassis);

    const monBezel = new THREE.Mesh(new THREE.BoxGeometry(4.82, 3.22, 0.08), darkMat);
    monBezel.position.set(0, 2.42, 0.44);
    monGroup.add(monBezel);

    // Front control knobs & BNC input port on lower right/left bezel
    const knobGeom = new THREE.CylinderGeometry(0.11, 0.12, 0.14, 18);
    for (let k = 0; k < 4; k += 1) {
      const knob = new THREE.Mesh(knobGeom, k === 0 ? brassMat : chromeMat);
      knob.rotation.x = Math.PI / 2;
      knob.position.set(-1.6 + k * 0.65, 0.72, 0.49);
      monGroup.add(knob);
    }

    const bncJack = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.18, 16), brassMat);
    bncJack.rotation.z = Math.PI / 2;
    bncJack.position.set(-2.60, 0.92, 0.18);
    monGroup.add(bncJack);

    const statusLedMat = makeEmissiveMat(0x34d399, 1.0, 0.2);
    const statusLed = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 12), statusLedMat);
    statusLed.position.set(2.15, 0.72, 0.49);
    monGroup.add(statusLed);

    // High-resolution live CanvasTexture screen (768 x 512)
    const screenW = 768;
    const screenH = 512;
    const bgCanvas = document.createElement('canvas');
    bgCanvas.width = screenW;
    bgCanvas.height = screenH;
    renderMonitorStaticBg(bgCanvas.getContext('2d'), screenW, screenH);

    const screenCanvas = document.createElement('canvas');
    screenCanvas.width = screenW;
    screenCanvas.height = screenH;
    const screenCtx = screenCanvas.getContext('2d');
    const screenTexture = new THREE.CanvasTexture(screenCanvas);
    screenTexture.colorSpace = THREE.SRGBColorSpace;
    screenTexture.minFilter = THREE.LinearFilter;

    const screenMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(4.56, 2.96),
      new THREE.MeshBasicMaterial({ map: screenTexture, toneMapped: false })
    );
    screenMesh.position.set(0, 2.45, 0.495);
    monGroup.add(screenMesh);

    this._state = {
      root,
      ui,
      labels,
      params: { ...this.defaultParams },
      physics: null,
      layerPool,
      beamAxisMat,
      eyeAccentGroup,
      lensDisc,
      brainAccentGroup,
      falxBand,
      abdomenAccentGroup,
      organCapsuleBand,
      gelGroup,
      airGapGroup,
      airSlabMat,
      airRingMat,
      pztMat,
      statusLedMat,
      depthHandleGroup,
      downPacketGroup,
      downArcMats,
      echoWavelets,
      bgCanvas,
      screenCanvas,
      screenCtx,
      screenTexture,
      pulseTime: 0.45,
      lastDrawTime: -1,
    };
  },

  update(params) {
    const st = this._state;
    if (!st) return;
    st.params = { ...params };

    const physics = computeAScanPhysics(params);
    st.physics = physics;

    const { layers, echoes, entryAlpha, targetEcho, couplingGel, freqMHz, tgc } = physics;

    // 1. Update pooled cutaway tissue layers & boundary highlight bars
    for (let i = 0; i < MAX_LAYERS; i += 1) {
      const slot = st.layerPool[i];
      if (i >= layers.length) {
        slot.grp.visible = false;
        slot.barMesh.visible = false;
        continue;
      }
      const L = layers[i];
      const matDef = MATERIALS[L.key] || MATERIALS.softTissue;
      const yTop = depthToY(L.d0);
      const yBot = depthToY(L.d1);
      const h = Math.max(0.03, yTop - yBot);

      slot.grp.visible = true;
      slot.grp.position.set(COL_X, (yTop + yBot) * 0.5, COL_Z);
      slot.grp.scale.set(1, h, 1);
      slot.mat.color.setHex(matDef.color);
      slot.faceMat.color.setHex(matDef.color).offsetHSL(0, 0.04, 0.05);

      // Bottom interface bar for layer i (if not last layer)
      if (i < layers.length - 1) {
        const echoObj = echoes[i + 1];
        slot.barMesh.visible = true;
        slot.barMesh.position.set(COL_X, yBot, 0.045);
        slot.barMat.color.setHex(echoObj ? echoObj.colorNum : 0x34d399);
        slot.baseBarOpacity = echoObj && echoObj.isTarget ? 0.95 : 0.65;
        slot.barMat.opacity = slot.baseBarOpacity;
      } else {
        slot.barMesh.visible = false;
      }
    }

    // 2. Anatomy-specific visual accents & depth handle
    const targetY = depthToY(params.targetDepth);
    st.eyeAccentGroup.visible = params.anatomy === 'eye';
    st.brainAccentGroup.visible = params.anatomy === 'brain';
    st.abdomenAccentGroup.visible = params.anatomy === 'abdomen';
    st.falxBand.position.y = targetY;
    st.organCapsuleBand.position.y = targetY;
    st.depthHandleGroup.position.y = targetY;

    // 3. Coupling Gel vs. Air Gap visuals
    st.gelGroup.visible = couplingGel;
    st.airGapGroup.visible = !couplingGel;
    st.beamAxisMat.color.setHex(couplingGel ? 0x38bdf8 : 0xef4444);
    st.beamAxisMat.opacity = couplingGel ? 0.14 : 0.05;
    st.statusLedMat.color.setHex(couplingGel ? 0x34d399 : 0xf87171);
    st.statusLedMat.emissive.setHex(couplingGel ? 0x34d399 : 0xf87171);

    // 4. Crisp floating 3D labels
    setDynamicLabel(
      st.labels,
      st.root,
      'probe',
      `Transducer (${freqMHz.toFixed(1)} MHz)`,
      new THREE.Vector3(COL_X, COL_TOP_Y + 1.88, 0.25),
      { fontSize: 28, color: '#7dd3fc', scale: 0.0105 }
    );
    setDynamicLabel(
      st.labels,
      st.root,
      'coupling',
      couplingGel ? 'Coupling Gel (Z = 1.53)' : 'AIR GAP! 99.9% Reflected',
      new THREE.Vector3(COL_X + 1.72, COL_TOP_Y + 0.14, 0.25),
      {
        fontSize: 26,
        color: couplingGel ? '#34d399' : '#fca5a5',
        borderColor: couplingGel ? 'rgba(52,211,153,0.45)' : 'rgba(248,113,113,0.75)',
        scale: 0.010,
      }
    );
    setDynamicLabel(
      st.labels,
      st.root,
      'target',
      `${physics.model.targetLabel} · d = ${Number(params.targetDepth).toFixed(1)} cm`,
      new THREE.Vector3(COL_X + COL_RADIUS + 1.55, targetY, 0.25),
      {
        fontSize: 26,
        color: '#fde68a',
        borderColor: 'rgba(251,191,36,0.55)',
        scale: 0.010,
      }
    );
    setDynamicLabel(
      st.labels,
      st.root,
      'depthTop',
      '0 cm',
      new THREE.Vector3(COL_X - COL_RADIUS - 0.62, COL_TOP_Y, 0.15),
      { fontSize: 22, color: '#94a3b8', bg: 'rgba(8,13,24,0.65)', scale: 0.009 }
    );
    setDynamicLabel(
      st.labels,
      st.root,
      'depthBot',
      '12 cm',
      new THREE.Vector3(COL_X - COL_RADIUS - 0.66, COL_BOT_Y, 0.15),
      { fontSize: 22, color: '#94a3b8', bg: 'rgba(8,13,24,0.65)', scale: 0.009 }
    );
    setDynamicLabel(
      st.labels,
      st.root,
      'monitor',
      'A-Scan Oscilloscope',
      new THREE.Vector3(3.15, 4.46, 0.3),
      { fontSize: 28, color: '#e2e8f0', scale: 0.0105 }
    );

    // 5. Render initial monitor frame immediately
    const simTimeUs = ((st.pulseTime % CYCLE_SECONDS) / CYCLE_SECONDS) * MAX_TIME_US;
    drawAScanMonitor(st.screenCtx, st.screenCanvas.width, st.screenCanvas.height, st.bgCanvas, physics, simTimeUs);
    st.screenTexture.needsUpdate = true;

    // 6. Update HUD
    const entryPct = entryAlpha * 100;
    const targetPct = targetEcho ? targetEcho.alpha * 100 : 0;
    const targetTimeUs = targetEcho ? targetEcho.timeUs : 0;

    st.ui.setHUD({
      formulaLatex: 'Z = \\rho c,\\; \\alpha = \\left(\\frac{Z_2-Z_1}{Z_2+Z_1}\\right)^2,\\; d = \\frac{ct}{2}',
      formulaText: 'Z = ρc, α = [(Z₂−Z₁)/(Z₂+Z₁)]², d = ct / 2',
      metrics: [
        {
          label: 'Entry Reflection α_entry',
          value: `${entryPct > 99 ? entryPct.toFixed(2) : entryPct.toFixed(2)}%`,
          tone: couplingGel ? 'emerald' : 'rose',
        },
        {
          label: 'Target Depth d',
          value: `${Number(params.targetDepth).toFixed(1)} cm`,
          tone: 'amber',
        },
        {
          label: 'Round-Trip Time t',
          value: `${targetTimeUs.toFixed(1)} µs`,
          tone: 'accent',
        },
        {
          label: 'Target Boundary α',
          value: `${targetPct.toFixed(2)}%`,
          tone: targetPct > 4 ? 'amber' : 'accent',
        },
      ],
      badge: couplingGel
        ? { text: 'Coupled (Gel Active)', tone: 'good' }
        : { text: '99.9% Air-Gap Reflection!', tone: 'alert' },
      note: !couplingGel
        ? 'Air (Z ≈ 430 Rayl) vs. tissue (Z ≈ 1.6×10⁶ Rayl) reflects 99.9% at entry — apply Coupling Gel to see deep echoes.'
        : tgc
          ? `TGC boosts deep echoes exponentially; pulse returns from ${physics.model.targetLabel} (${Number(params.targetDepth).toFixed(1)} cm) in ${targetTimeUs.toFixed(1)} µs.`
          : `At ${freqMHz.toFixed(1)} MHz, deeper echoes attenuate faster — toggle TGC to equalize echo heights across depth.`,
    });

    // 7. Update Lab Graph (1D A-Scan Trace + Acoustic Impedance Reference Table)
    const tracePts = [];
    const rawPts = [];
    const nPlot = 240;
    for (let i = 0; i <= nPlot; i += 1) {
      const tUs = (i / nPlot) * MAX_TIME_US;
      tracePts.push({ x: tUs, y: evalAScanTrace(physics, tUs, tgc) });
      if (tgc && couplingGel) {
        rawPts.push({ x: tUs, y: evalAScanTrace(physics, tUs, false) });
      }
    }

    const guides = [];
    for (let i = 1; i < echoes.length; i += 1) {
      const e = echoes[i];
      if (!couplingGel && !e.isTarget) continue;
      guides.push({
        x: e.timeUs,
        label: e.isTarget ? `${e.shortName} ${e.depthCm.toFixed(1)}cm` : e.shortName,
        color: e.isTarget ? '#fbbf24' : 'rgba(148, 163, 184, 0.55)',
        dash: e.isTarget ? [4, 2] : [2, 4],
      });
    }

    const series = [];
    if (rawPts.length > 1) {
      series.push({
        points: rawPts,
        color: 'rgba(148, 163, 184, 0.5)',
        width: 1.3,
        dash: [4, 3],
      });
    }
    series.push({
      points: tracePts,
      color: couplingGel ? '#34d399' : '#f87171',
      width: 2.0,
      fill: couplingGel ? 'rgba(52, 211, 153, 0.14)' : 'rgba(248, 113, 113, 0.15)',
    });

    const targetDispAmp = targetEcho ? (tgc ? targetEcho.dispAmp : targetEcho.rawAmp) : 0;

    st.ui.setGraph({
      title: '1D A-Scan Oscilloscope Trace',
      subtitle: `${physics.model.presetLabel} · ${freqMHz.toFixed(1)} MHz · ${tgc ? 'TGC On' : 'Raw Echo'}`,
      xLabel: 'Round-Trip Echo Time t (µs)',
      yLabel: 'Echo Amplitude (norm.)',
      xMin: 0,
      xMax: MAX_TIME_US,
      yMin: 0,
      yMax: 1.05,
      xTicks: 5,
      yTicks: 4,
      formatX: (v) => `${Math.round(v)}`,
      formatY: (v) => v.toFixed(2),
      series,
      guides,
      currentPoint: {
        x: targetTimeUs,
        y: targetDispAmp,
        color: '#fbbf24',
      },
      badgeText: couplingGel
        ? `d = ct/2 → ${Number(params.targetDepth).toFixed(1)} cm @ ${targetTimeUs.toFixed(1)} µs`
        : 'AIR GAP: 99.9% Reflected at t = 0 µs',
      table: {
        title: 'Acoustic Impedance Reference (Z = ρc)',
        headers: ['Medium', 'c (m/s)', 'Z (MRayl)', 'α vs Tissue'],
        rows: buildImpedanceTableRows(params.anatomy),
      },
    });

    // Clear PiP preview (A-scan displays directly on its large 3D bedside oscilloscope & Lab Graph)
    st.ui.setImagePreview(null);
  },

  tick(elapsed, dt) {
    const st = this._state;
    if (!st || !st.physics) return;
    const safeDt = Number.isFinite(dt) ? Math.min(dt, 0.05) : 0;
    const { physics, params } = st;

    if (!params.paused) {
      st.pulseTime = (st.pulseTime + safeDt) % CYCLE_SECONDS;
    }

    const simTimeUs = (st.pulseTime / CYCLE_SECONDS) * MAX_TIME_US;

    // 1. Air-gap pulsing alarm glow when gel is OFF
    if (!physics.couplingGel) {
      const pulse = 0.5 + 0.5 * Math.sin(elapsed * 8.0);
      st.airSlabMat.opacity = 0.28 + 0.34 * pulse;
      st.airRingMat.opacity = 0.65 + 0.35 * pulse;
    }

    // 2. Downward incident pulse propagation
    if (!physics.couplingGel) {
      // Nearly 100% reflects immediately at top skin boundary!
      const bounceFrac = clamp(simTimeUs / 12.0, 0, 1);
      if (bounceFrac < 1) {
        st.downPacketGroup.visible = true;
        st.downPacketGroup.position.y = COL_TOP_Y + 0.02 + bounceFrac * 0.14;
        for (let k = 0; k < st.downArcMats.length; k += 1) {
          st.downArcMats[k].color.setHex(0xf87171);
          st.downArcMats[k].opacity = (1 - bounceFrac) * 0.95;
        }
      } else {
        st.downPacketGroup.visible = false;
      }
    } else if (simTimeUs <= physics.totalOneWayUs) {
      const dDown = depthAtOneWayTime(physics.segments, simTimeUs);
      const ampDown = clamp(downAmpAtOneWayTime(physics.segments, simTimeUs), 0.12, 1.0);
      st.downPacketGroup.visible = true;
      st.downPacketGroup.position.y = depthToY(dDown);
      st.downPacketGroup.scale.set(0.65 + 0.35 * ampDown, clamp(3.6 / physics.freqMHz, 0.55, 1.35), 1);
      for (let k = 0; k < st.downArcMats.length; k += 1) {
        st.downArcMats[k].color.setHex(k === 1 ? 0x7dd3fc : 0x38bdf8);
        st.downArcMats[k].opacity = (k === 1 ? 0.95 : 0.55) * ampDown;
      }
    } else {
      st.downPacketGroup.visible = false;
    }

    // 3. Returning upward reflected wavelets & interface flash pulses
    let pztGlow = simTimeUs < 7.0 ? 1.85 : 0.38;
    let pztColor = 0x38bdf8;

    for (let i = 0; i < MAX_ECHO_WAVELETS; i += 1) {
      const wSlot = st.echoWavelets[i];
      const echo = physics.echoes[i];
      if (!echo || echo.isEntry) {
        wSlot.grp.visible = false;
        continue;
      }

      const amp = physics.tgc ? echo.dispAmp : echo.rawAmp;
      const tStart = echo.oneWayUs;
      const tEnd = echo.timeUs;

      // Flash boundary highlight bar when downward pulse hits interface
      const layerSlot = st.layerPool[i - 1];
      if (layerSlot && layerSlot.barMesh.visible) {
        const dtHit = simTimeUs - tStart;
        if (physics.couplingGel && dtHit >= 0 && dtHit < 12.0) {
          const flash = Math.sin((dtHit / 12.0) * Math.PI);
          layerSlot.barMat.opacity = clamp(layerSlot.baseBarOpacity + flash * 0.45, 0, 1);
          layerSlot.barMesh.scale.y = 1.0 + flash * 1.45;
        } else {
          layerSlot.barMat.opacity = layerSlot.baseBarOpacity;
          layerSlot.barMesh.scale.y = 1.0;
        }
      }

      if (!physics.couplingGel || amp < 0.02 || simTimeUs < tStart || simTimeUs > tEnd) {
        wSlot.grp.visible = false;
        // Flash PZT receiver crystal right when echo reaches probe
        if (physics.couplingGel && amp >= 0.03 && simTimeUs >= tEnd && simTimeUs < tEnd + 8.0) {
          pztGlow = Math.max(pztGlow, 0.7 + 1.3 * amp);
          pztColor = echo.colorNum;
        }
        continue;
      }

      // Exact symmetric return path: time remaining to probe = tEnd - simTimeUs
      const dUp = depthAtOneWayTime(physics.segments, tEnd - simTimeUs);
      wSlot.grp.visible = true;
      wSlot.grp.position.set(COL_X, depthToY(dUp), 0.16);
      const visScale = clamp(0.45 + amp * 0.78, 0.42, 1.25);
      wSlot.grp.scale.set(visScale, clamp(3.4 / physics.freqMHz, 0.55, 1.25), 1);
      wSlot.mat.color.setHex(echo.colorNum);
      wSlot.mat.opacity = clamp(0.28 + amp * 0.72, 0.22, 0.98);
    }

    if (!physics.couplingGel && simTimeUs < 14.0) {
      pztColor = 0xf87171;
      pztGlow = 1.9;
    }
    st.pztMat.color.setHex(pztColor);
    st.pztMat.emissive.setHex(pztColor);
    st.pztMat.emissiveIntensity = pztGlow;

    // 4. Redraw bedside 3D A-Scan oscilloscope monitor with live sweep line
    drawAScanMonitor(st.screenCtx, st.screenCanvas.width, st.screenCanvas.height, st.bgCanvas, physics, simTimeUs);
    st.screenTexture.needsUpdate = true;
  },

  getDragHandles() {
    const st = this._state;
    if (!st) return [];
    return [
      {
        id: 'targetDepth',
        object: st.depthHandleGroup,
        plane: 'xy',
        cursor: 'ns-resize',
      },
    ];
  },

  onDrag(handleId, worldPos) {
    const st = this._state;
    if (!st || handleId !== 'targetDepth') return;
    const rawCm = yToDepth(worldPos.y);
    const nextDepth = clamp(Math.round(rawCm * 10) / 10, 2.5, 9.0);
    if (Math.abs(nextDepth - Number(st.params.targetDepth)) >= 0.05) {
      st.ui.setParams({ targetDepth: nextDepth });
    }
  },

  dispose(parentGroup) {
    const st = this._state;
    if (!st) return;
    parentGroup.remove(st.root);
    disposeObject3D(st.root);
    this._state = null;
  },
};
