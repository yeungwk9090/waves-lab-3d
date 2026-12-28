import * as THREE from 'three';
import {
  LAB_CONSTANTS,
  clamp,
  makeAnodizedMat,
  makeMetalMat,
  makeBrassMat,
  makeEmissiveMat,
  createArrow3D,
  createDashedLine,
  createDynamicWaveRibbon,
  setDynamicLabel,
  disposeObject3D,
} from '../utils/waveMath.js';

const X_MIN = -6.0;
const X_MAX = 6.0;
const SPAN = X_MAX - X_MIN;
const AXIS_Y = LAB_CONSTANTS.AXIS_Y;
const T_MAX = 6.0;
const N_PTS = 220;
const NUM_VEL_ARROWS = 17;

let root = null;
let uiRef = null;
let params = {};
let playTime = 0;
let lastParamSimTime = 0;
let hudAccum = 0;

let labelsGroup = null;
const labelMap = new Map();

// Hardware terminators
let rightLauncherGroup = null;
let fixedClampGroup = null;
let freeRingGroup = null;
let slidingRingMesh = null;

// Wave curves
let resultantRibbon = null;
let comp1Line = null;
let comp1Positions = null;
let comp2Line = null;
let comp2Positions = null;
let velArrows = [];

// Pre-allocated scratch buffers (zero GC in tick!)
const resPts = Array.from({ length: N_PTS }, () => ({ x: 0, y: 0, z: 0 }));
const tmpV1 = new THREE.Vector3();
const tmpV2 = new THREE.Vector3();

function createDashedWaveCurve(nPts, color, opacity = 0.78) {
  const positions = new Float32Array(nPts * 3);
  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const mat = new THREE.LineDashedMaterial({
    color,
    dashSize: 0.2,
    gapSize: 0.13,
    transparent: true,
    opacity,
    depthWrite: false,
  });
  const line = new THREE.Line(geom, mat);
  line.frustumCulled = false;
  return { line, positions };
}

function getPulseSpec(t) {
  const sigma = Math.max(0.25, params.width);
  const a1 = params.amp1;
  if (params.mode === 'twoPulses') {
    const c = 1.8; // Overlap squarely at x = 0 when t = 2.50 s!
    return {
      c,
      sigma,
      a1,
      a2: params.amp2,
      c1: -4.5 + c * t,
      c2: 4.5 - c * t,
    };
  }
  // Fixed End / Free End at x = +6.0 using exact Method of Images!
  // Incident pulse starts at x = -3.0 moving right at c = 3.0 m/s -> hits x = +6.0 at t = 3.00 s, returns to -3.0 at t = 6.00 s!
  const c = 3.0;
  const a2 = params.mode === 'fixedEnd' ? -a1 : a1;
  return {
    c,
    sigma,
    a1,
    a2,
    c1: -3.0 + c * t,
    c2: 15.0 - c * t, // 2*X_MAX - (-3.0) - c*t
  };
}

function evalPulses(x, t) {
  const sp = getPulseSpec(t);
  const inv2s2 = 1 / (2 * sp.sigma * sp.sigma);
  const invs2 = 1 / (sp.sigma * sp.sigma);
  const u1 = x - sp.c1;
  const u2 = x - sp.c2;
  const y1 = sp.a1 * Math.exp(-u1 * u1 * inv2s2);
  const y2 = sp.a2 * Math.exp(-u2 * u2 * inv2s2);
  const y = y1 + y2;

  // Exact partial derivatives for velocity & energy integration
  const dydt = sp.c * u1 * invs2 * y1 - sp.c * u2 * invs2 * y2;
  const dydx = -u1 * invs2 * y1 - u2 * invs2 * y2;
  return { y1, y2, y, dydt, dydx, c: sp.c, c1: sp.c1, c2: sp.c2 };
}

function computeEnergies(t) {
  const steps = 160;
  const dx = SPAN / steps;
  let ke = 0;
  let pe = 0;
  let peakAbs = 0;
  for (let i = 0; i <= steps; i++) {
    const x = X_MIN + i * dx;
    const ev = evalPulses(x, t);
    const w = i === 0 || i === steps ? 0.5 : 1.0;
    ke += w * 0.5 * ev.dydt * ev.dydt * dx;
    pe += w * 0.5 * ev.c * ev.c * ev.dydx * ev.dydx * dx;
    if (Math.abs(ev.y) > peakAbs) peakAbs = Math.abs(ev.y);
  }
  const total = ke + pe;
  return { ke, pe, total, peakAbs };
}

function buildApparatus(parent) {
  const matDark = makeAnodizedMat(0x1a2232, 0.36, 0.78);
  const matMetal = makeMetalMat(0x94a3b8, 0.25, 0.88);
  const matBrass = makeBrassMat();

  // Left mechanical pulse launcher at x = -6.35
  const leftBase = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.24, 1.5), matDark);
  leftBase.position.set(-6.35, 0.12, 0);
  leftBase.receiveShadow = true;
  parent.add(leftBase);

  const leftPost = new THREE.Mesh(new THREE.BoxGeometry(0.45, 3.8, 0.65), matDark);
  leftPost.position.set(-6.35, 2.02, 0);
  leftPost.castShadow = true;
  parent.add(leftPost);

  const leftNozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.34, 16), matBrass);
  leftNozzle.rotation.z = Math.PI / 2;
  leftNozzle.position.set(-6.05, AXIS_Y, 0);
  parent.add(leftNozzle);

  // ── Right Terminator A: Matching Pulse Launcher (Two Pulses mode) ──
  rightLauncherGroup = new THREE.Group();
  const rBase = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.24, 1.5), matDark);
  rBase.position.set(6.35, 0.12, 0);
  const rPost = new THREE.Mesh(new THREE.BoxGeometry(0.45, 3.8, 0.65), matDark);
  rPost.position.set(6.35, 2.02, 0);
  const rNozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.34, 16), matBrass);
  rNozzle.rotation.z = Math.PI / 2;
  rNozzle.position.set(6.05, AXIS_Y, 0);
  rightLauncherGroup.add(rBase, rPost, rNozzle);
  parent.add(rightLauncherGroup);

  // ── Right Terminator B: Rigid Cast-Iron Clamp (Fixed End mode) ──
  fixedClampGroup = new THREE.Group();
  const fcBase = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.28, 1.7), matDark);
  fcBase.position.set(6.3, 0.14, 0);
  const fcPillar = new THREE.Mesh(new THREE.BoxGeometry(0.55, 4.1, 0.85), makeAnodizedMat(0x27272a, 0.5, 0.72));
  fcPillar.position.set(6.35, 2.15, 0);
  fcPillar.castShadow = true;
  const jawTop = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.22, 0.42), makeAnodizedMat(0x991b1b, 0.4, 0.5));
  jawTop.position.set(6.04, AXIS_Y + 0.14, 0);
  const jawBot = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.22, 0.42), makeAnodizedMat(0x991b1b, 0.4, 0.5));
  jawBot.position.set(6.04, AXIS_Y - 0.14, 0);
  const clampPin = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 14), makeEmissiveMat(0xf43f5e, 0.9));
  clampPin.position.set(X_MAX, AXIS_Y, 0);
  fixedClampGroup.add(fcBase, fcPillar, jawTop, jawBot, clampPin);
  parent.add(fixedClampGroup);

  // ── Right Terminator C: Frictionless Sliding Ring on Vertical Chrome Rod (Free End mode) ──
  freeRingGroup = new THREE.Group();
  const frBase = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.22, 1.4), matDark);
  frBase.position.set(X_MAX, 0.11, 0);
  const frCap = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.12, 16), matDark);
  frCap.position.set(X_MAX, 4.45, 0);
  const frRod = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 4.3, 16), matMetal);
  frRod.position.set(X_MAX, 2.28, 0);
  frRod.castShadow = true;

  slidingRingMesh = new THREE.Group();
  const ringTorus = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.055, 12, 24), matBrass);
  ringTorus.rotation.x = Math.PI / 2;
  const ringGlow = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.025, 10, 24), makeEmissiveMat(0x34d399, 0.9));
  ringGlow.rotation.x = Math.PI / 2;
  slidingRingMesh.add(ringTorus, ringGlow);
  slidingRingMesh.position.set(X_MAX, AXIS_Y, 0);

  freeRingGroup.add(frBase, frCap, frRod, slidingRingMesh);
  parent.add(freeRingGroup);

  // Equilibrium dashed reference line
  const eqLine = createDashedLine(
    new THREE.Vector3(X_MIN, AXIS_Y, 0),
    new THREE.Vector3(X_MAX, AXIS_Y, 0),
    0x64748b,
    0.26,
    0.16,
    0.6
  );
  parent.add(eqLine);

  // Component dashed pulses y1 (cyan) and y2 (amber)
  const c1 = createDashedWaveCurve(N_PTS, 0x38bdf8, 0.78);
  comp1Line = c1.line;
  comp1Positions = c1.positions;
  const c2 = createDashedWaveCurve(N_PTS, 0xfbbf24, 0.78);
  comp2Line = c2.line;
  comp2Positions = c2.positions;
  parent.add(comp1Line, comp2Line);

  // Thick glowing emerald resultant wave ribbon
  resultantRibbon = createDynamicWaveRibbon(N_PTS, 0.072, 0x34d399, { opacity: 0.97, plane: 'xy' });
  parent.add(resultantRibbon);

  // Pool of instantaneous vertical velocity arrows along the cord (reveals KE even when flat!)
  velArrows = [];
  for (let i = 0; i < NUM_VEL_ARROWS; i++) {
    const arr = createArrow3D(0xfbbf24, 0.032, 0.085, 0.2);
    parent.add(arr);
    velArrows.push(arr);
  }
}

function classifyOverlap(t) {
  const sp = getPulseSpec(t);
  if (params.mode === 'twoPulses') {
    const dist = Math.abs(sp.c1 - sp.c2);
    if (dist < sp.sigma * 1.9) {
      if (sp.a1 * sp.a2 < -0.05) return { text: 'Destructive Overlap', tone: 'alert' };
      if (sp.a1 * sp.a2 > 0.05) return { text: 'Constructive Overlap', tone: 'good' };
      return { text: 'Overlapping', tone: 'info' };
    }
    return { text: dist > 0 && t > 2.5 ? 'Passed Through Unchanged' : 'Approaching', tone: 'info' };
  }
  const distWall = Math.abs(sp.c1 - X_MAX);
  if (distWall < sp.sigma * 2.0) {
    return params.mode === 'fixedEnd'
      ? { text: 'Reflecting · Inverted (π)', tone: 'alert' }
      : { text: 'Reflecting · Upright (0)', tone: 'good' };
  }
  return t < 3.0
    ? { text: 'Incident Pulse →', tone: 'info' }
    : { text: params.mode === 'fixedEnd' ? '← Reflected (Inverted)' : '← Reflected (Upright)', tone: params.mode === 'fixedEnd' ? 'warn' : 'good' };
}

function updateSceneGeometry() {
  if (!root) return;
  const t = playTime;
  const isTwo = params.mode === 'twoPulses';
  const isFixed = params.mode === 'fixedEnd';
  const isFree = params.mode === 'freeEnd';

  rightLauncherGroup.visible = isTwo;
  fixedClampGroup.visible = isFixed;
  freeRingGroup.visible = isFree;

  const showComp = Boolean(params.showComponents);
  comp1Line.visible = showComp;
  comp2Line.visible = showComp;

  for (let i = 0; i < N_PTS; i++) {
    const x = X_MIN + (i / (N_PTS - 1)) * SPAN;
    const ev = evalPulses(x, t);
    resPts[i].x = x;
    resPts[i].y = AXIS_Y + ev.y;
    resPts[i].z = 0;

    if (showComp) {
      comp1Positions[i * 3] = x;
      comp1Positions[i * 3 + 1] = AXIS_Y + ev.y1;
      comp1Positions[i * 3 + 2] = -0.06;

      comp2Positions[i * 3] = x;
      comp2Positions[i * 3 + 1] = AXIS_Y + ev.y2;
      comp2Positions[i * 3 + 2] = -0.09;
    }
  }
  resultantRibbon.setPoints(resPts, 1.0);
  if (showComp) {
    comp1Line.geometry.attributes.position.needsUpdate = true;
    comp1Line.computeLineDistances();
    comp2Line.geometry.attributes.position.needsUpdate = true;
    comp2Line.computeLineDistances();
  }

  // Sliding ring tracks free-end displacement y(X_MAX, t)
  if (isFree && slidingRingMesh) {
    const evEnd = evalPulses(X_MAX, t);
    slidingRingMesh.position.y = clamp(AXIS_Y + evEnd.y, 0.45, 4.2);
  }

  // Update instantaneous vertical velocity arrows along the rope
  const sp = getPulseSpec(t);
  const velScale = 0.22 / Math.max(0.8, sp.c / sp.sigma);
  for (let i = 0; i < NUM_VEL_ARROWS; i++) {
    const x = X_MIN + 0.6 + (i / (NUM_VEL_ARROWS - 1)) * (SPAN - 1.2);
    const ev = evalPulses(x, t);
    const len = clamp(ev.dydt * velScale, -1.0, 1.0);
    if (Math.abs(len) > 0.14) {
      velArrows[i].setEndpoints(
        tmpV1.set(x, AXIS_Y + ev.y, 0.12),
        tmpV2.set(x, AXIS_Y + ev.y + len, 0.12),
        0.82,
        len >= 0 ? 0xfbbf24 : 0xf43f5e
      );
    } else {
      velArrows[i].visible = false;
    }
  }

  // Dynamic 3D labels
  for (const s of labelMap.values()) s.visible = false;
  if (isFixed) {
    setDynamicLabel(labelMap, labelsGroup, 'endLbl', 'Fixed End (Rigid Clamp · π shift)', tmpV1.set(5.3, 4.35, 0), {
      color: '#fda4af',
      borderColor: 'rgba(244,63,94,0.55)',
      fontSize: 25,
      scale: 0.0086,
    });
  } else if (isFree) {
    setDynamicLabel(labelMap, labelsGroup, 'endLbl', 'Free End (Sliding Ring · 0 shift)', tmpV1.set(5.3, 4.72, 0), {
      color: '#6ee7b7',
      borderColor: 'rgba(52,211,153,0.55)',
      fontSize: 25,
      scale: 0.0086,
    });
  } else {
    if (sp.c1 >= X_MIN + 0.4 && sp.c1 <= X_MAX - 0.4) {
      setDynamicLabel(
        labelMap,
        labelsGroup,
        'p1Lbl',
        'y₁ →',
        tmpV1.set(sp.c1, AXIS_Y + sp.a1 + 0.45, 0.12),
        { color: '#7dd3fc', borderColor: 'rgba(56,189,248,0.5)', fontSize: 25, scale: 0.0085 }
      );
    }
    if (sp.c2 >= X_MIN + 0.4 && sp.c2 <= X_MAX - 0.4) {
      const yOff = sp.a2 >= 0 ? sp.a2 + 0.45 : sp.a2 - 0.45;
      setDynamicLabel(
        labelMap,
        labelsGroup,
        'p2Lbl',
        '← y₂',
        tmpV1.set(sp.c2, AXIS_Y + yOff, 0.12),
        { color: '#fcd34d', borderColor: 'rgba(251,191,36,0.5)', fontSize: 25, scale: 0.0085 }
      );
    }
  }
}

function updateHUD() {
  if (!uiRef) return;
  const en = computeEnergies(playTime);
  const status = classifyOverlap(playTime);
  const kePct = en.total > 1e-5 ? (en.ke / en.total) * 100 : 0;
  const pePct = en.total > 1e-5 ? (en.pe / en.total) * 100 : 0;

  let endShift = 'N/A (Open Ends)';
  if (params.mode === 'fixedEnd') endShift = 'π rad (180° Inverted)';
  else if (params.mode === 'freeEnd') endShift = '0 rad (Upright)';

  uiRef.setHUD({
    formulaLatex: 'y(x,t) = y_1(x,t) + y_2(x,t)',
    formulaText: 'y(x,t) = y₁(x,t) + y₂(x,t)',
    badge: status,
    metrics: [
      { label: 'Time t', value: `${playTime.toFixed(2)} s` },
      { label: 'Peak |y|max', value: `${en.peakAbs.toFixed(2)} m`, tone: 'emerald' },
      { label: 'End Phase Shift', value: endShift, tone: params.mode === 'fixedEnd' ? 'rose' : 'accent' },
      { label: 'KE / PE Split', value: `KE ${kePct.toFixed(0)}% · PE ${pePct.toFixed(0)}%`, tone: 'amber' },
      { label: 'Total Energy', value: `${en.total.toFixed(2)} J (Conserved)`, tone: 'emerald' },
    ],
    note:
      params.mode === 'twoPulses' && params.amp1 * params.amp2 < 0
        ? 'At exact destructive cancellation (t = 2.50 s), displacement is zero everywhere — yet 100% of wave energy survives as Kinetic Energy (yellow/red velocity arrows)!'
        : 'Pulses superimpose linearly during overlap and emerge completely unaltered afterwards.',
  });
}

function updateLabGraph() {
  if (!uiRef) return;
  const tNow = playTime;

  // Mode 1: Instantaneous spatial profile y(x) at t = playTime
  const y1Pts = [];
  const y2Pts = [];
  const resCurve = [];
  const xSamples = 150;
  for (let i = 0; i <= xSamples; i++) {
    const x = X_MIN + (i / xSamples) * SPAN;
    const ev = evalPulses(x, tNow);
    resCurve.push({ x, y: ev.y });
    if (params.showComponents) {
      y1Pts.push({ x, y: ev.y1 });
      y2Pts.push({ x, y: ev.y2 });
    }
  }

  const profileSeries = [];
  if (params.showComponents) {
    profileSeries.push(
      { points: y1Pts, color: '#38bdf8', width: 1.5, dash: [4, 3] },
      { points: y2Pts, color: '#fbbf24', width: 1.5, dash: [4, 3] }
    );
  }
  profileSeries.push({ points: resCurve, color: '#34d399', width: 2.5 });

  // Mode 2: Kinetic vs Elastic Potential Energy over t ∈ [0, 6 s]
  const kePts = [];
  const pePts = [];
  const totPts = [];
  let eMax = 1.0;
  const tSamples = 75;
  for (let i = 0; i <= tSamples; i++) {
    const tt = (i / tSamples) * T_MAX;
    const en = computeEnergies(tt);
    kePts.push({ x: tt, y: en.ke });
    pePts.push({ x: tt, y: en.pe });
    totPts.push({ x: tt, y: en.total });
    if (en.total > eMax) eMax = en.total;
  }
  const enNow = computeEnergies(tNow);
  const yTop = Math.ceil(eMax * 1.2 * 10) / 10;

  uiRef.setGraph({
    modes: [
      {
        tabLabel: 'Profile y(x)',
        title: `Wave Profile y(x) at t = ${tNow.toFixed(2)} s`,
        subtitle: 'Solid emerald = Resultant (y₁ + y₂) · Dashed = Component pulses',
        xLabel: 'Position x (m)',
        yLabel: 'Displacement y (m)',
        xMin: X_MIN,
        xMax: X_MAX,
        yMin: -2.6,
        yMax: 2.6,
        xTicks: 6,
        yTicks: 4,
        formatX: (v) => v.toFixed(0),
        formatY: (v) => v.toFixed(1),
        series: profileSeries,
        badgeText: `t = ${tNow.toFixed(2)} s`,
      },
      {
        tabLabel: 'Energy vs. t',
        title: 'Wave Energy Conservation (KE vs. Elastic PE)',
        subtitle: 'Amber = Kinetic KE · Cyan = Potential PE · Emerald = Total Energy',
        xLabel: 'Time t (s)',
        yLabel: 'Energy (arbitrary J)',
        xMin: 0,
        xMax: T_MAX,
        yMin: 0,
        yMax: yTop,
        xTicks: 6,
        yTicks: 4,
        formatX: (v) => v.toFixed(1),
        formatY: (v) => v.toFixed(1),
        series: [
          { points: kePts, color: '#fbbf24', width: 2.0 },
          { points: pePts, color: '#38bdf8', width: 2.0 },
          { points: totPts, color: '#34d399', width: 2.0, dash: [5, 3] },
        ],
        guides: [{ x: tNow, label: `t=${tNow.toFixed(2)}s`, color: '#e2e8f0' }],
        currentPoint: { x: tNow, y: enNow.ke, color: '#fbbf24' },
        badgeText: 'E_total = KE + PE = const',
      },
    ],
  });
}

export default {
  id: 'pulseSuperposition',
  title: 'Pulse Superposition & End Reflection',
  shortTitle: 'Pulse Superposition',
  formulaPreview: 'y = y₁ + y₂',
  description:
    'Observe the Principle of Superposition as opposing wave pulses overlap constructively or destructively with conserved energy, and compare fixed-end vs. free-end reflection.',
  benchChip: 'Pulse Track: -6 to +6 m',
  hideLabTable: false,
  iconSvg: `<svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="2" y1="13" x2="16" y2="13" stroke-dasharray="2 2"/><path d="M2 13c1.8 0 2.5-5 4-5s2.2 5 4 5" opacity="0.55"/><path d="M8 13c1.8 0 2.5-5 4-5s2.2 5 4 5" opacity="0.55"/><path d="M4.5 13c2.2 0 3.2-9 4.5-9s2.3 9 4.5 9"/></svg>`,
  cameraPreset: {
    pos3D: [0.0, 4.2, 14.8],
    target3D: [0, AXIS_Y, 0],
    view2D: 'side',
    orthoHeight: 8.4,
    target2D: [0, AXIS_Y, 0],
  },
  defaultParams: {
    mode: 'twoPulses',
    amp1: 0.9,
    amp2: 0.9,
    width: 0.85,
    simTime: 2.5,
    showComponents: true,
    paused: false,
  },
  controls: [
    {
      type: 'segmented',
      key: 'mode',
      label: 'Experiment Mode',
      options: [
        { value: 'twoPulses', label: 'Two Pulses' },
        { value: 'fixedEnd', label: 'Fixed End' },
        { value: 'freeEnd', label: 'Free End' },
      ],
    },
    { type: 'range', key: 'amp1', label: 'Pulse 1 Amplitude A₁', min: 0.4, max: 1.4, step: 0.05, unit: 'm', decimals: 2 },
    {
      type: 'range',
      key: 'amp2',
      label: 'Pulse 2 Amplitude A₂',
      min: -1.4,
      max: 1.4,
      step: 0.05,
      unit: 'm',
      decimals: 2,
      enabledWhen: (p) => p.mode === 'twoPulses',
      hint: 'Set A₂ = −A₁ to test complete destructive cancellation',
    },
    { type: 'range', key: 'width', label: 'Pulse Width σ', min: 0.4, max: 1.6, step: 0.05, unit: 'm', decimals: 2 },
    {
      type: 'range',
      key: 'simTime',
      label: 'Time t (Scrub)',
      min: 0.0,
      max: 6.0,
      step: 0.02,
      unit: 's',
      decimals: 2,
      hint: 't = 2.50 s is exact overlap (Two Pulses); t = 3.00 s hits right end',
    },
    {
      type: 'toggle',
      key: 'showComponents',
      label: 'Show Component Pulses',
      hint: 'Display dashed individual pulses y₁ and y₂',
    },
    { type: 'toggle', key: 'paused', label: 'Pause Animation' },
    { type: 'button', key: 'relaunch', label: 'Relaunch Pulse', hint: 'Reset t = 0 and fire fresh pulse(s)' },
  ],

  init(parentGroup, ui) {
    uiRef = ui;
    playTime = 0;
    lastParamSimTime = -1;
    hudAccum = 0;
    root = new THREE.Group();
    root.name = 'pulseSuperpositionRoot';
    parentGroup.add(root);

    buildApparatus(root);

    labelsGroup = new THREE.Group();
    root.add(labelsGroup);
  },

  update(nextParams) {
    const prevMode = params.mode;
    const prevPaused = params.paused;
    params = { ...nextParams };

    // If user scrubbed simTime slider, jump directly to that exact instant
    if (Math.abs(params.simTime - lastParamSimTime) > 1e-4) {
      playTime = clamp(params.simTime, 0, T_MAX);
      lastParamSimTime = params.simTime;
    } else if (prevMode && prevMode !== params.mode) {
      playTime = 0;
    } else if (!prevPaused && params.paused) {
      // Frozen on pause — keep current playTime so graph matches 3D snapshot!
      lastParamSimTime = params.simTime;
    }

    updateSceneGeometry();
    updateHUD();
    updateLabGraph();
  },

  onAction(actionKey) {
    if (actionKey === 'relaunch' && uiRef) {
      playTime = 0;
      lastParamSimTime = 0;
      uiRef.audio?.playPing({ freq: 520, duration: 0.1, gain: 0.25 });
      uiRef.setParams({ simTime: 0.0, paused: false });
    }
  },

  tick(_elapsed, dt) {
    if (!root) return;
    const safeDt = Number.isFinite(dt) ? Math.min(dt, 0.05) : 0;
    if (!params.paused) {
      playTime += safeDt;
      if (playTime > T_MAX) playTime -= T_MAX;
      updateSceneGeometry();
      hudAccum += safeDt;
      if (hudAccum >= 0.16) {
        hudAccum = 0;
        updateHUD();
      }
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
    rightLauncherGroup = null;
    fixedClampGroup = null;
    freeRingGroup = null;
    slidingRingMesh = null;
    resultantRibbon = null;
    comp1Line = null;
    comp1Positions = null;
    comp2Line = null;
    comp2Positions = null;
    velArrows = [];
  },
};
