import * as THREE from 'three';
import {
  clamp,
  makeAnodizedMat,
  makeMetalMat,
  makeBrassMat,
  makeEmissiveMat,
  createArrow3D,
  createDashedLine,
  createDynamicWaveRibbon,
  createDynamicLine,
  createDragHandle,
  setDynamicLabel,
  disposeObject3D,
} from '../utils/waveMath.js';

// ─── Physical & Bench Constants ──────────────────────────────────────
const MU = 0.0020; // Linear mass density (kg/m = 2.0 g/m)
const X_LEFT = -5.5;
const X_RIGHT = 5.5;
const SPAN = X_RIGHT - X_LEFT; // 11.0 world units
const PTS_COUNT = 160;
const BASE_AMP = 0.92;
const MAX_MARKERS = 16;

const ICON_SVG = `<svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  <path d="M2 9Q5.5 3 9 9T16 9" stroke="#38bdf8" />
  <path d="M2 9Q5.5 15 9 9T16 9" stroke="#38bdf8" stroke-dasharray="2 1.8" opacity="0.65" />
  <circle cx="2" cy="9" r="1.4" fill="#fb7185" stroke="none" />
  <circle cx="9" cy="9" r="1.4" fill="#fb7185" stroke="none" />
  <circle cx="16" cy="9" r="1.4" fill="#fb7185" stroke="none" />
  <circle cx="5.5" cy="6" r="1.2" fill="#34d399" stroke="none" />
  <circle cx="12.5" cy="12" r="1.2" fill="#34d399" stroke="none" />
</svg>`;

// ─── Module State ────────────────────────────────────────────────────
let state = null;
const _tmpP1 = new THREE.Vector3();
const _tmpP2 = new THREE.Vector3();

function computePhysics(params) {
  const harmonic = params.harmonic || '3';
  const tension = clamp(Number(params.tension) || 20, 5, 80);
  const length = clamp(Number(params.length) || 1.2, 0.6, 2.0);
  const probe1 = clamp(Number(params.probe1) ?? 0.17, 0.05, 0.95);
  const probe2 = clamp(Number(params.probe2) ?? 0.50, 0.05, 0.95);
  const showTravelling = Boolean(params.showTravelling);
  const compareProgressive = Boolean(params.compareProgressive);
  const paused = Boolean(params.paused);

  const v = Math.sqrt(tension / MU); // m/s
  const f1 = v / (2 * length);       // Fundamental Hz

  let isFree = harmonic === 'free';
  let nMode = isFree ? 1 : clamp(parseInt(harmonic, 10) || 1, 1, 5);
  let freq = isFree ? clamp(Number(params.freeFreq) || 100, 10, 250) : nMode * f1;
  let nEff = freq / f1; // Continuous harmonic ratio = 2 L f / v
  let nearestN = Math.max(1, Math.round(nEff));
  let detune = Math.abs(nEff - nearestN);

  // Sharp resonant amplitude response in Free f mode
  let resGain = 1.0;
  let isResonant = true;
  if (isFree) {
    const sinKL = Math.sin(Math.PI * nEff);
    const damp = 0.16;
    resGain = clamp(damp / Math.sqrt(sinKL * sinKL + damp * damp), 0.16, 1.0);
    isResonant = detune < 0.08;
    nMode = nearestN;
  }

  const lambda = v / Math.max(freq, 1e-3);
  const nodeSpacing = lambda * 0.5;
  const kL = Math.PI * nEff; // k * L

  // Probe spatial factors sin(k * x)
  const s1 = Math.sin(kL * probe1);
  const s2 = Math.sin(kL * probe2);
  let phaseLabel = 'In Phase (0°)';
  let phaseTone = 'emerald';
  if (Math.abs(s1) < 0.09 || Math.abs(s2) < 0.09) {
    phaseLabel = 'Probe at Node';
    phaseTone = 'rose';
  } else if (s1 * s2 < 0) {
    phaseLabel = 'Antiphase (180°)';
    phaseTone = 'amber';
  }

  // Progressive wave phase difference between probe1 and probe2
  const dxPhys = Math.abs(probe2 - probe1) * length;
  const progPhaseDeg = ((dxPhys / lambda) * 360) % 360;

  return {
    harmonic,
    isFree,
    nMode,
    nEff,
    nearestN,
    detune,
    resGain,
    isResonant,
    tension,
    length,
    v,
    f1,
    freq,
    lambda,
    nodeSpacing,
    kL,
    probe1,
    probe2,
    s1,
    s2,
    phaseLabel,
    phaseTone,
    progPhaseDeg,
    showTravelling,
    compareProgressive,
    paused,
  };
}

function buildBenchHardware() {
  const group = new THREE.Group();
  const darkMat = makeAnodizedMat(0x182235, 0.34, 0.78);
  const metalMat = makeMetalMat(0x94a3b8, 0.25, 0.88);
  const brassMat = makeBrassMat(0xd4a950);
  const cyanLedMat = makeEmissiveMat(0x38bdf8, 1.1, 0.2);
  const emeraldLedMat = makeEmissiveMat(0x34d399, 1.1, 0.2);

  // 1. Left Signal Generator + Electromagnetic Vibrator (at x = X_LEFT = -5.5)
  const genGroup = new THREE.Group();
  const genBox = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.25, 1.45), darkMat);
  genBox.position.set(X_LEFT - 1.25, 0.625, 0);
  genBox.castShadow = true;
  genGroup.add(genBox);

  // Front backlit display screen & rotary dial
  const screenBezel = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 0.36, 0.06),
    new THREE.MeshBasicMaterial({ color: 0x0c4a6e })
  );
  screenBezel.position.set(X_LEFT - 1.25, 0.92, 0.72);
  const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.20, 0.14, 18), metalMat);
  dial.rotation.x = Math.PI / 2;
  dial.position.set(X_LEFT - 1.55, 0.42, 0.74);
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 12), emeraldLedMat);
  led.position.set(X_LEFT - 0.92, 0.42, 0.74);
  genGroup.add(screenBezel, dial, led);

  // Vertical stand & electromagnetic shaker head aligned to string height
  const vibBase = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.24, 0.95), darkMat);
  vibBase.position.set(X_LEFT, 0.12, 0);
  const vibPillar = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.12, 3.6, 16), metalMat);
  vibPillar.position.set(X_LEFT - 0.18, 1.9, 0);
  genGroup.add(vibBase, vibPillar);

  const shakerHead = new THREE.Group();
  const coilBody = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 0.62, 20), darkMat);
  coilBody.position.set(0, -0.42, 0);
  const coilBand = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.10, 20), cyanLedMat);
  coilBand.position.set(0, -0.26, 0);
  const drivePin = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.36, 12), brassMat);
  drivePin.position.set(0, -0.04, 0);
  shakerHead.add(coilBody, coilBand, drivePin);
  shakerHead.position.set(X_LEFT, 2.5, 0);
  genGroup.add(shakerHead);
  group.add(genGroup);

  // 2. Right Pulley Bridge & Hanging Brass Slotted Masses (at x = X_RIGHT = +5.5)
  const pulleyRig = new THREE.Group();
  const pBase = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.24, 1.0), darkMat);
  pBase.position.set(X_RIGHT, 0.12, 0);
  const pColumn = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.65, 0.24), darkMat);
  pColumn.position.set(X_RIGHT + 0.16, 1.95, 0);
  pulleyRig.add(pBase, pColumn);

  const pulleyHead = new THREE.Group();
  const fork = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.24, 0.42), darkMat);
  fork.position.set(0.14, 0, 0);
  const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.12, 24), brassMat);
  wheel.rotation.x = Math.PI / 2;
  wheel.position.set(0, -0.24, 0);
  const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.30, 12), metalMat);
  axle.rotation.x = Math.PI / 2;
  axle.position.set(0, -0.24, 0);
  pulleyHead.add(fork, wheel, axle);
  pulleyHead.position.set(X_RIGHT, 2.5, 0);
  pulleyRig.add(pulleyHead);

  // Vertical string segment & hanging slotted mass carrier
  const hangLineGeom = new THREE.CylinderGeometry(0.025, 0.025, 1.0, 8);
  const hangLine = new THREE.Mesh(
    hangLineGeom,
    new THREE.MeshBasicMaterial({ color: 0x7dd3fc })
  );
  hangLine.position.set(X_RIGHT + 0.28, 1.5, 0);
  pulleyRig.add(hangLine);

  const hangerGroup = new THREE.Group();
  const hangerBase = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.08, 20), brassMat);
  const hangerStem = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.05, 12), metalMat);
  hangerStem.position.y = 0.52;
  hangerGroup.add(hangerBase, hangerStem);

  // Pool of 8 slotted brass weight discs toggled cleanly by tension T
  const weightDiscs = [];
  const discGeom = new THREE.CylinderGeometry(0.27, 0.27, 0.09, 20);
  for (let i = 0; i < 8; i += 1) {
    const disc = new THREE.Mesh(discGeom, brassMat);
    disc.position.y = 0.10 + i * 0.105;
    hangerGroup.add(disc);
    weightDiscs.push(disc);
  }
  hangerGroup.position.set(X_RIGHT + 0.28, 0.42, 0);
  pulleyRig.add(hangerGroup);

  group.add(pulleyRig);

  return { group, shakerHead, drivePin, pulleyHead, hangLine, hangerGroup, weightDiscs };
}

function updateHUD(ui, phys) {
  if (!ui?.setHUD) return;
  const {
    isFree,
    nMode,
    nEff,
    isResonant,
    freq,
    v,
    lambda,
    nodeSpacing,
    phaseLabel,
    phaseTone,
    tension,
    length,
    compareProgressive,
    progPhaseDeg,
    paused,
  } = phys;

  let badge;
  if (isFree) {
    badge = isResonant
      ? { text: `Resonance Hit! (n = ${nMode})`, tone: 'good' }
      : { text: `Off Resonance (Tune f near ${nMode}f₁ = ${(nMode * phys.f1).toFixed(1)} Hz)`, tone: 'warn' };
  } else {
    badge = { text: `Standing Mode n = ${nMode} (${nMode + 1} Nodes, ${nMode} Loops)`, tone: 'good' };
  }

  let note = `Linear density μ = ${(MU * 1000).toFixed(1)} g/m, T = ${tension} N, L = ${length.toFixed(2)} m → v = √(T/μ) = ${v.toFixed(1)} m/s.`;
  if (compareProgressive) {
    note += ` Compare: in the stationary wave P₁ & P₂ are strictly ${phaseLabel}, whereas in the progressive wave below they have continuous phase lag Δφ = ${progPhaseDeg.toFixed(0)}°!`;
  } else {
    note += ' Drag probes P₁ & P₂ across nodes: points in the same loop oscillate In Phase (0°); points in adjacent loops oscillate in Antiphase (180°).';
  }
  if (paused) note += ' [Paused]';

  ui.setHUD({
    formulaLatex: 'f_n = \\frac{n}{2L}\\sqrt{\\frac{T}{\\mu}}, \\quad \\lambda_n = \\frac{2L}{n}',
    formulaText: 'fₙ = (n / 2L) √(T / μ),  λₙ = 2L / n',
    badge,
    metrics: [
      { label: 'Harmonic n', value: isFree ? `${nEff.toFixed(2)} (≈ ${nMode})` : `n = ${nMode}`, tone: 'accent' },
      { label: 'Freq f', value: `${freq.toFixed(1)} Hz`, tone: 'accent' },
      { label: 'Wavelength λ', value: `${lambda.toFixed(3)} m`, tone: 'emerald' },
      { label: 'Node Spacing λ/2', value: `${nodeSpacing.toFixed(3)} m`, tone: 'rose' },
      { label: 'Wave Speed v', value: `${v.toFixed(1)} m/s` },
      { label: 'P₁–P₂ Phase', value: phaseLabel, tone: phaseTone },
    ],
    note,
  });
}

function updateGraph(ui, phys) {
  if (!ui?.setGraph) return;
  const { f1, freq, nEff, tension, length } = phys;

  // Mode 1: f_n vs Harmonic n
  const maxN = 6;
  const maxF = Math.max(260, Math.ceil((maxN * f1) / 50) * 50);
  const harmonicLine = [
    { x: 0, y: 0 },
    { x: maxN, y: maxN * f1 },
  ];
  const scatter = [];
  for (let n = 1; n <= maxN; n += 1) {
    scatter.push({ x: n, y: n * f1, r: 4.2, color: '#38bdf8' });
  }

  // Mode 2: Fundamental f_1 vs sqrt(T)
  const sqrtTPts = [];
  const slopeF1 = 1 / (2 * length * Math.sqrt(MU));
  for (let i = 0; i <= 40; i += 1) {
    const sT = 2 + (i / 40) * 7.5;
    sqrtTPts.push({ x: sT, y: slopeF1 * sT });
  }
  const maxF1 = Math.max(120, Math.ceil((slopeF1 * 9.5) / 20) * 20);

  ui.setGraph({
    modes: [
      {
        tabLabel: 'fₙ vs Harmonic n',
        title: 'Harmonic Frequency Series fₙ = n f₁',
        subtitle: `Fundamental f₁ = ${f1.toFixed(1)} Hz — quantized standing wave modes`,
        xLabel: 'Harmonic Number n',
        yLabel: 'Frequency fₙ (Hz)',
        xMin: 0,
        xMax: maxN + 0.4,
        yMin: 0,
        yMax: maxF,
        xTicks: 6,
        yTicks: 5,
        formatX: (v) => v.toFixed(0),
        formatY: (v) => v.toFixed(0),
        series: [{ points: harmonicLine, color: 'rgba(56, 189, 248, 0.55)', width: 1.8, dash: [4, 3] }],
        scatter,
        currentPoint: { x: clamp(nEff, 0, maxN + 0.3), y: freq, color: '#fbbf24' },
        badgeText: `Slope = f₁ = ${f1.toFixed(1)} Hz`,
      },
      {
        tabLabel: 'f₁ vs √T',
        title: 'Fundamental Frequency vs √Tension',
        subtitle: `f₁ = (1 / 2L√μ) √T  —  Linear slope = ${slopeF1.toFixed(2)} Hz / √N`,
        xLabel: '√Tension  √T  (N½)',
        yLabel: 'Fundamental f₁ (Hz)',
        xMin: 2.0,
        xMax: 9.5,
        yMin: 0,
        yMax: maxF1,
        xTicks: 5,
        yTicks: 4,
        formatX: (v) => v.toFixed(1),
        formatY: (v) => v.toFixed(0),
        series: [{ points: sqrtTPts, color: '#34d399', width: 2.1 }],
        currentPoint: { x: Math.sqrt(tension), y: f1, color: '#fbbf24' },
        badgeText: `Slope = 1/(2L√μ) = ${slopeF1.toFixed(1)}`,
      },
    ],
  });
}

function updateAudio(ui, phys) {
  if (!ui?.audio) return;
  // Octave-align frequency into comfortable classroom range 110–880 Hz while preserving exact harmonic ratios!
  let af = phys.freq;
  while (af < 110) af *= 2;
  while (af > 880) af *= 0.5;
  const gain = phys.paused ? 0.0 : clamp(0.14 + 0.32 * phys.resGain, 0.08, 0.46);
  ui.audio.setTone({ freq: af, gain, type: 'triangle' });
}

// ─── Experiment Module Export ────────────────────────────────────────
export default {
  id: 'standingString',
  title: 'Stationary Waves on a String (Melde’s)',
  shortTitle: 'Standing Waves (String)',
  formulaPreview: 'fₙ = (n/2L)√(T/μ)',
  description: 'Investigate Melde’s stationary waves on a tensioned string, test phase across nodes with two draggable probes, and compare progressive vs. stationary waves.',
  benchChip: 'Melde’s String Bench: L = 0.6 – 2.0 m',
  hideLabTable: false,
  iconSvg: ICON_SVG,
  cameraPreset: {
    pos3D: [0.0, 5.2, 15.0],
    target3D: [0, 2.3, 0],
    view2D: 'side',
    orthoHeight: 7.4,
    target2D: [0, 2.3, 0],
  },
  defaultParams: {
    harmonic: '3',
    freeFreq: 125,
    tension: 20,
    length: 1.2,
    probe1: 0.17,
    probe2: 0.50,
    showTravelling: false,
    compareProgressive: false,
    paused: false,
  },
  controls: [
    {
      type: 'segmented',
      key: 'harmonic',
      label: 'Harmonic Mode',
      options: [
        { value: '1', label: 'n=1' },
        { value: '2', label: 'n=2' },
        { value: '3', label: 'n=3' },
        { value: '4', label: 'n=4' },
        { value: '5', label: 'n=5' },
        { value: 'free', label: 'Free f' },
      ],
    },
    {
      type: 'range',
      key: 'freeFreq',
      label: 'Driver Frequency f',
      min: 10,
      max: 250,
      step: 1,
      unit: 'Hz',
      decimals: 0,
      hint: 'Sweep to hunt for sharp resonance peaks at integer multiples of f₁',
      enabledWhen: (p) => p.harmonic === 'free',
    },
    {
      type: 'range',
      key: 'tension',
      label: 'String Tension T',
      min: 5,
      max: 80,
      step: 1,
      unit: 'N',
      decimals: 0,
    },
    {
      type: 'range',
      key: 'length',
      label: 'String Length L',
      min: 0.6,
      max: 2.0,
      step: 0.05,
      unit: 'm',
      decimals: 2,
    },
    {
      type: 'range',
      key: 'probe1',
      label: 'Phase Probe P₁ (x / L)',
      min: 0.05,
      max: 0.95,
      step: 0.01,
      decimals: 2,
      hint: 'Drag P₁ or P₂ directly along the string!',
    },
    {
      type: 'range',
      key: 'probe2',
      label: 'Phase Probe P₂ (x / L)',
      min: 0.05,
      max: 0.95,
      step: 0.01,
      decimals: 2,
    },
    {
      type: 'toggle',
      key: 'showTravelling',
      label: 'Show Component Travelling Waves',
      hint: 'Superpose rightward (cyan) + leftward (amber) travelling waves',
    },
    {
      type: 'toggle',
      key: 'compareProgressive',
      label: 'Compare Progressive Wave',
      hint: 'Displays a parallel progressive wave of identical λ and f below',
    },
    {
      type: 'toggle',
      key: 'paused',
      label: 'Pause Oscillation',
    },
  ],

  init(parentGroup, ui) {
    const root = new THREE.Group();
    root.name = 'standingStringRoot';
    parentGroup.add(root);

    const hw = buildBenchHardware();
    root.add(hw.group);

    // Baseline equilibrium line
    const axisLine = createDashedLine(
      new THREE.Vector3(X_LEFT, 2.5, 0),
      new THREE.Vector3(X_RIGHT, 2.5, 0),
      0x64748b,
      0.22,
      0.16,
      0.55
    );
    root.add(axisLine);

    // Primary luminous standing string ribbon + translucent standing envelope lines
    const mainRibbon = createDynamicWaveRibbon(PTS_COUNT, 0.058, 0x38bdf8, { opacity: 0.98, plane: 'xy' });
    const envTop = createDynamicLine(PTS_COUNT, 0x7dd3fc, 0.36);
    const envBot = createDynamicLine(PTS_COUNT, 0x7dd3fc, 0.36);
    root.add(mainRibbon, envTop, envBot);

    // Optional ghost travelling component waves (y_R cyan, y_L amber)
    const rightWaveLine = createDynamicLine(PTS_COUNT, 0x22d3ee, 0.78);
    const leftWaveLine = createDynamicLine(PTS_COUNT, 0xfbbf24, 0.78);
    rightWaveLine.visible = false;
    leftWaveLine.visible = false;
    root.add(rightWaveLine, leftWaveLine);

    // Pooled glowing Node (rose) and Antinode (emerald) rings
    const nodeRingGeom = new THREE.TorusGeometry(0.16, 0.036, 10, 24);
    const nodeMat = new THREE.MeshBasicMaterial({ color: 0xfb7185, toneMapped: false });
    const antiRingGeom = new THREE.TorusGeometry(0.15, 0.034, 10, 24);
    const antiMat = new THREE.MeshBasicMaterial({ color: 0x34d399, toneMapped: false });
    const nodeRings = [];
    const antiRings = [];
    for (let i = 0; i < MAX_MARKERS; i += 1) {
      const nr = new THREE.Mesh(nodeRingGeom, nodeMat);
      nr.visible = false;
      const ar = new THREE.Mesh(antiRingGeom, antiMat);
      ar.visible = false;
      root.add(nr, ar);
      nodeRings.push(nr);
      antiRings.push(ar);
    }

    // Draggable phase probes P₁ (violet) & P₂ (amber) + live velocity/displacement arrows
    const probe1Handle = createDragHandle(0xa78bfa, 0.22);
    const probe2Handle = createDragHandle(0xfbbf24, 0.22);
    const probe1Arrow = createArrow3D(0xa78bfa, 0.036, 0.10, 0.24);
    const probe2Arrow = createArrow3D(0xfbbf24, 0.036, 0.10, 0.24);
    root.add(probe1Handle, probe2Handle, probe1Arrow, probe2Arrow);

    // Progressive comparison wave sub-group (shown below stationary wave when toggled)
    const progGroup = new THREE.Group();
    const progAxis = createDashedLine(
      new THREE.Vector3(X_LEFT, 1.25, 0),
      new THREE.Vector3(X_RIGHT, 1.25, 0),
      0x64748b,
      0.22,
      0.16,
      0.48
    );
    const progRibbon = createDynamicWaveRibbon(PTS_COUNT, 0.052, 0x34d399, { opacity: 0.94, plane: 'xy' });
    const progBead1 = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 16), makeEmissiveMat(0xa78bfa, 1.1, 0.2));
    const progBead2 = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 16), makeEmissiveMat(0xfbbf24, 1.1, 0.2));
    const progArrow1 = createArrow3D(0xa78bfa, 0.032, 0.09, 0.22);
    const progArrow2 = createArrow3D(0xfbbf24, 0.032, 0.09, 0.22);
    progGroup.add(progAxis, progRibbon, progBead1, progBead2, progArrow1, progArrow2);
    progGroup.visible = false;
    root.add(progGroup);

    // Pre-allocated point arrays (zero-GC inside tick!)
    const makePts = () => Array.from({ length: PTS_COUNT }, () => ({ x: 0, y: 0, z: 0 }));

    const labels = new Map();

    state = {
      root,
      ui,
      hw,
      axisLine,
      mainRibbon,
      envTop,
      envBot,
      rightWaveLine,
      leftWaveLine,
      nodeRings,
      antiRings,
      probe1Handle,
      probe2Handle,
      probe1Arrow,
      probe2Arrow,
      progGroup,
      progAxis,
      progRibbon,
      progBead1,
      progBead2,
      progArrow1,
      progArrow2,
      ptsMain: makePts(),
      ptsEnvT: makePts(),
      ptsEnvB: makePts(),
      ptsRight: makePts(),
      ptsLeft: makePts(),
      ptsProg: makePts(),
      labels,
      phys: computePhysics(this.defaultParams),
      axisY: 2.5,
      phase: 0,
    };
  },

  update(params) {
    if (!state) return;
    const phys = computePhysics(params);
    state.phys = phys;

    const {
      tension,
      length,
      kL,
      nMode,
      isFree,
      isResonant,
      resGain,
      probe1,
      probe2,
      showTravelling,
      compareProgressive,
    } = phys;

    // Shift main string vertically up slightly when comparing progressive wave side-by-side
    const axisY = compareProgressive ? 3.35 : 2.50;
    const amp = (compareProgressive ? 0.68 : BASE_AMP) * resGain;
    state.axisY = axisY;
    state.amp = amp;

    state.hw.shakerHead.position.y = axisY;
    state.hw.pulleyHead.position.y = axisY;
    const hangH = Math.max(0.4, axisY - 0.24 - 1.38);
    state.hw.hangLine.scale.set(1, hangH, 1);
    state.hw.hangLine.position.y = 1.38 + hangH * 0.5;

    // Show stacked brass weights proportional to tension T (5–80 N -> 1..8 discs)
    const numDiscs = clamp(Math.round(tension / 10), 1, 8);
    for (let i = 0; i < state.hw.weightDiscs.length; i += 1) {
      state.hw.weightDiscs[i].visible = i < numDiscs;
    }

    // Update axis line & static envelope curves
    _tmpP1.set(X_LEFT, axisY, 0);
    _tmpP2.set(X_RIGHT, axisY, 0);
    state.axisLine.setEndpoints(_tmpP1, _tmpP2);

    for (let i = 0; i < PTS_COUNT; i += 1) {
      const u = i / (PTS_COUNT - 1);
      const x = X_LEFT + u * SPAN;
      const env = amp * Math.abs(Math.sin(kL * u));
      state.ptsEnvT[i].x = x;
      state.ptsEnvT[i].y = axisY + env;
      state.ptsEnvT[i].z = 0;
      state.ptsEnvB[i].x = x;
      state.ptsEnvB[i].y = axisY - env;
      state.ptsEnvB[i].z = 0;
    }
    state.envTop.setPoints(state.ptsEnvT);
    state.envBot.setPoints(state.ptsEnvB);

    state.rightWaveLine.visible = showTravelling;
    state.leftWaveLine.visible = showTravelling;
    state.progGroup.visible = compareProgressive;

    // Position Node (rose) and Antinode (emerald) rings when resonant (or preset harmonic)
    for (let i = 0; i < MAX_MARKERS; i += 1) {
      state.nodeRings[i].visible = false;
      state.antiRings[i].visible = false;
    }
    const showMarkers = !isFree || isResonant;
    if (showMarkers) {
      const nCount = Math.min(MAX_MARKERS, nMode + 1);
      for (let i = 0; i < nCount; i += 1) {
        const u = i / nMode;
        state.nodeRings[i].position.set(X_LEFT + u * SPAN, axisY, 0);
        state.nodeRings[i].visible = true;
      }
      const aCount = Math.min(MAX_MARKERS, nMode);
      for (let i = 0; i < aCount; i += 1) {
        const u = (i + 0.5) / nMode;
        state.antiRings[i].position.set(X_LEFT + u * SPAN, axisY + amp + 0.16, 0);
        state.antiRings[i].visible = true;
      }
    }

    // Floating labels
    for (const spr of state.labels.values()) spr.visible = false;

    const xP1 = X_LEFT + probe1 * SPAN;
    const xP2 = X_LEFT + probe2 * SPAN;
    setDynamicLabel(
      state.labels,
      state.root,
      'p1',
      'P₁',
      new THREE.Vector3(xP1, axisY + amp + 0.52, 0),
      { color: '#c4b5fd', scale: 0.009 }
    );
    setDynamicLabel(
      state.labels,
      state.root,
      'p2',
      'P₂',
      new THREE.Vector3(xP2, axisY + amp + 0.52, 0),
      { color: '#fde68a', scale: 0.009 }
    );
    setDynamicLabel(
      state.labels,
      state.root,
      'tensionLbl',
      `T = ${tension} N`,
      new THREE.Vector3(X_RIGHT + 1.25, 0.88, 0),
      { color: '#fde68a', scale: 0.0088 }
    );
    setDynamicLabel(
      state.labels,
      state.root,
      'lenLbl',
      `Stationary Wave (L = ${length.toFixed(2)} m)`,
      new THREE.Vector3(0, axisY + amp + 0.88, 0),
      { color: '#7dd3fc', scale: 0.0092 }
    );
    if (showMarkers && nMode >= 1) {
      setDynamicLabel(
        state.labels,
        state.root,
        'nodeKey',
        '● Nodes (Rose)   ● Antinodes (Green)',
        new THREE.Vector3(0, axisY - amp - 0.42, 0),
        { color: '#cbd5e1', scale: 0.008 }
      );
    }
    if (compareProgressive) {
      setDynamicLabel(
        state.labels,
        state.root,
        'progLbl',
        `Progressive Wave (Same λ = ${phys.lambda.toFixed(2)} m, Δφ = ${phys.progPhaseDeg.toFixed(0)}°)`,
        new THREE.Vector3(0, 0.34, 0),
        { color: '#6ee7b7', scale: 0.0088 }
      );
    }

    updateHUD(state.ui, phys);
    updateGraph(state.ui, phys);
    updateAudio(state.ui, phys);
  },

  tick(elapsed, dt) {
    if (!state) return;
    const safeDt = Number.isFinite(dt) ? Math.min(Math.max(dt, 0), 0.05) : 0;
    const { paused, freq, kL, probe1, probe2, showTravelling, compareProgressive } = state.phys;

    // Readable slow-motion visual phase rate that scales monotonically with physical frequency f
    const visFreq = 0.85 + 0.011 * freq;
    if (!paused) {
      state.phase += safeDt * 2 * Math.PI * visFreq;
    }

    const axisY = state.axisY;
    const amp = state.amp ?? BASE_AMP;
    const cosW = Math.cos(state.phase);
    const sinW = Math.sin(state.phase);

    // Update main standing wave ribbon + optional travelling component waves (zero-GC!)
    for (let i = 0; i < PTS_COUNT; i += 1) {
      const u = i / (PTS_COUNT - 1);
      const x = X_LEFT + u * SPAN;
      const kx = kL * u;

      const yStand = amp * Math.sin(kx) * cosW;
      state.ptsMain[i].x = x;
      state.ptsMain[i].y = axisY + yStand;
      state.ptsMain[i].z = 0;

      if (showTravelling) {
        const yR = 0.5 * amp * Math.sin(kx - state.phase);
        const yL = 0.5 * amp * Math.sin(kx + state.phase);
        state.ptsRight[i].x = x;
        state.ptsRight[i].y = axisY + yR;
        state.ptsRight[i].z = 0.06;
        state.ptsLeft[i].x = x;
        state.ptsLeft[i].y = axisY + yL;
        state.ptsLeft[i].z = -0.06;
      }

      if (compareProgressive) {
        const yProg = 0.62 * Math.sin(kx - state.phase);
        state.ptsProg[i].x = x;
        state.ptsProg[i].y = 1.25 + yProg;
        state.ptsProg[i].z = 0;
      }
    }

    state.mainRibbon.setPoints(state.ptsMain);
    if (showTravelling) {
      state.rightWaveLine.setPoints(state.ptsRight);
      state.leftWaveLine.setPoints(state.ptsLeft);
    }

    // Vibrate electromagnetic driver pin gently
    state.hw.drivePin.position.y = -0.04 + 0.05 * cosW;

    // Update draggable probes P₁ & P₂ positions and displacement/velocity arrows
    const x1 = X_LEFT + probe1 * SPAN;
    const y1 = amp * Math.sin(kL * probe1) * cosW;
    state.probe1Handle.position.set(x1, axisY + y1, 0.04);
    _tmpP1.set(x1, axisY, 0.04);
    _tmpP2.set(x1, axisY + y1, 0.04);
    state.probe1Arrow.setEndpoints(_tmpP1, _tmpP2);

    const x2 = X_LEFT + probe2 * SPAN;
    const y2 = amp * Math.sin(kL * probe2) * cosW;
    state.probe2Handle.position.set(x2, axisY + y2, 0.04);
    _tmpP1.set(x2, axisY, 0.04);
    _tmpP2.set(x2, axisY + y2, 0.04);
    state.probe2Arrow.setEndpoints(_tmpP1, _tmpP2);

    // Update progressive comparison wave + reference beads
    if (compareProgressive) {
      state.progRibbon.setPoints(state.ptsProg);
      const py1 = 0.62 * Math.sin(kL * probe1 - state.phase);
      const py2 = 0.62 * Math.sin(kL * probe2 - state.phase);
      state.progBead1.position.set(x1, 1.25 + py1, 0.04);
      state.progBead2.position.set(x2, 1.25 + py2, 0.04);
      _tmpP1.set(x1, 1.25, 0.04);
      _tmpP2.set(x1, 1.25 + py1, 0.04);
      state.progArrow1.setEndpoints(_tmpP1, _tmpP2);
      _tmpP1.set(x2, 1.25, 0.04);
      _tmpP2.set(x2, 1.25 + py2, 0.04);
      state.progArrow2.setEndpoints(_tmpP1, _tmpP2);
    }

    // Subtle shimmer on antinode rings
    const ringScale = 0.92 + 0.16 * Math.abs(sinW);
    for (let i = 0; i < MAX_MARKERS; i += 1) {
      if (state.antiRings[i].visible) {
        state.antiRings[i].scale.setScalar(ringScale);
      }
    }
  },

  getDragHandles() {
    if (!state) return [];
    return [
      { id: 'probe1', object: state.probe1Handle, plane: 'xy', cursor: 'ew-resize' },
      { id: 'probe2', object: state.probe2Handle, plane: 'xy', cursor: 'ew-resize' },
    ];
  },

  onDrag(handleId, worldPos) {
    if (!state) return;
    const u = clamp((worldPos.x - X_LEFT) / SPAN, 0.05, 0.95);
    const snapped = Math.round(u * 100) / 100;
    if (handleId === 'probe1') state.ui.setParams({ probe1: snapped });
    else if (handleId === 'probe2') state.ui.setParams({ probe2: snapped });
  },

  dispose(parentGroup) {
    if (!state) return;
    state.ui?.audio?.silence();
    parentGroup.remove(state.root);
    disposeObject3D(state.root);
    state = null;
  },
};
