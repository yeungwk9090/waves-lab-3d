import * as THREE from 'three';
import {
  clamp, lerp,
  makeAnodizedMat, makeMetalMat, makeBrassMat, makeEmissiveMat,
  createDynamicWaveRibbon, createTextSprite, setDynamicLabel, disposeObject3D,
} from '../utils/waveMath.js';

const PRESET_FREQS = {
  aircraft: 120,
  train: 250,
  voice: 1200,
};

const AXIS_Y = 2.25;
const EXT_X0 = -5.15;
const DRIVER_X = 0.72;
const EARDRUM_X = 5.18;
const NUM_EXT_PTS = 90;
const NUM_MIX_PTS = 96;
const WAVE_AMP = 0.86;
const NUM_SPL_LEDS = 8;

function computeAncMetrics(freq, latencyMs, gainMatch, ancEnabled) {
  const dtSec = latencyMs * 1e-3;
  const deltaRad = 2 * Math.PI * freq * dtSec;
  const deltaDeg = (deltaRad * 180) / Math.PI;
  const g = ancEnabled ? gainMatch : 0;
  // Exact phasor magnitude of sin(wt) + g * sin(wt + pi + delta)
  const residualRatio = Math.sqrt(Math.max(0, 1 + g * g - 2 * g * Math.cos(deltaRad)));
  const nrDb = -20 * Math.log10(Math.max(residualRatio, 0.01));
  return { deltaRad, deltaDeg, g, residualRatio, nrDb };
}

function drawThreeTracePreview(ctx, w, h, params, phase) {
  const { ancEnabled, freq, latencyMs, gainMatch } = params;
  const { deltaRad, g, residualRatio } = computeAncMetrics(freq, latencyMs, gainMatch, ancEnabled);

  ctx.fillStyle = '#050a14';
  ctx.fillRect(0, 0, w, h);

  // Subtle vertical oscilloscope grid lines
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.12)';
  ctx.lineWidth = 1;
  for (let gx = 24; gx < w; gx += 36) {
    ctx.beginPath();
    ctx.moveTo(gx, 8);
    ctx.lineTo(gx, h - 8);
    ctx.stroke();
  }

  const tracks = [
    { label: 'NOISE', cy: 34, color: '#fbbf24', fn: (x) => Math.sin(x) },
    {
      label: ancEnabled ? 'ANTI-NOISE (π+δ)' : 'ANTI-NOISE (OFF)',
      cy: 88,
      color: ancEnabled ? '#38bdf8' : '#475569',
      fn: (x) => (ancEnabled ? g * Math.sin(x + Math.PI + deltaRad) : 0),
    },
    {
      label: 'RESIDUAL AT EAR',
      cy: 142,
      color: residualRatio > 1.05 ? '#f43f5e' : '#34d399',
      fn: (x) => Math.sin(x) + (ancEnabled ? g * Math.sin(x + Math.PI + deltaRad) : 0),
    },
  ];

  // Visual cycles scale softly with log(freq) so 60 Hz..2000 Hz all look crisp on screen
  const visCycles = lerp(1.8, 5.2, clamp((Math.log10(freq) - Math.log10(60)) / (Math.log10(2000) - Math.log10(60)), 0, 1));
  const ampPx = 17;

  for (const tr of tracks) {
    // Center baseline
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(10, tr.cy);
    ctx.lineTo(w - 10, tr.cy);
    ctx.stroke();

    // Label
    ctx.fillStyle = tr.color;
    ctx.font = "700 8.5px 'JetBrains Mono', monospace";
    ctx.textAlign = 'left';
    ctx.fillText(tr.label, 10, tr.cy - 18);

    // Waveform trace
    ctx.strokeStyle = tr.color;
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    const nPts = 96;
    for (let i = 0; i <= nPts; i++) {
      const u = i / nPts;
      const px = 10 + u * (w - 20);
      const arg = u * visCycles * Math.PI * 2 - phase;
      const yVal = clamp(tr.fn(arg), -1.8, 1.8);
      const py = tr.cy - yVal * ampPx * 0.72;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }
}

let root = null;
let uiRef = null;
let state = null;
let prevNoiseType = null;
let prevFreq = null;
let simPhase = 0;
let pipAccum = 0;

// Dynamic scene refs
let extNoiseRibbon = null;
let mixNoiseRibbon = null;
let mixAntiRibbon = null;
let mixResidRibbon = null;
let extPts = [];
let mixNoisePts = [];
let mixAntiPts = [];
let mixResidPts = [];

let dspChipMat = null;
let refMicLedMat = null;
let driverCone = null;
let eardrumDisc = null;
let spkRing = null;
let splLedMats = [];
let labels = new Map();

function updateWaveRibbons() {
  if (!state || !extNoiseRibbon) return;
  const { ancEnabled, freq, latencyMs, gainMatch } = state;
  const { deltaRad, g, residualRatio } = computeAncMetrics(freq, latencyMs, gainMatch, ancEnabled);

  // Smooth log-frequency visual spatial wavenumber
  const normF = clamp((Math.log10(freq) - Math.log10(60)) / (Math.log10(2000) - Math.log10(60)), 0, 1);
  const kVis = lerp(1.15, 3.65, normF);

  for (let i = 0; i < NUM_EXT_PTS; i++) {
    const u = i / (NUM_EXT_PTS - 1);
    const x = lerp(EXT_X0, DRIVER_X, u);
    const y = WAVE_AMP * Math.sin(kVis * (x - EXT_X0) - simPhase);
    extPts[i].x = x;
    extPts[i].y = AXIS_Y + y;
    extPts[i].z = 0;
  }
  extNoiseRibbon.setPoints(extPts);

  for (let i = 0; i < NUM_MIX_PTS; i++) {
    const u = i / (NUM_MIX_PTS - 1);
    const x = lerp(DRIVER_X, EARDRUM_X, u);
    const arg = kVis * (x - EXT_X0) - simPhase;
    const yNoise = WAVE_AMP * Math.sin(arg);
    const yAnti = ancEnabled ? WAVE_AMP * g * Math.sin(arg + Math.PI + deltaRad) : 0;
    const yRes = clamp(yNoise + yAnti, -1.65, 1.65);

    mixNoisePts[i].x = x;
    mixNoisePts[i].y = AXIS_Y + yNoise;
    mixNoisePts[i].z = -0.34;

    mixAntiPts[i].x = x;
    mixAntiPts[i].y = AXIS_Y + yAnti;
    mixAntiPts[i].z = 0.34;

    mixResidPts[i].x = x;
    mixResidPts[i].y = AXIS_Y + yRes;
    mixResidPts[i].z = 0;
  }

  mixNoiseRibbon.setPoints(mixNoisePts, 0.78);
  mixAntiRibbon.visible = ancEnabled;
  if (ancEnabled) mixAntiRibbon.setPoints(mixAntiPts, 0.78);

  mixResidRibbon.setColor(residualRatio > 1.05 ? 0xf43f5e : 0x34d399);
  mixResidRibbon.setPoints(mixResidPts, 1.15);

  // Driver diaphragm & eardrum live mechanical motion
  if (driverCone) {
    const drvArg = kVis * (DRIVER_X - EXT_X0) - simPhase;
    const drvDisp = ancEnabled ? 0.12 * g * Math.sin(drvArg + Math.PI + deltaRad) : 0;
    driverCone.position.x = DRIVER_X + drvDisp;
  }
  if (eardrumDisc) {
    const earArg = kVis * (EARDRUM_X - EXT_X0) - simPhase;
    const earDisp =
      0.13 * (Math.sin(earArg) + (ancEnabled ? g * Math.sin(earArg + Math.PI + deltaRad) : 0));
    eardrumDisc.position.x = EARDRUM_X + 0.08 + earDisp;
  }
}

function pushPipPreview() {
  if (!state || !uiRef) return;
  const { ancEnabled, freq, latencyMs, gainMatch } = state;
  const { nrDb, residualRatio } = computeAncMetrics(freq, latencyMs, gainMatch, ancEnabled);
  uiRef.setImagePreview({
    title: 'Eardrum 3-Trace Waveform',
    badge: ancEnabled ? `${nrDb >= 0 ? '−' : '+'}${Math.abs(nrDb).toFixed(1)} dB` : 'ANC OFF',
    badgeTone: !ancEnabled ? 'infinity' : residualRatio < 0.35 ? 'real' : 'virtual',
    caption: `Noise + Anti-Noise → Residual (${(residualRatio * 100).toFixed(0)}%)`,
    draw: (ctx, w, h) => drawThreeTracePreview(ctx, w, h, state, simPhase),
  });
}

export default {
  id: 'activeNoiseCancel',
  title: 'Active Noise Cancellation (ANC) Headphones',
  shortTitle: 'Active Noise Cancellation',
  formulaPreview: 'Δφ = π (Destructive)',
  description:
    'Inspect inside a cutaway ANC headphone earcup to see how an external microphone and DSP phase-inverter cancel cabin noise—and why even 0.4 ms of DSP latency breaks high-frequency cancellation.',
  benchChip: 'Acoustic Chamber: 0 to 16 cm',
  hideLabTable: false,
  hasAudio: true,
  iconSvg: `<svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M3 10 V8.5 A6 6 0 0 1 15 8.5 V10"/>
    <rect x="2" y="9.5" width="3" height="5" rx="1.2"/>
    <rect x="13" y="9.5" width="3" height="5" rx="1.2"/>
    <path d="M6.8 11.8 Q9 9.5 11.2 11.8" stroke-opacity="0.7"/>
  </svg>`,
  cameraPreset: {
    pos3D: [1.4, 5.8, 15.6],
    target3D: [0.0, 2.25, 0],
    view2D: 'side',
    orthoHeight: 9.8,
    target2D: [0.0, 2.25, 0],
  },
  defaultParams: {
    ancEnabled: true,
    noiseType: 'aircraft',
    freq: 120,
    latencyMs: 0.15,
    gainMatch: 1.0,
    paused: false,
  },
  controls: [
    {
      type: 'toggle',
      key: 'ancEnabled',
      label: 'ANC Power On/Off',
    },
    {
      type: 'segmented',
      key: 'noiseType',
      label: 'External Noise Source',
      options: [
        { value: 'aircraft', label: 'Aircraft (120 Hz)' },
        { value: 'train', label: 'Train (250 Hz)' },
        { value: 'voice', label: 'Voice (1200 Hz)' },
        { value: 'custom', label: 'Custom' },
      ],
    },
    {
      type: 'range',
      key: 'freq',
      label: 'Noise Frequency f',
      min: 60,
      max: 2000,
      step: 10,
      decimals: 0,
      unit: 'Hz',
    },
    {
      type: 'range',
      key: 'latencyMs',
      label: 'DSP Processing Latency Δt',
      min: 0.0,
      max: 1.5,
      step: 0.02,
      decimals: 2,
      unit: 'ms',
      hint: 'Even 0.4 ms delay shifts 1200 Hz by 173° (breaking cancellation!) while barely affecting 120 Hz hum',
    },
    {
      type: 'range',
      key: 'gainMatch',
      label: 'Anti-Noise Gain Match g',
      min: 0.5,
      max: 1.2,
      step: 0.02,
      decimals: 2,
      hint: 'g = 1.00 matches incoming noise amplitude exactly',
    },
    {
      type: 'toggle',
      key: 'paused',
      label: 'Pause Animation',
    },
  ],

  init(parentGroup, ui) {
    uiRef = ui;
    prevNoiseType = null;
    prevFreq = null;
    simPhase = 0;
    pipAccum = 0;
    labels = new Map();
    splLedMats = [];

    extPts = Array.from({ length: NUM_EXT_PTS }, () => ({ x: 0, y: AXIS_Y, z: 0 }));
    mixNoisePts = Array.from({ length: NUM_MIX_PTS }, () => ({ x: 0, y: AXIS_Y, z: -0.34 }));
    mixAntiPts = Array.from({ length: NUM_MIX_PTS }, () => ({ x: 0, y: AXIS_Y, z: 0.34 }));
    mixResidPts = Array.from({ length: NUM_MIX_PTS }, () => ({ x: 0, y: AXIS_Y, z: 0 }));

    root = new THREE.Group();
    parentGroup.add(root);

    const anodizedMat = makeAnodizedMat(0x1e293b, 0.36, 0.78);
    const darkMat = makeAnodizedMat(0x0f172a, 0.45, 0.55);
    const metalMat = makeMetalMat(0x94a3b8, 0.25, 0.88);
    const foamMat = new THREE.MeshStandardMaterial({ color: 0x1e2430, roughness: 0.88, metalness: 0.05 });

    // ─── Left External Cabin Noise Speaker Source ────────────────────
    const spkX = -5.85;
    const spkBase = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.22, 1.5), anodizedMat);
    spkBase.position.set(spkX, 0.11, 0);
    const spkStand = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 1.4, 14), metalMat);
    spkStand.position.set(spkX, 0.9, 0);
    const spkCab = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.25, 1.55), anodizedMat);
    spkCab.position.set(spkX, AXIS_Y, 0);
    spkCab.castShadow = true;
    const spkWoofer = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.38, 0.22, 24), darkMat);
    spkWoofer.rotation.z = Math.PI / 2;
    spkWoofer.position.set(spkX + 0.52, AXIS_Y, 0);
    spkRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.62, 0.04, 10, 28),
      makeEmissiveMat(0xfbbf24, 1.2)
    );
    spkRing.rotation.y = Math.PI / 2;
    spkRing.position.set(spkX + 0.62, AXIS_Y, 0);

    const spkLbl = createTextSprite('Cabin Noise Source', { color: '#fde68a', fontSize: 22, scale: 0.0082 });
    spkLbl.position.set(spkX, AXIS_Y + 1.62, 0);
    root.add(spkBase, spkStand, spkCab, spkWoofer, spkRing, spkLbl);

    // ─── Cutaway Over-Ear Headphone Earcup on Acoustic Stand ─────────
    const cupX = 0.45;
    const cupStandBase = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.2, 1.8), anodizedMat);
    cupStandBase.position.set(cupX + 0.2, 0.1, 0);
    const cupStandPost = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 0.65, 14), metalMat);
    cupStandPost.position.set(cupX + 0.2, 0.52, 0);
    root.add(cupStandBase, cupStandPost);

    // Cutaway outer earcup shell (rear semicircle so front +Z is cleanly open!)
    const cupShell = new THREE.Mesh(
      new THREE.CylinderGeometry(1.62, 1.74, 1.48, 28, 1, false, Math.PI * 0.5, Math.PI),
      new THREE.MeshStandardMaterial({
        color: 0x1e293b,
        roughness: 0.32,
        metalness: 0.65,
        side: THREE.DoubleSide,
      })
    );
    cupShell.rotation.z = Math.PI / 2;
    cupShell.position.set(cupX, AXIS_Y, 0);
    root.add(cupShell);

    // Plush cutaway memory-foam ear cushion arc on right side of earcup
    const cushion = new THREE.Mesh(
      new THREE.TorusGeometry(1.56, 0.28, 14, 32, Math.PI),
      foamMat
    );
    cushion.rotation.y = Math.PI / 2;
    cushion.rotation.z = -Math.PI / 2;
    cushion.position.set(cupX + 0.85, AXIS_Y, 0);
    root.add(cushion);

    // Stylized headphone headband arch rising above earcup
    const bandArch = new THREE.Mesh(
      new THREE.TorusGeometry(2.1, 0.11, 10, 32, Math.PI * 0.55),
      anodizedMat
    );
    bandArch.position.set(cupX + 1.45, AXIS_Y + 1.85, 0);
    bandArch.rotation.z = Math.PI * 0.45;
    root.add(bandArch);

    // External Reference Microphone Capsule (top-left rim of earcup)
    const refMic = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.34, 14), metalMat);
    refMic.rotation.z = Math.PI / 2;
    refMic.position.set(cupX - 0.82, AXIS_Y + 1.05, 0);
    refMicLedMat = makeEmissiveMat(0xfbbf24, 1.4);
    const refMicLed = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 12), refMicLedMat);
    refMicLed.position.set(cupX - 1.0, AXIS_Y + 1.05, 0);

    // Internal DSP Phase-Inverter Chip + PCB trace
    const pcbBoard = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.42, 0.12), makeAnodizedMat(0x065f46, 0.4, 0.3));
    pcbBoard.position.set(cupX - 0.05, AXIS_Y + 1.12, -0.35);
    dspChipMat = makeEmissiveMat(0x38bdf8, 1.3);
    const dspChip = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.26, 0.16), dspChipMat);
    dspChip.position.set(cupX - 0.05, AXIS_Y + 1.12, -0.26);

    // Internal Headphone Dynamic Driver Diaphragm Cone
    driverCone = new THREE.Mesh(
      new THREE.ConeGeometry(0.68, 0.32, 24, 1, true),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.35, metalness: 0.6, side: THREE.DoubleSide })
    );
    driverCone.rotation.z = -Math.PI / 2;
    driverCone.position.set(DRIVER_X, AXIS_Y, 0);
    const driverMagnet = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.24, 18), makeBrassMat(0xd4a950));
    driverMagnet.rotation.z = Math.PI / 2;
    driverMagnet.position.set(DRIVER_X - 0.26, AXIS_Y, 0);

    const micLbl = createTextSprite('Ref Mic → DSP (180° Invert)', { color: '#7dd3fc', fontSize: 21, scale: 0.008 });
    micLbl.position.set(cupX - 0.3, AXIS_Y + 1.92, 0);
    const drvLbl = createTextSprite('ANC Driver', { color: '#38bdf8', fontSize: 20, scale: 0.0078 });
    drvLbl.position.set(DRIVER_X, AXIS_Y - 1.48, 0);

    root.add(refMic, refMicLed, pcbBoard, dspChip, driverCone, driverMagnet, micLbl, drvLbl);

    // ─── Right Artificial Ear / Eardrum Sensor + Live SPL Bar ────────
    const earBase = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.22, 1.6), anodizedMat);
    earBase.position.set(EARDRUM_X + 0.55, 0.11, 0);
    const earWall = new THREE.Mesh(new THREE.BoxGeometry(0.45, 2.5, 1.6), anodizedMat);
    earWall.position.set(EARDRUM_X + 0.55, AXIS_Y, 0);
    const earCanal = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.12, 12, 28), metalMat);
    earCanal.rotation.y = Math.PI / 2;
    earCanal.position.set(EARDRUM_X + 0.28, AXIS_Y, 0);

    eardrumDisc = new THREE.Mesh(
      new THREE.CylinderGeometry(0.56, 0.56, 0.06, 24),
      makeEmissiveMat(0x34d399, 0.9)
    );
    eardrumDisc.rotation.z = Math.PI / 2;
    eardrumDisc.position.set(EARDRUM_X + 0.1, AXIS_Y, 0);

    const earLbl = createTextSprite('Eardrum Sensor', { color: '#6ee7b7', fontSize: 22, scale: 0.0082 });
    earLbl.position.set(EARDRUM_X + 0.55, AXIS_Y + 1.62, 0);
    root.add(earBase, earWall, earCanal, eardrumDisc, earLbl);

    // Vertical 8-LED Residual SPL Meter Bar
    const ledHousing = new THREE.Mesh(new THREE.BoxGeometry(0.36, 2.2, 0.36), darkMat);
    ledHousing.position.set(EARDRUM_X + 1.25, AXIS_Y, 0.2);
    root.add(ledHousing);
    const ledGeom = new THREE.BoxGeometry(0.24, 0.16, 0.12);
    for (let i = 0; i < NUM_SPL_LEDS; i++) {
      const col = i < 3 ? 0x34d399 : i < 6 ? 0xfbbf24 : 0xf43f5e;
      const mat = makeEmissiveMat(col, 0.15);
      const led = new THREE.Mesh(ledGeom, mat);
      led.position.set(EARDRUM_X + 1.25, AXIS_Y - 0.88 + i * 0.25, 0.36);
      splLedMats.push({ mat, col });
      root.add(led);
    }

    // ─── Dynamic 3D Wave Ribbons ─────────────────────────────────────
    extNoiseRibbon = createDynamicWaveRibbon(NUM_EXT_PTS, 0.06, 0xfbbf24, { plane: 'xy', opacity: 0.96 });
    mixNoiseRibbon = createDynamicWaveRibbon(NUM_MIX_PTS, 0.048, 0xfbbf24, { plane: 'xy', opacity: 0.62 });
    mixAntiRibbon = createDynamicWaveRibbon(NUM_MIX_PTS, 0.048, 0x38bdf8, { plane: 'xy', opacity: 0.68 });
    mixResidRibbon = createDynamicWaveRibbon(NUM_MIX_PTS, 0.065, 0x34d399, { plane: 'xy', opacity: 0.98 });
    root.add(extNoiseRibbon, mixNoiseRibbon, mixAntiRibbon, mixResidRibbon);
  },

  onAudioEnabled(params) {
    this.update(params);
  },

  update(params) {
    if (!root) return;

    // Bidirectional preset <-> frequency sync without recursion loops
    const typeChanged = prevNoiseType !== null && params.noiseType !== prevNoiseType;
    const freqChanged = prevFreq !== null && Math.abs(params.freq - prevFreq) > 1e-3;

    if (typeChanged && !freqChanged && params.noiseType in PRESET_FREQS) {
      const targetFreq = PRESET_FREQS[params.noiseType];
      prevNoiseType = params.noiseType;
      prevFreq = targetFreq;
      uiRef?.setParams({ freq: targetFreq });
      return;
    }

    if (freqChanged && !typeChanged && params.noiseType !== 'custom') {
      const expected = PRESET_FREQS[params.noiseType];
      if (expected !== undefined && Math.abs(params.freq - expected) > 1e-3) {
        prevFreq = params.freq;
        prevNoiseType = 'custom';
        uiRef?.setParams({ noiseType: 'custom' });
        return;
      }
    }

    prevNoiseType = params.noiseType;
    prevFreq = params.freq;

    state = { ...params };
    const { ancEnabled, freq, latencyMs, gainMatch, paused } = state;
    const { deltaDeg, residualRatio, nrDb } = computeAncMetrics(freq, latencyMs, gainMatch, ancEnabled);

    // Update hardware emissives & SPL bar LEDs
    if (dspChipMat) {
      dspChipMat.color.setHex(ancEnabled ? 0x38bdf8 : 0x334155);
      dspChipMat.emissive.setHex(ancEnabled ? 0x38bdf8 : 0x000000);
      dspChipMat.emissiveIntensity = ancEnabled ? 1.45 : 0.0;
    }
    if (refMicLedMat) {
      refMicLedMat.emissiveIntensity = ancEnabled ? 1.5 : 0.25;
    }
    if (eardrumDisc) {
      const earHex = residualRatio > 1.05 ? 0xf43f5e : residualRatio < 0.35 ? 0x34d399 : 0xfbbf24;
      eardrumDisc.material.color.setHex(earHex);
      eardrumDisc.material.emissive.setHex(earHex);
    }

    const activeLeds = Math.round(clamp(residualRatio / 1.5, 0, 1) * NUM_SPL_LEDS);
    for (let i = 0; i < NUM_SPL_LEDS; i++) {
      const lit = i < activeLeds;
      splLedMats[i].mat.emissiveIntensity = lit ? 1.6 : 0.08;
      splLedMats[i].mat.color.setHex(lit ? splLedMats[i].col : 0x1e293b);
    }

    // Dynamic 3D status label above mixing chamber
    setDynamicLabel(
      labels,
      root,
      'mixLbl',
      !ancEnabled
        ? 'ANC OFF · Full Noise Reaches Ear (100%)'
        : residualRatio > 1.05
          ? `Phase Error ${deltaDeg.toFixed(0)}° → CONSTRUCTIVE AMPLIFICATION!`
          : `Residual: ${(residualRatio * 100).toFixed(0)}% (${nrDb >= 0 ? '−' : '+'}${Math.abs(nrDb).toFixed(1)} dB)`,
      new THREE.Vector3((DRIVER_X + EARDRUM_X) / 2, AXIS_Y + 1.55, 0),
      {
        color: !ancEnabled ? '#fde68a' : residualRatio > 1.05 ? '#fda4af' : '#6ee7b7',
        fontSize: 22,
        scale: 0.0084,
      }
    );

    updateWaveRibbons();
    pushPipPreview();

    // Web Audio integration: realistic cabin engine hum + filtered air rush drops dramatically with ANC!
    if (uiRef?.audio) {
      if (paused) {
        uiRef.audio.silence();
      } else {
        uiRef.audio.setCabinNoise({
          freq: clamp(freq, 60, 2000),
          gain: 0.38,
          ancResidual: residualRatio,
        });
      }
    }

    // Determine effectiveness badge
    let badgeText = 'ANC Bypassed (OFF)';
    let badgeTone = 'info';
    if (ancEnabled) {
      if (nrDb >= 14) {
        badgeText = 'Strong Destructive Cancellation';
        badgeTone = 'good';
      } else if (nrDb >= 3) {
        badgeText = 'Partial Cancellation';
        badgeTone = 'warn';
      } else if (nrDb < -0.5) {
        badgeText = 'Phase Flip — Noise Amplified!';
        badgeTone = 'alert';
      } else {
        badgeText = 'Minimal Cancellation';
        badgeTone = 'warn';
      }
    }

    uiRef?.setHUD({
      formulaLatex: `y_{\\text{net}} = A\\sin(\\omega t) + gA\\sin(\\omega t + \\pi + \\delta),\\quad \\delta = 2\\pi f\\Delta t`,
      formulaText: 'y_net = A sin(ωt) + gA sin(ωt + π + δ), δ = 2πfΔt',
      badge: { text: badgeText, tone: badgeTone },
      metrics: [
        { label: 'Phase Error δ', value: `${deltaDeg.toFixed(1)}°`, tone: deltaDeg > 60 ? 'rose' : 'accent' },
        { label: 'Residual Amp', value: `${(residualRatio * 100).toFixed(1)}%`, tone: residualRatio < 0.35 ? 'emerald' : residualRatio > 1.0 ? 'rose' : 'amber' },
        { label: 'Noise Reduction', value: `${nrDb >= 0 ? '+' : ''}${nrDb.toFixed(1)} dB`, tone: nrDb >= 10 ? 'emerald' : nrDb < 0 ? 'rose' : 'amber' },
        { label: 'Noise Freq f', value: `${freq} Hz`, tone: 'accent' },
        { label: 'DSP Delay Δt', value: `${latencyMs.toFixed(2)} ms` },
      ],
      note:
        latencyMs > 0.01
          ? `At Δt = ${latencyMs.toFixed(2)} ms, phase error δ = 2πfΔt stays tiny for 120 Hz aircraft hum (${(360 * 120 * latencyMs * 1e-3).toFixed(1)}°), but grows 10× larger for 1200 Hz voice (${(360 * 1200 * latencyMs * 1e-3).toFixed(0)}°)!`
          : 'Zero DSP latency achieves ideal antiphase (Δφ = π) across all frequencies whenever gain match g = 1.00.',
    });

    // Lab Graph: Noise Reduction (dB) vs. Noise Frequency f (50..2000 Hz)
    const curvePts = [];
    for (let f = 50; f <= 2000; f += 25) {
      const m = computeAncMetrics(f, latencyMs, gainMatch, ancEnabled);
      curvePts.push({ x: f, y: clamp(m.nrDb, -8, 36) });
    }
    const guides = [{ y: 0, label: '0 dB (Break-Even)', color: 'rgba(244,63,94,0.7)', dash: [4, 3] }];
    if (ancEnabled && latencyMs > 0.02) {
      // Frequency where cos(delta) = g/2 -> cancellation becomes amplification!
      const critRad = Math.acos(clamp(gainMatch / 2, -1, 1));
      const fZero = critRad / (2 * Math.PI * latencyMs * 1e-3);
      if (fZero >= 60 && fZero <= 1980) {
        guides.push({
          x: fZero,
          label: `f_cutoff = ${fZero.toFixed(0)} Hz`,
          color: 'rgba(251,191,36,0.8)',
          dash: [3, 3],
        });
      }
    }

    uiRef?.setGraph({
      title: 'ANC Noise Reduction vs. Frequency',
      subtitle: `DSP Latency Δt = ${latencyMs.toFixed(2)} ms · Gain g = ${gainMatch.toFixed(2)} (negative dB = amplified!)`,
      xLabel: 'Noise Frequency f (Hz)',
      yLabel: 'Noise Reduction (dB)',
      xMin: 50,
      xMax: 2000,
      yMin: -8,
      yMax: 36,
      xTicks: 5,
      yTicks: 5,
      formatX: (x) => x.toFixed(0),
      formatY: (y) => `${y >= 0 ? '+' : ''}${y.toFixed(0)}`,
      badgeText: ancEnabled ? `Δt = ${latencyMs.toFixed(2)} ms` : 'ANC OFF (0 dB)',
      guides,
      series: [
        {
          points: curvePts,
          color: ancEnabled ? '#34d399' : '#94a3b8',
          width: 2.2,
          fill: ancEnabled ? 'rgba(52,211,153,0.12)' : null,
        },
      ],
      currentPoint: {
        x: freq,
        y: clamp(nrDb, -8, 36),
        color: nrDb < 0 ? '#f43f5e' : '#38bdf8',
      },
    });
  },

  tick(elapsed, dt) {
    if (!state || !root) return;
    const safeDt = Number.isFinite(dt) ? Math.min(dt, 0.05) : 0;

    if (!state.paused) {
      const normF = clamp((Math.log10(state.freq) - Math.log10(60)) / (Math.log10(2000) - Math.log10(60)), 0, 1);
      const phaseRate = lerp(3.4, 9.5, normF);
      simPhase = (simPhase + safeDt * phaseRate) % (Math.PI * 200);
      updateWaveRibbons();

      if (spkRing) {
        const pulse = 1 + 0.08 * Math.sin(simPhase);
        spkRing.scale.setScalar(pulse);
      }

      // Smoothly update PiP 3-trace waveform at ~30 fps
      pipAccum += safeDt;
      if (pipAccum >= 0.033) {
        pipAccum = 0;
        pushPipPreview();
      }
    }
  },

  dispose(parentGroup) {
    uiRef?.audio?.silence();
    if (root) {
      parentGroup.remove(root);
      disposeObject3D(root);
    }
    root = null;
    uiRef = null;
    state = null;
    prevNoiseType = null;
    prevFreq = null;
    extNoiseRibbon = null;
    mixNoiseRibbon = null;
    mixAntiRibbon = null;
    mixResidRibbon = null;
    dspChipMat = null;
    refMicLedMat = null;
    driverCone = null;
    eardrumDisc = null;
    spkRing = null;
    splLedMats = [];
    labels = new Map();
  },
};
