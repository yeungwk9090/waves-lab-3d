import * as THREE from 'three';
import {
  LAB_CONSTANTS,
  clamp,
  makeAnodizedMat,
  makeMetalMat,
  makeBrassMat,
  makeGlassMat,
  makeEmissiveMat,
  createArrow3D,
  createDashedLine,
  createDynamicWaveRibbon,
  createDynamicLine,
  createDragHandle,
  setDynamicLabel,
  disposeObject3D,
} from '../utils/waveMath.js';

const X_MIN = -6.0;
const X_MAX = 6.0;
const SPAN = X_MAX - X_MIN;
const NUM_WAVE_PTS = 180;
const NUM_BEADS = 49;
const NUM_COILS = 49;
const HELIX_PTS = 640;
const NUM_AIR_PARTICLES = 96;

let root = null;
let uiRef = null;
let params = {};
let simTime = 0;
let hudAccum = 0;

// Scene groups & dynamic objects
let transGroup = null;
let longGroup = null;
let labelsGroup = null;
const labelMap = new Map();

// Driver parts
let transPaddleGroup = null;
let transCrankWheel = null;
let longPistonGroup = null;
let longCrankWheel = null;

// Transverse elements
let transRibbon = null;
let transBeads = null;
let transEqLine = null;
let transTracerHandle = null;
let transTracerGuide = null;
let transTracerArrow = null;
let corkGroup = null;
let corkGuideLine = null;
let lambdaBracketA = null;
let lambdaBracketB = null;
let lambdaBarLine = null;

// Longitudinal elements
let longHelixLine = null;
let longCoils = null;
let longAirMesh = null;
let longEqLine = null;
let longTracerHandle = null;
let longTracerGuide = null;
let longTracerArrow = null;

// Pre-allocated scratch buffers (zero GC in tick!)
const transPts = Array.from({ length: NUM_WAVE_PTS }, () => ({ x: 0, y: 0, z: 0 }));
const helixPts = Array.from({ length: HELIX_PTS }, () => ({ x: 0, y: 0, z: 0 }));
const airBase = [];
const dummyObj = new THREE.Object3D();
const tmpColor = new THREE.Color();
const colCompress = new THREE.Color(0xf59e0b);
const colNeutral = new THREE.Color(0x38bdf8);
const colRare = new THREE.Color(0x1d4ed8);
const tmpV1 = new THREE.Vector3();
const tmpV2 = new THREE.Vector3();

function getTrackY() {
  if (params.mode === 'both') {
    return { yT: 3.35, yL: 1.15 };
  }
  return { yT: LAB_CONSTANTS.AXIS_Y, yL: LAB_CONSTANTS.AXIS_Y };
}

function buildBenchHousing(parent) {
  const matDark = makeAnodizedMat(0x1a2232, 0.36, 0.78);
  const matMetal = makeMetalMat(0x94a3b8, 0.25, 0.88);
  const matBrass = makeBrassMat();

  // Left oscillator tower base
  const leftBase = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.24, 2.2), matDark);
  leftBase.position.set(-6.85, 0.12, 0);
  leftBase.castShadow = true;
  leftBase.receiveShadow = true;
  parent.add(leftBase);

  const leftTower = new THREE.Mesh(new THREE.BoxGeometry(0.95, 4.3, 1.5), matDark);
  leftTower.position.set(-6.9, 2.27, 0);
  leftTower.castShadow = true;
  parent.add(leftTower);

  // Glowing power indicator LED on motor tower
  const led = new THREE.Mesh(
    new THREE.SphereGeometry(0.075, 12, 12),
    makeEmissiveMat(0x34d399, 1.2, 0.2)
  );
  led.position.set(-6.41, 4.05, 0.45);
  parent.add(led);

  // Twin vertical chrome guide rods at x = -6.25
  const rodGeom = new THREE.CylinderGeometry(0.045, 0.045, 4.1, 12);
  for (const dz of [-0.36, 0.36]) {
    const rod = new THREE.Mesh(rodGeom, matMetal);
    rod.position.set(-6.22, 2.18, dz);
    parent.add(rod);
  }

  // Right wave absorber post & foam wedge at x = +6.45
  const rightBase = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.22, 2.0), matDark);
  rightBase.position.set(6.55, 0.11, 0);
  rightBase.receiveShadow = true;
  parent.add(rightBase);

  const rightPost = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 4.2, 14), matMetal);
  rightPost.position.set(6.55, 2.2, 0);
  rightPost.castShadow = true;
  parent.add(rightPost);

  const damperMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.92,
    metalness: 0.08,
  });
  const damperBlock = new THREE.Mesh(new THREE.BoxGeometry(0.55, 3.6, 1.15), damperMat);
  damperBlock.position.set(6.35, 2.2, 0);
  parent.add(damperBlock);

  // Benchtop meter tick rail along front edge
  const rail = new THREE.Mesh(new THREE.BoxGeometry(SPAN + 0.4, 0.06, 0.24), matDark);
  rail.position.set(0, 0.03, 1.35);
  parent.add(rail);

  const tickMat = makeBrassMat(0xcbd5e1);
  for (let x = -6; x <= 6; x += 1) {
    const isMajor = x % 2 === 0;
    const tick = new THREE.Mesh(
      new THREE.BoxGeometry(0.035, 0.03, isMajor ? 0.22 : 0.12),
      isMajor ? matBrass : tickMat
    );
    tick.position.set(x, 0.07, 1.35);
    parent.add(tick);
  }
}

function buildTransverseGroup(parent) {
  transGroup = new THREE.Group();
  parent.add(transGroup);

  const matBrass = makeBrassMat();
  const matMetal = makeMetalMat();
  const matDark = makeAnodizedMat(0x1e293b);

  // Motorized crank wheel on left tower (rotates at omega)
  transCrankWheel = new THREE.Group();
  transCrankWheel.position.set(-6.4, 0, 0.78);
  const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.08, 24), matBrass);
  wheel.rotation.x = Math.PI / 2;
  const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.18, 12), matMetal);
  pin.rotation.x = Math.PI / 2;
  pin.position.set(0.22, 0, 0.06);
  transCrankWheel.add(wheel, pin);
  transGroup.add(transCrankWheel);

  // Reciprocating driver paddle riding on twin chrome guide rods at x = -6.22
  transPaddleGroup = new THREE.Group();
  const collar = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.92), matDark);
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.22, 12), matBrass);
  arm.rotation.z = Math.PI / 2;
  arm.position.set(0.11, 0, 0);
  const tip = new THREE.Mesh(new THREE.SphereGeometry(0.1, 14, 14), makeEmissiveMat(0x38bdf8, 0.9));
  tip.position.set(0.22, 0, 0);
  transPaddleGroup.add(collar, arm, tip);
  transPaddleGroup.position.set(-6.22, 0, 0);
  transGroup.add(transPaddleGroup);

  // Equilibrium dashed guide line
  transEqLine = createDashedLine(
    new THREE.Vector3(X_MIN, 0, 0),
    new THREE.Vector3(X_MAX, 0, 0),
    0x64748b,
    0.26,
    0.16,
    0.65
  );
  transGroup.add(transEqLine);

  // Dynamic transverse wave ribbon
  transRibbon = createDynamicWaveRibbon(NUM_WAVE_PTS, 0.06, 0x38bdf8, { opacity: 0.94, plane: 'xy' });
  transGroup.add(transRibbon);

  // Instanced medium beads
  const beadGeom = new THREE.SphereGeometry(0.095, 14, 14);
  const beadMat = new THREE.MeshStandardMaterial({
    color: 0x7dd3fc,
    emissive: 0x0284c7,
    emissiveIntensity: 0.35,
    roughness: 0.28,
    metalness: 0.35,
  });
  transBeads = new THREE.InstancedMesh(beadGeom, beadMat, NUM_BEADS);
  transBeads.frustumCulled = false;
  transGroup.add(transBeads);

  // Floating water-cork bobber riding on a miniature water wave band at x = +3.5
  corkGroup = new THREE.Group();
  const corkBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.12, 0.26, 16),
    new THREE.MeshStandardMaterial({ color: 0xc28550, roughness: 0.82, metalness: 0.05 })
  );
  corkBody.position.y = 0.04;
  const corkTop = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 14, 14),
    new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.35, metalness: 0.1 })
  );
  corkTop.position.y = 0.22;
  const corkRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.22, 0.025, 10, 24),
    makeGlassMat({ color: 0x7dd3fc, opacity: 0.55 })
  );
  corkRing.rotation.x = Math.PI / 2;
  corkGroup.add(corkBody, corkTop, corkRing);
  transGroup.add(corkGroup);

  corkGuideLine = createDashedLine(
    new THREE.Vector3(3.5, -1.2, 0),
    new THREE.Vector3(3.5, 1.2, 0),
    0x7dd3fc,
    0.14,
    0.12,
    0.45
  );
  transGroup.add(corkGuideLine);

  // Glowing draggable tracer particle bead + vertical equilibrium line + velocity arrow
  transTracerHandle = createDragHandle(0xfbbf24, 0.24);
  transGroup.add(transTracerHandle);

  transTracerGuide = createDashedLine(
    new THREE.Vector3(0, -1.4, 0),
    new THREE.Vector3(0, 1.4, 0),
    0xfbbf24,
    0.15,
    0.12,
    0.72
  );
  transGroup.add(transTracerGuide);

  transTracerArrow = createArrow3D(0x34d399, 0.045, 0.12, 0.28);
  transGroup.add(transTracerArrow);

  // Wavelength bracket indicator (crest-to-crest)
  lambdaBarLine = createDashedLine(
    new THREE.Vector3(0, 1.2, 0),
    new THREE.Vector3(2, 1.2, 0),
    0xa78bfa,
    0.18,
    0.1,
    0.9
  );
  lambdaBracketA = createDashedLine(
    new THREE.Vector3(0, 0.8, 0),
    new THREE.Vector3(0, 1.2, 0),
    0xa78bfa,
    0.12,
    0.08,
    0.75
  );
  lambdaBracketB = createDashedLine(
    new THREE.Vector3(2, 0.8, 0),
    new THREE.Vector3(2, 1.2, 0),
    0xa78bfa,
    0.12,
    0.08,
    0.75
  );
  transGroup.add(lambdaBarLine, lambdaBracketA, lambdaBracketB);
}

function buildLongitudinalGroup(parent) {
  longGroup = new THREE.Group();
  parent.add(longGroup);

  const matBrass = makeBrassMat();
  const matMetal = makeMetalMat();

  // Left longitudinal crank wheel
  longCrankWheel = new THREE.Group();
  longCrankWheel.position.set(-6.4, 0, 0.78);
  const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.08, 24), matBrass);
  wheel.rotation.x = Math.PI / 2;
  const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.18, 12), matMetal);
  pin.rotation.x = Math.PI / 2;
  pin.position.set(0.22, 0, 0.06);
  longCrankWheel.add(wheel, pin);
  longGroup.add(longCrankWheel);

  // Horizontal reciprocating piston plate
  longPistonGroup = new THREE.Group();
  const pistonShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.65, 12), matMetal);
  pistonShaft.rotation.z = Math.PI / 2;
  pistonShaft.position.set(-0.34, 0, 0);
  const pistonPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.09, 24), matBrass);
  pistonPlate.rotation.z = Math.PI / 2;
  longPistonGroup.add(pistonShaft, pistonPlate);
  longGroup.add(longPistonGroup);

  // Equilibrium dashed line
  longEqLine = createDashedLine(
    new THREE.Vector3(X_MIN, 0, 0),
    new THREE.Vector3(X_MAX, 0, 0),
    0x64748b,
    0.26,
    0.16,
    0.55
  );
  longGroup.add(longEqLine);

  // Continuous 3D helical slinky wire
  longHelixLine = createDynamicLine(HELIX_PTS, 0x93c5fd, 0.92);
  longGroup.add(longHelixLine);

  // Instanced metallic coils colored by local compression density
  const coilGeom = new THREE.TorusGeometry(0.36, 0.032, 8, 22);
  coilGeom.rotateY(Math.PI / 2);
  const coilMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.3,
    metalness: 0.72,
  });
  longCoils = new THREE.InstancedMesh(coilGeom, coilMat, NUM_COILS);
  longCoils.frustumCulled = false;
  longGroup.add(longCoils);

  // Air particles inside the longitudinal cylinder for clear compression/rarefaction intuition
  airBase.length = 0;
  for (let i = 0; i < NUM_AIR_PARTICLES; i++) {
    const t = i / (NUM_AIR_PARTICLES - 1);
    const x0 = X_MIN + 0.15 + t * (SPAN - 0.3);
    const goldenAngle = i * 2.3999632;
    const rad = 0.08 + ((i * 7) % 11) * 0.024;
    airBase.push({
      x0,
      dy: Math.cos(goldenAngle) * rad,
      dz: Math.sin(goldenAngle) * rad,
    });
  }
  const airGeom = new THREE.SphereGeometry(0.048, 8, 8);
  const airMat = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
  longAirMesh = new THREE.InstancedMesh(airGeom, airMat, NUM_AIR_PARTICLES);
  longAirMesh.frustumCulled = false;
  longGroup.add(longAirMesh);

  // Draggable longitudinal tracer bead + equilibrium vertical marker + horizontal velocity arrow
  longTracerHandle = createDragHandle(0xfbbf24, 0.23);
  longGroup.add(longTracerHandle);

  longTracerGuide = createDashedLine(
    new THREE.Vector3(0, -0.75, 0),
    new THREE.Vector3(0, 0.75, 0),
    0xfbbf24,
    0.12,
    0.1,
    0.75
  );
  longGroup.add(longTracerGuide);

  longTracerArrow = createArrow3D(0x34d399, 0.045, 0.12, 0.28);
  longGroup.add(longTracerArrow);
}

function computeWaveState(x, t) {
  const f = Math.max(0.1, params.freq);
  const lam = Math.max(0.5, params.wavelength);
  const A = params.amp;
  const k = (2 * Math.PI) / lam;
  const omega = 2 * Math.PI * f;
  const phase = omega * t - k * (x - X_MIN);
  const y = A * Math.sin(phase);
  const vy = A * omega * Math.cos(phase);
  // Safe visual longitudinal amplitude so neighboring coils never invert/cross
  const aLongVis = Math.min(A * 0.44, 0.7 / k);
  const sVis = aLongVis * Math.sin(phase);
  const compression = Math.cos(phase); // +1 = peak compression, -1 = peak rarefaction
  return { y, vy, sVis, compression, k, omega, phase };
}

function updateHUDAndReadouts() {
  if (!uiRef) return;
  const f = params.freq;
  const lam = params.wavelength;
  const v = f * lam;
  const T = 1 / f;
  const st = computeWaveState(params.tracerX, simTime);
  const isLong = params.mode === 'longitudinal';
  const dispSym = isLong ? 's' : 'y';
  const signD = st.y >= 0 ? '+' : '';
  const signV = st.vy >= 0 ? '+' : '';

  let badge = { text: 'Side-by-Side (Same f & λ)', tone: 'good' };
  if (params.mode === 'transverse') badge = { text: 'Transverse (Oscillation ⊥ v)', tone: 'info' };
  else if (params.mode === 'longitudinal') badge = { text: 'Longitudinal (Oscillation ∥ v)', tone: 'warn' };

  uiRef.setHUD({
    formulaLatex: 'v = f\\lambda',
    formulaText: 'v = f λ',
    badge,
    metrics: [
      { label: 'Frequency f', value: `${f.toFixed(2)} Hz`, tone: 'accent' },
      { label: 'Wavelength λ', value: `${lam.toFixed(1)} m`, tone: 'accent' },
      { label: 'Wave Speed v', value: `${v.toFixed(2)} m/s`, tone: 'emerald' },
      { label: 'Period T', value: `${T.toFixed(2)} s` },
      { label: `Tracer ${dispSym}(x=${params.tracerX.toFixed(1)}m)`, value: `${signD}${st.y.toFixed(2)} m`, tone: 'amber' },
      { label: 'Tracer Velocity', value: `${signV}${st.vy.toFixed(2)} m/s`, tone: st.vy >= 0 ? 'emerald' : 'rose' },
    ],
    note: isLong
      ? 'Particles oscillate parallel to energy flow, forming alternating Compressions and Rarefactions.'
      : 'Particles oscillate strictly in place — wave energy moves right at v = fλ without transporting matter.',
  });
}

function updateLabGraph() {
  if (!uiRef) return;
  const f = params.freq;
  const lam = params.wavelength;
  const A = params.amp;
  const v = f * lam;
  const T = 1 / f;
  const tSpan = Math.max(2 * T, 1.5);
  const isLong = params.mode === 'longitudinal';

  // Mode 1: Tracer displacement y(t) (or s(t)) over 2 periods
  const ytPts = [];
  const samples = 140;
  for (let i = 0; i <= samples; i++) {
    const t = (i / samples) * tSpan;
    const st = computeWaveState(params.tracerX, t);
    ytPts.push({ x: t, y: st.y });
  }
  const tWrapped = ((simTime % tSpan) + tSpan) % tSpan;
  const stNow = computeWaveState(params.tracerX, tWrapped);

  // Mode 2: Wave speed v vs Frequency f at constant wavelength (linear, slope = λ)
  const fMax = 2.6;
  const vfPts = [
    { x: 0, y: 0 },
    { x: fMax, y: fMax * lam },
  ];
  const vMax = Math.max(12, Math.ceil((fMax * lam) / 4) * 4);

  uiRef.setGraph({
    modes: [
      {
        tabLabel: isLong ? 'Tracer s(t)' : 'Tracer y(t)',
        title: isLong ? 'Longitudinal Displacement s(t) of Tracer' : 'Transverse Displacement y(t) of Tracer',
        subtitle: `x = ${params.tracerX.toFixed(1)} m · T = ${T.toFixed(2)} s · A = ${A.toFixed(2)} m`,
        xLabel: 'Time t (s)',
        yLabel: isLong ? 'Displacement s (m)' : 'Displacement y (m)',
        xMin: 0,
        xMax: tSpan,
        yMin: -1.35,
        yMax: 1.35,
        xTicks: 4,
        yTicks: 4,
        formatX: (val) => val.toFixed(2),
        formatY: (val) => val.toFixed(1),
        series: [{ points: ytPts, color: '#fbbf24', width: 2.2 }],
        guides: [
          { x: T, label: `T = ${T.toFixed(2)} s`, color: '#38bdf8' },
          { y: A, label: `+A`, color: 'rgba(148,163,184,0.55)' },
          { y: -A, label: `-A`, color: 'rgba(148,163,184,0.55)' },
        ],
        currentPoint: { x: tWrapped, y: stNow.y, color: '#fbbf24' },
        badgeText: `T = 1/f = ${T.toFixed(2)} s`,
      },
      {
        tabLabel: 'v vs. f (Linear)',
        title: 'Wave Speed v vs. Frequency f (Constant λ)',
        subtitle: 'Record points (+ Point) across f to verify v = fλ linear slope = λ',
        xLabel: 'Frequency f (Hz)',
        yLabel: 'Wave Speed v (m/s)',
        xMin: 0,
        xMax: fMax,
        yMin: 0,
        yMax: vMax,
        xTicks: 5,
        yTicks: 4,
        formatX: (val) => val.toFixed(1),
        formatY: (val) => val.toFixed(0),
        series: [{ points: vfPts, color: '#38bdf8', width: 2.2 }],
        currentPoint: { x: f, y: v, color: '#34d399' },
        badgeText: `Slope = λ = ${lam.toFixed(1)} m`,
      },
    ],
  });
}

function updateWaveGeometry() {
  if (!root) return;
  const showT = params.mode === 'transverse' || params.mode === 'both';
  const showL = params.mode === 'longitudinal' || params.mode === 'both';
  const { yT, yL } = getTrackY();

  transGroup.visible = showT;
  longGroup.visible = showL;
  transGroup.position.y = yT;
  longGroup.position.y = yL;

  const f = params.freq;
  const lam = params.wavelength;
  const A = params.amp;
  const k = (2 * Math.PI) / lam;
  const omega = 2 * Math.PI * f;
  const scaleAmp = params.mode === 'both' ? Math.min(A, 0.85) : A;

  // Hide all labels initially; re-enable active ones cleanly
  for (const sp of labelMap.values()) sp.visible = false;

  if (showT) {
    // Crank & left paddle
    const driverY = scaleAmp * Math.sin(omega * simTime);
    transCrankWheel.rotation.z = omega * simTime;
    transPaddleGroup.position.y = driverY;

    // Smooth wave ribbon
    for (let i = 0; i < NUM_WAVE_PTS; i++) {
      const x = X_MIN + (i / (NUM_WAVE_PTS - 1)) * SPAN;
      const phase = omega * simTime - k * (x - X_MIN);
      transPts[i].x = x;
      transPts[i].y = scaleAmp * Math.sin(phase);
      transPts[i].z = 0;
    }
    transRibbon.setPoints(transPts, 1.0);

    // Medium beads
    for (let i = 0; i < NUM_BEADS; i++) {
      const x = X_MIN + (i / (NUM_BEADS - 1)) * SPAN;
      const phase = omega * simTime - k * (x - X_MIN);
      dummyObj.position.set(x, scaleAmp * Math.sin(phase), 0);
      dummyObj.rotation.set(0, 0, 0);
      dummyObj.scale.setScalar(1);
      dummyObj.updateMatrix();
      transBeads.setMatrixAt(i, dummyObj.matrix);
    }
    transBeads.instanceMatrix.needsUpdate = true;

    // Floating water cork at x = +3.5 (only vertical bobbing)
    const corkX = 3.5;
    const corkY = scaleAmp * Math.sin(omega * simTime - k * (corkX - X_MIN));
    corkGroup.position.set(corkX, corkY, 0);
    // Gentle tilt proportional to wave slope dy/dx
    const slope = -k * scaleAmp * Math.cos(omega * simTime - k * (corkX - X_MIN));
    corkGroup.rotation.z = clamp(Math.atan(slope) * 0.45, -0.45, 0.45);
    tmpV1.set(corkX, -scaleAmp - 0.15, 0);
    tmpV2.set(corkX, scaleAmp + 0.15, 0);
    corkGuideLine.setEndpoints(tmpV1, tmpV2);

    // Tracer particle bead, guide line & velocity arrow
    const tx = params.tracerX;
    const tPhase = omega * simTime - k * (tx - X_MIN);
    const ty = scaleAmp * Math.sin(tPhase);
    const tvy = scaleAmp * omega * Math.cos(tPhase);
    transTracerHandle.position.set(tx, ty, 0.08);
    tmpV1.set(tx, -scaleAmp - 0.28, 0);
    tmpV2.set(tx, scaleAmp + 0.28, 0);
    transTracerGuide.setEndpoints(tmpV1, tmpV2);

    const arrowLen = clamp(tvy / Math.max(1.5, omega * scaleAmp), -1, 1) * 0.95;
    tmpV1.set(tx, ty, 0.12);
    tmpV2.set(tx, ty + arrowLen, 0.12);
    transTracerArrow.setEndpoints(tmpV1, tmpV2, 1.0, arrowLen >= 0 ? 0x34d399 : 0xf43f5e);

    // Locate a visible Crest and Trough near center for dynamic 3D labels
    const phaseAtZero = omega * simTime - k * (0 - X_MIN);
    const nCrest = Math.round((phaseAtZero - Math.PI / 2) / (2 * Math.PI));
    let xCrest = X_MIN + (omega * simTime - (Math.PI / 2 + 2 * Math.PI * nCrest)) / k;
    if (xCrest < X_MIN + 0.6) xCrest += lam;
    if (xCrest > X_MAX - 0.6) xCrest -= lam;

    let xTrough = xCrest + lam * 0.5;
    if (xTrough > X_MAX - 0.5) xTrough -= lam;

    // Wavelength bracket between two consecutive crests (if fits within bench)
    let xCrest2 = xCrest + lam;
    if (xCrest2 > X_MAX - 0.2 && xCrest - lam >= X_MIN + 0.2) {
      xCrest2 = xCrest;
      xCrest = xCrest - lam;
    }
    const bracketVisible = xCrest >= X_MIN && xCrest2 <= X_MAX;
    lambdaBarLine.visible = bracketVisible;
    lambdaBracketA.visible = bracketVisible;
    lambdaBracketB.visible = bracketVisible;
    if (bracketVisible) {
      const yBr = scaleAmp + 0.45;
      lambdaBarLine.setEndpoints(tmpV1.set(xCrest, yBr, 0), tmpV2.set(xCrest2, yBr, 0));
      lambdaBracketA.setEndpoints(tmpV1.set(xCrest, scaleAmp + 0.05, 0), tmpV2.set(xCrest, yBr, 0));
      lambdaBracketB.setEndpoints(tmpV1.set(xCrest2, scaleAmp + 0.05, 0), tmpV2.set(xCrest2, yBr, 0));
      setDynamicLabel(
        labelMap,
        labelsGroup,
        'lambda',
        `λ = ${lam.toFixed(1)} m`,
        tmpV1.set((xCrest + xCrest2) * 0.5, yT + yBr + 0.26, 0),
        { color: '#c4b5fd', borderColor: 'rgba(167,139,250,0.45)', fontSize: 28, scale: 0.0095 }
      );
    }

    if (xCrest >= X_MIN + 0.4 && xCrest <= X_MAX - 0.4) {
      setDynamicLabel(
        labelMap,
        labelsGroup,
        'crest',
        'Crest',
        tmpV1.set(xCrest, yT + scaleAmp + 0.28, 0.15),
        { color: '#7dd3fc', borderColor: 'rgba(56,189,248,0.45)', fontSize: 26, scale: 0.009 }
      );
    }
    if (xTrough >= X_MIN + 0.4 && xTrough <= X_MAX - 0.4) {
      setDynamicLabel(
        labelMap,
        labelsGroup,
        'trough',
        'Trough',
        tmpV1.set(xTrough, yT - scaleAmp - 0.3, 0.15),
        { color: '#94a3b8', borderColor: 'rgba(148,163,184,0.4)', fontSize: 26, scale: 0.009 }
      );
    }
    setDynamicLabel(
      labelMap,
      labelsGroup,
      'tracerT',
      'Tracer',
      tmpV1.set(tx, yT + ty + (ty >= 0 ? 0.52 : -0.52), 0.25),
      { color: '#fcd34d', borderColor: 'rgba(251,191,36,0.55)', fontSize: 26, scale: 0.009 }
    );
  }

  if (showL) {
    const aLongVis = Math.min(A * 0.44, 0.7 / k);
    const pistonX = X_MIN + aLongVis * Math.sin(omega * simTime);
    longCrankWheel.rotation.z = omega * simTime;
    longPistonGroup.position.set(pistonX - 0.08, 0, 0);

    // 3D Helical Slinky Wire
    const totalTurns = 38;
    const coilR = 0.35;
    for (let i = 0; i < HELIX_PTS; i++) {
      const u = i / (HELIX_PTS - 1);
      const x0 = X_MIN + u * SPAN;
      const phase = omega * simTime - k * (x0 - X_MIN);
      const sx = aLongVis * Math.sin(phase);
      const theta = u * totalTurns * Math.PI * 2;
      helixPts[i].x = x0 + sx;
      helixPts[i].y = Math.cos(theta) * coilR;
      helixPts[i].z = Math.sin(theta) * coilR;
    }
    longHelixLine.setPoints(helixPts);

    // Instanced metallic coils with compression-density color map
    for (let i = 0; i < NUM_COILS; i++) {
      const x0 = X_MIN + (i / (NUM_COILS - 1)) * SPAN;
      const phase = omega * simTime - k * (x0 - X_MIN);
      const sx = aLongVis * Math.sin(phase);
      const comp = Math.cos(phase); // +1 compression, -1 rarefaction
      dummyObj.position.set(x0 + sx, 0, 0);
      dummyObj.rotation.set(0, 0, 0);
      dummyObj.scale.setScalar(1);
      dummyObj.updateMatrix();
      longCoils.setMatrixAt(i, dummyObj.matrix);

      if (comp >= 0) {
        tmpColor.copy(colNeutral).lerp(colCompress, comp);
      } else {
        tmpColor.copy(colNeutral).lerp(colRare, -comp);
      }
      longCoils.setColorAt(i, tmpColor);
    }
    longCoils.instanceMatrix.needsUpdate = true;
    if (longCoils.instanceColor) longCoils.instanceColor.needsUpdate = true;

    // Instanced air particles inside coil tube
    for (let i = 0; i < NUM_AIR_PARTICLES; i++) {
      const b = airBase[i];
      const phase = omega * simTime - k * (b.x0 - X_MIN);
      const sx = aLongVis * Math.sin(phase);
      const comp = Math.cos(phase);
      dummyObj.position.set(b.x0 + sx, b.dy, b.dz);
      dummyObj.scale.setScalar(1 + comp * 0.16);
      dummyObj.updateMatrix();
      longAirMesh.setMatrixAt(i, dummyObj.matrix);

      if (comp >= 0) tmpColor.copy(colNeutral).lerp(colCompress, comp);
      else tmpColor.copy(colNeutral).lerp(colRare, -comp);
      longAirMesh.setColorAt(i, tmpColor);
    }
    longAirMesh.instanceMatrix.needsUpdate = true;
    if (longAirMesh.instanceColor) longAirMesh.instanceColor.needsUpdate = true;

    // Longitudinal Tracer Bead + Equilibrium Guide + Horizontal Velocity Arrow
    const tx = params.tracerX;
    const tPhase = omega * simTime - k * (tx - X_MIN);
    const ts = aLongVis * Math.sin(tPhase);
    const tvs = aLongVis * omega * Math.cos(tPhase);
    longTracerHandle.position.set(tx + ts, 0, 0.39);
    tmpV1.set(tx, -0.62, 0.15);
    tmpV2.set(tx, 0.62, 0.15);
    longTracerGuide.setEndpoints(tmpV1, tmpV2);

    const arrowLen = clamp(tvs / Math.max(0.8, omega * aLongVis), -1, 1) * 0.95;
    tmpV1.set(tx + ts, 0.56, 0.12);
    tmpV2.set(tx + ts + arrowLen, 0.56, 0.12);
    longTracerArrow.setEndpoints(tmpV1, tmpV2, 1.0, arrowLen >= 0 ? 0x34d399 : 0xf43f5e);

    // Compression & Rarefaction labels
    const phaseAtZero = omega * simTime - k * (0 - X_MIN);
    const nComp = Math.round(phaseAtZero / (2 * Math.PI));
    let xComp = X_MIN + (omega * simTime - 2 * Math.PI * nComp) / k;
    if (xComp < X_MIN + 0.7) xComp += lam;
    if (xComp > X_MAX - 0.7) xComp -= lam;

    let xRare = xComp + lam * 0.5;
    if (xRare > X_MAX - 0.7) xRare -= lam;

    if (xComp >= X_MIN + 0.5 && xComp <= X_MAX - 0.5) {
      setDynamicLabel(
        labelMap,
        labelsGroup,
        'compression',
        'Compression',
        tmpV1.set(xComp, yL - 0.62, 0.18),
        { color: '#fbbf24', borderColor: 'rgba(245,158,11,0.55)', fontSize: 26, scale: 0.009 }
      );
    }
    if (xRare >= X_MIN + 0.5 && xRare <= X_MAX - 0.5) {
      setDynamicLabel(
        labelMap,
        labelsGroup,
        'rarefaction',
        'Rarefaction',
        tmpV1.set(xRare, yL - 0.62, 0.18),
        { color: '#93c5fd', borderColor: 'rgba(59,130,246,0.5)', fontSize: 26, scale: 0.009 }
      );
    }
    if (!showT) {
      setDynamicLabel(
        labelMap,
        labelsGroup,
        'tracerL',
        'Tracer',
        tmpV1.set(tx + ts, yL + 0.9, 0.25),
        { color: '#fcd34d', borderColor: 'rgba(251,191,36,0.55)', fontSize: 26, scale: 0.009 }
      );
    }
  }
}

export default {
  id: 'transverseLongitudinal',
  title: 'Transverse & Longitudinal Waves',
  shortTitle: 'Transverse & Longitudinal',
  formulaPreview: 'v = fλ',
  description:
    'Compare transverse waves (particle motion ⊥ propagation) and longitudinal waves (particle motion ∥ propagation) driven at the same frequency and wavelength.',
  benchChip: 'Wave Bench: -6 to +6 m',
  hideLabTable: false,
  iconSvg: `<svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 6.5c1.5-3 3-3 4.5 0s3 3 4.5 0 3-3 4.5 0"/><line x1="2.5" y1="12.5" x2="2.5" y2="15"/><line x1="4" y1="12.5" x2="4" y2="15"/><line x1="5.2" y1="12.5" x2="5.2" y2="15"/><line x1="8" y1="12.5" x2="8" y2="15"/><line x1="10.8" y1="12.5" x2="10.8" y2="15"/><line x1="12" y1="12.5" x2="12" y2="15"/><line x1="13.5" y1="12.5" x2="13.5" y2="15"/><line x1="15.8" y1="12.5" x2="15.8" y2="15"/></svg>`,
  cameraPreset: {
    pos3D: [0.4, 4.6, 15.2],
    target3D: [0, 2.2, 0],
    view2D: 'side',
    orthoHeight: 8.6,
    target2D: [0, 2.2, 0],
  },
  defaultParams: {
    mode: 'both',
    freq: 0.8,
    wavelength: 4.0,
    amp: 0.65,
    tracerX: 0.0,
    paused: false,
  },
  controls: [
    {
      type: 'segmented',
      key: 'mode',
      label: 'Wave Type',
      options: [
        { value: 'transverse', label: 'Transverse' },
        { value: 'longitudinal', label: 'Longitudinal' },
        { value: 'both', label: 'Side-by-Side' },
      ],
      hint: 'Side-by-Side drives both media at identical f and λ',
    },
    { type: 'range', key: 'freq', label: 'Frequency f', min: 0.3, max: 2.5, step: 0.05, unit: 'Hz', decimals: 2 },
    { type: 'range', key: 'wavelength', label: 'Wavelength λ', min: 2.0, max: 8.0, step: 0.1, unit: 'm', decimals: 1 },
    { type: 'range', key: 'amp', label: 'Amplitude A', min: 0.2, max: 1.2, step: 0.05, unit: 'm', decimals: 2 },
    {
      type: 'range',
      key: 'tracerX',
      label: 'Tracer Position x',
      min: -5.0,
      max: 5.0,
      step: 0.1,
      unit: 'm',
      decimals: 1,
      hint: 'Drag the glowing amber tracer bead directly in 3D',
    },
    { type: 'toggle', key: 'paused', label: 'Pause Animation' },
  ],

  init(parentGroup, ui) {
    uiRef = ui;
    simTime = 0;
    hudAccum = 0;
    root = new THREE.Group();
    root.name = 'transverseLongitudinalRoot';
    parentGroup.add(root);

    buildBenchHousing(root);
    buildTransverseGroup(root);
    buildLongitudinalGroup(root);

    labelsGroup = new THREE.Group();
    root.add(labelsGroup);
  },

  update(nextParams) {
    params = { ...nextParams };
    updateWaveGeometry();
    updateHUDAndReadouts();
    updateLabGraph();
  },

  tick(_elapsed, dt) {
    if (!root) return;
    const safeDt = Number.isFinite(dt) ? Math.min(dt, 0.05) : 0;
    if (!params.paused) {
      simTime += safeDt;
      updateWaveGeometry();
      hudAccum += safeDt;
      if (hudAccum >= 0.16) {
        hudAccum = 0;
        updateHUDAndReadouts();
      }
    }
  },

  getDragHandles() {
    const handles = [];
    if (transTracerHandle && transGroup?.visible) {
      handles.push({ id: 'tracerT', object: transTracerHandle, plane: 'xy', cursor: 'ew-resize' });
    }
    if (longTracerHandle && longGroup?.visible) {
      handles.push({ id: 'tracerL', object: longTracerHandle, plane: 'xy', cursor: 'ew-resize' });
    }
    return handles;
  },

  onDrag(_handleId, worldPos) {
    if (!uiRef) return;
    const clampedX = Math.round(clamp(worldPos.x, -5.0, 5.0) * 10) / 10;
    if (clampedX !== params.tracerX) {
      uiRef.setParams({ tracerX: clampedX });
    }
  },

  dispose(parentGroup) {
    if (root) {
      parentGroup.remove(root);
      disposeObject3D(root);
    }
    root = null;
    uiRef = null;
    transGroup = null;
    longGroup = null;
    labelsGroup = null;
    labelMap.clear();
    transPaddleGroup = null;
    transCrankWheel = null;
    longPistonGroup = null;
    longCrankWheel = null;
    transRibbon = null;
    transBeads = null;
    transEqLine = null;
    transTracerHandle = null;
    transTracerGuide = null;
    transTracerArrow = null;
    corkGroup = null;
    corkGuideLine = null;
    lambdaBracketA = null;
    lambdaBracketB = null;
    lambdaBarLine = null;
    longHelixLine = null;
    longCoils = null;
    longAirMesh = null;
    longEqLine = null;
    longTracerHandle = null;
    longTracerGuide = null;
    longTracerArrow = null;
  },
};
