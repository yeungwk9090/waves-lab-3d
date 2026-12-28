import * as THREE from 'three';
import {
  LAB_CONSTANTS,
  clamp,
  radToDeg,
  makeAnodizedMat,
  makeMetalMat,
  makeBrassMat,
  makeGlassMat,
  createArrow3D,
  createDashedLine,
  createDynamicWaveRibbon,
  createDragHandle,
  setDynamicLabel,
  disposeObject3D,
} from '../utils/waveMath.js';

const X_MIN = -6.0;
const X_MAX = 6.0;
const SPAN = X_MAX - X_MIN;
const AXIS_Y = LAB_CONSTANTS.AXIS_Y;
const NUM_WAVE_PTS = 200;
const NUM_BEADS = 49;
const NUM_AIR = 168;

let root = null;
let uiRef = null;
let params = {};
let simTime = 0;
let hudAccum = 0;

let transGroup = null;
let longGroup = null;
let labelsGroup = null;
const labelMap = new Map();

// Wave visual objects
let mainRibbon = null;
let ghostLine = null;
let ghostPositions = null;
let ropeBeads = null;
let longTube = null;
let longAirMesh = null;
let longCurveRibbon = null;
let longGhostLine = null;
let longGhostPositions = null;

// Propagation direction indicator
let propArrow = null;

// Draggable markers P (amber) and Q (emerald)
let handleP = null;
let handleQ = null;
let pinLineP = null;
let pinLineQ = null;
let velArrowP = null;
let velArrowQ = null;
let dxBracketLine = null;
let dxTickP = null;
let dxTickQ = null;

// Scratch buffers (zero GC in tick)
const wavePts = Array.from({ length: NUM_WAVE_PTS }, () => ({ x: 0, y: 0, z: 0 }));
const airBase = [];
const dummyObj = new THREE.Object3D();
const tmpColor = new THREE.Color();
const colComp = new THREE.Color(0xf59e0b);
const colMid = new THREE.Color(0x38bdf8);
const colRare = new THREE.Color(0x1e3a8a);
const tmpV1 = new THREE.Vector3();
const tmpV2 = new THREE.Vector3();

function createDynamicDashedCurve(numPoints, color, opacity = 0.85) {
  const positions = new Float32Array(numPoints * 3);
  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const mat = new THREE.LineDashedMaterial({
    color,
    dashSize: 0.22,
    gapSize: 0.14,
    transparent: true,
    opacity,
    depthWrite: false,
  });
  const line = new THREE.Line(geom, mat);
  line.frustumCulled = false;
  return { line, positions };
}

function buildBenchRig(parent) {
  const matDark = makeAnodizedMat(0x1a2232, 0.36, 0.78);
  const matMetal = makeMetalMat(0x94a3b8, 0.26, 0.88);
  const matBrass = makeBrassMat();

  // Left & Right precision end-mount posts
  for (const sx of [-1, 1]) {
    const x = sx * 6.35;
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.22, 1.5), matDark);
    base.position.set(x, 0.11, 0);
    base.receiveShadow = true;
    parent.add(base);

    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 3.9, 14), matMetal);
    post.position.set(x, 2.05, 0);
    post.castShadow = true;
    parent.add(post);

    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.26, 16), matBrass);
    collar.position.set(x, AXIS_Y, 0);
    parent.add(collar);
  }

  // Benchtop graduated ruler rail (x = -6 to +6)
  const rail = new THREE.Mesh(new THREE.BoxGeometry(SPAN + 0.6, 0.08, 0.34), matDark);
  rail.position.set(0, 0.04, 0.55);
  parent.add(rail);

  for (let x = -6; x <= 6; x += 0.5) {
    const major = Math.abs(x - Math.round(x)) < 1e-6;
    const tick = new THREE.Mesh(
      new THREE.BoxGeometry(major ? 0.04 : 0.02, 0.025, major ? 0.24 : 0.12),
      major ? matBrass : matMetal
    );
    tick.position.set(x, 0.09, 0.55);
    parent.add(tick);
  }

  // Equilibrium dashed axis line
  const eqLine = createDashedLine(
    new THREE.Vector3(X_MIN, AXIS_Y, 0),
    new THREE.Vector3(X_MAX, AXIS_Y, 0),
    0x64748b,
    0.26,
    0.16,
    0.6
  );
  parent.add(eqLine);

  // Propagation direction arrow at top
  propArrow = createArrow3D(0x38bdf8, 0.05, 0.14, 0.34);
  parent.add(propArrow);
}

function buildWaveVisuals(parent) {
  // Transverse group
  transGroup = new THREE.Group();
  parent.add(transGroup);

  mainRibbon = createDynamicWaveRibbon(NUM_WAVE_PTS, 0.065, 0x38bdf8, { opacity: 0.96, plane: 'xy' });
  transGroup.add(mainRibbon);

  const gObj = createDynamicDashedCurve(NUM_WAVE_PTS, 0xc084fc, 0.85);
  ghostLine = gObj.line;
  ghostPositions = gObj.positions;
  transGroup.add(ghostLine);

  const beadGeom = new THREE.SphereGeometry(0.085, 12, 12);
  const beadMat = new THREE.MeshStandardMaterial({
    color: 0x7dd3fc,
    emissive: 0x0284c7,
    emissiveIntensity: 0.35,
    roughness: 0.28,
    metalness: 0.3,
  });
  ropeBeads = new THREE.InstancedMesh(beadGeom, beadMat, NUM_BEADS);
  ropeBeads.frustumCulled = false;
  transGroup.add(ropeBeads);

  // Longitudinal air-particle column group
  longGroup = new THREE.Group();
  parent.add(longGroup);

  const tubeGeom = new THREE.CylinderGeometry(0.76, 0.76, SPAN, 28, 1, true);
  tubeGeom.rotateZ(Math.PI / 2);
  longTube = new THREE.Mesh(
    tubeGeom,
    makeGlassMat({ color: 0x93c5fd, opacity: 0.22, transmission: 0.85 })
  );
  longTube.position.set(0, AXIS_Y, 0);
  longGroup.add(longTube);

  // End rings for glass column
  const ringMat = makeBrassMat();
  for (const x of [X_MIN, X_MAX]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.77, 0.045, 10, 28), ringMat);
    ring.rotation.y = Math.PI / 2;
    ring.position.set(x, AXIS_Y, 0);
    longGroup.add(ring);
  }

  airBase.length = 0;
  const cols = 42;
  const perCol = 4;
  let idx = 0;
  for (let c = 0; c < cols; c++) {
    const x0 = X_MIN + 0.14 + (c / (cols - 1)) * (SPAN - 0.28);
    for (let j = 0; j < perCol; j++) {
      const ang = (j / perCol) * Math.PI * 2 + (c % 2) * 0.78;
      const r = j % 2 === 0 ? 0.22 : 0.48;
      airBase.push({ x0, dy: Math.cos(ang) * r, dz: Math.sin(ang) * r });
      idx++;
      if (idx >= NUM_AIR) break;
    }
    if (idx >= NUM_AIR) break;
  }

  const airGeom = new THREE.SphereGeometry(0.068, 10, 10);
  const airMat = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
  longAirMesh = new THREE.InstancedMesh(airGeom, airMat, airBase.length);
  longAirMesh.frustumCulled = false;
  longGroup.add(longAirMesh);

  // Overlay s(x) sinusoidal curve and ghost curve in longitudinal mode so students link particles <-> s-x graph
  longCurveRibbon = createDynamicWaveRibbon(NUM_WAVE_PTS, 0.04, 0x38bdf8, { opacity: 0.82, plane: 'xy' });
  longGroup.add(longCurveRibbon);

  const lgObj = createDynamicDashedCurve(NUM_WAVE_PTS, 0xc084fc, 0.78);
  longGhostLine = lgObj.line;
  longGhostPositions = lgObj.positions;
  longGroup.add(longGhostLine);

  // Draggable marker pins P (amber) and Q (emerald)
  handleP = createDragHandle(0xfbbf24, 0.24);
  handleQ = createDragHandle(0x34d399, 0.24);
  parent.add(handleP, handleQ);

  pinLineP = createDashedLine(
    new THREE.Vector3(0, 0.1, 0),
    new THREE.Vector3(0, AXIS_Y, 0),
    0xfbbf24,
    0.16,
    0.12,
    0.72
  );
  pinLineQ = createDashedLine(
    new THREE.Vector3(0, 0.1, 0),
    new THREE.Vector3(0, AXIS_Y, 0),
    0x34d399,
    0.16,
    0.12,
    0.72
  );
  parent.add(pinLineP, pinLineQ);

  velArrowP = createArrow3D(0xfbbf24, 0.046, 0.12, 0.28);
  velArrowQ = createArrow3D(0x34d399, 0.046, 0.12, 0.28);
  parent.add(velArrowP, velArrowQ);

  // Separation Δx bracket near bench base
  dxBracketLine = createDashedLine(
    new THREE.Vector3(-1, 0.45, 0.22),
    new THREE.Vector3(1, 0.45, 0.22),
    0xe2e8f0,
    0.16,
    0.1,
    0.85
  );
  dxTickP = createDashedLine(
    new THREE.Vector3(-1, 0.12, 0.22),
    new THREE.Vector3(-1, 0.45, 0.22),
    0xfbbf24,
    0.1,
    0.06,
    0.8
  );
  dxTickQ = createDashedLine(
    new THREE.Vector3(1, 0.12, 0.22),
    new THREE.Vector3(1, 0.45, 0.22),
    0x34d399,
    0.1,
    0.06,
    0.8
  );
  parent.add(dxBracketLine, dxTickP, dxTickQ);
}

function getWaveKinematics(x, t) {
  const f = Math.max(0.1, params.freq);
  const lam = Math.max(0.5, params.wavelength);
  const A = params.amp;
  const dir = params.direction === 'left' ? -1 : 1;
  const k = (2 * Math.PI) / lam;
  const omega = 2 * Math.PI * f;
  const phase = omega * t - dir * k * x;
  const disp = A * Math.sin(phase);
  const vel = A * omega * Math.cos(phase);
  return { disp, vel, phase, k, omega, dir };
}

function classifyPhase(deltaPhiRad) {
  const degTotal = radToDeg(deltaPhiRad);
  const degMod = ((degTotal % 360) + 360) % 360;
  if (degMod <= 5 || degMod >= 355) return { text: 'In Phase', tone: 'good' };
  if (Math.abs(degMod - 180) <= 5) return { text: 'Antiphase', tone: 'alert' };
  if (Math.abs(degMod - 90) <= 5 || Math.abs(degMod - 270) <= 5) return { text: 'Quadrature (π/2)', tone: 'warn' };
  return { text: 'Out of Phase', tone: 'info' };
}

function formatMotionLabel(vel, isLong) {
  const vMax = Math.max(0.01, params.amp * 2 * Math.PI * params.freq);
  if (Math.abs(vel) < vMax * 0.08) return 'At Rest (Turning)';
  if (isLong) return vel > 0 ? '→ Moving Right' : '← Moving Left';
  return vel > 0 ? '↑ Moving Up' : '↓ Moving Down';
}

function updateHUD() {
  if (!uiRef) return;
  const f = params.freq;
  const lam = params.wavelength;
  const dx = Math.abs(params.xQ - params.xP);
  const dPhi = (2 * Math.PI * dx) / lam;
  const dPhiDeg = radToDeg(dPhi);
  const dPhiPi = (2 * dx) / lam;
  const status = classifyPhase(dPhi);

  const kP = getWaveKinematics(params.xP, simTime);
  const kQ = getWaveKinematics(params.xQ, simTime);
  const isLong = params.waveType === 'longitudinal';

  uiRef.setHUD({
    formulaLatex: '\\Delta\\phi = \\frac{2\\pi\\Delta x}{\\lambda}',
    formulaText: 'Δφ = 2π Δx / λ',
    badge: status,
    metrics: [
      { label: 'Separation Δx', value: `${dx.toFixed(2)} m`, tone: 'accent' },
      { label: 'Phase Diff Δφ', value: `${dPhiPi.toFixed(2)}π rad (${dPhiDeg.toFixed(0)}°)`, tone: 'accent' },
      { label: 'Point P Motion', value: formatMotionLabel(kP.vel, isLong), tone: 'amber' },
      { label: 'Point Q Motion', value: formatMotionLabel(kQ.vel, isLong), tone: 'emerald' },
      { label: 'Wave Speed v', value: `${(f * lam).toFixed(2)} m/s` },
    ],
    note: params.showGhost
      ? 'Purple dashed curve shows t + Δt: wherever the ghost wave sits above the solid wave, particles move UP (or RIGHT for longitudinal).'
      : 'Enable "Next Instant (t + Δt)" to see why particle velocity flips when wave direction reverses.',
  });
}

function updateLabGraph() {
  if (!uiRef) return;
  const f = params.freq;
  const lam = params.wavelength;
  const T = 1 / Math.max(0.1, f);
  const isLong = params.waveType === 'longitudinal';
  const ySym = isLong ? 's' : 'y';

  // Mode 1: Snapshot y-x (or s-x) at current simTime
  const snapPts = [];
  const ghostPts = [];
  const dtGhost = 0.08 * T;
  const samples = 150;
  for (let i = 0; i <= samples; i++) {
    const x = X_MIN + (i / samples) * SPAN;
    snapPts.push({ x, y: getWaveKinematics(x, simTime).disp });
    if (params.showGhost) {
      ghostPts.push({ x, y: getWaveKinematics(x, simTime + dtGhost).disp });
    }
  }
  const kP = getWaveKinematics(params.xP, simTime);
  const kQ = getWaveKinematics(params.xQ, simTime);

  const snapSeries = [{ points: snapPts, color: '#38bdf8', width: 2.2 }];
  if (params.showGhost) {
    snapSeries.push({ points: ghostPts, color: '#c084fc', width: 1.5, dash: [4, 3] });
  }

  // Mode 2: History y-t for BOTH P (amber) and Q (emerald) over 2 periods
  const tSpan = 2 * T;
  const pHist = [];
  const qHist = [];
  for (let i = 0; i <= samples; i++) {
    const t = (i / samples) * tSpan;
    pHist.push({ x: t, y: getWaveKinematics(params.xP, t).disp });
    qHist.push({ x: t, y: getWaveKinematics(params.xQ, t).disp });
  }
  const dx = Math.abs(params.xQ - params.xP);
  const dPhiPi = (2 * dx) / lam;

  uiRef.setGraph({
    modes: [
      {
        tabLabel: `Snapshot ${ySym}–x`,
        title: `Wave Profile (${ySym}–x Snapshot)`,
        subtitle: `Amber = P (${params.xP.toFixed(1)} m) · Emerald = Q (${params.xQ.toFixed(1)} m)`,
        xLabel: 'Position x (m)',
        yLabel: isLong ? 'Displacement s (m)' : 'Displacement y (m)',
        xMin: X_MIN,
        xMax: X_MAX,
        yMin: -1.35,
        yMax: 1.35,
        xTicks: 6,
        yTicks: 4,
        formatX: (v) => v.toFixed(0),
        formatY: (v) => v.toFixed(1),
        series: snapSeries,
        guides: [
          { x: params.xP, label: 'P', color: '#fbbf24' },
          { x: params.xQ, label: 'Q', color: '#34d399' },
        ],
        scatter: [
          { x: params.xP, y: kP.disp, r: 5.2, color: '#fbbf24' },
          { x: params.xQ, y: kQ.disp, r: 5.2, color: '#34d399' },
        ],
        badgeText: `Direction: ${params.direction === 'left' ? '← -x' : '→ +x'}`,
      },
      {
        tabLabel: `History ${ySym}–t`,
        title: `Particle History (${ySym}–t for P & Q)`,
        subtitle: `2 periods (T = ${T.toFixed(2)} s) · Phase lag Δφ = ${dPhiPi.toFixed(2)}π rad`,
        xLabel: 'Time t (s)',
        yLabel: isLong ? 'Displacement s (m)' : 'Displacement y (m)',
        xMin: 0,
        xMax: tSpan,
        yMin: -1.35,
        yMax: 1.35,
        xTicks: 4,
        yTicks: 4,
        formatX: (v) => v.toFixed(2),
        formatY: (v) => v.toFixed(1),
        series: [
          { points: pHist, color: '#fbbf24', width: 2.2 },
          { points: qHist, color: '#34d399', width: 2.0, dash: [5, 3] },
        ],
        guides: [{ x: T, label: `T = ${T.toFixed(2)} s`, color: '#38bdf8' }],
        badgeText: `Δφ = ${dPhiPi.toFixed(2)}π rad`,
      },
    ],
  });
}

function updateSceneGeometry() {
  if (!root) return;
  const isLong = params.waveType === 'longitudinal';
  const f = params.freq;
  const lam = params.wavelength;
  const T = 1 / Math.max(0.1, f);
  const dtGhost = 0.08 * T;
  const k = (2 * Math.PI) / lam;
  const omega = 2 * Math.PI * f;
  const aLongVis = Math.min(params.amp * 0.42, 0.7 / k);

  transGroup.visible = !isLong;
  longGroup.visible = isLong;

  // Propagation direction arrow at top
  if (params.direction === 'left') {
    propArrow.setEndpoints(tmpV1.set(1.5, 3.85, 0), tmpV2.set(-1.5, 3.85, 0), 0.95, 0x38bdf8);
  } else {
    propArrow.setEndpoints(tmpV1.set(-1.5, 3.85, 0), tmpV2.set(1.5, 3.85, 0), 0.95, 0x38bdf8);
  }
  setDynamicLabel(
    labelMap,
    labelsGroup,
    'propDir',
    params.direction === 'left' ? 'Wave travels ← (-x)' : 'Wave travels → (+x)',
    tmpV1.set(0, 4.22, 0),
    { color: '#7dd3fc', borderColor: 'rgba(56,189,248,0.45)', fontSize: 26, scale: 0.009 }
  );

  // Update curves & particles
  for (let i = 0; i < NUM_WAVE_PTS; i++) {
    const x = X_MIN + (i / (NUM_WAVE_PTS - 1)) * SPAN;
    const st = getWaveKinematics(x, simTime);
    const stNext = getWaveKinematics(x, simTime + dtGhost);
    wavePts[i].x = x;
    wavePts[i].y = AXIS_Y + st.disp;
    wavePts[i].z = 0;

    if (!isLong) {
      ghostPositions[i * 3] = x;
      ghostPositions[i * 3 + 1] = AXIS_Y + stNext.disp;
      ghostPositions[i * 3 + 2] = -0.04;
    } else {
      longGhostPositions[i * 3] = x;
      longGhostPositions[i * 3 + 1] = AXIS_Y + stNext.disp;
      longGhostPositions[i * 3 + 2] = 0.82;
    }
  }

  if (!isLong) {
    mainRibbon.setPoints(wavePts, 1.0);
    ghostLine.visible = Boolean(params.showGhost);
    if (ghostLine.visible) {
      ghostLine.geometry.attributes.position.needsUpdate = true;
      ghostLine.computeLineDistances();
    }
    for (let i = 0; i < NUM_BEADS; i++) {
      const x = X_MIN + (i / (NUM_BEADS - 1)) * SPAN;
      const st = getWaveKinematics(x, simTime);
      dummyObj.position.set(x, AXIS_Y + st.disp, 0);
      dummyObj.scale.setScalar(1);
      dummyObj.updateMatrix();
      ropeBeads.setMatrixAt(i, dummyObj.matrix);
    }
    ropeBeads.instanceMatrix.needsUpdate = true;
  } else {
    // Overlay s-x curve in front of glass tube
    for (let i = 0; i < NUM_WAVE_PTS; i++) wavePts[i].z = 0.8;
    longCurveRibbon.setPoints(wavePts, 0.9);
    longGhostLine.visible = Boolean(params.showGhost);
    if (longGhostLine.visible) {
      longGhostLine.geometry.attributes.position.needsUpdate = true;
      longGhostLine.computeLineDistances();
    }

    for (let i = 0; i < airBase.length; i++) {
      const b = airBase[i];
      const st = getWaveKinematics(b.x0, simTime);
      const sx = aLongVis * Math.sin(st.phase);
      // Local compression density proportional to -ds/dx = dir * k * A * cos(phase)
      const comp = st.dir * Math.cos(st.phase);
      dummyObj.position.set(b.x0 + sx, AXIS_Y + b.dy, b.dz);
      dummyObj.scale.setScalar(1 + comp * 0.18);
      dummyObj.updateMatrix();
      longAirMesh.setMatrixAt(i, dummyObj.matrix);

      if (comp >= 0) tmpColor.copy(colMid).lerp(colComp, comp);
      else tmpColor.copy(colMid).lerp(colRare, -comp);
      longAirMesh.setColorAt(i, tmpColor);
    }
    longAirMesh.instanceMatrix.needsUpdate = true;
    if (longAirMesh.instanceColor) longAirMesh.instanceColor.needsUpdate = true;
  }

  // Update Markers P and Q + velocity arrows
  const kP = getWaveKinematics(params.xP, simTime);
  const kQ = getWaveKinematics(params.xQ, simTime);
  const vNorm = Math.max(0.5, params.amp * omega);

  const pxPos = isLong ? params.xP + aLongVis * Math.sin(kP.phase) : params.xP;
  const pyPos = isLong ? AXIS_Y : AXIS_Y + kP.disp;
  const pzPos = isLong ? 0.82 : 0.1;

  const qxPos = isLong ? params.xQ + aLongVis * Math.sin(kQ.phase) : params.xQ;
  const qyPos = isLong ? AXIS_Y : AXIS_Y + kQ.disp;
  const qzPos = isLong ? 0.82 : 0.1;

  handleP.position.set(pxPos, pyPos, pzPos);
  handleQ.position.set(qxPos, qyPos, qzPos);

  pinLineP.setEndpoints(tmpV1.set(params.xP, 0.1, 0), tmpV2.set(params.xP, pyPos, 0));
  pinLineQ.setEndpoints(tmpV1.set(params.xQ, 0.1, 0), tmpV2.set(params.xQ, qyPos, 0));

  const lenP = clamp(kP.vel / vNorm, -1, 1) * 1.05;
  const lenQ = clamp(kQ.vel / vNorm, -1, 1) * 1.05;

  if (!isLong) {
    velArrowP.setEndpoints(tmpV1.set(pxPos, pyPos, 0.16), tmpV2.set(pxPos, pyPos + lenP, 0.16), 1.0, 0xfbbf24);
    velArrowQ.setEndpoints(tmpV1.set(qxPos, qyPos, 0.16), tmpV2.set(qxPos, qyPos + lenQ, 0.16), 1.0, 0x34d399);
  } else {
    velArrowP.setEndpoints(tmpV1.set(pxPos, pyPos + 0.35, 0.86), tmpV2.set(pxPos + lenP, pyPos + 0.35, 0.86), 1.0, 0xfbbf24);
    velArrowQ.setEndpoints(tmpV1.set(qxPos, qyPos - 0.35, 0.86), tmpV2.set(qxPos + lenQ, qyPos - 0.35, 0.86), 1.0, 0x34d399);
  }

  // Labels for P, Q, and Δx bracket
  setDynamicLabel(
    labelMap,
    labelsGroup,
    'labelP',
    'P',
    tmpV1.set(pxPos, pyPos + (pyPos >= AXIS_Y ? 0.48 : -0.48), pzPos + 0.15),
    { color: '#fcd34d', borderColor: 'rgba(251,191,36,0.65)', fontSize: 30, scale: 0.0095 }
  );
  setDynamicLabel(
    labelMap,
    labelsGroup,
    'labelQ',
    'Q',
    tmpV1.set(qxPos, qyPos + (qyPos >= AXIS_Y ? 0.48 : -0.48), qzPos + 0.15),
    { color: '#6ee7b7', borderColor: 'rgba(52,211,153,0.65)', fontSize: 30, scale: 0.0095 }
  );

  const dx = Math.abs(params.xQ - params.xP);
  const showDx = dx >= 0.15;
  dxBracketLine.visible = showDx;
  dxTickP.visible = showDx;
  dxTickQ.visible = showDx;
  if (showDx) {
    dxBracketLine.setEndpoints(tmpV1.set(params.xP, 0.48, 0.25), tmpV2.set(params.xQ, 0.48, 0.25));
    dxTickP.setEndpoints(tmpV1.set(params.xP, 0.1, 0.25), tmpV2.set(params.xP, 0.48, 0.25));
    dxTickQ.setEndpoints(tmpV1.set(params.xQ, 0.1, 0.25), tmpV2.set(params.xQ, 0.48, 0.25));
    setDynamicLabel(
      labelMap,
      labelsGroup,
      'dxLabel',
      `Δx = ${dx.toFixed(1)} m`,
      tmpV1.set((params.xP + params.xQ) * 0.5, 0.78, 0.3),
      { color: '#e2e8f0', borderColor: 'rgba(148,163,184,0.45)', fontSize: 25, scale: 0.009 }
    );
  } else if (labelMap.has('dxLabel')) {
    labelMap.get('dxLabel').visible = false;
  }
}

export default {
  id: 'waveGraphs',
  title: 'Wave Graphs (y–x vs. y–t) & Phase',
  shortTitle: 'Wave Graphs & Phase',
  formulaPreview: 'Δφ = 2πΔx / λ',
  description:
    'Connect spatial waveform snapshots (y–x) to particle histories (y–t), predict particle velocity with the t+Δt ghost wave, and compare phase difference Δφ between two markers P and Q.',
  benchChip: 'Wave Bench: -6 to +6 m',
  hideLabTable: false,
  iconSvg: `<svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="2" y1="9" x2="16" y2="9" stroke-dasharray="2 2"/><path d="M2 9c1.8-5 3.6-5 5.4 0s3.6 5 5.4 0 2.2-3.5 3.2-2.5"/><circle cx="5.2" cy="5.2" r="1.6" fill="currentColor"/><circle cx="11.2" cy="12.6" r="1.6"/></svg>`,
  cameraPreset: {
    pos3D: [0.2, 4.4, 14.8],
    target3D: [0, AXIS_Y, 0],
    view2D: 'side',
    orthoHeight: 8.2,
    target2D: [0, AXIS_Y, 0],
  },
  defaultParams: {
    direction: 'right',
    waveType: 'transverse',
    freq: 0.6,
    wavelength: 4.0,
    amp: 0.85,
    xP: -1.5,
    xQ: 0.5,
    showGhost: true,
    paused: false,
  },
  controls: [
    {
      type: 'segmented',
      key: 'direction',
      label: 'Propagation Direction',
      options: [
        { value: 'right', label: 'Right (+x)' },
        { value: 'left', label: 'Left (-x)' },
      ],
    },
    {
      type: 'segmented',
      key: 'waveType',
      label: 'Wave Type',
      options: [
        { value: 'transverse', label: 'Transverse' },
        { value: 'longitudinal', label: 'Longitudinal' },
      ],
    },
    { type: 'range', key: 'freq', label: 'Frequency f', min: 0.2, max: 2.0, step: 0.05, unit: 'Hz', decimals: 2 },
    { type: 'range', key: 'wavelength', label: 'Wavelength λ', min: 2.0, max: 8.0, step: 0.1, unit: 'm', decimals: 1 },
    { type: 'range', key: 'amp', label: 'Amplitude A', min: 0.3, max: 1.2, step: 0.05, unit: 'm', decimals: 2 },
    {
      type: 'range',
      key: 'xP',
      label: 'Marker P Position',
      min: -5.5,
      max: 5.5,
      step: 0.1,
      unit: 'm',
      decimals: 1,
      hint: 'Drag amber pin P directly in 3D',
    },
    {
      type: 'range',
      key: 'xQ',
      label: 'Marker Q Position',
      min: -5.5,
      max: 5.5,
      step: 0.1,
      unit: 'm',
      decimals: 1,
      hint: 'Drag emerald pin Q directly in 3D',
    },
    {
      type: 'toggle',
      key: 'showGhost',
      label: 'Next Instant (t + Δt)',
      hint: 'Dashed ghost wave reveals instantaneous velocity direction',
    },
    { type: 'toggle', key: 'paused', label: 'Pause Animation' },
  ],

  init(parentGroup, ui) {
    uiRef = ui;
    simTime = 0;
    hudAccum = 0;
    root = new THREE.Group();
    root.name = 'waveGraphsRoot';
    parentGroup.add(root);

    buildBenchRig(root);
    buildWaveVisuals(root);

    labelsGroup = new THREE.Group();
    root.add(labelsGroup);
  },

  update(nextParams) {
    params = { ...nextParams };
    updateSceneGeometry();
    updateHUD();
    updateLabGraph();
  },

  tick(_elapsed, dt) {
    if (!root) return;
    const safeDt = Number.isFinite(dt) ? Math.min(dt, 0.05) : 0;
    if (!params.paused) {
      simTime += safeDt;
      updateSceneGeometry();
      hudAccum += safeDt;
      if (hudAccum >= 0.16) {
        hudAccum = 0;
        updateHUD();
      }
    }
  },

  getDragHandles() {
    const out = [];
    if (handleP) out.push({ id: 'P', object: handleP, plane: 'xy', cursor: 'ew-resize' });
    if (handleQ) out.push({ id: 'Q', object: handleQ, plane: 'xy', cursor: 'ew-resize' });
    return out;
  },

  onDrag(handleId, worldPos) {
    if (!uiRef) return;
    const clampedX = Math.round(clamp(worldPos.x, -5.5, 5.5) * 10) / 10;
    if (handleId === 'P' && clampedX !== params.xP) {
      uiRef.setParams({ xP: clampedX });
    } else if (handleId === 'Q' && clampedX !== params.xQ) {
      uiRef.setParams({ xQ: clampedX });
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
    mainRibbon = null;
    ghostLine = null;
    ghostPositions = null;
    ropeBeads = null;
    longTube = null;
    longAirMesh = null;
    longCurveRibbon = null;
    longGhostLine = null;
    longGhostPositions = null;
    propArrow = null;
    handleP = null;
    handleQ = null;
    pinLineP = null;
    pinLineQ = null;
    velArrowP = null;
    velArrowQ = null;
    dxBracketLine = null;
    dxTickP = null;
    dxTickQ = null;
  },
};
