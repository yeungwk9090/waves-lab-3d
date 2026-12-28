import * as THREE from 'three';
import {
  clamp,
  makeAnodizedMat,
  makeMetalMat,
  makeBrassMat,
  makeEmissiveMat,
  createDashedLine,
  createDynamicWaveRibbon,
  setDynamicLabel,
  disposeObject3D,
} from '../utils/waveMath.js';

const G_ACCEL = 9.81;
const X_LEFT = -6.0;
const X_RIGHT = 6.0;
const STRING_Y = 2.55;
const PULLEY_R = 0.36;
const VISUAL_LAMBDA_SCALE = 0.16; // Maps real string λ (m) to bench visual wavelength while preserving exact ratios!
const N_SINGLE = 220;
const N_HALF = 140;
const MAX_SLOTTED_DISCS = 20;

let root = null;
let uiRef = null;
let params = {};
let simTime = 0;

let labelsGroup = null;
const labelMap = new Map();

// Hardware parts
let vibratorArm = null;
let pulleyWheel = null;
let hangingStringMesh = null;
let slottedDiscs = [];
let massHangerGroup = null;

// Wave visual parts
let singleRibbon = null;
let leftRibbon = null;
let rightRibbon = null;
let reflectedDashLine = null;
let reflectedPositions = null;
let boundaryGroup = null;
let boundaryKnot = null;
let boundaryLine = null;
let lambda1Bar = null;
let lambda2Bar = null;

// Pre-allocated point arrays (zero GC in tick)
const singlePts = Array.from({ length: N_SINGLE }, () => ({ x: 0, y: 0, z: 0 }));
const leftPts = Array.from({ length: N_HALF }, () => ({ x: 0, y: 0, z: 0 }));
const rightPts = Array.from({ length: N_HALF }, () => ({ x: 0, y: 0, z: 0 }));
const tmpV1 = new THREE.Vector3();
const tmpV2 = new THREE.Vector3();

function getEffectiveDensities() {
  const m1 = Math.max(1, params.mu1);
  const m2 = Math.max(1, params.mu2);
  if (params.mode === 'lightToHeavy') {
    return { muL_g: Math.min(m1, m2), muR_g: Math.max(m1, m2) };
  }
  if (params.mode === 'heavyToLight') {
    return { muL_g: Math.max(m1, m2), muR_g: Math.min(m1, m2) };
  }
  return { muL_g: m1, muR_g: m1 };
}

function computePhysics() {
  const T = Math.max(0.1, params.massKg * G_ACCEL);
  const { muL_g, muR_g } = getEffectiveDensities();
  const muL = muL_g * 1e-3; // kg/m
  const muR = muR_g * 1e-3; // kg/m
  const f = Math.max(0.2, params.freq);

  const v1 = Math.sqrt(T / muL);
  const v2 = Math.sqrt(T / muR);
  const lam1 = v1 / f;
  const lam2 = v2 / f;

  // Reflection & transmission amplitude ratios at boundary x = 0
  const r = params.mode === 'single' ? 0 : (v2 - v1) / (v2 + v1);
  const tAmp = params.mode === 'single' ? 1 : (2 * v2) / (v2 + v1);

  return { T, muL_g, muR_g, muL, muR, f, v1, v2, lam1, lam2, r, tAmp };
}

function buildApparatus(parent) {
  const matDark = makeAnodizedMat(0x1a2232, 0.36, 0.78);
  const matMetal = makeMetalMat(0x94a3b8, 0.25, 0.88);
  const matBrass = makeBrassMat();

  // ── Left Signal Generator & Vibration Driver ──
  const genBox = new THREE.Mesh(new THREE.BoxGeometry(1.45, 1.05, 1.35), matDark);
  genBox.position.set(-6.95, 0.525, 0);
  genBox.castShadow = true;
  genBox.receiveShadow = true;
  parent.add(genBox);

  // Generator front panel screen glow
  const lcdScreen = new THREE.Mesh(
    new THREE.BoxGeometry(0.04, 0.34, 0.72),
    makeEmissiveMat(0x0ea5e9, 0.65, 0.3)
  );
  lcdScreen.position.set(-6.21, 0.68, 0);
  parent.add(lcdScreen);

  // Two brass rotary knobs on signal generator
  const knobGeom = new THREE.CylinderGeometry(0.09, 0.1, 0.08, 16);
  knobGeom.rotateZ(Math.PI / 2);
  for (const dz of [-0.26, 0.26]) {
    const knob = new THREE.Mesh(knobGeom, matBrass);
    knob.position.set(-6.2, 0.28, dz);
    parent.add(knob);
  }

  // Electromagnetic vibration column rising to STRING_Y
  const vibColumn = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.32, 1.55, 20), matDark);
  vibColumn.position.set(-6.22, 1.55, 0);
  vibColumn.castShadow = true;
  parent.add(vibColumn);

  const vibRing = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.035, 10, 24), matBrass);
  vibRing.rotation.x = Math.PI / 2;
  vibRing.position.set(-6.22, 2.25, 0);
  parent.add(vibRing);

  // Reciprocating chrome vibration piston + string chuck at x = -6.0
  vibratorArm = new THREE.Group();
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.72, 12), matMetal);
  stem.position.set(-6.22, -0.32, 0);
  const crossArm = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.3, 12), matMetal);
  crossArm.rotation.z = Math.PI / 2;
  crossArm.position.set(-6.1, 0, 0);
  const chuck = new THREE.Mesh(new THREE.SphereGeometry(0.09, 14, 14), makeEmissiveMat(0x38bdf8, 0.9));
  chuck.position.set(X_LEFT, 0, 0);
  vibratorArm.add(stem, crossArm, chuck);
  vibratorArm.position.y = STRING_Y;
  parent.add(vibratorArm);

  // ── Right Pulley Bench Stand & Rotating Spoked Brass Pulley ──
  const standBase = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.22, 1.65), matDark);
  standBase.position.set(6.0, 0.11, 0);
  standBase.receiveShadow = true;
  parent.add(standBase);

  const standPost = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, STRING_Y - 0.35, 14), matMetal);
  standPost.position.set(5.95, (STRING_Y - 0.35) / 2 + 0.15, 0);
  standPost.castShadow = true;
  parent.add(standPost);

  // Pulley yoke arms
  for (const dz of [-0.14, 0.14]) {
    const yoke = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.65, 0.06), matDark);
    yoke.position.set(6.0, STRING_Y - 0.12, dz);
    parent.add(yoke);
  }

  // Spoked rotating brass pulley wheel centered at (X_RIGHT, STRING_Y - PULLEY_R, 0)
  // so the top tangent touches (X_RIGHT, STRING_Y, 0) cleanly!
  const pulleyCenterY = STRING_Y - PULLEY_R;
  pulleyWheel = new THREE.Group();
  pulleyWheel.position.set(X_RIGHT, pulleyCenterY, 0);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(PULLEY_R, 0.055, 12, 32), matBrass);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.18, 16), matMetal);
  hub.rotation.x = Math.PI / 2;
  pulleyWheel.add(rim, hub);

  const spokeGeom = new THREE.BoxGeometry(PULLEY_R * 1.9, 0.04, 0.035);
  for (let i = 0; i < 3; i++) {
    const spoke = new THREE.Mesh(spokeGeom, matBrass);
    spoke.rotation.z = (i * Math.PI) / 3;
    pulleyWheel.add(spoke);
  }
  parent.add(pulleyWheel);

  // Vertical hanging tension cord dropping from pulley right tangent (X_RIGHT + PULLEY_R, pulleyCenterY)
  const dropX = X_RIGHT + PULLEY_R;
  const cordTopY = pulleyCenterY;
  const cordBotY = 1.48;
  const cordLen = cordTopY - cordBotY;
  hangingStringMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.025, 0.025, cordLen, 10),
    new THREE.MeshBasicMaterial({ color: 0xe2e8f0 })
  );
  hangingStringMesh.position.set(dropX, (cordTopY + cordBotY) * 0.5, 0);
  parent.add(hangingStringMesh);

  // Slotted brass mass hanger & pool of 20 slotted mass discs (0.2 kg each)
  massHangerGroup = new THREE.Group();
  massHangerGroup.position.set(dropX, 0.25, 0);
  parent.add(massHangerGroup);

  const hangerBase = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 0.08, 22), matDark);
  hangerBase.position.y = 0.04;
  const hangerRod = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.24, 12), matMetal);
  hangerRod.position.y = 0.66;
  const hangerHook = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.024, 8, 16), matMetal);
  hangerHook.position.y = 1.28;
  massHangerGroup.add(hangerBase, hangerRod, hangerHook);

  const discGeom = new THREE.CylinderGeometry(0.28, 0.28, 0.048, 24);
  const discMatA = makeBrassMat(0xd4a950);
  const discMatB = makeBrassMat(0xb88933);
  slottedDiscs = [];
  for (let i = 0; i < MAX_SLOTTED_DISCS; i++) {
    const disc = new THREE.Mesh(discGeom, i % 2 === 0 ? discMatA : discMatB);
    disc.position.y = 0.11 + i * 0.054;
    disc.castShadow = true;
    massHangerGroup.add(disc);
    slottedDiscs.push(disc);
  }

  // Equilibrium dashed reference line
  const eqLine = createDashedLine(
    new THREE.Vector3(X_LEFT, STRING_Y, 0),
    new THREE.Vector3(X_RIGHT, STRING_Y, 0),
    0x64748b,
    0.26,
    0.16,
    0.55
  );
  parent.add(eqLine);

  // Wave ribbons
  singleRibbon = createDynamicWaveRibbon(N_SINGLE, 0.055, 0x38bdf8, { opacity: 0.96, plane: 'xy' });
  leftRibbon = createDynamicWaveRibbon(N_HALF, 0.05, 0x38bdf8, { opacity: 0.96, plane: 'xy' });
  rightRibbon = createDynamicWaveRibbon(N_HALF, 0.08, 0xf59e0b, { opacity: 0.96, plane: 'xy' });
  parent.add(singleRibbon, leftRibbon, rightRibbon);

  // Faint dashed reflected-wave component on left side (boundary mode)
  reflectedPositions = new Float32Array(N_HALF * 3);
  const refGeom = new THREE.BufferGeometry();
  refGeom.setAttribute('position', new THREE.BufferAttribute(reflectedPositions, 3));
  const refMat = new THREE.LineDashedMaterial({
    color: 0xf43f5e,
    dashSize: 0.18,
    gapSize: 0.14,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
  });
  reflectedDashLine = new THREE.Line(refGeom, refMat);
  reflectedDashLine.frustumCulled = false;
  parent.add(reflectedDashLine);

  // Boundary indicator group at x = 0
  boundaryGroup = new THREE.Group();
  parent.add(boundaryGroup);

  boundaryLine = createDashedLine(
    new THREE.Vector3(0, 0.25, 0),
    new THREE.Vector3(0, 4.1, 0),
    0xf43f5e,
    0.18,
    0.12,
    0.72
  );
  boundaryKnot = new THREE.Mesh(
    new THREE.SphereGeometry(0.13, 16, 16),
    makeEmissiveMat(0xf8fafc, 0.95, 0.2)
  );
  boundaryKnot.position.set(0, STRING_Y, 0.03);
  boundaryGroup.add(boundaryLine, boundaryKnot);

  // Wavelength indicator bars
  lambda1Bar = createDashedLine(
    new THREE.Vector3(-4, 3.65, 0),
    new THREE.Vector3(-2, 3.65, 0),
    0x38bdf8,
    0.18,
    0.1,
    0.85
  );
  lambda2Bar = createDashedLine(
    new THREE.Vector3(1, 3.65, 0),
    new THREE.Vector3(3, 3.65, 0),
    0xf59e0b,
    0.18,
    0.1,
    0.85
  );
  parent.add(lambda1Bar, lambda2Bar);
}

function updateSlottedMasses() {
  const numDiscs = clamp(Math.round(params.massKg / 0.2), 1, MAX_SLOTTED_DISCS);
  for (let i = 0; i < MAX_SLOTTED_DISCS; i++) {
    slottedDiscs[i].visible = i < numDiscs;
  }
}

function updateWaveGeometry() {
  if (!root) return;
  const phys = computePhysics();
  const isBoundary = params.mode !== 'single';
  const omega = 2 * Math.PI * phys.f;
  const A = 0.56;

  // Visual spatial wave numbers preserve exact wavelength ratio λ2/λ1 = v2/v1
  const k1 = (2 * Math.PI) / Math.max(0.32, phys.lam1 * VISUAL_LAMBDA_SCALE);
  const k2 = (2 * Math.PI) / Math.max(0.32, phys.lam2 * VISUAL_LAMBDA_SCALE);

  // Visual ribbon widths scale with sqrt(μ) so heavier rope visibly looks thicker!
  const wLeft = clamp(0.45 + Math.sqrt(phys.muL_g / 12) * 0.58, 0.55, 2.0);
  const wRight = clamp(0.45 + Math.sqrt(phys.muR_g / 12) * 0.58, 0.55, 2.1);

  singleRibbon.visible = !isBoundary;
  leftRibbon.visible = isBoundary;
  rightRibbon.visible = isBoundary;
  reflectedDashLine.visible = isBoundary && Math.abs(phys.r) > 0.02;
  boundaryGroup.visible = isBoundary;

  // Vibrator drive at x = X_LEFT
  let yLeftEnd;
  if (!isBoundary) {
    yLeftEnd = A * Math.sin(omega * simTime - k1 * X_LEFT);
  } else {
    yLeftEnd = A * Math.sin(omega * simTime - k1 * X_LEFT) + phys.r * A * Math.sin(omega * simTime + k1 * X_LEFT);
  }
  vibratorArm.position.y = STRING_Y + yLeftEnd;

  // Gentle pulley wheel micro-oscillation proportional to string motion near pulley
  pulleyWheel.rotation.z = -0.18 * Math.sin(omega * simTime) - params.massKg * 0.6;

  for (const sp of labelMap.values()) sp.visible = false;

  if (!isBoundary) {
    for (let i = 0; i < N_SINGLE; i++) {
      const x = X_LEFT + (i / (N_SINGLE - 1)) * (X_RIGHT - X_LEFT);
      // Taper gently at the pulley tangent x = +6 so string rides smoothly onto the pulley
      const endTaper = x > 5.3 ? clamp((X_RIGHT - x) / 0.7, 0, 1) : 1;
      singlePts[i].x = x;
      singlePts[i].y = STRING_Y + A * Math.sin(omega * simTime - k1 * x) * endTaper;
      singlePts[i].z = 0;
    }
    singleRibbon.setPoints(singlePts, wLeft);

    const lamVis = Math.min(8.0, (2 * Math.PI) / k1);
    const barHalf = Math.min(lamVis * 0.5, 4.5);
    lambda1Bar.visible = true;
    lambda2Bar.visible = false;
    lambda1Bar.setEndpoints(tmpV1.set(-barHalf, 3.65, 0), tmpV2.set(barHalf, 3.65, 0));
    setDynamicLabel(
      labelMap,
      labelsGroup,
      'lam1',
      `λ = ${phys.lam1.toFixed(1)} m  (v = ${phys.v1.toFixed(1)} m/s)`,
      tmpV1.set(0, 4.02, 0),
      { color: '#7dd3fc', borderColor: 'rgba(56,189,248,0.48)', fontSize: 27, scale: 0.009 }
    );
  } else {
    // Left half x ∈ [-6, 0]: incident + reflected
    for (let i = 0; i < N_HALF; i++) {
      const x = X_LEFT + (i / (N_HALF - 1)) * (0 - X_LEFT);
      const yInc = A * Math.sin(omega * simTime - k1 * x);
      const yRef = phys.r * A * Math.sin(omega * simTime + k1 * x);
      leftPts[i].x = x;
      leftPts[i].y = STRING_Y + yInc + yRef;
      leftPts[i].z = 0;

      reflectedPositions[i * 3] = x;
      reflectedPositions[i * 3 + 1] = STRING_Y + yRef;
      reflectedPositions[i * 3 + 2] = -0.05;
    }
    leftRibbon.setPoints(leftPts, wLeft);
    if (reflectedDashLine.visible) {
      reflectedDashLine.geometry.attributes.position.needsUpdate = true;
      reflectedDashLine.computeLineDistances();
    }

    // Right half x ∈ [0, +6]: transmitted wave (exact continuity at x = 0 since 1 + r === tAmp!)
    for (let i = 0; i < N_HALF; i++) {
      const x = (i / (N_HALF - 1)) * X_RIGHT;
      const endTaper = x > 5.3 ? clamp((X_RIGHT - x) / 0.7, 0, 1) : 1;
      const yTr = phys.tAmp * A * Math.sin(omega * simTime - k2 * x) * endTaper;
      rightPts[i].x = x;
      rightPts[i].y = STRING_Y + yTr;
      rightPts[i].z = 0;
    }
    rightRibbon.setPoints(rightPts, wRight);

    // Coupler bead at x = 0
    const yZero = phys.tAmp * A * Math.sin(omega * simTime);
    boundaryKnot.position.set(0, STRING_Y + yZero, 0.04);

    // Wavelength comparison bars
    const lam1Vis = clamp((2 * Math.PI) / k1, 0.5, 4.8);
    const lam2Vis = clamp((2 * Math.PI) / k2, 0.5, 4.8);
    lambda1Bar.visible = true;
    lambda2Bar.visible = true;
    lambda1Bar.setEndpoints(tmpV1.set(-3.0 - lam1Vis * 0.5, 3.72, 0), tmpV2.set(-3.0 + lam1Vis * 0.5, 3.72, 0));
    lambda2Bar.setEndpoints(tmpV1.set(3.0 - lam2Vis * 0.5, 3.72, 0), tmpV2.set(3.0 + lam2Vis * 0.5, 3.72, 0));

    setDynamicLabel(
      labelMap,
      labelsGroup,
      'leftInfo',
      `μ₁=${phys.muL_g} g/m · λ₁=${phys.lam1.toFixed(1)} m`,
      tmpV1.set(-3.0, 4.12, 0),
      { color: '#7dd3fc', borderColor: 'rgba(56,189,248,0.48)', fontSize: 25, scale: 0.0088 }
    );
    setDynamicLabel(
      labelMap,
      labelsGroup,
      'rightInfo',
      `μ₂=${phys.muR_g} g/m · λ₂=${phys.lam2.toFixed(1)} m`,
      tmpV1.set(3.0, 4.12, 0),
      { color: '#fcd34d', borderColor: 'rgba(245,158,11,0.52)', fontSize: 25, scale: 0.0088 }
    );
    setDynamicLabel(
      labelMap,
      labelsGroup,
      'boundaryLbl',
      phys.r < -0.01 ? 'Boundary (Reflected π)' : phys.r > 0.01 ? 'Boundary (Reflected 0)' : 'Matched Boundary',
      tmpV1.set(0, 0.65, 0.12),
      { color: '#fda4af', borderColor: 'rgba(244,63,94,0.5)', fontSize: 24, scale: 0.0085 }
    );
  }

  // Hanging tension label next to slotted masses
  setDynamicLabel(
    labelMap,
    labelsGroup,
    'tensionLbl',
    `T = ${phys.T.toFixed(1)} N (${params.massKg.toFixed(1)} kg)`,
    tmpV1.set(X_RIGHT + PULLEY_R + 0.15, 0.18, 0.85),
    { color: '#fcd34d', borderColor: 'rgba(212,169,80,0.55)', fontSize: 25, scale: 0.0085 }
  );
}

function updateHUD() {
  if (!uiRef) return;
  const phys = computePhysics();
  const isBoundary = params.mode !== 'single';

  let badge = { text: 'Single Uniform String (v ∝ √T)', tone: 'info' };
  let refPhaseText = 'None';
  if (isBoundary) {
    if (phys.r < -0.01) {
      badge = { text: 'Light → Heavy: Inverted Reflection (π)', tone: 'alert' };
      refPhaseText = `Inverted π (r = ${phys.r.toFixed(2)})`;
    } else if (phys.r > 0.01) {
      badge = { text: 'Heavy → Light: Upright Reflection (0)', tone: 'good' };
      refPhaseText = `Upright 0 (r = +${phys.r.toFixed(2)})`;
    } else {
      badge = { text: 'Equal Density (No Reflection)', tone: 'info' };
      refPhaseText = 'Zero Reflection';
    }
  }

  const metrics = [
    { label: 'Tension T = mg', value: `${phys.T.toFixed(2)} N`, tone: 'amber' },
    { label: 'Speed v₁ (Left)', value: `${phys.v1.toFixed(2)} m/s`, tone: 'accent' },
    { label: 'Wavelength λ₁', value: `${phys.lam1.toFixed(2)} m`, tone: 'accent' },
  ];

  if (isBoundary) {
    metrics.push(
      { label: 'Speed v₂ (Right)', value: `${phys.v2.toFixed(2)} m/s`, tone: 'amber' },
      { label: 'Wavelength λ₂', value: `${phys.lam2.toFixed(2)} m`, tone: 'amber' },
      { label: 'Reflection Phase', value: refPhaseText, tone: phys.r < 0 ? 'rose' : 'emerald' }
    );
  } else {
    metrics.push(
      { label: 'Linear Density μ', value: `${phys.muL_g.toFixed(0)} g/m` },
      { label: 'Frequency f', value: `${phys.f.toFixed(1)} Hz` },
      { label: 'v² / T (= 1/μ)', value: `${(1 / phys.muL).toFixed(1)} m/kg`, tone: 'emerald' }
    );
  }

  uiRef.setHUD({
    formulaLatex: 'v = \\sqrt{\\frac{T}{\\mu}}',
    formulaText: 'v = √(T / μ)',
    badge,
    metrics,
    note: isBoundary
      ? 'Frequency f stays strictly constant across the boundary; wavelength changes in proportion to wave speed (λ₂/λ₁ = v₂/v₁ = √(μ₁/μ₂)).'
      : 'Use the Lab Graph (v² vs T tab) and press + Point across several masses to verify the straight-line slope = 1/μ.',
  });
}

function updateLabGraph() {
  if (!uiRef) return;
  const phys = computePhysics();
  const isBoundary = params.mode !== 'single';
  const tMax = 42;
  const samples = 90;

  // Mode 1: v vs T (parabolic)
  const v1Curve = [];
  const v2Curve = [];
  for (let i = 0; i <= samples; i++) {
    const T = (i / samples) * tMax;
    v1Curve.push({ x: T, y: Math.sqrt(T / phys.muL) });
    if (isBoundary) v2Curve.push({ x: T, y: Math.sqrt(T / phys.muR) });
  }
  const vYMax = Math.max(40, Math.ceil(Math.max(Math.sqrt(tMax / phys.muL), isBoundary ? Math.sqrt(tMax / phys.muR) : 0) / 10) * 10);

  const mode1Series = [{ points: v1Curve, color: '#38bdf8', width: 2.2 }];
  if (isBoundary) {
    mode1Series.push({ points: v2Curve, color: '#f59e0b', width: 2.0, dash: [5, 3] });
  }

  // Mode 2: Linearised v² vs T (slope = 1/μ)
  const slope1 = 1 / phys.muL;
  const v2Max = Math.max(1000, Math.ceil((tMax * slope1) / 500) * 500);
  const linSeries = [
    {
      points: [
        { x: 0, y: 0 },
        { x: tMax, y: tMax * slope1 },
      ],
      color: '#34d399',
      width: 2.2,
    },
  ];
  if (isBoundary) {
    linSeries.push({
      points: [
        { x: 0, y: 0 },
        { x: tMax, y: tMax / phys.muR },
      ],
      color: '#f59e0b',
      width: 1.8,
      dash: [5, 3],
    });
  }

  uiRef.setGraph({
    modes: [
      {
        tabLabel: 'v vs. T',
        title: 'Wave Speed v vs. Tension T',
        subtitle: `Parabolic relation v = √(T/μ) · μ₁ = ${phys.muL_g} g/m`,
        xLabel: 'Tension T (N)',
        yLabel: 'Wave Speed v (m/s)',
        xMin: 0,
        xMax: tMax,
        yMin: 0,
        yMax: vYMax,
        xTicks: 6,
        yTicks: 4,
        formatX: (v) => v.toFixed(0),
        formatY: (v) => v.toFixed(0),
        series: mode1Series,
        currentPoint: { x: phys.T, y: phys.v1, color: '#38bdf8' },
        badgeText: `v₁ = ${phys.v1.toFixed(1)} m/s`,
      },
      {
        tabLabel: 'v² vs. T (Linear)',
        title: 'Linearised Graph: v² vs. Tension T',
        subtitle: 'Record multiple masses (+ Point) to verify slope = 1/μ via OLS regression',
        xLabel: 'Tension T (N)',
        yLabel: 'Speed Squared v² (m²/s²)',
        xMin: 0,
        xMax: tMax,
        yMin: 0,
        yMax: v2Max,
        xTicks: 6,
        yTicks: 4,
        formatX: (v) => v.toFixed(0),
        formatY: (v) => v.toFixed(0),
        series: linSeries,
        currentPoint: { x: phys.T, y: phys.v1 * phys.v1, color: '#34d399' },
        badgeText: `Slope = 1/μ₁ = ${slope1.toFixed(1)} m/kg`,
      },
    ],
  });
}

export default {
  id: 'waveSpeedString',
  title: 'Wave Speed on a String & Boundary',
  shortTitle: 'String Wave Speed',
  formulaPreview: 'v = √(T / μ)',
  description:
    'Hang slotted masses over a brass pulley to control string tension T = mg, measure v = √(T/μ), and inspect wavelength changes and reflection phase across a light–heavy boundary.',
  benchChip: 'String Bench: -6 to +6 m',
  hideLabTable: false,
  iconSvg: `<svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 8c1.5-2.5 3-2.5 4.5 0s3 2.5 4.5 0l2-1"/><circle cx="14" cy="8.5" r="2"/><line x1="16" y1="8.5" x2="16" y2="13.5"/><rect x="14.5" y="13.5" width="3" height="2.5" rx="0.5"/></svg>`,
  cameraPreset: {
    pos3D: [0.6, 4.4, 15.6],
    target3D: [0.2, 1.9, 0],
    view2D: 'side',
    orthoHeight: 8.8,
    target2D: [0.2, 1.9, 0],
  },
  defaultParams: {
    mode: 'single',
    massKg: 1.5,
    mu1: 12,
    mu2: 48,
    freq: 1.4,
    paused: false,
  },
  controls: [
    {
      type: 'segmented',
      key: 'mode',
      label: 'String Setup',
      options: [
        { value: 'single', label: 'Single String' },
        { value: 'lightToHeavy', label: 'Light → Heavy' },
        { value: 'heavyToLight', label: 'Heavy → Light' },
      ],
    },
    {
      type: 'range',
      key: 'massKg',
      label: 'Hanging Mass m',
      min: 0.2,
      max: 4.0,
      step: 0.1,
      unit: 'kg',
      decimals: 1,
      hint: 'Sets string tension T = mg',
    },
    {
      type: 'range',
      key: 'mu1',
      label: 'String Density μ₁',
      min: 5,
      max: 40,
      step: 1,
      unit: 'g/m',
      decimals: 0,
    },
    {
      type: 'range',
      key: 'mu2',
      label: 'String Density μ₂',
      min: 5,
      max: 80,
      step: 1,
      unit: 'g/m',
      decimals: 0,
      enabledWhen: (p) => p.mode !== 'single',
      hint: 'Second string linear mass density across boundary',
    },
    { type: 'range', key: 'freq', label: 'Frequency f', min: 0.5, max: 3.0, step: 0.1, unit: 'Hz', decimals: 1 },
    { type: 'toggle', key: 'paused', label: 'Pause Animation' },
  ],

  init(parentGroup, ui) {
    uiRef = ui;
    simTime = 0;
    root = new THREE.Group();
    root.name = 'waveSpeedStringRoot';
    parentGroup.add(root);

    buildApparatus(root);

    labelsGroup = new THREE.Group();
    root.add(labelsGroup);
  },

  update(nextParams) {
    params = { ...nextParams };
    updateSlottedMasses();
    updateWaveGeometry();
    updateHUD();
    updateLabGraph();
  },

  tick(_elapsed, dt) {
    if (!root) return;
    const safeDt = Number.isFinite(dt) ? Math.min(dt, 0.05) : 0;
    if (!params.paused) {
      simTime += safeDt;
      updateWaveGeometry();
    }
  },

  dispose(parentGroup) {
    if (root) {
      parentGroup.remove(root);
      disposeObject3D(root);
    }
    root = null;
    uiRef = null;
    labelsGroup = null;
    labelMap.clear();
    vibratorArm = null;
    pulleyWheel = null;
    hangingStringMesh = null;
    slottedDiscs = [];
    massHangerGroup = null;
    singleRibbon = null;
    leftRibbon = null;
    rightRibbon = null;
    reflectedDashLine = null;
    reflectedPositions = null;
    boundaryGroup = null;
    boundaryKnot = null;
    boundaryLine = null;
    lambda1Bar = null;
    lambda2Bar = null;
  },
};
