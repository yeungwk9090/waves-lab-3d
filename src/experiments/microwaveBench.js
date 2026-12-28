import * as THREE from 'three';
import {
  LAB_CONSTANTS, degToRad, radToDeg, clamp, lerp,
  makeAnodizedMat, makeMetalMat, makeBrassMat, makeEmissiveMat,
  createDynamicWaveRibbon, createDynamicLine, createDragHandle,
  createTextSprite, setDynamicLabel, disposeObject3D,
} from '../utils/waveMath.js';

const C_CM_PER_NS = 29.9792458; // c = 2.998e10 cm/s -> lambda(cm) = 29.979 / f(GHz)
const BENCH_AXIS_Y = 2.15;
const STANDING_X0 = -3.8;
const STANDING_X1 = 4.6; // 12.0 cm mark (reflector surface)
const STANDING_LEN_CM = 12.0;
const SLIT_X = -1.7;
const ARC_RADIUS = 5.4;
const SLIT_WIDTH_CM = 2.0;
const GRILLE_X = -0.3;
const NUM_WAVE_PTS = 128;
const MAX_NODES = 14;
const WF_RINGS_PER_SLIT = 7;

function buildHornAssembly(labelText, accentHex = 0x38bdf8, facingDir = 1) {
  const g = new THREE.Group();
  const darkMat = makeAnodizedMat(0x1e293b, 0.36, 0.78);
  const metalMat = makeMetalMat(0x94a3b8, 0.28, 0.88);
  const brassMat = makeBrassMat(0xd4a950);

  // Base pedestal
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.2, 1.15), darkMat);
  base.position.y = 0.1;
  base.castShadow = true;
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, BENCH_AXIS_Y - 0.55, 14), metalMat);
  stem.position.y = 0.2 + (BENCH_AXIS_Y - 0.55) / 2;

  // Waveguide gunn box
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.72, 0.72), darkMat);
  body.position.set(-facingDir * 0.32, BENCH_AXIS_Y, 0);
  body.castShadow = true;

  // Flared pyramidal horn (4-sided frustum)
  const horn = new THREE.Mesh(
    new THREE.CylinderGeometry(0.56, 0.22, 0.92, 4, 1, true),
    new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.32, metalness: 0.85, side: THREE.DoubleSide })
  );
  horn.rotation.y = Math.PI / 4;
  horn.rotation.z = -facingDir * (Math.PI / 2);
  horn.position.set(facingDir * 0.52, BENCH_AXIS_Y, 0);

  // Brass collar flange & LED indicator
  const flange = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.78, 0.78), brassMat);
  flange.position.set(facingDir * 0.08, BENCH_AXIS_Y, 0);
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 12), makeEmissiveMat(accentHex, 1.5));
  led.position.set(-facingDir * 0.32, BENCH_AXIS_Y + 0.4, 0.24);

  g.add(base, stem, body, horn, flange, led);
  if (labelText) {
    const sp = createTextSprite(labelText, { color: '#e2e8f0', fontSize: 24, scale: 0.0085 });
    sp.position.set(0, BENCH_AXIS_Y + 0.92, 0);
    g.add(sp);
  }
  return g;
}

function createMeterDialTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 384;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 512, 384);

  // Inner subtle bezel
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 8;
  ctx.strokeRect(10, 10, 492, 364);

  const cx = 256;
  const cy = 318;
  const r = 216;

  // Coloured arc scale from -55 deg to +55 deg
  const aStart = -Math.PI / 2 - degToRad(55);
  const aEnd = -Math.PI / 2 + degToRad(55);

  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, r, aStart, aEnd);
  ctx.stroke();

  // Ticks 0..100 uA
  ctx.font = "700 22px 'JetBrains Mono', monospace";
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 0; i <= 20; i++) {
    const frac = i / 20;
    const ang = lerp(aStart, aEnd, frac);
    const major = i % 4 === 0;
    const r0 = major ? r - 24 : r - 13;
    ctx.strokeStyle = frac > 0.78 ? '#dc2626' : '#0f172a';
    ctx.lineWidth = major ? 3.5 : 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(ang) * r0, cy + Math.sin(ang) * r0);
    ctx.lineTo(cx + Math.cos(ang) * r, cy + Math.sin(ang) * r);
    ctx.stroke();

    if (major) {
      const val = i * 5;
      ctx.fillStyle = '#0f172a';
      ctx.fillText(String(val), cx + Math.cos(ang) * (r - 48), cy + Math.sin(ang) * (r - 48));
    }
  }

  ctx.fillStyle = '#0369a1';
  ctx.font = "700 32px 'Inter', sans-serif";
  ctx.fillText('μA', cx, cy - 115);
  ctx.fillStyle = '#475569';
  ctx.font = "600 18px 'Inter', sans-serif";
  ctx.fillText('MICROWAVE DIODE METER', cx, cy - 75);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createGrilleProtractorTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 512, 512);

  const cx = 256;
  const cy = 256;
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.75)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, 240, 0, Math.PI * 2);
  ctx.stroke();

  ctx.font = "700 18px 'JetBrains Mono', monospace";
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let deg = 0; deg < 360; deg += 15) {
    const rad = degToRad(deg - 90);
    const major = deg % 45 === 0;
    const r0 = major ? 210 : 224;
    ctx.strokeStyle = deg % 90 === 0 ? '#38bdf8' : 'rgba(203, 213, 225, 0.65)';
    ctx.lineWidth = major ? 3 : 1.5;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(rad) * r0, cy + Math.sin(rad) * r0);
    ctx.lineTo(cx + Math.cos(rad) * 240, cy + Math.sin(rad) * 240);
    ctx.stroke();
    if (major && deg <= 180) {
      ctx.fillStyle = deg === 90 ? '#34d399' : deg === 0 || deg === 180 ? '#fb7185' : '#cbd5e1';
      ctx.fillText(`${deg}°`, cx + Math.cos(rad) * 190, cy + Math.sin(rad) * 190);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function computeStandingCurrent(probePosCm, lambdaCm) {
  const distFromReflector = Math.max(0, STANDING_LEN_CM - probePosCm);
  const k = (2 * Math.PI) / Math.max(0.5, lambdaCm);
  const s = Math.sin(k * distFromReflector);
  return 100 * (0.04 + 0.96 * s * s);
}

function computeDoubleSlitCurrent(angleDeg, slitSepCm, lambdaCm) {
  const sinT = Math.sin(degToRad(angleDeg));
  const beta = (Math.PI * SLIT_WIDTH_CM * sinT) / Math.max(0.5, lambdaCm);
  const sinc = Math.abs(beta) < 1e-4 ? 1 : Math.sin(beta) / beta;
  const delta = (Math.PI * slitSepCm * sinT) / Math.max(0.5, lambdaCm);
  const cosD = Math.cos(delta);
  return 100 * sinc * sinc * cosD * cosD;
}

function computeGrilleCurrent(wireAngleDeg) {
  const s = Math.sin(degToRad(wireAngleDeg));
  return 100 * (0.02 + 0.98 * s * s);
}

let root = null;
let uiRef = null;
let state = null;
let simPhase = 0;
let needleCurrent = 0;
let targetCurrent = 0;

// Shared hardware
let txHorn = null;
let meterNeedlePivot = null;
let labels = new Map();

// Mode 1: Standing Waves refs
let standingGroup = null;
let probeCarriage = null;
let probeDragHandle = null;
let standingRibbon = null;
let standingPts = [];
let incidentLine = null;
let reflectedLine = null;
let incPts = [];
let refPts = [];
let nodeMarkers = [];

// Mode 2: Double Slit refs
let doubleSlitGroup = null;
let baffleCenter = null;
let baffleLeft = null;
let baffleRight = null;
let rxSwinger = null;
let rxDragHandle = null;
let wfRingsTop = [];
let wfRingsBot = [];
let pathLine1 = null;
let pathLine2 = null;

// Mode 3: Metal Grille refs
let grilleGroup = null;
let grilleRotor = null;
let electronMesh = null;
let grilleIncRibbon = null;
let grilleRefRibbon = null;
let grilleTransRibbon = null;
let gIncPts = [];
let gRefPts = [];
let gTransPts = [];

const dummyObj = new THREE.Object3D();
const GRILLE_RODS = 11;
const ELECTRONS_PER_ROD = 4;

function updateStandingWavesVisual() {
  if (!state || state.mode !== 'standing' || !standingRibbon) return;
  const lambdaCm = C_CM_PER_NS / state.freqGHz;
  const kCm = (2 * Math.PI) / lambdaCm;
  const span = STANDING_X1 - STANDING_X0;
  const amp = 0.85;
  const cosT = Math.cos(simPhase);

  for (let i = 0; i < NUM_WAVE_PTS; i++) {
    const u = i / (NUM_WAVE_PTS - 1);
    const x = STANDING_X0 + u * span;
    const xCm = u * STANDING_LEN_CM;
    const dRefl = STANDING_LEN_CM - xCm;

    const yStand = amp * Math.sin(kCm * dRefl) * cosT;
    const yInc = 0.42 * Math.sin(kCm * xCm - simPhase);
    const yRef = -0.42 * Math.sin(kCm * (2 * STANDING_LEN_CM - xCm) - simPhase);

    standingPts[i].x = x;
    standingPts[i].y = BENCH_AXIS_Y + yStand;
    standingPts[i].z = 0;

    incPts[i].x = x;
    incPts[i].y = BENCH_AXIS_Y + yInc;
    incPts[i].z = -0.18;

    refPts[i].x = x;
    refPts[i].y = BENCH_AXIS_Y + yRef;
    refPts[i].z = 0.18;
  }

  standingRibbon.setPoints(standingPts);
  incidentLine.setPoints(incPts);
  reflectedLine.setPoints(refPts);
}

function updateDoubleSlitWavefronts() {
  if (!state || state.mode !== 'doubleSlit') return;
  const lambdaCm = C_CM_PER_NS / state.freqGHz;
  const slitHalfZ = (state.slitSep / 2) * 0.24; // visual scale: 1 cm -> 0.24 world units on baffle
  const maxR = ARC_RADIUS + 0.3;
  const waveCycle = (simPhase / (2 * Math.PI)) % 1;

  for (let i = 0; i < WF_RINGS_PER_SLIT; i++) {
    const frac = ((i + waveCycle) / WF_RINGS_PER_SLIT) % 1;
    const r = 0.25 + frac * maxR;
    const opacity = clamp((1 - frac) * 0.72, 0.04, 0.72);

    const topR = wfRingsTop[i];
    topR.position.set(SLIT_X + 0.08, BENCH_AXIS_Y, -slitHalfZ);
    topR.scale.set(r, r, 1);
    topR.material.opacity = opacity;

    const botR = wfRingsBot[i];
    botR.position.set(SLIT_X + 0.08, BENCH_AXIS_Y, slitHalfZ);
    botR.scale.set(r, r, 1);
    botR.material.opacity = opacity;
  }
}

function updateGrilleWavesVisual() {
  if (!state || state.mode !== 'grille' || !grilleIncRibbon) return;
  const lambdaCm = C_CM_PER_NS / state.freqGHz;
  const kWorld = (2 * Math.PI) / (lambdaCm * 0.65);
  const rad = degToRad(state.wireAngle);
  const reflFactor = Math.abs(Math.cos(rad)); // 1 when wires vertical (parallel to E), 0 when horizontal
  const transFactor = Math.abs(Math.sin(rad)); // 0 when wires vertical, 1 when horizontal

  const incX0 = -4.55;
  const incX1 = GRILLE_X - 0.18;
  const trX0 = GRILLE_X + 0.18;
  const trX1 = 4.25;
  const amp = 0.85;

  for (let i = 0; i < NUM_WAVE_PTS; i++) {
    const u = i / (NUM_WAVE_PTS - 1);
    const xIn = lerp(incX0, incX1, u);
    const yIn = amp * Math.sin(kWorld * (xIn - incX0) - simPhase);
    gIncPts[i].x = xIn;
    gIncPts[i].y = BENCH_AXIS_Y + yIn;
    gIncPts[i].z = 0;

    // Reflected wave travelling backward (-X)
    const yRef = amp * 0.78 * reflFactor * Math.sin(kWorld * (incX1 - xIn) - simPhase + Math.PI);
    gRefPts[i].x = xIn;
    gRefPts[i].y = BENCH_AXIS_Y + yRef;
    gRefPts[i].z = 0.24;

    // Transmitted wave travelling forward (+X)
    const xTr = lerp(trX0, trX1, u);
    const yTr = amp * transFactor * Math.sin(kWorld * (xTr - incX0) - simPhase);
    gTransPts[i].x = xTr;
    gTransPts[i].y = BENCH_AXIS_Y + yTr;
    gTransPts[i].z = 0;
  }

  grilleIncRibbon.setPoints(gIncPts);
  grilleRefRibbon.visible = reflFactor > 0.05;
  if (grilleRefRibbon.visible) grilleRefRibbon.setPoints(gRefPts, 0.75);
  grilleTransRibbon.visible = transFactor > 0.04;
  if (grilleTransRibbon.visible) grilleTransRibbon.setPoints(gTransPts);

  // Animate free electrons oscillating ALONG the metal rods when wires align with E!
  if (electronMesh) {
    const osc = Math.sin(simPhase) * 0.26 * reflFactor;
    let idx = 0;
    for (let r = 0; r < GRILLE_RODS; r++) {
      const zOff = ((r / (GRILLE_RODS - 1)) - 0.5) * 2.55;
      const rodHalfLen = Math.sqrt(Math.max(0.15, 1.48 * 1.48 - zOff * zOff)) - 0.14;
      for (let e = 0; e < ELECTRONS_PER_ROD; e++) {
        const baseY = lerp(-rodHalfLen * 0.72, rodHalfLen * 0.72, (e + 0.5) / ELECTRONS_PER_ROD);
        const yLocal = baseY + osc;
        dummyObj.position.set(0, yLocal, zOff);
        const s = 0.55 + 0.75 * reflFactor;
        dummyObj.scale.set(s, s, s);
        dummyObj.updateMatrix();
        electronMesh.setMatrixAt(idx++, dummyObj.matrix);
      }
    }
    electronMesh.instanceMatrix.needsUpdate = true;
  }
}

export default {
  id: 'microwaveBench',
  title: '3 cm Microwave Lab Bench',
  shortTitle: '3 cm Microwave Bench',
  formulaPreview: 'λ ≈ 2.8 cm, I = I₀ cos²θ',
  description:
    'Investigate 10.5 GHz Gunn-diode microwaves on a classic school physics bench: standing-wave node spacing, double-slit interference, and the metal wire polarising grille.',
  benchChip: 'Microwave Bench: 3 cm Band',
  hideLabTable: false,
  iconSvg: `<svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M2 6.5 L5.5 7.5 L5.5 10.5 L2 11.5 Z"/>
    <path d="M7.5 6.5 C9.2 7.8, 9.2 10.2, 7.5 11.5"/>
    <path d="M10.2 4.8 C12.8 7.2, 12.8 10.8, 10.2 13.2"/>
    <line x1="15" y1="3.5" x2="15" y2="14.5"/>
  </svg>`,
  cameraPreset: {
    pos3D: [1.5, 7.8, 13.4],
    target3D: [0, 1.9, 0.2],
    view2D: 'top',
    orthoHeight: 11.2,
    target2D: [0, 2.0, 0.3],
  },
  defaultParams: {
    mode: 'standing',
    freqGHz: 10.5,
    probePos: 4.0,
    rxAngle: 0,
    slitSep: 8.0,
    wireAngle: 0,
  },
  controls: [
    {
      type: 'segmented',
      key: 'mode',
      label: 'Microwave Setup',
      options: [
        { value: 'standing', label: 'Standing Waves' },
        { value: 'doubleSlit', label: 'Double Slit' },
        { value: 'grille', label: 'Metal Grille' },
      ],
    },
    {
      type: 'range',
      key: 'freqGHz',
      label: 'Transmitter Frequency f',
      min: 8.0,
      max: 12.0,
      step: 0.1,
      decimals: 1,
      unit: 'GHz',
      hint: '10.5 GHz Gunn diode produces λ ≈ 2.86 cm (~3 cm band)',
    },
    {
      type: 'range',
      key: 'probePos',
      label: 'Sliding Probe Position x',
      min: 0.0,
      max: 12.0,
      step: 0.1,
      decimals: 1,
      unit: 'cm',
      enabledWhen: (p) => p.mode === 'standing',
      hint: 'Drag the amber probe handle on the track to locate nodes (Δx = λ/2)',
    },
    {
      type: 'range',
      key: 'rxAngle',
      label: 'Receiver Horn Angle θ',
      min: -60,
      max: 60,
      step: 1,
      decimals: 0,
      unit: '°',
      enabledWhen: (p) => p.mode === 'doubleSlit',
      hint: 'Drag the swinging receiver horn along the protractor arc',
    },
    {
      type: 'range',
      key: 'slitSep',
      label: 'Slit Separation d',
      min: 6.0,
      max: 12.0,
      step: 0.5,
      decimals: 1,
      unit: 'cm',
      enabledWhen: (p) => p.mode === 'doubleSlit',
    },
    {
      type: 'range',
      key: 'wireAngle',
      label: 'Metal Wire Angle θ_wire',
      min: 0,
      max: 180,
      step: 2,
      decimals: 0,
      unit: '°',
      enabledWhen: (p) => p.mode === 'grille',
      hint: '0° = wires vertical (parallel to E → BLOCKED!); 90° = wires horizontal (PASS)',
    },
  ],

  init(parentGroup, ui) {
    uiRef = ui;
    simPhase = 0;
    needleCurrent = 0;
    targetCurrent = 0;
    labels = new Map();
    nodeMarkers = [];
    wfRingsTop = [];
    wfRingsBot = [];

    standingPts = Array.from({ length: NUM_WAVE_PTS }, () => ({ x: 0, y: BENCH_AXIS_Y, z: 0 }));
    incPts = Array.from({ length: NUM_WAVE_PTS }, () => ({ x: 0, y: BENCH_AXIS_Y, z: 0 }));
    refPts = Array.from({ length: NUM_WAVE_PTS }, () => ({ x: 0, y: BENCH_AXIS_Y, z: 0 }));
    gIncPts = Array.from({ length: NUM_WAVE_PTS }, () => ({ x: 0, y: BENCH_AXIS_Y, z: 0 }));
    gRefPts = Array.from({ length: NUM_WAVE_PTS }, () => ({ x: 0, y: BENCH_AXIS_Y, z: 0 }));
    gTransPts = Array.from({ length: NUM_WAVE_PTS }, () => ({ x: 0, y: BENCH_AXIS_Y, z: 0 }));

    root = new THREE.Group();
    parentGroup.add(root);

    const anodizedMat = makeAnodizedMat(0x1e293b, 0.38, 0.78);
    const metalMat = makeMetalMat(0xa8b5c7, 0.24, 0.9);
    const alumMat = makeMetalMat(0xcbd5e1, 0.22, 0.92);

    // ─── Shared Gunn-Diode Microwave Transmitter Horn (Left) ─────────
    txHorn = buildHornAssembly('Gunn Tx (10.5 GHz)', 0x38bdf8, 1);
    txHorn.position.set(-5.6, 0, 0);
    root.add(txHorn);

    // Vertical E-field polarisation badge near transmitter
    const ePolLabel = createTextSprite('↕ Vertical E-Field', { color: '#7dd3fc', fontSize: 22, scale: 0.008 });
    ePolLabel.position.set(-5.6, BENCH_AXIS_Y - 1.15, 0.65);
    root.add(ePolLabel);

    // ─── 3D Analogue Microammeter Gauge (Front-Right of Table) ───────
    const meterGroup = new THREE.Group();
    meterGroup.position.set(5.9, 0, 2.75);
    meterGroup.rotation.y = -0.32;

    const meterCase = new THREE.Mesh(new THREE.BoxGeometry(2.35, 1.75, 1.1), anodizedMat);
    meterCase.position.y = 0.88;
    meterCase.castShadow = true;

    const dialTex = createMeterDialTexture();
    const dialFace = new THREE.Mesh(
      new THREE.PlaneGeometry(2.05, 1.48),
      new THREE.MeshBasicMaterial({ map: dialTex, toneMapped: false })
    );
    dialFace.position.set(0, 0.92, 0.56);

    meterNeedlePivot = new THREE.Group();
    meterNeedlePivot.position.set(0, 0.44, 0.585);
    const needleBlade = new THREE.Mesh(
      new THREE.BoxGeometry(0.032, 0.86, 0.015),
      new THREE.MeshBasicMaterial({ color: 0xef4444, toneMapped: false })
    );
    needleBlade.position.y = 0.43;
    const pivotCap = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.04, 14), anodizedMat);
    pivotCap.rotation.x = Math.PI / 2;
    meterNeedlePivot.add(needleBlade, pivotCap);

    // Red & black banana binding posts
    const postR = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.16, 12), makeEmissiveMat(0xef4444, 0.4));
    postR.rotation.x = Math.PI / 2;
    postR.position.set(-0.6, 0.24, 0.6);
    const postB = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.16, 12), anodizedMat);
    postB.rotation.x = Math.PI / 2;
    postB.position.set(0.6, 0.24, 0.6);

    meterGroup.add(meterCase, dialFace, meterNeedlePivot, postR, postB);
    root.add(meterGroup);

    // ─── MODE 1: STANDING WAVES ──────────────────────────────────────
    standingGroup = new THREE.Group();
    root.add(standingGroup);

    // Graduated bench rail
    const rail = new THREE.Mesh(new THREE.BoxGeometry(STANDING_X1 - STANDING_X0 + 1.0, 0.14, 0.52), anodizedMat);
    rail.position.set((STANDING_X0 + STANDING_X1) / 2, 0.07, 0);
    standingGroup.add(rail);

    // Flat Aluminium Reflector Plate (Right)
    const reflBase = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.22, 2.2), anodizedMat);
    reflBase.position.set(STANDING_X1 + 0.12, 0.11, 0);
    const reflPlate = new THREE.Mesh(new THREE.BoxGeometry(0.14, 3.2, 2.9), alumMat);
    reflPlate.position.set(STANDING_X1 + 0.07, 1.82, 0);
    reflPlate.castShadow = true;
    const reflLbl = createTextSprite('Aluminium Reflector (Node)', { color: '#e2e8f0', fontSize: 23, scale: 0.0085 });
    reflLbl.position.set(STANDING_X1 + 0.1, 3.82, 0);
    standingGroup.add(reflBase, reflPlate, reflLbl);

    // Sliding Diode Probe Carriage (Draggable!)
    probeCarriage = new THREE.Group();
    const carriageFoot = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.24, 0.85), anodizedMat);
    carriageFoot.position.y = 0.22;
    const probeStem = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.07, BENCH_AXIS_Y - 0.55, 12), metalMat);
    probeStem.position.y = 0.34 + (BENCH_AXIS_Y - 0.55) / 2;
    const probeDiode = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.55, 16), makeBrassMat(0xf59e0b));
    probeDiode.position.y = BENCH_AXIS_Y;
    const probeTip = new THREE.Mesh(new THREE.SphereGeometry(0.1, 14, 14), makeEmissiveMat(0xfbbf24, 1.3));
    probeTip.position.y = BENCH_AXIS_Y + 0.32;
    probeDragHandle = createDragHandle(0xfbbf24, 0.28);
    probeDragHandle.position.set(0, 0.55, 0.72);
    probeCarriage.add(carriageFoot, probeStem, probeDiode, probeTip, probeDragHandle);
    standingGroup.add(probeCarriage);

    // Standing Wave Ribbon + Incident/Reflected Ghost Lines
    standingRibbon = createDynamicWaveRibbon(NUM_WAVE_PTS, 0.06, 0x38bdf8, { plane: 'xy', opacity: 0.96 });
    incidentLine = createDynamicLine(NUM_WAVE_PTS, 0x7dd3fc, 0.35);
    reflectedLine = createDynamicLine(NUM_WAVE_PTS, 0xfb7185, 0.35);
    standingGroup.add(standingRibbon, incidentLine, reflectedLine);

    // Pre-allocated Node Marker Pool
    const nodeGeom = new THREE.SphereGeometry(0.09, 12, 12);
    const nodeMat = makeEmissiveMat(0xf43f5e, 1.2);
    for (let i = 0; i < MAX_NODES; i++) {
      const m = new THREE.Mesh(nodeGeom, nodeMat);
      m.visible = false;
      nodeMarkers.push(m);
      standingGroup.add(m);
    }

    // ─── MODE 2: DOUBLE SLIT INTERFERENCE ────────────────────────────
    doubleSlitGroup = new THREE.Group();
    root.add(doubleSlitGroup);

    // Double-slit Aluminium Baffle (3 movable panels along Z)
    baffleCenter = new THREE.Mesh(new THREE.BoxGeometry(0.12, 3.0, 1.2), alumMat);
    baffleCenter.position.set(SLIT_X, 1.72, 0);
    baffleLeft = new THREE.Mesh(new THREE.BoxGeometry(0.12, 3.0, 1.8), alumMat);
    baffleLeft.position.set(SLIT_X, 1.72, -2.2);
    baffleRight = new THREE.Mesh(new THREE.BoxGeometry(0.12, 3.0, 1.8), alumMat);
    baffleRight.position.set(SLIT_X, 1.72, 2.2);
    const baffleRail = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.22, 6.4), anodizedMat);
    baffleRail.position.set(SLIT_X, 0.11, 0);
    doubleSlitGroup.add(baffleRail, baffleCenter, baffleLeft, baffleRight);

    // Semicircular Protractor Swing Arc Rail (-60 deg to +60 deg)
    const arcRail = new THREE.Mesh(
      new THREE.TorusGeometry(ARC_RADIUS, 0.08, 10, 48, degToRad(126)),
      anodizedMat
    );
    arcRail.rotation.x = Math.PI / 2;
    arcRail.rotation.z = -degToRad(63);
    arcRail.position.set(SLIT_X, 0.1, 0);
    doubleSlitGroup.add(arcRail);

    // Angle tick pegs on arc
    const pegGeom = new THREE.BoxGeometry(0.28, 0.12, 0.05);
    const pegMat = makeMetalMat(0x94a3b8);
    for (let a = -60; a <= 60; a += 15) {
      const rad = degToRad(a);
      const peg = new THREE.Mesh(pegGeom, pegMat);
      peg.position.set(SLIT_X + Math.cos(rad) * ARC_RADIUS, 0.14, Math.sin(rad) * ARC_RADIUS);
      peg.rotation.y = -rad;
      doubleSlitGroup.add(peg);
    }

    // Swinging Receiver Horn Carriage (Draggable!)
    rxSwinger = new THREE.Group();
    const rxHornInner = buildHornAssembly('Receiver Horn', 0x34d399, -1);
    rxSwinger.add(rxHornInner);
    rxDragHandle = createDragHandle(0x34d399, 0.3);
    rxDragHandle.position.set(0.45, 0.55, 0);
    rxSwinger.add(rxDragHandle);
    doubleSlitGroup.add(rxSwinger);

    // Pre-allocated Circular Wavefront Rings from both slits
    const wfGeom = new THREE.RingGeometry(0.955, 1.0, 44, 1, -Math.PI / 2, Math.PI);
    for (let i = 0; i < WF_RINGS_PER_SLIT; i++) {
      const mTop = new THREE.Mesh(
        wfGeom,
        new THREE.MeshBasicMaterial({
          color: 0x38bdf8,
          transparent: true,
          opacity: 0.4,
          side: THREE.DoubleSide,
          depthWrite: false,
          toneMapped: false,
        })
      );
      mTop.rotation.x = -Math.PI / 2;
      wfRingsTop.push(mTop);
      doubleSlitGroup.add(mTop);

      const mBot = new THREE.Mesh(
        wfGeom,
        new THREE.MeshBasicMaterial({
          color: 0x38bdf8,
          transparent: true,
          opacity: 0.4,
          side: THREE.DoubleSide,
          depthWrite: false,
          toneMapped: false,
        })
      );
      mBot.rotation.x = -Math.PI / 2;
      wfRingsBot.push(mBot);
      doubleSlitGroup.add(mBot);
    }

    // Path-difference rays from Slit 1 and Slit 2 to Receiver Horn
    pathLine1 = createDynamicLine(2, 0xfbbf24, 0.85);
    pathLine2 = createDynamicLine(2, 0x34d399, 0.85);
    doubleSlitGroup.add(pathLine1, pathLine2);

    // ─── MODE 3: METAL WIRE POLARISING GRILLE ────────────────────────
    grilleGroup = new THREE.Group();
    root.add(grilleGroup);

    // Fixed Receiver Horn at right
    const fixedRx = buildHornAssembly('Receiver Horn', 0x34d399, -1);
    fixedRx.position.set(5.1, 0, 0);
    grilleGroup.add(fixedRx);

    // Grille Stand & Outer Protractor Ring
    const grilleBase = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.24, 3.4), anodizedMat);
    grilleBase.position.set(GRILLE_X, 0.12, 0);
    const outerRim = new THREE.Mesh(new THREE.TorusGeometry(1.62, 0.09, 14, 48), anodizedMat);
    outerRim.rotation.y = Math.PI / 2;
    outerRim.position.set(GRILLE_X, BENCH_AXIS_Y, 0);

    const protTex = createGrilleProtractorTexture();
    const protPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(3.7, 3.7),
      new THREE.MeshBasicMaterial({ map: protTex, transparent: true, side: THREE.DoubleSide, depthWrite: false })
    );
    protPlane.rotation.y = Math.PI / 2;
    protPlane.position.set(GRILLE_X - 0.12, BENCH_AXIS_Y, 0);
    grilleGroup.add(grilleBase, outerRim, protPlane);

    // Rotating Inner Aluminium Parallel-Wire Grille Rotor
    grilleRotor = new THREE.Group();
    grilleRotor.position.set(GRILLE_X, BENCH_AXIS_Y, 0);
    const innerRing = new THREE.Mesh(new THREE.TorusGeometry(1.48, 0.055, 12, 42), makeBrassMat(0xd4a950));
    innerRing.rotation.y = Math.PI / 2;
    grilleRotor.add(innerRing);

    for (let r = 0; r < GRILLE_RODS; r++) {
      const zOff = ((r / (GRILLE_RODS - 1)) - 0.5) * 2.55;
      const rodLen = 2 * Math.sqrt(Math.max(0.15, 1.48 * 1.48 - zOff * zOff));
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, rodLen, 10), alumMat);
      rod.position.set(0, 0, zOff);
      grilleRotor.add(rod);
    }

    // Instanced free electrons inside metal rods
    electronMesh = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.068, 10, 10),
      makeEmissiveMat(0xfbbf24, 1.5),
      GRILLE_RODS * ELECTRONS_PER_ROD
    );
    grilleRotor.add(electronMesh);
    grilleGroup.add(grilleRotor);

    // Wave Ribbons for Grille Mode
    grilleIncRibbon = createDynamicWaveRibbon(NUM_WAVE_PTS, 0.055, 0x38bdf8, { plane: 'xy', opacity: 0.96 });
    grilleRefRibbon = createDynamicWaveRibbon(NUM_WAVE_PTS, 0.045, 0xfb7185, { plane: 'xy', opacity: 0.82 });
    grilleTransRibbon = createDynamicWaveRibbon(NUM_WAVE_PTS, 0.055, 0x34d399, { plane: 'xy', opacity: 0.96 });
    grilleGroup.add(grilleIncRibbon, grilleRefRibbon, grilleTransRibbon);
  },

  update(params) {
    if (!root) return;
    state = { ...params };
    const { mode, freqGHz, probePos, rxAngle, slitSep, wireAngle } = state;
    const lambdaCm = C_CM_PER_NS / freqGHz;
    const halfLambda = lambdaCm / 2;

    standingGroup.visible = mode === 'standing';
    doubleSlitGroup.visible = mode === 'doubleSlit';
    grilleGroup.visible = mode === 'grille';

    // Hide stale labels from other modes
    for (const sp of labels.values()) sp.visible = false;

    if (mode === 'standing') {
      const xWorld = lerp(STANDING_X0, STANDING_X1, clamp(probePos / STANDING_LEN_CM, 0, 1));
      probeCarriage.position.set(xWorld, 0, 0);

      // Place node markers along track at distances m * lambda/2 from reflector
      let nIdx = 0;
      for (let m = 1; m <= MAX_NODES; m++) {
        const dFromRefl = m * halfLambda;
        if (dFromRefl > STANDING_LEN_CM) break;
        const xCm = STANDING_LEN_CM - dFromRefl;
        const xNode = lerp(STANDING_X0, STANDING_X1, xCm / STANDING_LEN_CM);
        nodeMarkers[nIdx].position.set(xNode, BENCH_AXIS_Y, 0);
        nodeMarkers[nIdx].visible = true;
        nIdx++;
      }
      for (let i = nIdx; i < MAX_NODES; i++) nodeMarkers[i].visible = false;

      targetCurrent = computeStandingCurrent(probePos, lambdaCm);
      setDynamicLabel(
        labels,
        root,
        'probeLbl',
        `Probe: x = ${probePos.toFixed(1)} cm (${targetCurrent.toFixed(0)} μA)`,
        new THREE.Vector3(xWorld, BENCH_AXIS_Y + 1.15, 0),
        { color: '#fde68a', fontSize: 23, scale: 0.0085 }
      );

      updateStandingWavesVisual();

      const atNode = targetCurrent < 14;
      const atAntinode = targetCurrent > 88;
      uiRef?.setHUD({
        formulaLatex: `\\Delta x_{\\text{node}} = \\frac{\\lambda}{2} = \\frac{c}{2f}`,
        formulaText: 'Δx_node = λ/2 = c/(2f)',
        badge: {
          text: atNode ? 'Near Node (Minima)' : atAntinode ? 'Near Antinode (Maxima)' : 'Standing Wave Pattern',
          tone: atNode ? 'alert' : atAntinode ? 'good' : 'info',
        },
        metrics: [
          { label: 'Frequency f', value: `${freqGHz.toFixed(1)} GHz`, tone: 'accent' },
          { label: 'Wavelength λ', value: `${lambdaCm.toFixed(2)} cm`, tone: 'emerald' },
          { label: 'Node Spacing λ/2', value: `${halfLambda.toFixed(2)} cm`, tone: 'amber' },
          { label: 'Probe Position x', value: `${probePos.toFixed(1)} cm` },
          { label: 'Meter Reading', value: `${targetCurrent.toFixed(1)} μA`, tone: atAntinode ? 'emerald' : atNode ? 'rose' : 'accent' },
        ],
        note: 'Adjacent nodes (zero-current minima) are spaced by exactly λ/2. Measure across several nodes to determine λ accurately!',
      });

      const pts = [];
      for (let x = 0; x <= STANDING_LEN_CM + 0.01; x += 0.1) {
        pts.push({ x, y: computeStandingCurrent(x, lambdaCm) });
      }
      const guides = [];
      for (let m = 1; m <= 10; m++) {
        const xn = STANDING_LEN_CM - m * halfLambda;
        if (xn >= 0.1 && xn <= STANDING_LEN_CM - 0.1) {
          guides.push({ x: xn, label: m === 1 ? 'N' : '', color: 'rgba(244,63,94,0.55)', dash: [3, 3] });
        }
      }
      uiRef?.setGraph({
        title: 'Standing-Wave Diode Current vs. Probe Position',
        subtitle: `Adjacent minima separated by λ/2 = ${halfLambda.toFixed(2)} cm`,
        xLabel: 'Probe Position x (cm)',
        yLabel: 'Meter Current (μA)',
        xMin: 0,
        xMax: 12,
        yMin: 0,
        yMax: 108,
        xTicks: 6,
        yTicks: 5,
        formatX: (x) => x.toFixed(0),
        formatY: (y) => y.toFixed(0),
        badgeText: `λ/2 = ${halfLambda.toFixed(2)} cm`,
        guides,
        series: [{ points: pts, color: '#38bdf8', width: 2.1, fill: 'rgba(56,189,248,0.14)' }],
        currentPoint: { x: probePos, y: targetCurrent, color: '#fbbf24' },
      });
    } else if (mode === 'doubleSlit') {
      // Update 3 baffle panel widths & positions for slitSep (cm -> world scale 0.24)
      const zScale = 0.24;
      const slitWWorld = SLIT_WIDTH_CM * zScale;
      const halfSep = (slitSep / 2) * zScale;
      const centerW = Math.max(0.22, 2 * halfSep - slitWWorld);
      baffleCenter.scale.set(1, 1, centerW / 1.2);
      const outerInnerEdge = halfSep + slitWWorld / 2;
      const outerPanelW = Math.max(0.4, 3.1 - outerInnerEdge);
      baffleLeft.scale.set(1, 1, outerPanelW / 1.8);
      baffleLeft.position.z = -(outerInnerEdge + outerPanelW / 2);
      baffleRight.scale.set(1, 1, outerPanelW / 1.8);
      baffleRight.position.z = outerInnerEdge + outerPanelW / 2;

      const rad = degToRad(rxAngle);
      const rxX = SLIT_X + Math.cos(rad) * ARC_RADIUS;
      const rxZ = Math.sin(rad) * ARC_RADIUS;
      rxSwinger.position.set(rxX, 0, rxZ);
      rxSwinger.rotation.y = -rad;

      // Update path-difference rays
      pathLine1.setPoints([
        { x: SLIT_X, y: BENCH_AXIS_Y, z: -halfSep },
        { x: rxX, y: BENCH_AXIS_Y, z: rxZ },
      ]);
      pathLine2.setPoints([
        { x: SLIT_X, y: BENCH_AXIS_Y, z: halfSep },
        { x: rxX, y: BENCH_AXIS_Y, z: rxZ },
      ]);

      targetCurrent = computeDoubleSlitCurrent(rxAngle, slitSep, lambdaCm);
      const pathDiffCm = slitSep * Math.sin(rad);
      const orderM = pathDiffCm / lambdaCm;

      setDynamicLabel(
        labels,
        root,
        'rxLbl',
        `θ = ${rxAngle.toFixed(0)}° · Δr = ${Math.abs(pathDiffCm).toFixed(2)} cm (${orderM.toFixed(2)}λ)`,
        new THREE.Vector3(rxX, BENCH_AXIS_Y + 1.45, rxZ),
        { color: '#6ee7b7', fontSize: 22, scale: 0.0085 }
      );

      updateDoubleSlitWavefronts();

      const nearMax = Math.abs(orderM - Math.round(orderM)) < 0.14;
      const nearMin = Math.abs(Math.abs(orderM % 1) - 0.5) < 0.14;
      uiRef?.setHUD({
        formulaLatex: `d\\sin\\theta = m\\lambda,\\quad \\Delta r = ${pathDiffCm.toFixed(2)}\\text{ cm}`,
        formulaText: 'd sinθ = mλ',
        badge: {
          text: nearMax ? `Constructive Max (m ≈ ${Math.round(orderM)})` : nearMin ? 'Destructive Minimum' : 'Intermediate Interference',
          tone: nearMax ? 'good' : nearMin ? 'alert' : 'info',
        },
        metrics: [
          { label: 'Frequency f', value: `${freqGHz.toFixed(1)} GHz`, tone: 'accent' },
          { label: 'Wavelength λ', value: `${lambdaCm.toFixed(2)} cm`, tone: 'emerald' },
          { label: 'Receiver Angle θ', value: `${rxAngle.toFixed(0)}°`, tone: 'amber' },
          { label: 'Path Diff Δr / λ', value: `${orderM.toFixed(2)} λ` },
          { label: 'Meter Reading', value: `${targetCurrent.toFixed(1)} μA`, tone: nearMax ? 'emerald' : nearMin ? 'rose' : 'accent' },
        ],
        note: `With d = ${slitSep.toFixed(1)} cm and λ = ${lambdaCm.toFixed(2)} cm, 1st-order maxima appear near θ = ±${radToDeg(Math.asin(clamp(lambdaCm / slitSep, -1, 1))).toFixed(1)}°.`,
      });

      const pts = [];
      for (let a = -60; a <= 60; a += 1) {
        pts.push({ x: a, y: computeDoubleSlitCurrent(a, slitSep, lambdaCm) });
      }
      const guides = [];
      for (let m = -3; m <= 3; m++) {
        const sVal = (m * lambdaCm) / slitSep;
        if (Math.abs(sVal) < 0.866) {
          const deg = radToDeg(Math.asin(sVal));
          guides.push({
            x: deg,
            label: `m=${m}`,
            color: m === 0 ? 'rgba(52,211,153,0.7)' : 'rgba(251,191,36,0.55)',
            dash: [3, 3],
          });
        }
      }
      uiRef?.setGraph({
        title: 'Double-Slit Angular Interference Profile',
        subtitle: `Constructive maxima where d sinθ = mλ (d = ${slitSep.toFixed(1)} cm)`,
        xLabel: 'Receiver Angle θ (°)',
        yLabel: 'Meter Current (μA)',
        xMin: -60,
        xMax: 60,
        yMin: 0,
        yMax: 108,
        xTicks: 6,
        yTicks: 5,
        formatX: (x) => `${x.toFixed(0)}°`,
        formatY: (y) => y.toFixed(0),
        badgeText: `d / λ = ${(slitSep / lambdaCm).toFixed(2)}`,
        guides,
        series: [{ points: pts, color: '#34d399', width: 2.1, fill: 'rgba(52,211,153,0.14)' }],
        currentPoint: { x: rxAngle, y: targetCurrent, color: '#fbbf24' },
      });
    } else {
      // Metal Wire Polarising Grille
      grilleRotor.rotation.x = degToRad(wireAngle);
      targetCurrent = computeGrilleCurrent(wireAngle);
      updateGrilleWavesVisual();

      const blocked = Math.abs(Math.sin(degToRad(wireAngle))) < 0.2;
      const maxPass = Math.abs(Math.sin(degToRad(wireAngle))) > 0.95;

      setDynamicLabel(
        labels,
        root,
        'grilleLbl',
        blocked
          ? `Wires ∥ E (${wireAngle.toFixed(0)}°): Electrons Absorb & Reflect!`
          : maxPass
            ? `Wires ⊥ E (${wireAngle.toFixed(0)}°): Full Transmission!`
            : `Wire Angle θ = ${wireAngle.toFixed(0)}° (I = ${targetCurrent.toFixed(0)}%)`,
        new THREE.Vector3(GRILLE_X, BENCH_AXIS_Y + 2.1, 0),
        { color: blocked ? '#fda4af' : maxPass ? '#6ee7b7' : '#fde68a', fontSize: 23, scale: 0.0085 }
      );

      uiRef?.setHUD({
        formulaLatex: `I = I_0 \\sin^2\\theta_{\\text{wire}}`,
        formulaText: 'I = I₀ sin²(θ_wire)',
        badge: {
          text: blocked
            ? 'BLOCKED — Wires Parallel to E'
            : maxPass
              ? 'MAX SIGNAL — Wires Perpendicular to E'
              : 'Partial Polarisation Transmission',
          tone: blocked ? 'alert' : maxPass ? 'good' : 'info',
        },
        metrics: [
          { label: 'Frequency f', value: `${freqGHz.toFixed(1)} GHz`, tone: 'accent' },
          { label: 'Wavelength λ', value: `${lambdaCm.toFixed(2)} cm`, tone: 'emerald' },
          { label: 'Wire Angle θ_wire', value: `${wireAngle.toFixed(0)}°`, tone: 'amber' },
          { label: 'Transmission sin²θ', value: `${(Math.sin(degToRad(wireAngle)) ** 2 * 100).toFixed(1)}%` },
          { label: 'Meter Reading', value: `${targetCurrent.toFixed(1)} μA`, tone: maxPass ? 'emerald' : blocked ? 'rose' : 'accent' },
        ],
        note: 'Classic exam trick: when metal rods are PARALLEL to vertical E (0°/180°), free electrons oscillate along the wires and absorb/reflect the wave (I ≈ 0)! Horizontal wires (90°) let vertical E pass freely!',
      });

      const pts = [];
      for (let a = 0; a <= 180; a += 2) {
        pts.push({ x: a, y: computeGrilleCurrent(a) });
      }
      uiRef?.setGraph({
        title: 'Metal Grille Transmission vs. Wire Angle',
        subtitle: 'Wires parallel to E (0°/180°) absorb & reflect; horizontal wires (90°) transmit',
        xLabel: 'Metal Wire Angle θ_wire (°)',
        yLabel: 'Meter Current (μA)',
        xMin: 0,
        xMax: 180,
        yMin: 0,
        yMax: 108,
        xTicks: 6,
        yTicks: 5,
        formatX: (x) => `${x.toFixed(0)}°`,
        formatY: (y) => y.toFixed(0),
        badgeText: 'I = I₀ sin²θ_wire',
        guides: [
          { x: 0, label: '∥ Blocked', color: 'rgba(244,63,94,0.75)', dash: [3, 3] },
          { x: 90, label: '⊥ Max Pass', color: 'rgba(52,211,153,0.75)', dash: [3, 3] },
        ],
        series: [{ points: pts, color: '#fbbf24', width: 2.2, fill: 'rgba(251,191,36,0.14)' }],
        currentPoint: { x: wireAngle, y: targetCurrent, color: '#38bdf8' },
      });
    }
  },

  tick(elapsed, dt) {
    if (!state || !root) return;
    const safeDt = Number.isFinite(dt) ? Math.min(dt, 0.05) : 0;
    simPhase = (simPhase + safeDt * 5.2) % (Math.PI * 200);

    // Smoothly damp analogue microammeter needle
    needleCurrent = lerp(needleCurrent, targetCurrent, clamp(safeDt * 12, 0.05, 1));
    if (meterNeedlePivot) {
      const frac = clamp(needleCurrent / 100, 0, 1);
      meterNeedlePivot.rotation.z = degToRad(55 - frac * 110);
    }

    if (state.mode === 'standing') {
      updateStandingWavesVisual();
    } else if (state.mode === 'doubleSlit') {
      updateDoubleSlitWavefronts();
    } else if (state.mode === 'grille') {
      updateGrilleWavesVisual();
    }
  },

  getDragHandles() {
    if (!state) return [];
    if (state.mode === 'standing' && probeDragHandle) {
      return [{ id: 'probe', object: probeDragHandle, plane: 'xz', cursor: 'grab' }];
    }
    if (state.mode === 'doubleSlit' && rxDragHandle) {
      return [{ id: 'rxHorn', object: rxDragHandle, plane: 'xz', cursor: 'grab' }];
    }
    return [];
  },

  onDrag(handleId, worldPos) {
    if (!state) return;
    if (handleId === 'probe' && state.mode === 'standing') {
      const frac = clamp((worldPos.x - STANDING_X0) / (STANDING_X1 - STANDING_X0), 0, 1);
      const nextCm = Math.round(frac * STANDING_LEN_CM * 10) / 10;
      uiRef?.setParams({ probePos: nextCm });
    } else if (handleId === 'rxHorn' && state.mode === 'doubleSlit') {
      const dx = Math.max(0.2, worldPos.x - SLIT_X);
      const dz = worldPos.z;
      const deg = clamp(Math.round(radToDeg(Math.atan2(dz, dx))), -60, 60);
      uiRef?.setParams({ rxAngle: deg });
    }
  },

  dispose(parentGroup) {
    if (root) {
      parentGroup.remove(root);
      disposeObject3D(root);
    }
    root = null;
    uiRef = null;
    state = null;
    txHorn = null;
    meterNeedlePivot = null;
    standingGroup = null;
    probeCarriage = null;
    probeDragHandle = null;
    standingRibbon = null;
    incidentLine = null;
    reflectedLine = null;
    nodeMarkers = [];
    doubleSlitGroup = null;
    baffleCenter = null;
    baffleLeft = null;
    baffleRight = null;
    rxSwinger = null;
    rxDragHandle = null;
    wfRingsTop = [];
    wfRingsBot = [];
    pathLine1 = null;
    pathLine2 = null;
    grilleGroup = null;
    grilleRotor = null;
    electronMesh = null;
    grilleIncRibbon = null;
    grilleRefRibbon = null;
    grilleTransRibbon = null;
    labels = new Map();
  },
};
