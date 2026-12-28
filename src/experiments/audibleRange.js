import * as THREE from 'three';
import {
  LAB_CONSTANTS,
  clamp,
  lerp,
  makeAnodizedMat,
  makeMetalMat,
  makeBrassMat,
  makeGlassMat,
  makeEmissiveMat,
  createDragHandle,
  createTextSprite,
  setDynamicLabel,
  disposeObject3D,
} from '../utils/waveMath.js';

const SPEED_OF_SOUND = 343; // m/s in dry room air (~20 °C)

const LOG_F_MIN = 1.0; // 10 Hz
const LOG_F_MAX = 4.4; // ~25,119 Hz
const SWEEP_LOG_MIN = 1.2; // ~15.8 Hz (starts in infrasound)
const SWEEP_LOG_MAX = 4.35; // ~22,387 Hz (finishes in ultrasound)
const SWEEP_DURATION_SEC = 14.0;

const WAVE_X0 = -3.4;
const WAVE_X1 = 2.0;
const AXIS_Y = 2.15;
const WAVE_RING_COUNT = 22;

const COCHLEA_SEGMENTS = 16;
const COCHLEA_TURNS = 2.15;
const COCHLEA_CX = 4.62;
const COCHLEA_CY = 1.94;
const COCHLEA_CZ = 0.08;

const SCALE_PLANE_W = 11.4;
const SCALE_CANVAS_W = 1024;
const SCALE_PAD_PX = 48;
const SCALE_USABLE_HALF = (SCALE_PLANE_W * (SCALE_CANVAS_W - 2 * SCALE_PAD_PX) / SCALE_CANVAS_W) * 0.5;
const SCALE_X0 = -SCALE_USABLE_HALF;
const SCALE_X1 = SCALE_USABLE_HALF;
const SCALE_Y = 4.22;
const SCALE_Z = -0.55;

const NERVE_PULSE_COUNT = 6;

const LISTENER_PROFILES = {
  youth: {
    label: 'Youth',
    fullLabel: 'Human Youth',
    fMin: 20,
    fMax: 20000,
    isHuman: true,
    colorHex: 0x34d399,
    colorCss: '#34d399',
    cochleaLogMin: Math.log10(20),
    cochleaLogMax: Math.log10(20000),
  },
  adult: {
    label: 'Adult',
    fullLabel: 'Human Adult',
    fMin: 20,
    fMax: 16000,
    isHuman: true,
    colorHex: 0x38bdf8,
    colorCss: '#38bdf8',
    cochleaLogMin: Math.log10(20),
    cochleaLogMax: Math.log10(20000),
  },
  senior: {
    label: 'Senior',
    fullLabel: 'Human Senior',
    fMin: 25,
    fMax: 11000,
    isHuman: true,
    colorHex: 0xfbbf24,
    colorCss: '#fbbf24',
    cochleaLogMin: Math.log10(20),
    cochleaLogMax: Math.log10(20000),
  },
  dog: {
    label: 'Dog',
    fullLabel: 'Dog',
    fMin: 40,
    fMax: 45000,
    isHuman: false,
    colorHex: 0xf97316,
    colorCss: '#f97316',
    cochleaLogMin: Math.log10(40),
    cochleaLogMax: Math.log10(45000),
  },
  elephant: {
    label: 'Elephant',
    fullLabel: 'Elephant',
    fMin: 14,
    fMax: 12000,
    isHuman: false,
    colorHex: 0xfb7185,
    colorCss: '#fb7185',
    cochleaLogMin: Math.log10(14),
    cochleaLogMax: Math.log10(12000),
  },
  bat: {
    label: 'Bat',
    fullLabel: 'Bat',
    fMin: 2000,
    fMax: 110000,
    isHuman: false,
    colorHex: 0xa78bfa,
    colorCss: '#a78bfa',
    cochleaLogMin: Math.log10(2000),
    cochleaLogMax: Math.log10(110000),
  },
};

const SPECIES_CHART_ROWS = [
  { id: 'elephant', name: 'Elephant', fMin: 14, fMax: 12000, color: '#fb7185' },
  { id: 'youth', name: 'Human Youth', fMin: 20, fMax: 20000, color: '#34d399' },
  { id: 'adult', name: 'Human Adult', fMin: 20, fMax: 16000, color: '#38bdf8' },
  { id: 'dog', name: 'Dog', fMin: 40, fMax: 45000, color: '#f97316' },
  { id: 'cat', name: 'Cat', fMin: 45, fMax: 64000, color: '#eab308' },
  { id: 'bat', name: 'Bat', fMin: 2000, fMax: 110000, color: '#a78bfa' },
  { id: 'dolphin', name: 'Dolphin', fMin: 150, fMax: 150000, color: '#22d3ee' },
];

// ─── Physics & Formatting Helpers ────────────────────────────────────

function freqFromLog(logF) {
  return Math.pow(10, clamp(Number(logF) || 3.0, LOG_F_MIN, LOG_F_MAX));
}

function getBandInfo(f) {
  if (f < 20) {
    return {
      key: 'infrasound',
      short: 'INFRASOUND',
      badge: 'Infrasound (< 20 Hz)',
      hudTone: 'warn',
      metricTone: 'amber',
      previewTone: 'infinity',
      hex: 0xf59e0b,
      css: '#fbbf24',
    };
  }
  if (f <= 20000) {
    return {
      key: 'audible',
      short: 'AUDIBLE',
      badge: 'Audible (20 Hz – 20 kHz)',
      hudTone: 'good',
      metricTone: 'emerald',
      previewTone: '',
      hex: 0x34d399,
      css: '#34d399',
    };
  }
  return {
    key: 'ultrasound',
    short: 'ULTRASOUND',
    badge: 'Ultrasound (> 20 kHz)',
    hudTone: 'info',
    metricTone: 'accent',
    previewTone: 'virtual',
    hex: 0xa78bfa,
    css: '#c084fc',
  };
}

function formatFreq(f) {
  if (!Number.isFinite(f)) return '--';
  if (f >= 10000) return `${(f / 1000).toFixed(1)} kHz`;
  if (f >= 1000) return `${(f / 1000).toFixed(2)} kHz`;
  if (f >= 100) return `${Math.round(f)} Hz`;
  return `${f.toFixed(1)} Hz`;
}

function formatFreqShort(f) {
  if (!Number.isFinite(f)) return '--';
  if (f >= 1000) {
    const khz = f / 1000;
    return `${khz >= 10 ? khz.toFixed(1) : khz.toFixed(2)} kHz`;
  }
  return `${f >= 100 ? Math.round(f) : f.toFixed(1)} Hz`;
}

function formatWavelength(lambdaM) {
  if (!Number.isFinite(lambdaM) || lambdaM <= 0) return '--';
  if (lambdaM >= 1.0) return `${lambdaM.toFixed(2)} m`;
  if (lambdaM >= 0.01) return `${(lambdaM * 100).toFixed(1)} cm`;
  return `${(lambdaM * 1000).toFixed(1)} mm`;
}

function formatMarkedRange(lowHz, highHz) {
  if (lowHz === null && highHz === null) return '--';
  if (lowHz !== null && highHz !== null) {
    const lo = Math.min(lowHz, highHz);
    const hi = Math.max(lowHz, highHz);
    return `${formatFreqShort(lo)} – ${formatFreqShort(hi)}`;
  }
  if (lowHz !== null) return `${formatFreqShort(lowHz)} – --`;
  return `-- – ${formatFreqShort(highHz)}`;
}

/**
 * ISO 226:2003 threshold of hearing approximation (Terhardt analytical model) in dB SPL,
 * with realistic age-related high-frequency presbycusis roll-off for Adult & Senior.
 */
function humanThresholdDb(fHz, ageProfile = 'youth') {
  const f = clamp(fHz, 10, 30000);
  const fK = f / 1000;
  // Baseline young-ear ISO 226 curve: peak sensitivity near 3.3 kHz (~ -5 dB SPL)
  let db =
    3.64 * Math.pow(fK, -0.8) -
    6.5 * Math.exp(-0.6 * Math.pow(fK - 3.3, 2)) +
    0.001 * Math.pow(fK, 4);

  if (ageProfile === 'adult') {
    const excess = Math.max(0, fK - 3.8);
    db += 26 * Math.pow(excess / 10.5, 2.05);
  } else if (ageProfile === 'senior') {
    const excess = Math.max(0, fK - 1.8);
    db += 42 * Math.pow(excess / 6.8, 1.9);
    // Slight low-frequency stiffening
    if (f < 60) db += (60 - f) * 0.14;
  }

  return clamp(db, -8, 102);
}

/**
 * Relative listener perceptual sensitivity (0..1) at frequency f.
 * Returns 0 when strictly outside the profile's hearing range.
 */
function listenerSensitivity(f, profileKey) {
  const prof = LISTENER_PROFILES[profileKey] || LISTENER_PROFILES.youth;
  if (f < prof.fMin || f > prof.fMax) return 0;

  if (prof.isHuman) {
    const thr = humanThresholdDb(f, profileKey);
    // Map threshold -6..88 dB SPL onto sensitivity 1.0..0.14
    return clamp(1.0 - (thr + 6) / 96, 0.14, 1.0);
  }

  // Smooth bell-shaped log-frequency response for non-human animals
  const logF = Math.log10(f);
  const lo = Math.log10(prof.fMin);
  const hi = Math.log10(prof.fMax);
  const u = clamp((logF - lo) / Math.max(0.01, hi - lo), 0, 1);
  return clamp(0.24 + 0.76 * Math.sin(u * Math.PI), 0.2, 1.0);
}

/**
 * 3D spiral point on the 2.15-turn cochlea.
 * u = 0 -> Base near oval window (stiff, high frequencies)
 * u = 1 -> Apex at spiral core (flexible, low frequencies)
 */
function cochleaSpiralPoint(u, out = new THREE.Vector3()) {
  const t = clamp(u, 0, 1);
  const theta = Math.PI * 0.9 - t * COCHLEA_TURNS * Math.PI * 2;
  const r = lerp(0.76, 0.14, Math.pow(t, 0.88));
  out.set(
    COCHLEA_CX + Math.cos(theta) * r,
    COCHLEA_CY + Math.sin(theta) * r,
    COCHLEA_CZ + t * 0.42
  );
  return out;
}

/**
 * Tonotopic color gradient along cochlea:
 * Base (u = 0, high f): Violet -> Cyan -> Emerald -> Amber (u = 1, low f, apex).
 */
function cochleaBaseColor(u, targetColor) {
  const t = clamp(u, 0, 1);
  if (t < 0.33) {
    const k = t / 0.33;
    targetColor.setRGB(
      lerp(0.66, 0.22, k),
      lerp(0.42, 0.74, k),
      lerp(0.98, 0.97, k)
    );
  } else if (t < 0.68) {
    const k = (t - 0.33) / 0.35;
    targetColor.setRGB(
      lerp(0.22, 0.20, k),
      lerp(0.74, 0.84, k),
      lerp(0.97, 0.60, k)
    );
  } else {
    const k = (t - 0.68) / 0.32;
    targetColor.setRGB(
      lerp(0.20, 0.96, k),
      lerp(0.84, 0.68, k),
      lerp(0.60, 0.14, k)
    );
  }
  return targetColor;
}

function logFreqToScaleX(logF) {
  const u = clamp((logF - LOG_F_MIN) / (LOG_F_MAX - LOG_F_MIN), 0, 1);
  return lerp(SCALE_X0, SCALE_X1, u);
}

function scaleXToLogFreq(worldX) {
  const u = clamp((worldX - SCALE_X0) / (SCALE_X1 - SCALE_X0), 0, 1);
  return Number(lerp(LOG_F_MIN, LOG_F_MAX, u).toFixed(2));
}

function computeSafeAudioGain(f, volumePct) {
  // Smooth taper above 20.5 kHz to avoid Nyquist aliasing artifacts on 44.1 kHz hardware
  if (f > 21800) return 0;
  let highRoll = 1.0;
  if (f > 20400) {
    highRoll = clamp((21800 - f) / 1400, 0, 1);
  }
  const volNorm = clamp((Number(volumePct) || 35) / 100, 0.05, 1.0);
  return volNorm * 0.52 * highRoll;
}

// ─── Canvas Draw Helpers ─────────────────────────────────────────────

function drawGeneratorScreen(ctx, w, h, f, band, audioOn, paused, volPct) {
  ctx.fillStyle = '#06101c';
  ctx.fillRect(0, 0, w, h);

  // Subtle CRT/OLED scanline grid
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.07)';
  ctx.lineWidth = 1;
  for (let y = 16; y < h; y += 16) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  // Border glow
  ctx.strokeStyle = band.css;
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, w - 8, h - 8);
  ctx.globalAlpha = 1;

  // Top status strip
  ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
  ctx.fillRect(8, 8, w - 16, 34);

  ctx.font = "700 18px 'JetBrains Mono', monospace";
  ctx.fillStyle = band.css;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(band.short, 18, 25);

  const outActive = audioOn && !paused;
  ctx.fillStyle = outActive ? 'rgba(52, 211, 153, 0.24)' : 'rgba(148, 163, 184, 0.14)';
  ctx.fillRect(w - 134, 13, 118, 24);
  ctx.strokeStyle = outActive ? '#34d399' : '#64748b';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(w - 134, 13, 118, 24);
  ctx.fillStyle = outActive ? '#6ee7b7' : '#94a3b8';
  ctx.font = "700 15px 'JetBrains Mono', monospace";
  ctx.textAlign = 'center';
  ctx.fillText(outActive ? `OUT ${Math.round(volPct)}%` : 'MUTED', w - 75, 25);

  // Main digital frequency readout
  ctx.fillStyle = '#f8fafc';
  ctx.font = "700 62px 'JetBrains Mono', monospace";
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(formatFreq(f), w * 0.5, 98);

  // Bottom bar: wavelength + sine indicator
  const lambda = SPEED_OF_SOUND / f;
  ctx.fillStyle = '#94a3b8';
  ctx.font = "600 19px 'JetBrains Mono', monospace";
  ctx.textAlign = 'left';
  ctx.fillText(`λ = ${formatWavelength(lambda)}`, 20, h - 26);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#7dd3fc';
  ctx.fillText('SINE · 343 m/s', w - 20, h - 26);
}

function drawScaleBarBackdrop(ctx, w, h, profile, markedLowHz, markedHighHz) {
  ctx.fillStyle = '#09111f';
  ctx.fillRect(0, 0, w, h);

  const padX = SCALE_PAD_PX;
  const spanW = w - padX * 2;
  const toX = (logF) => padX + clamp((logF - LOG_F_MIN) / (LOG_F_MAX - LOG_F_MIN), 0, 1) * spanW;

  // Top zone color strip (Infrasound / Human Audible / Ultrasound)
  const x20 = toX(Math.log10(20));
  const x20k = toX(Math.log10(20000));

  ctx.fillStyle = 'rgba(245, 158, 11, 0.25)';
  ctx.fillRect(padX, 6, x20 - padX, 18);
  ctx.fillStyle = 'rgba(52, 211, 153, 0.22)';
  ctx.fillRect(x20, 6, x20k - x20, 18);
  ctx.fillStyle = 'rgba(167, 139, 250, 0.26)';
  ctx.fillRect(x20k, 6, w - 8 - x20k, 18);

  // Zone headers
  ctx.font = "700 13px 'JetBrains Mono', monospace";
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fcd34d';
  ctx.fillText('INFRA', (padX + x20) * 0.5, 15);
  ctx.fillStyle = '#6ee7b7';
  ctx.fillText('HUMAN AUDIBLE RANGE (20 Hz – 20 kHz)', (x20 + x20k) * 0.5, 15);
  ctx.fillStyle = '#ddd6fe';
  ctx.textAlign = 'right';
  ctx.fillText('ULTRA', w - 12, 15);

  // Shaded audible window for selected listener profile
  const pLo = Math.max(LOG_F_MIN, Math.log10(profile.fMin));
  const pHi = Math.min(LOG_F_MAX, Math.log10(profile.fMax));
  if (pHi > pLo) {
    const sx0 = toX(pLo);
    const sx1 = toX(pHi);
    ctx.fillStyle = `${profile.colorCss}30`;
    ctx.fillRect(sx0, 28, sx1 - sx0, 56);
    ctx.strokeStyle = profile.colorCss;
    ctx.lineWidth = 2.5;
    ctx.strokeRect(sx0, 28, sx1 - sx0, 56);

    ctx.fillStyle = profile.colorCss;
    ctx.font = "700 15px 'Inter', sans-serif";
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const labelStr = `${profile.fullLabel.toUpperCase()} AUDIBLE WINDOW (${formatFreqShort(profile.fMin)} – ${formatFreqShort(profile.fMax)})`;
    const midX = clamp((sx0 + sx1) * 0.5, padX + 200, w - padX - 200);
    ctx.fillText(labelStr, midX, 46);
  }

  // Student's marked personal range shading
  if (markedLowHz !== null && markedHighHz !== null) {
    const lo = Math.min(markedLowHz, markedHighHz);
    const hi = Math.max(markedLowHz, markedHighHz);
    const mx0 = toX(Math.log10(lo));
    const mx1 = toX(Math.log10(hi));
    ctx.fillStyle = 'rgba(251, 191, 36, 0.22)';
    ctx.fillRect(mx0, 62, Math.max(2, mx1 - mx0), 22);
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2;
    ctx.strokeRect(mx0, 62, Math.max(2, mx1 - mx0), 22);
  }

  // Baseline axis
  const axisY = 86;
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.65)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(padX, axisY);
  ctx.lineTo(padX + spanW, axisY);
  ctx.stroke();

  // Minor log ticks
  const minorFreqs = [15, 30, 50, 100, 500, 1000, 5000, 10000];
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
  ctx.lineWidth = 1.5;
  for (const mf of minorFreqs) {
    const tx = toX(Math.log10(mf));
    ctx.beginPath();
    ctx.moveTo(tx, axisY - 6);
    ctx.lineTo(tx, axisY + 6);
    ctx.stroke();
  }

  // Major required ticks: 10 Hz, 20 Hz, 200 Hz, 2 kHz, 20 kHz, 25 kHz (aligned to avoid overlap)
  const majorTicks = [
    { f: 10, label: '10 Hz', color: '#fcd34d', align: 'center', dx: 0 },
    { f: 20, label: '20 Hz', color: '#6ee7b7', align: 'center', dx: 0 },
    { f: 200, label: '200 Hz', color: '#cbd5e1', align: 'center', dx: 0 },
    { f: 2000, label: '2 kHz', color: '#7dd3fc', align: 'center', dx: 0 },
    { f: 20000, label: '20 kHz', color: '#6ee7b7', align: 'right', dx: -5 },
    { f: 25000, label: '25 kHz', color: '#ddd6fe', align: 'left', dx: -15 },
  ];

  ctx.font = "700 15px 'JetBrains Mono', monospace";
  ctx.textBaseline = 'top';
  for (const t of majorTicks) {
    const tx = toX(Math.log10(t.f));
    ctx.strokeStyle = t.color;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(tx, axisY - 11);
    ctx.lineTo(tx, axisY + 9);
    ctx.stroke();

    ctx.fillStyle = t.color;
    ctx.textAlign = t.align;
    ctx.fillText(t.label, tx + t.dx, axisY + 12);
  }
}

function drawSpeciesChart(ctx, w, h, liveF, profileKey, markedLowHz, markedHighHz) {
  const isProjector =
    typeof document !== 'undefined' && document.documentElement?.dataset?.theme === 'projector';

  ctx.fillStyle = isProjector ? '#f8fafc' : '#050a14';
  ctx.fillRect(0, 0, w, h);

  const padL = 62;
  const padR = 8;
  const padT = 18;
  const padB = 22;
  const pw = w - padL - padR;
  const ph = h - padT - padB;

  const logMin = 1.0; // 10 Hz
  const logMax = 5.25; // ~178 kHz (fits Dolphin 150 kHz comfortably)
  const toX = (fHz) => {
    const u = clamp((Math.log10(Math.max(10, fHz)) - logMin) / (logMax - logMin), 0, 1);
    return padL + u * pw;
  };

  // Decade gridlines & axis labels
  const decades = [
    { f: 10, lbl: '10' },
    { f: 100, lbl: '100' },
    { f: 1000, lbl: '1k' },
    { f: 10000, lbl: '10k' },
    { f: 100000, lbl: '100k' },
  ];

  ctx.strokeStyle = isProjector ? 'rgba(15, 23, 42, 0.12)' : 'rgba(148, 163, 184, 0.14)';
  ctx.lineWidth = 1;
  ctx.font = "600 8.5px 'JetBrains Mono', monospace";
  ctx.fillStyle = isProjector ? '#475569' : '#64748b';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';

  for (const d of decades) {
    const px = toX(d.f);
    ctx.beginPath();
    ctx.moveTo(px, padT);
    ctx.lineTo(px, padT + ph);
    ctx.stroke();
    ctx.fillText(d.lbl, px, padT + ph + 4);
  }

  // Subtle dashed reference lines at 20 Hz and 20 kHz
  ctx.save();
  ctx.setLineDash([2, 2]);
  ctx.strokeStyle = isProjector ? 'rgba(5, 150, 105, 0.35)' : 'rgba(52, 211, 153, 0.32)';
  for (const refF of [20, 20000]) {
    const px = toX(refF);
    ctx.beginPath();
    ctx.moveTo(px, padT);
    ctx.lineTo(px, padT + ph);
    ctx.stroke();
  }
  ctx.restore();

  // Student's marked personal band shading
  if (markedLowHz !== null && markedHighHz !== null) {
    const lo = Math.min(markedLowHz, markedHighHz);
    const hi = Math.max(markedLowHz, markedHighHz);
    const x0 = toX(lo);
    const x1 = toX(hi);
    ctx.fillStyle = isProjector ? 'rgba(16, 185, 129, 0.22)' : 'rgba(52, 211, 153, 0.22)';
    ctx.fillRect(x0, padT, Math.max(2, x1 - x0), ph);
    ctx.strokeStyle = isProjector ? '#059669' : '#34d399';
    ctx.lineWidth = 1;
    ctx.strokeRect(x0, padT, Math.max(2, x1 - x0), ph);
  } else {
    for (const m of [markedLowHz, markedHighHz]) {
      if (m === null) continue;
      const mx = toX(m);
      ctx.save();
      ctx.setLineDash([3, 2]);
      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(mx, padT);
      ctx.lineTo(mx, padT + ph);
      ctx.stroke();
      ctx.restore();
    }
  }

  // Horizontal species hearing range bars
  const rowH = ph / SPECIES_CHART_ROWS.length;
  const barH = Math.max(8, rowH - 6);

  SPECIES_CHART_ROWS.forEach((sp, idx) => {
    const yMid = padT + (idx + 0.5) * rowH;
    const x0 = toX(sp.fMin);
    const x1 = toX(sp.fMax);
    const isSelected =
      sp.id === profileKey || (profileKey === 'senior' && sp.id === 'adult');

    // Row highlight behind active species
    if (isSelected) {
      ctx.fillStyle = isProjector ? 'rgba(2, 132, 199, 0.10)' : 'rgba(56, 189, 248, 0.12)';
      ctx.fillRect(2, yMid - rowH * 0.48, w - 4, rowH * 0.96);
    }

    // Species label
    ctx.font = `${isSelected ? '700' : '500'} 8.5px 'Inter', sans-serif`;
    ctx.fillStyle = isSelected
      ? isProjector
        ? '#0f172a'
        : '#f8fafc'
      : isProjector
        ? '#334155'
        : '#94a3b8';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText(sp.name, padL - 5, yMid);

    // Bar
    ctx.fillStyle = sp.color;
    ctx.globalAlpha = isSelected ? 0.92 : 0.52;
    ctx.beginPath();
    if (typeof ctx.roundRect === 'function') {
      ctx.roundRect(x0, yMid - barH * 0.5, Math.max(3, x1 - x0), barH, 3);
    } else {
      ctx.rect(x0, yMid - barH * 0.5, Math.max(3, x1 - x0), barH);
    }
    ctx.fill();
    ctx.globalAlpha = 1;

    if (isSelected) {
      ctx.strokeStyle = isProjector ? '#0f172a' : '#f8fafc';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    // If Senior selected, show amber 25 Hz–11 kHz overlay bar inside Adult row
    if (profileKey === 'senior' && sp.id === 'adult') {
      const sx0 = toX(25);
      const sx1 = toX(11000);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(sx0, yMid - barH * 0.28, Math.max(2, sx1 - sx0), barH * 0.56);
    }
  });

  // Live vertical frequency needle
  const band = getBandInfo(liveF);
  const nx = toX(liveF);
  ctx.strokeStyle = band.css;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(nx, padT - 3);
  ctx.lineTo(nx, padT + ph + 1);
  ctx.stroke();

  // Top needle triangle pointer & frequency pill
  ctx.fillStyle = band.css;
  ctx.beginPath();
  ctx.moveTo(nx, padT + 1);
  ctx.lineTo(nx - 4, padT - 5);
  ctx.lineTo(nx + 4, padT - 5);
  ctx.closePath();
  ctx.fill();

  const fText = formatFreqShort(liveF);
  ctx.font = "700 8.5px 'JetBrains Mono', monospace";
  const tw = ctx.measureText(fText).width + 8;
  const pillX = clamp(nx - tw * 0.5, padL, w - tw - 2);
  ctx.fillStyle = isProjector ? 'rgba(255, 255, 255, 0.92)' : 'rgba(9, 15, 28, 0.9)';
  ctx.strokeStyle = band.css;
  ctx.lineWidth = 1;
  ctx.fillRect(pillX, 2, tw, 12);
  ctx.strokeRect(pillX, 2, tw, 12);
  ctx.fillStyle = isProjector ? '#0f172a' : band.css;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(fText, pillX + tw * 0.5, 8);
}

// ─── Experiment Module Export ────────────────────────────────────────

export default {
  id: 'audibleRange',
  title: 'Audible Range & Hearing Test',
  shortTitle: 'Audible Range Test',
  formulaPreview: '20 Hz – 20 kHz',
  hasAudio: true,
  benchChip: 'Audio Range: 10 Hz – 25 kHz',
  hideLabTable: false,
  description:
    'Test your own audible frequency range with an ear-safe calibrated tone generator, inspect how high and low frequencies excite different regions of the human cochlea, and compare hearing limits across species.',
  iconSvg: `<svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5.5 7.5a3.8 3.8 0 0 1 7.4 1.2c0 2.1-1.6 3-2.2 4.1-.4.8-.9 1.7-2 1.7a1.8 1.8 0 0 1-1.8-1.6"/><path d="M7.8 8.3a1.6 1.6 0 0 1 2.9.6c0 1-.8 1.4-1.2 2"/><path d="M2.2 6.5a5.2 5.2 0 0 0 0 5"/><path d="M15.2 5.2a7 7 0 0 1 0 7.6"/></svg>`,
  cameraPreset: {
    pos3D: [0.6, 5.2, 14.5],
    target3D: [0, 2.0, 0],
    view2D: 'side',
    orthoHeight: 8.6,
    target2D: [0, 2.0, 0],
  },
  defaultParams: {
    testMode: 'manual',
    logFreq: 3.0,
    listenerProfile: 'youth',
    volumePct: 35,
    paused: false,
  },
  controls: [
    {
      type: 'segmented',
      key: 'testMode',
      label: 'Test Mode',
      options: [
        { value: 'manual', label: 'Manual Tune' },
        { value: 'sweep', label: 'Auto Sweep' },
      ],
      hint: 'Auto Sweep scans smoothly from 16 Hz to 22.4 kHz',
    },
    {
      type: 'range',
      key: 'logFreq',
      label: 'Log Frequency log₁₀(f)',
      min: 1.0,
      max: 4.4,
      step: 0.01,
      decimals: 2,
      hint: '1.0 = 10 Hz · 1.3 = 20 Hz · 3.0 = 1 kHz · 4.3 = 20 kHz',
    },
    {
      type: 'segmented',
      key: 'listenerProfile',
      label: 'Listener Profile',
      options: [
        { value: 'youth', label: 'Youth' },
        { value: 'adult', label: 'Adult' },
        { value: 'senior', label: 'Senior' },
        { value: 'dog', label: 'Dog' },
        { value: 'elephant', label: 'Elephant' },
        { value: 'bat', label: 'Bat' },
      ],
      hint: 'Compare human age roll-off and animal hearing ranges',
    },
    {
      type: 'range',
      key: 'volumePct',
      label: 'Test Tone Volume',
      min: 10,
      max: 100,
      step: 5,
      unit: '%',
      decimals: 0,
      hint: 'Ear-safe capped gain; start low before testing high frequencies',
    },
    {
      type: 'button',
      key: 'playTestTone',
      label: '🔊 Play / Pause Test Tone',
      hint: 'Enables calibrated sine audio immediately from your click',
    },
    {
      type: 'button',
      key: 'markLow',
      label: 'Mark My Lowest Audible f',
      hint: 'Record the lowest frequency you can personally hear',
    },
    {
      type: 'button',
      key: 'markHigh',
      label: 'Mark My Highest Audible f',
      hint: 'Record the highest frequency you can personally hear',
    },
    {
      type: 'toggle',
      key: 'paused',
      label: 'Pause Animation',
    },
  ],

  _state: null,

  init(parentGroup, ui) {
    const root = new THREE.Group();
    root.name = 'audibleRangeRoot';
    parentGroup.add(root);

    const labels = new Map();

    // Shared PBR materials
    const chassisMat = makeAnodizedMat(0x182336, 0.4, 0.74);
    const panelDarkMat = makeAnodizedMat(0x0f172a, 0.52, 0.45);
    const speakerCabMat = makeAnodizedMat(0x1c283d, 0.44, 0.62);
    const chromeMat = makeMetalMat(0xcbd5e1, 0.22, 0.9);
    const brassMat = makeBrassMat(0xd4a950);
    const rubberMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.88, metalness: 0.05 });
    const coneMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.52, metalness: 0.18 });
    const skinMat = new THREE.MeshStandardMaterial({
      color: 0xd89d86,
      roughness: 0.62,
      metalness: 0.04,
      side: THREE.DoubleSide,
    });
    const canalInnerMat = new THREE.MeshStandardMaterial({
      color: 0xb96863,
      roughness: 0.55,
      metalness: 0.05,
      side: THREE.DoubleSide,
    });
    const boneMat = new THREE.MeshStandardMaterial({
      color: 0xe6edf5,
      roughness: 0.34,
      metalness: 0.12,
    });
    const middleEarChamberMat = makeGlassMat({
      color: 0x93c5fd,
      opacity: 0.18,
      roughness: 0.15,
      transmission: 0.65,
    });

    // ─── 1. Left (x = -5.0): Signal Generator & Calibrated Loudspeaker ─
    const genSpkGroup = new THREE.Group();
    genSpkGroup.position.set(-5.0, LAB_CONSTANTS.TABLE_Y, 0);
    root.add(genSpkGroup);

    // Signal generator chassis (lower bench instrument)
    const genChassis = new THREE.Mesh(new THREE.BoxGeometry(2.65, 1.06, 1.85), chassisMat);
    genChassis.position.set(0, 0.58, 0);
    genChassis.castShadow = true;
    genChassis.receiveShadow = true;
    genSpkGroup.add(genChassis);

    // Rubber feet under generator
    const footGeom = new THREE.CylinderGeometry(0.11, 0.13, 0.06, 12);
    for (const fx of [-1.1, 1.1]) {
      for (const fz of [-0.72, 0.72]) {
        const foot = new THREE.Mesh(footGeom, rubberMat);
        foot.position.set(fx, 0.03, fz);
        genSpkGroup.add(foot);
      }
    }

    // Front recessed instrument bezel (+Z face)
    const frontBezel = new THREE.Mesh(new THREE.BoxGeometry(2.48, 0.88, 0.06), panelDarkMat);
    frontBezel.position.set(0, 0.58, 0.92);
    genSpkGroup.add(frontBezel);

    // Glowing digital frequency readout screen (CanvasTexture)
    const genCanvas = document.createElement('canvas');
    genCanvas.width = 512;
    genCanvas.height = 192;
    const genCtx = genCanvas.getContext('2d');
    const genTex = new THREE.CanvasTexture(genCanvas);
    genTex.colorSpace = THREE.SRGBColorSpace;
    genTex.minFilter = THREE.LinearFilter;

    const genScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(1.52, 0.58),
      new THREE.MeshBasicMaterial({ map: genTex, toneMapped: false })
    );
    genScreen.position.set(-0.34, 0.6, 0.96);
    genSpkGroup.add(genScreen);

    // Frequency rotary tuning dial + pointer notch
    const freqKnobGroup = new THREE.Group();
    freqKnobGroup.position.set(0.76, 0.68, 0.96);
    genSpkGroup.add(freqKnobGroup);
    const freqKnob = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.21, 0.15, 24), brassMat);
    freqKnob.rotation.x = Math.PI / 2;
    freqKnobGroup.add(freqKnob);
    const freqNotch = new THREE.Mesh(
      new THREE.BoxGeometry(0.035, 0.12, 0.04),
      makeEmissiveMat(0xf8fafc, 0.9, 0.2)
    );
    freqNotch.position.set(0, 0.11, 0.075);
    freqKnobGroup.add(freqNotch);

    // Volume rotary knob
    const volKnobGroup = new THREE.Group();
    volKnobGroup.position.set(0.76, 0.31, 0.96);
    genSpkGroup.add(volKnobGroup);
    const volKnob = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.12, 20), chromeMat);
    volKnob.rotation.x = Math.PI / 2;
    volKnobGroup.add(volKnob);
    const volNotch = new THREE.Mesh(
      new THREE.BoxGeometry(0.025, 0.075, 0.035),
      makeEmissiveMat(0x38bdf8, 0.9, 0.2)
    );
    volNotch.position.set(0, 0.06, 0.06);
    volKnobGroup.add(volNotch);

    // Pulsing band-color LED on generator front panel
    const bandLedMat = makeEmissiveMat(0x34d399, 1.35, 0.2);
    const genLed = new THREE.Mesh(new THREE.SphereGeometry(0.062, 16, 16), bandLedMat);
    genLed.position.set(1.09, 0.82, 0.96);
    genSpkGroup.add(genLed);

    const genLedRing = new THREE.Mesh(new THREE.TorusGeometry(0.082, 0.016, 10, 20), chromeMat);
    genLedRing.position.set(1.09, 0.82, 0.95);
    genSpkGroup.add(genLedRing);

    // Acoustic isolation pad between generator and loudspeaker
    const isoPad = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.09, 1.62), rubberMat);
    isoPad.position.set(0.12, 1.155, 0);
    genSpkGroup.add(isoPad);

    // Calibrated Loudspeaker Cabinet (facing +X toward ear)
    const spkCab = new THREE.Mesh(new THREE.BoxGeometry(1.78, 1.92, 1.66), speakerCabMat);
    spkCab.position.set(0.12, 2.16, 0);
    spkCab.castShadow = true;
    spkCab.receiveShadow = true;
    genSpkGroup.add(spkCab);

    // Metallic front baffle ring + rubber surround on +X face (x = +1.01 -> world x = -3.99)
    const spkBaffleX = 1.02;
    const wooferY = 2.02;
    const trimRing = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.055, 14, 36), chromeMat);
    trimRing.rotation.y = Math.PI / 2;
    trimRing.position.set(spkBaffleX, wooferY, 0);
    genSpkGroup.add(trimRing);

    const surroundRing = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.06, 14, 36), rubberMat);
    surroundRing.rotation.y = Math.PI / 2;
    surroundRing.position.set(spkBaffleX - 0.01, wooferY, 0);
    genSpkGroup.add(surroundRing);

    // Band-color glowing LED trim halo on speaker face
    const spkLedRingMat = makeEmissiveMat(0x34d399, 1.1, 0.25);
    const spkLedRing = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.022, 10, 36), spkLedRingMat);
    spkLedRing.rotation.y = Math.PI / 2;
    spkLedRing.position.set(spkBaffleX + 0.01, wooferY, 0);
    genSpkGroup.add(spkLedRing);

    // Vibrating speaker cone group (oscillates along +X in tick!)
    const speakerConeGroup = new THREE.Group();
    speakerConeGroup.position.set(spkBaffleX - 0.08, wooferY, 0);
    genSpkGroup.add(speakerConeGroup);

    const coneMesh = new THREE.Mesh(new THREE.ConeGeometry(0.53, 0.28, 32, 1, true), coneMat);
    coneMesh.rotation.z = Math.PI / 2;
    coneMesh.position.x = -0.02;
    speakerConeGroup.add(coneMesh);

    const dustCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
      makeAnodizedMat(0x334155, 0.35, 0.6)
    );
    dustCap.rotation.z = -Math.PI / 2;
    dustCap.position.x = 0.04;
    speakerConeGroup.add(dustCap);

    // High-frequency ribbon/dome tweeter near top of speaker cabinet
    const tweeterY = 2.86;
    const tweeterRing = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.028, 10, 24), chromeMat);
    tweeterRing.rotation.y = Math.PI / 2;
    tweeterRing.position.set(spkBaffleX, tweeterY, 0);
    genSpkGroup.add(tweeterRing);

    const tweeterDomeMat = makeEmissiveMat(0x38bdf8, 0.35, 0.22);
    const tweeterDome = new THREE.Mesh(new THREE.SphereGeometry(0.14, 16, 12), tweeterDomeMat);
    tweeterDome.scale.set(0.45, 1, 1);
    tweeterDome.position.set(spkBaffleX - 0.01, tweeterY, 0);
    genSpkGroup.add(tweeterDome);

    // Rear patch cable from generator to loudspeaker
    const cableCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.7, 0.62, -0.94),
      new THREE.Vector3(-1.05, 0.95, -1.16),
      new THREE.Vector3(-0.92, 1.58, -1.06),
      new THREE.Vector3(-0.55, 1.85, -0.82),
    ]);
    const patchCable = new THREE.Mesh(
      new THREE.TubeGeometry(cableCurve, 18, 0.032, 8, false),
      rubberMat
    );
    genSpkGroup.add(patchCable);

    // ─── 2. Center (x = -3.4 to +2.0): Pooled Acoustic Pressure Rings ─
    const waveRings = [];
    const ringGeom = new THREE.TorusGeometry(0.56, 0.024, 10, 36);
    for (let i = 0; i < WAVE_RING_COUNT; i += 1) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0x34d399,
        transparent: true,
        opacity: 0.65,
        toneMapped: false,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(ringGeom, mat);
      mesh.rotation.y = Math.PI / 2;
      mesh.position.set(WAVE_X0, AXIS_Y, 0);
      mesh.visible = false;
      root.add(mesh);
      waveRings.push({ mesh, mat });
    }

    // Subtle acoustic propagation axis guide line
    const axisGuide = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(WAVE_X0 - 0.2, AXIS_Y, 0),
        new THREE.Vector3(WAVE_X1 + 0.1, AXIS_Y, 0),
      ]),
      new THREE.LineBasicMaterial({ color: 0x475569, transparent: true, opacity: 0.32 })
    );
    root.add(axisGuide);

    // ─── 3. Right (x = +3.5): Cutaway Human Ear & Coiled Cochlea ─────
    const earMountGroup = new THREE.Group();
    root.add(earMountGroup);

    // Anatomical Display Pedestal on Lab Table
    const pedBase = new THREE.Mesh(
      new THREE.CylinderGeometry(1.58, 1.74, 0.22, 36),
      chassisMat
    );
    pedBase.position.set(3.82, 0.11, -0.08);
    pedBase.castShadow = true;
    pedBase.receiveShadow = true;
    earMountGroup.add(pedBase);

    const pedTrim = new THREE.Mesh(
      new THREE.TorusGeometry(1.64, 0.03, 10, 40),
      brassMat
    );
    pedTrim.rotation.x = Math.PI / 2;
    pedTrim.position.set(3.82, 0.22, -0.08);
    earMountGroup.add(pedTrim);

    // Twin vertical brushed stainless mounting pillars
    const pillarGeom = new THREE.CylinderGeometry(0.065, 0.075, 1.24, 14);
    for (const px of [2.75, 4.78]) {
      const pillar = new THREE.Mesh(pillarGeom, chromeMat);
      pillar.position.set(px, 0.82, -0.22);
      pillar.castShadow = true;
      earMountGroup.add(pillar);

      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.1, 14), brassMat);
      collar.position.set(px, 0.26, -0.22);
      earMountGroup.add(collar);
    }

    // Subtle dark anatomical cutaway display backplate for crisp silhouette contrast
    const earBackplate = new THREE.Mesh(
      new THREE.BoxGeometry(3.85, 2.22, 0.08),
      new THREE.MeshStandardMaterial({
        color: 0x0f1a2d,
        roughness: 0.5,
        metalness: 0.35,
        transparent: true,
        opacity: 0.78,
      })
    );
    earBackplate.position.set(3.86, 2.14, -0.52);
    earMountGroup.add(earBackplate);

    const earFrameMat = makeMetalMat(0x64748b, 0.35, 0.8);
    const earFrameTop = new THREE.Mesh(new THREE.BoxGeometry(3.9, 0.06, 0.1), earFrameMat);
    earFrameTop.position.set(3.86, 3.26, -0.52);
    const earFrameBot = new THREE.Mesh(new THREE.BoxGeometry(3.9, 0.06, 0.1), earFrameMat);
    earFrameBot.position.set(3.86, 1.02, -0.52);
    earMountGroup.add(earFrameTop, earFrameBot);

    // Outer Ear Pinna (sculpted C-shape cutaway acoustic funnel at x = +1.98)
    const pinnaCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(2.12, 2.84, 0.16),
      new THREE.Vector3(1.88, 2.74, 0.26),
      new THREE.Vector3(1.80, 2.25, 0.22),
      new THREE.Vector3(1.92, 1.68, 0.18),
      new THREE.Vector3(2.14, 1.56, 0.08),
    ]);
    const pinnaRim = new THREE.Mesh(
      new THREE.TubeGeometry(pinnaCurve, 26, 0.13, 12, false),
      skinMat
    );
    pinnaRim.castShadow = true;
    earMountGroup.add(pinnaRim);

    const pinnaFunnel = new THREE.Mesh(
      new THREE.ConeGeometry(0.62, 0.42, 24, 1, true, Math.PI * 0.44, Math.PI * 1.12),
      skinMat
    );
    pinnaFunnel.rotation.z = -Math.PI / 2;
    pinnaFunnel.position.set(2.04, AXIS_Y, -0.02);
    earMountGroup.add(pinnaFunnel);

    // Cutaway Auditory Ear Canal (symmetrically open toward +Z, funneling toward eardrum!)
    const canalLen = 1.18;
    const canalCenterX = 2.66;
    const canalOuter = new THREE.Mesh(
      new THREE.CylinderGeometry(0.41, 0.35, canalLen, 24, 1, true, Math.PI * 0.44, Math.PI * 1.12),
      skinMat
    );
    canalOuter.rotation.z = Math.PI / 2;
    canalOuter.position.set(canalCenterX, AXIS_Y, 0);
    earMountGroup.add(canalOuter);

    const canalInner = new THREE.Mesh(
      new THREE.CylinderGeometry(0.35, 0.30, canalLen, 24, 1, true, Math.PI * 0.44, Math.PI * 1.12),
      canalInnerMat
    );
    canalInner.rotation.z = Math.PI / 2;
    canalInner.position.set(canalCenterX, AXIS_Y, 0);
    earMountGroup.add(canalInner);

    // Translucent Middle Ear Chamber (housing eardrum & ossicles)
    const middleChamber = new THREE.Mesh(
      new THREE.SphereGeometry(0.56, 22, 18),
      middleEarChamberMat
    );
    middleChamber.scale.set(1.05, 0.92, 0.72);
    middleChamber.position.set(3.56, AXIS_Y, -0.04);
    earMountGroup.add(middleChamber);

    // Vibrating Eardrum (Tympanic Membrane) at x = 3.24
    const eardrumBaseX = 3.24;
    const eardrumGroup = new THREE.Group();
    eardrumGroup.position.set(eardrumBaseX, AXIS_Y, 0);
    eardrumGroup.rotation.z = -0.22; // authentic anatomical tilt
    earMountGroup.add(eardrumGroup);

    const eardrumRingMat = makeEmissiveMat(0x38bdf8, 0.75, 0.25);
    const eardrumRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.32, 0.032, 12, 32),
      eardrumRingMat
    );
    eardrumRing.rotation.y = Math.PI / 2;
    eardrumGroup.add(eardrumRing);

    const eardrumMat = new THREE.MeshPhysicalMaterial({
      color: 0xa5f3fc,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.45,
      roughness: 0.16,
      metalness: 0.05,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
    });
    const eardrumMembrane = new THREE.Mesh(
      new THREE.ConeGeometry(0.31, 0.12, 28, 1, true),
      eardrumMat
    );
    eardrumMembrane.rotation.z = -Math.PI / 2;
    eardrumMembrane.position.x = 0.04;
    eardrumGroup.add(eardrumMembrane);

    // Ossicle Chain (Malleus -> Incus -> Stapes linking eardrum to oval window)
    const ossiclePivot = new THREE.Group();
    ossiclePivot.position.set(3.54, AXIS_Y + 0.16, 0.02);
    earMountGroup.add(ossiclePivot);

    const malleus = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.026, 0.34, 10), boneMat);
    malleus.position.set(-0.22, -0.12, 0);
    malleus.rotation.z = -0.58;
    ossiclePivot.add(malleus);

    const incusHead = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 12), boneMat);
    incusHead.position.set(0.0, 0.02, 0);
    ossiclePivot.add(incusHead);

    const incusLimb = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.024, 0.28, 10), boneMat);
    incusLimb.position.set(0.14, -0.06, 0);
    incusLimb.rotation.z = 0.72;
    ossiclePivot.add(incusLimb);

    const stapes = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.02, 8, 16), boneMat);
    stapes.position.set(0.28, -0.03, 0.02);
    stapes.rotation.y = Math.PI * 0.18;
    ossiclePivot.add(stapes);

    // Oval Window Ring at cochlea base (x = 3.90, y = 2.17)
    const ovalWindowPt = cochleaSpiralPoint(0);
    const ovalWindowRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.17, 0.028, 10, 24),
      brassMat
    );
    ovalWindowRing.rotation.y = Math.PI / 2;
    ovalWindowRing.position.copy(ovalWindowPt);
    earMountGroup.add(ovalWindowRing);

    // Vestibule + 3 Semicircular Canals (instantly recognizable inner-ear silhouette)
    const vestibule = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 14), boneMat);
    vestibule.position.set(4.06, 2.46, -0.05);
    earMountGroup.add(vestibule);

    const sc1 = new THREE.Mesh(new THREE.TorusGeometry(0.30, 0.042, 10, 28, Math.PI * 1.45), boneMat);
    sc1.position.set(4.04, 2.80, -0.08);
    sc1.rotation.set(0.15, 0.2, -0.4);
    earMountGroup.add(sc1);

    const sc2 = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.038, 10, 24, Math.PI * 1.4), boneMat);
    sc2.position.set(4.28, 2.66, -0.18);
    sc2.rotation.set(0.3, Math.PI * 0.48, -0.2);
    earMountGroup.add(sc2);

    const sc3 = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.036, 10, 24, Math.PI * 1.35), boneMat);
    sc3.position.set(3.84, 2.62, -0.16);
    sc3.rotation.set(Math.PI * 0.42, 0.1, 0.35);
    earMountGroup.add(sc3);

    // ─── Coiled 3D Spiral Cochlea (16 Glowing Tonotopic Segments!) ────
    const cochleaSegs = [];
    for (let i = 0; i < COCHLEA_SEGMENTS; i += 1) {
      const u0 = i / COCHLEA_SEGMENTS;
      const u1 = Math.min(1.0, (i + 1.06) / COCHLEA_SEGMENTS);
      const uMid = (i + 0.5) / COCHLEA_SEGMENTS;
      const pts = [];
      for (let s = 0; s <= 5; s += 1) {
        pts.push(cochleaSpiralPoint(lerp(u0, u1, s / 5)));
      }
      const segCurve = new THREE.CatmullRomCurve3(pts);
      const radius = lerp(0.155, 0.068, i / (COCHLEA_SEGMENTS - 1));
      const geom = new THREE.TubeGeometry(segCurve, 10, radius, 12, false);

      const baseColor = cochleaBaseColor(uMid, new THREE.Color());
      const mat = new THREE.MeshStandardMaterial({
        color: baseColor.clone(),
        emissive: baseColor.clone(),
        emissiveIntensity: 0.16,
        roughness: 0.28,
        metalness: 0.16,
      });
      const mesh = new THREE.Mesh(geom, mat);
      mesh.castShadow = true;
      earMountGroup.add(mesh);

      const midPos = cochleaSpiralPoint(uMid);
      cochleaSegs.push({
        index: i,
        uMid,
        baseColor,
        midPos,
        mesh,
        mat,
      });
    }

    // Apex end-cap orb
    const apexCapPt = cochleaSpiralPoint(1.0);
    const apexCapMat = cochleaSegs[COCHLEA_SEGMENTS - 1].mat;
    const apexCap = new THREE.Mesh(new THREE.SphereGeometry(0.072, 12, 12), apexCapMat);
    apexCap.position.copy(apexCapPt);
    earMountGroup.add(apexCap);

    // Translucent outer bony spiral casing (cutaway look)
    const fullSpiralPts = [];
    for (let s = 0; s <= 64; s += 1) {
      fullSpiralPts.push(cochleaSpiralPoint(s / 64));
    }
    const shellCurve = new THREE.CatmullRomCurve3(fullSpiralPts);
    const cochleaShell = new THREE.Mesh(
      new THREE.TubeGeometry(shellCurve, 64, 0.185, 12, false),
      makeGlassMat({ color: 0xe2e8f0, opacity: 0.14, roughness: 0.18, transmission: 0.7 })
    );
    earMountGroup.add(cochleaShell);

    // Traveling resonant focus glow orb riding right on the excited tonotopic point
    const focusOrbMat = new THREE.MeshBasicMaterial({
      color: 0x34d399,
      transparent: true,
      opacity: 0.85,
      toneMapped: false,
      depthWrite: false,
    });
    const focusOrb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 16), focusOrbMat);
    focusOrb.position.copy(cochleaSpiralPoint(0.5));
    earMountGroup.add(focusOrb);

    // Auditory Nerve Trunk + Pooled Action-Potential Neural Pulses
    const nerveCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(COCHLEA_CX + 0.05, COCHLEA_CY + 0.04, -0.14),
      new THREE.Vector3(5.22, 2.08, -0.18),
      new THREE.Vector3(5.58, 2.18, -0.2),
      new THREE.Vector3(5.96, 2.24, -0.22),
    ]);
    const nerveMat = new THREE.MeshStandardMaterial({
      color: 0xfde68a,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.14,
      roughness: 0.45,
      metalness: 0.08,
    });
    const nerveTrunk = new THREE.Mesh(
      new THREE.TubeGeometry(nerveCurve, 18, 0.085, 10, false),
      nerveMat
    );
    earMountGroup.add(nerveTrunk);

    const nervePulses = [];
    const pulseGeom = new THREE.SphereGeometry(0.062, 10, 10);
    for (let i = 0; i < NERVE_PULSE_COUNT; i += 1) {
      const pMat = new THREE.MeshBasicMaterial({
        color: 0x6ee7b7,
        transparent: true,
        opacity: 0.9,
        toneMapped: false,
      });
      const pMesh = new THREE.Mesh(pulseGeom, pMat);
      pMesh.visible = false;
      earMountGroup.add(pMesh);
      nervePulses.push({ mesh: pMesh, mat: pMat });
    }

    // ─── 4. Top Backdrop (y = 4.22): Floating 3D Log Frequency Scale Bar
    const scaleBarGroup = new THREE.Group();
    scaleBarGroup.position.set(0, SCALE_Y, SCALE_Z);
    root.add(scaleBarGroup);

    const scaleFrame = new THREE.Mesh(new THREE.BoxGeometry(SCALE_PLANE_W + 0.22, 0.96, 0.12), chassisMat);
    scaleFrame.position.set(0, 0, -0.07);
    scaleBarGroup.add(scaleFrame);

    // Subtle metallic top/bottom trim rails
    const railTop = new THREE.Mesh(new THREE.BoxGeometry(SCALE_PLANE_W + 0.28, 0.04, 0.14), chromeMat);
    railTop.position.set(0, 0.49, -0.06);
    const railBot = new THREE.Mesh(new THREE.BoxGeometry(SCALE_PLANE_W + 0.28, 0.04, 0.14), chromeMat);
    railBot.position.set(0, -0.49, -0.06);
    scaleBarGroup.add(railTop, railBot);

    const scaleCanvas = document.createElement('canvas');
    scaleCanvas.width = SCALE_CANVAS_W;
    scaleCanvas.height = 128;
    const scaleCtx = scaleCanvas.getContext('2d');
    const scaleTex = new THREE.CanvasTexture(scaleCanvas);
    scaleTex.colorSpace = THREE.SRGBColorSpace;
    scaleTex.minFilter = THREE.LinearFilter;

    const scaleFace = new THREE.Mesh(
      new THREE.PlaneGeometry(SCALE_PLANE_W, 0.88),
      new THREE.MeshBasicMaterial({ map: scaleTex, toneMapped: false })
    );
    scaleFace.position.set(0, 0, 0.01);
    scaleBarGroup.add(scaleFace);

    // Glowing sliding frequency cursor (draggable!)
    const cursorGroup = new THREE.Group();
    cursorGroup.position.set(logFreqToScaleX(3.0), SCALE_Y, SCALE_Z + 0.08);
    root.add(cursorGroup);

    const cursorLineMat = makeEmissiveMat(0x34d399, 1.5, 0.15);
    const cursorBar = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.96, 0.08), cursorLineMat);
    cursorGroup.add(cursorBar);

    const cursorHandle = createDragHandle(0x34d399, 0.20);
    cursorHandle.position.set(0, -0.54, 0.04);
    cursorGroup.add(cursorHandle);

    // Personal marked Low / High vertical pins on 3D scale bar
    const markLowPin = new THREE.Mesh(
      new THREE.BoxGeometry(0.048, 0.88, 0.06),
      makeEmissiveMat(0x34d399, 1.3, 0.2)
    );
    markLowPin.position.set(0, SCALE_Y, SCALE_Z + 0.05);
    markLowPin.visible = false;
    root.add(markLowPin);

    const markHighPin = new THREE.Mesh(
      new THREE.BoxGeometry(0.048, 0.88, 0.06),
      makeEmissiveMat(0xfbbf24, 1.3, 0.2)
    );
    markHighPin.position.set(0, SCALE_Y, SCALE_Z + 0.05);
    markHighPin.visible = false;
    root.add(markHighPin);

    // Static clean 3D annotations
    const spkLabel = createTextSprite('Tone Generator & Speaker', {
      fontSize: 22,
      color: '#cbd5e1',
      scale: 0.0085,
    });
    spkLabel.position.set(-5.0, 3.48, 0.2);
    root.add(spkLabel);

    const canalLabel = createTextSprite('Ear Canal', {
      fontSize: 20,
      color: '#fda4af',
      scale: 0.0078,
    });
    canalLabel.position.set(2.58, 1.36, 0.35);
    root.add(canalLabel);

    const drumLabel = createTextSprite('Eardrum', {
      fontSize: 20,
      color: '#7dd3fc',
      scale: 0.0078,
    });
    drumLabel.position.set(3.12, 2.86, 0.35);
    root.add(drumLabel);

    const cochleaLabel = createTextSprite('Cochlea (Base: High f · Apex: Low f)', {
      fontSize: 19,
      color: '#a7f3d0',
      scale: 0.0074,
    });
    cochleaLabel.position.set(4.56, 0.84, 0.45);
    root.add(cochleaLabel);

    const nerveLabel = createTextSprite('Auditory Nerve', {
      fontSize: 18,
      color: '#fde68a',
      scale: 0.0072,
    });
    nerveLabel.position.set(5.92, 2.66, -0.1);
    root.add(nerveLabel);

    // Pre-allocated scratch colors/vectors for zero-GC tick()
    const scratchColor = new THREE.Color();
    const dormantColor = new THREE.Color(0x283548);
    const focusPt = new THREE.Vector3();
    const nervePt = new THREE.Vector3();

    this._state = {
      root,
      ui,
      labels,
      params: { ...this.defaultParams },
      liveLogFreq: this.defaultParams.logFreq,
      prevTestMode: this.defaultParams.testMode,
      hasInitializedUpdate: false,
      _syncingSweep: false,
      sweepSyncAccum: 0,
      markedLowHz: null,
      markedHighHz: null,

      // 3D hardware refs
      genCanvas,
      genCtx,
      genTex,
      lastGenFreqStep: -1,
      lastGenAudioOn: null,
      lastGenPaused: null,
      lastGenVol: -1,
      freqKnobGroup,
      volKnobGroup,
      bandLedMat,
      spkLedRingMat,
      speakerConeGroup,
      spkBaffleX,
      tweeterDomeMat,

      waveRings,
      ringPhase: 0,

      eardrumGroup,
      eardrumBaseX,
      eardrumMat,
      eardrumRingMat,
      ossiclePivot,
      cochleaSegs,
      focusOrb,
      focusOrbMat,
      nerveCurve,
      nerveMat,
      nervePulses,
      nervePhase: 0,

      scaleCtx,
      scaleTex,
      lastScaleKey: '',
      cursorGroup,
      cursorHandle,
      cursorLineMat,
      markLowPin,
      markHighPin,

      // Scratch objects (zero GC)
      scratchColor,
      dormantColor,
      focusPt,
      nervePt,
      oscPhase: 0,
    };
  },

  onAudioEnabled(params) {
    const st = this._state;
    if (!st) return;
    const p = params || st.params;
    const f = freqFromLog(st.liveLogFreq);
    this._syncAudio(f, p);
    this._redrawGeneratorScreen(f, p);
  },

  onAction(actionKey, params) {
    const st = this._state;
    if (!st) return;
    const f = freqFromLog(st.liveLogFreq);

    if (actionKey === 'playTestTone') {
      if (!st.ui.audio.isEnabled()) {
        st.ui.audio.enableFromUserGesture();
        if (params.paused) {
          st.ui.setParams({ paused: false });
        } else {
          this._syncAudio(f, params);
          this._redrawGeneratorScreen(f, params);
        }
      } else if (params.paused) {
        st.ui.setParams({ paused: false });
      } else {
        st.ui.audio.setEnabled(false);
        this._redrawGeneratorScreen(f, params);
      }
      return;
    }

    if (actionKey === 'markLow') {
      st.markedLowHz = f;
      this.update(st.params);
      return;
    }

    if (actionKey === 'markHigh') {
      st.markedHighHz = f;
      this.update(st.params);
    }
  },

  getDragHandles() {
    const st = this._state;
    if (!st) return [];
    return [{ id: 'freqCursor', object: st.cursorHandle, plane: 'xy', cursor: 'ew-resize' }];
  },

  onDrag(handleId, worldPos) {
    const st = this._state;
    if (!st || handleId !== 'freqCursor') return;
    const nextLogF = scaleXToLogFreq(worldPos.x);
    st.liveLogFreq = nextLogF;
    st.ui.setParams({ testMode: 'manual', logFreq: nextLogF });
  },

  _syncAudio(f, params) {
    const st = this._state;
    if (!st) return;
    if (!st.ui.audio.isEnabled() || params.paused) {
      st.ui.audio.silence();
      return;
    }
    const gain = computeSafeAudioGain(f, params.volumePct);
    if (gain <= 0.0005) {
      st.ui.audio.silence();
    } else {
      st.ui.audio.setTone({ freq: Math.min(f, 22000), gain, type: 'sine' });
    }
  },

  _redrawGeneratorScreen(f, params) {
    const st = this._state;
    if (!st) return;
    const audioOn = st.ui.audio.isEnabled();
    const paused = Boolean(params.paused);
    const vol = Math.round(params.volumePct);
    const freqStep = Math.round(f * 10);
    if (
      freqStep === st.lastGenFreqStep &&
      audioOn === st.lastGenAudioOn &&
      paused === st.lastGenPaused &&
      vol === st.lastGenVol
    ) {
      return;
    }
    st.lastGenFreqStep = freqStep;
    st.lastGenAudioOn = audioOn;
    st.lastGenPaused = paused;
    st.lastGenVol = vol;
    const band = getBandInfo(f);
    drawGeneratorScreen(st.genCtx, 512, 192, f, band, audioOn, paused, vol);
    st.genTex.needsUpdate = true;
  },

  _redrawScaleBackdrop(params) {
    const st = this._state;
    if (!st) return;
    const prof = LISTENER_PROFILES[params.listenerProfile] || LISTENER_PROFILES.youth;
    const key = `${params.listenerProfile}|${st.markedLowHz ? st.markedLowHz.toFixed(1) : ''}|${st.markedHighHz ? st.markedHighHz.toFixed(1) : ''}`;
    if (key === st.lastScaleKey) return;
    st.lastScaleKey = key;
    drawScaleBarBackdrop(st.scaleCtx, 1024, 128, prof, st.markedLowHz, st.markedHighHz);
    st.scaleTex.needsUpdate = true;

    if (st.markedLowHz !== null) {
      st.markLowPin.visible = true;
      st.markLowPin.position.x = logFreqToScaleX(Math.log10(st.markedLowHz));
    } else {
      st.markLowPin.visible = false;
    }
    if (st.markedHighHz !== null) {
      st.markHighPin.visible = true;
      st.markHighPin.position.x = logFreqToScaleX(Math.log10(st.markedHighHz));
    } else {
      st.markHighPin.visible = false;
    }
  },

  _updateReadouts(f, params) {
    const st = this._state;
    if (!st) return;

    const band = getBandInfo(f);
    const prof = LISTENER_PROFILES[params.listenerProfile] || LISTENER_PROFILES.youth;
    const canHear = f >= prof.fMin && f <= prof.fMax;
    const lambda = SPEED_OF_SOUND / f;
    const markedText = formatMarkedRange(st.markedLowHz, st.markedHighHz);

    // Cochlea region description
    const cochU = clamp(
      1.0 - (Math.log10(f) - prof.cochleaLogMin) / Math.max(0.1, prof.cochleaLogMax - prof.cochleaLogMin),
      0,
      1
    );
    let regionNote;
    if (!canHear) {
      regionNote =
        f < prof.fMin
          ? `${prof.fullLabel} cannot hear ${formatFreq(f)} (below ${formatFreqShort(prof.fMin)} lower limit) — eardrum barely couples to cochlea.`
          : `${prof.fullLabel} cannot hear ${formatFreq(f)} (above ${formatFreqShort(prof.fMax)} upper limit) — hair cells do not respond.`;
    } else if (cochU < 0.32) {
      regionNote = `High-frequency sound excites the stiff BASE of the cochlea near the oval window (${prof.fullLabel} range: ${formatFreqShort(prof.fMin)} – ${formatFreqShort(prof.fMax)}).`;
    } else if (cochU < 0.68) {
      regionNote = `Mid-frequency sound excites the MIDDLE turns of the cochlea where ear sensitivity peaks (${prof.fullLabel}).`;
    } else {
      regionNote = `Low-frequency sound travels to the flexible APEX tip of the cochlea (${prof.fullLabel} range: ${formatFreqShort(prof.fMin)} – ${formatFreqShort(prof.fMax)}).`;
    }

    // HUD
    st.ui.setHUD({
      formulaLatex: '20\\text{ Hz} \\le f_{\\text{audible}} \\le 20\\text{ kHz},\\quad \\lambda = \\frac{v}{f}',
      formulaText: '20 Hz ≤ f_audible ≤ 20 kHz, λ = v / f',
      badge: { text: band.badge, tone: band.hudTone },
      metrics: [
        { label: 'Frequency f', value: formatFreq(f), tone: band.metricTone },
        { label: 'Wavelength λ', value: formatWavelength(lambda), tone: 'accent' },
        { label: 'Listener Can Hear?', value: canHear ? 'Yes' : 'No', tone: canHear ? 'emerald' : 'rose' },
        { label: 'My Marked Range', value: markedText, tone: 'amber' },
      ],
      note: regionNote,
    });

    // Dynamic 3D labels
    setDynamicLabel(
      st.labels,
      st.root,
      'waveTag',
      `Air Wave · λ = ${formatWavelength(lambda)}`,
      new THREE.Vector3(-0.7, 3.12, 0.15),
      { fontSize: 20, color: band.css, scale: 0.0082 }
    );

    const earStatusText = !canHear
      ? `${prof.label}: Inaudible`
      : cochU < 0.32
        ? `${prof.label}: Base (High f)`
        : cochU < 0.68
          ? `${prof.label}: Mid Cochlea`
          : `${prof.label}: Apex (Low f)`;
    setDynamicLabel(
      st.labels,
      st.root,
      'earStatus',
      earStatusText,
      new THREE.Vector3(4.35, 3.44, 0.15),
      {
        fontSize: 20,
        color: canHear ? prof.colorCss : '#fda4af',
        scale: 0.008,
      }
    );

    // PiP Preview: Species Hearing Range Comparison Chart
    st.ui.setImagePreview({
      title: 'Species Hearing Ranges',
      badge: formatFreqShort(f),
      badgeTone: band.previewTone,
      caption:
        markedText !== '--'
          ? `My range: ${markedText} · ${prof.fullLabel}: ${canHear ? 'Audible' : 'Inaudible'}`
          : `${prof.fullLabel} (${formatFreqShort(prof.fMin)}–${formatFreqShort(prof.fMax)}) · ${canHear ? 'Can hear' : 'Cannot hear'}`,
      draw: (ctx, w, h) => {
        drawSpeciesChart(ctx, w, h, f, params.listenerProfile, st.markedLowHz, st.markedHighHz);
      },
    });

    // Lab Graph: Human Hearing Threshold Curve (ISO 226 approximation, dB SPL vs. log10(f))
    const youthPts = [];
    const adultPts = [];
    const seniorPts = [];
    const samples = 110;
    for (let i = 0; i <= samples; i += 1) {
      const lx = lerp(1.0, 4.45, i / samples);
      const fi = Math.pow(10, lx);
      youthPts.push({ x: lx, y: humanThresholdDb(fi, 'youth') });
      adultPts.push({ x: lx, y: humanThresholdDb(fi, 'adult') });
      seniorPts.push({ x: lx, y: humanThresholdDb(fi, 'senior') });
    }

    const activeHumanKey =
      params.listenerProfile === 'senior'
        ? 'senior'
        : params.listenerProfile === 'adult'
          ? 'adult'
          : 'youth';
    const curLogF = Math.log10(f);
    const curThresh = humanThresholdDb(f, activeHumanKey);

    const series = [
      {
        points: youthPts,
        color: '#34d399',
        width: activeHumanKey === 'youth' ? 2.3 : 1.5,
        dash: activeHumanKey === 'youth' ? null : [4, 3],
        fill: activeHumanKey === 'youth' ? 'rgba(52, 211, 153, 0.10)' : null,
      },
      {
        points: adultPts,
        color: '#38bdf8',
        width: activeHumanKey === 'adult' ? 2.3 : 1.3,
        dash: activeHumanKey === 'adult' ? null : [3, 3],
      },
      {
        points: seniorPts,
        color: '#fbbf24',
        width: activeHumanKey === 'senior' ? 2.3 : 1.3,
        dash: activeHumanKey === 'senior' ? null : [2, 3],
      },
    ];

    const guides = [
      { x: Math.log10(20), label: '20 Hz', color: '#f59e0b', dash: [4, 3] },
      { x: Math.log10(20000), label: '20 kHz', color: '#a78bfa', dash: [4, 3] },
    ];
    if (st.markedLowHz !== null) {
      guides.push({
        x: Math.log10(st.markedLowHz),
        label: 'My Low',
        color: '#34d399',
        dash: [2, 2],
      });
    }
    if (st.markedHighHz !== null) {
      guides.push({
        x: Math.log10(st.markedHighHz),
        label: 'My High',
        color: '#38bdf8',
        dash: [2, 2],
      });
    }

    st.ui.setGraph({
      title: 'Human Hearing Threshold (ISO 226)',
      subtitle: 'Minimum audible dB SPL vs. log₁₀(f) — Youth, Adult & Senior roll-off',
      xLabel: 'log₁₀(f / Hz)',
      yLabel: 'Threshold (dB SPL)',
      xMin: 1.0,
      xMax: 4.5,
      yMin: -10,
      yMax: 100,
      xTicks: 7,
      yTicks: 5,
      formatX: (v) => {
        const hz = Math.pow(10, v);
        if (hz >= 1000) return `${(hz / 1000).toFixed(hz >= 10000 ? 0 : 1)}k`;
        return `${Math.round(hz)}`;
      },
      formatY: (v) => `${Math.round(v)}`,
      series,
      guides,
      currentPoint: {
        x: curLogF,
        y: curThresh,
        color: band.css,
      },
      badgeText: `Peak sensitivity: 2–5 kHz · Now: ${curThresh.toFixed(0)} dB`,
      table: {
        title: 'Species Hearing Limits',
        headers: ['Listener', 'Range', 'Can Hear Now?'],
        rows: [
          [
            { text: 'Elephant', tone: params.listenerProfile === 'elephant' ? 'rose' : '' },
            '14 Hz – 12 kHz',
            { text: f >= 14 && f <= 12000 ? 'Yes' : 'No', tone: f >= 14 && f <= 12000 ? 'emerald' : 'rose' },
          ],
          [
            { text: 'Human Youth', tone: params.listenerProfile === 'youth' ? 'emerald' : '' },
            '20 Hz – 20 kHz',
            { text: f >= 20 && f <= 20000 ? 'Yes' : 'No', tone: f >= 20 && f <= 20000 ? 'emerald' : 'rose' },
          ],
          [
            { text: 'Human Senior', tone: params.listenerProfile === 'senior' ? 'amber' : '' },
            '25 Hz – 11 kHz',
            { text: f >= 25 && f <= 11000 ? 'Yes' : 'No', tone: f >= 25 && f <= 11000 ? 'emerald' : 'rose' },
          ],
          [
            { text: 'Dog', tone: params.listenerProfile === 'dog' ? 'amber' : '' },
            '40 Hz – 45 kHz',
            { text: f >= 40 && f <= 45000 ? 'Yes' : 'No', tone: f >= 40 && f <= 45000 ? 'emerald' : 'rose' },
          ],
          [
            { text: 'Bat', tone: params.listenerProfile === 'bat' ? 'accent' : '' },
            '2 kHz – 110 kHz',
            { text: f >= 2000 && f <= 110000 ? 'Yes' : 'No', tone: f >= 2000 && f <= 110000 ? 'emerald' : 'rose' },
          ],
        ],
      },
    });
  },

  update(params) {
    const st = this._state;
    if (!st) return;

    const prevMode = st.prevTestMode;
    st.params = { ...params };
    st.prevTestMode = params.testMode;

    if (!st._syncingSweep) {
      if (st.hasInitializedUpdate && params.testMode === 'sweep' && prevMode !== 'sweep') {
        // Switching into Auto Sweep starts cleanly from 16 Hz
        st.liveLogFreq = SWEEP_LOG_MIN;
      } else {
        st.liveLogFreq = clamp(Number(params.logFreq) || 3.0, LOG_F_MIN, LOG_F_MAX);
      }
    }
    st.hasInitializedUpdate = true;

    const f = freqFromLog(st.liveLogFreq);
    const band = getBandInfo(f);

    // Update rotary knob positions
    const logNorm = clamp((st.liveLogFreq - LOG_F_MIN) / (LOG_F_MAX - LOG_F_MIN), 0, 1);
    st.freqKnobGroup.rotation.z = lerp(2.2, -2.2, logNorm);
    const volNorm = clamp((Number(params.volumePct) || 35) / 100, 0.1, 1.0);
    st.volKnobGroup.rotation.z = lerp(2.1, -2.1, volNorm);

    // Update band LEDs & cursor colors
    st.bandLedMat.color.setHex(band.hex);
    st.bandLedMat.emissive.setHex(band.hex);
    st.spkLedRingMat.color.setHex(band.hex);
    st.spkLedRingMat.emissive.setHex(band.hex);
    st.cursorLineMat.color.setHex(band.hex);
    st.cursorLineMat.emissive.setHex(band.hex);
    st.cursorGroup.position.x = logFreqToScaleX(st.liveLogFreq);

    // Redraw 3D scale bar backdrop & generator LCD
    this._redrawScaleBackdrop(params);
    this._redrawGeneratorScreen(f, params);

    // Sync Web Audio & UI readouts
    this._syncAudio(f, params);
    this._updateReadouts(f, params);
  },

  tick(elapsed, dt) {
    const st = this._state;
    if (!st) return;
    const safeDt = Number.isFinite(dt) ? Math.min(dt, 0.05) : 0;
    const { params } = st;

    // 1. Auto Sweep advancement (smooth 14 s sweep from 1.20 to 4.35, scaled by dt)
    if (params.testMode === 'sweep' && !params.paused) {
      const rate = (SWEEP_LOG_MAX - SWEEP_LOG_MIN) / SWEEP_DURATION_SEC;
      st.liveLogFreq += safeDt * rate;
      if (st.liveLogFreq > SWEEP_LOG_MAX) {
        st.liveLogFreq = SWEEP_LOG_MIN + (st.liveLogFreq - SWEEP_LOG_MAX);
      }

      const sweepF = freqFromLog(st.liveLogFreq);
      this._syncAudio(sweepF, params);
      this._redrawGeneratorScreen(sweepF, params);

      st.sweepSyncAccum += safeDt;
      if (st.sweepSyncAccum >= 0.075) {
        st.sweepSyncAccum = 0;
        const rounded = Number(st.liveLogFreq.toFixed(2));
        st._syncingSweep = true;
        st.ui.setParams({ logFreq: rounded });
        st._syncingSweep = false;
      }
    }

    const f = freqFromLog(st.liveLogFreq);
    this._redrawGeneratorScreen(f, params);
    const logNorm = clamp((st.liveLogFreq - LOG_F_MIN) / (LOG_F_MAX - LOG_F_MIN), 0, 1);
    const volNorm = clamp((Number(params.volumePct) || 35) / 100, 0.1, 1.0);
    const band = getBandInfo(f);
    const prof = LISTENER_PROFILES[params.listenerProfile] || LISTENER_PROFILES.youth;
    const sensitivity = listenerSensitivity(f, params.listenerProfile);
    const canHear = sensitivity > 0;

    // Keep 3D cursor, knob, and band LEDs synced at full 60 fps
    st.cursorGroup.position.x = logFreqToScaleX(st.liveLogFreq);
    st.freqKnobGroup.rotation.z = lerp(2.2, -2.2, logNorm);
    st.bandLedMat.color.setHex(band.hex);
    st.bandLedMat.emissive.setHex(band.hex);
    st.spkLedRingMat.color.setHex(band.hex);
    st.spkLedRingMat.emissive.setHex(band.hex);
    st.cursorLineMat.color.setHex(band.hex);
    st.cursorLineMat.emissive.setHex(band.hex);

    // Visual oscillation phase (perceptually mapped 2.5 Hz -> 22 Hz so 60fps animation is crisp)
    const visOscHz = lerp(2.5, 22.0, Math.pow(logNorm, 0.85));
    if (!params.paused) {
      st.oscPhase = (st.oscPhase + safeDt * visOscHz * Math.PI * 2) % (Math.PI * 200);
    }
    const waveOsc = Math.sin(st.oscPhase);
    const pulse = 0.5 + 0.5 * Math.sin(st.oscPhase * 0.5);

    // 2. Speaker cone excursion (larger woofer throw at low f, brighter tweeter at high f)
    const wooferThrow = lerp(0.14, 0.032, logNorm) * (0.45 + 0.55 * volNorm);
    st.speakerConeGroup.position.x = st.spkBaffleX - 0.08 + (params.paused ? 0 : waveOsc * wooferThrow);
    st.tweeterDomeMat.emissiveIntensity = 0.18 + logNorm * (0.65 + 0.55 * pulse) * volNorm;

    const ledPulse = params.paused ? 0.5 : 0.75 + 0.75 * pulse;
    st.bandLedMat.emissiveIntensity = ledPulse;
    st.spkLedRingMat.emissiveIntensity = 0.55 + 0.65 * pulse * volNorm;

    // 3. Pooled acoustic pressure-wave rings travelling smoothly from speaker to ear
    // Constant propagation speed in air, continuously shrinking wavelength as logFreq rises!
    const cyclesInSpan = lerp(2.2, 18.5, Math.pow(logNorm, 1.05));
    const speedSpansPerSec = 0.52;
    if (!params.paused) {
      st.ringPhase = (st.ringPhase + safeDt * speedSpansPerSec * cyclesInSpan) % 1;
    }

    const spanX = WAVE_X1 - WAVE_X0;
    for (let i = 0; i < WAVE_RING_COUNT; i += 1) {
      const r = st.waveRings[i];
      const u = (st.ringPhase + i) / cyclesInSpan;
      if (u < 0 || u > 1) {
        r.mesh.visible = false;
        continue;
      }
      r.mesh.visible = true;
      r.mesh.position.x = WAVE_X0 + u * spanX;
      // Gently expand into free field, then funnel into outer ear pinna
      const arch = Math.sin(u * Math.PI);
      const scale = lerp(0.68, 0.78, u) + arch * (0.28 + 0.18 * volNorm);
      r.mesh.scale.set(scale, scale, 1);

      // Smooth fade-in/fade-out at boundaries (zero popping!)
      const edgeIn = clamp(u / 0.10, 0, 1);
      const edgeOut = clamp((1.0 - u) / 0.12, 0, 1);
      r.mat.opacity = clamp(edgeIn * edgeOut * (0.26 + 0.62 * volNorm), 0.02, 0.88);
      r.mat.color.setHex(band.hex);
    }

    // 4. Eardrum (Tympanic Membrane) & Ossicles vibration
    // Strongly oscillates within active listener's audible range; barely moves outside!
    const drumResponse = canHear ? (0.35 + 0.65 * sensitivity) * (0.4 + 0.6 * volNorm) : 0.05;
    const drumOsc = Math.sin(st.oscPhase - 1.35);
    const drumDisp = params.paused ? 0 : drumOsc * 0.095 * drumResponse;
    st.eardrumGroup.position.x = st.eardrumBaseX + drumDisp;
    st.eardrumGroup.scale.set(1 + drumDisp * 1.4, 1, 1);
    st.eardrumMat.emissive.setHex(canHear ? prof.colorHex : 0x475569);
    st.eardrumMat.emissiveIntensity = canHear
      ? 0.32 + 0.95 * drumResponse * (0.5 + 0.5 * drumOsc)
      : 0.08;
    st.eardrumRingMat.emissive.setHex(canHear ? prof.colorHex : 0x475569);
    st.eardrumRingMat.emissiveIntensity = canHear ? 0.55 + 0.55 * drumResponse : 0.14;

    st.ossiclePivot.rotation.z = params.paused ? 0 : drumOsc * 0.14 * drumResponse;

    // 5. 16-Segment Coiled Tonotopic Cochlea Excitation
    // High frequencies excite stiff BASE (u -> 0, violet/cyan); low frequencies excite APEX (u -> 1, emerald/amber)
    const targetU = clamp(
      1.0 - (st.liveLogFreq - prof.cochleaLogMin) / Math.max(0.1, prof.cochleaLogMax - prof.cochleaLogMin),
      0,
      1
    );
    const spread = 0.095;

    for (let i = 0; i < COCHLEA_SEGMENTS; i += 1) {
      const seg = st.cochleaSegs[i];
      const du = seg.uMid - targetU;
      const gauss = Math.exp(-(du * du) / (2 * spread * spread));

      if (canHear) {
        const exc = gauss * (0.45 + 0.55 * sensitivity) * (0.45 + 0.55 * volNorm);
        const ripple = 0.85 + 0.25 * Math.sin(st.oscPhase - i * 0.45);
        st.scratchColor.copy(st.dormantColor).lerp(seg.baseColor, 0.28 + 0.72 * exc);
        seg.mat.color.copy(st.scratchColor);
        seg.mat.emissive.copy(seg.baseColor);
        seg.mat.emissiveIntensity = 0.12 + exc * 2.15 * ripple;
      } else {
        st.scratchColor.copy(st.dormantColor).lerp(seg.baseColor, 0.12);
        seg.mat.color.copy(st.scratchColor);
        seg.mat.emissive.copy(st.dormantColor);
        seg.mat.emissiveIntensity = 0.05;
      }
    }

    // Traveling glowing focus orb on active basilar membrane position
    if (canHear) {
      cochleaSpiralPoint(targetU, st.focusPt);
      st.focusOrb.visible = true;
      st.focusOrb.position.copy(st.focusPt);
      cochleaBaseColor(targetU, st.scratchColor);
      st.focusOrbMat.color.copy(st.scratchColor);
      const orbPulse = 0.82 + 0.34 * (0.5 + 0.5 * Math.sin(st.oscPhase));
      const orbScale = orbPulse * (0.75 + 0.45 * sensitivity * volNorm);
      st.focusOrb.scale.setScalar(orbScale);
      st.focusOrbMat.opacity = clamp(0.38 + 0.46 * sensitivity * volNorm, 0.2, 0.88);
    } else {
      st.focusOrb.visible = false;
    }

    // 6. Auditory Nerve Action-Potential Pulses (fire only when listener can hear!)
    if (canHear && !params.paused) {
      st.nervePhase = (st.nervePhase + safeDt * (0.9 + 0.9 * sensitivity)) % 1;
    }
    st.nerveMat.emissiveIntensity = canHear ? 0.28 + 0.42 * sensitivity * pulse : 0.05;

    for (let i = 0; i < NERVE_PULSE_COUNT; i += 1) {
      const p = st.nervePulses[i];
      if (!canHear) {
        p.mesh.visible = false;
        continue;
      }
      p.mesh.visible = true;
      const u = (st.nervePhase + i / NERVE_PULSE_COUNT) % 1;
      st.nerveCurve.getPoint(u, st.nervePt);
      p.mesh.position.copy(st.nervePt);
      p.mat.color.setHex(prof.colorHex);
      p.mat.opacity = Math.sin(u * Math.PI) * (0.5 + 0.5 * volNorm);
      p.mesh.scale.setScalar(0.65 + 0.55 * sensitivity);
    }
  },

  dispose(parentGroup) {
    const st = this._state;
    if (!st) return;
    st.ui.audio.silence();
    parentGroup.remove(st.root);
    disposeObject3D(st.root);
    this._state = null;
  },
};
