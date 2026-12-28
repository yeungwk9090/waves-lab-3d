import * as THREE from 'three';
import {
  clamp,
  speedOfSoundAir,
  makeAnodizedMat,
  makeMetalMat,
  makeBrassMat,
  makeEmissiveMat,
  createDynamicWaveRibbon,
  createDynamicLine,
  createDragHandle,
  setDynamicLabel,
  disposeObject3D,
} from '../utils/waveMath.js';

// ─── Constants ───────────────────────────────────────────────────────
const V_SOUND = speedOfSoundAir(20); // ~343.42 m/s at 20 °C
const NUM_MOLECULES = 120;
const WAVE_PTS = 120;
const PIPE_Y = 2.65;

// Vertical water resonance tube geometry bounds
const WT_TOP_Y = 5.35;
const WT_BOT_Y = 0.45;
const WT_HEIGHT = WT_TOP_Y - WT_BOT_Y; // 4.90 world units for 1.25 m total tube
const WT_SCALE = 3.85; // world units per meter of air column (1.20 m -> 4.62 units)

const ICON_SVG = `<svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  <rect x="2.2" y="5.0" width="13.2" height="8.0" rx="1.2" stroke="#94a3b8" />
  <line x1="15.4" y1="5.0" x2="15.4" y2="13.0" stroke="#fbbf24" stroke-width="2.1" />
  <path d="M2.6 6.2Q9 6.6 15.0 9Q9 11.4 2.6 11.8" stroke="#38bdf8" />
  <path d="M2.6 9Q9 6.2 15.0 6.2" stroke="#fbbf24" stroke-dasharray="1.8 1.6" />
</svg>`;

// ─── Module State ────────────────────────────────────────────────────
let state = null;
const _dummy = new THREE.Object3D();
const _tmpCol = new THREE.Color();
const _colCool = new THREE.Color(0x38bdf8);
const _colMid = new THREE.Color(0x93c5fd);
const _colHot = new THREE.Color(0xfbbf24);

function computePhysics(params) {
  const setup = params.setup || 'closed';
  const modeN = clamp(Math.round(Number(params.modeN) || 1), 1, 5);
  const pipeLength = clamp(Number(params.pipeLength) || 0.65, 0.20, 1.20);
  const tubeDiameter = clamp(Number(params.tubeDiameter) || 5.0, 2.0, 10.0); // cm
  const overlay = params.overlay || 'both';
  const paused = Boolean(params.paused);

  const dMeters = tubeDiameter * 0.01;
  const endCorr = 0.3 * dMeters; // Classic cylindrical pipe end correction e = 0.3 d

  let freq = 440;
  let lambda = V_SOUND / freq;
  let harmonicNum = 1;
  let lEff = pipeLength + endCorr;
  let resonance = 1.0;
  let nearestOrder = 1; // 1 = 1st resonance, 2 = 2nd, etc.
  let isResonant = true;
  let kWave = 1;

  if (setup === 'closed') {
    harmonicNum = 2 * modeN - 1; // Odd harmonics only: 1, 3, 5, 7, 9
    lEff = pipeLength + endCorr;
    lambda = (4 * lEff) / harmonicNum;
    freq = V_SOUND / lambda;
    kWave = (2 * Math.PI) / lambda;
  } else if (setup === 'open') {
    harmonicNum = modeN; // All harmonics: 1, 2, 3, 4, 5
    lEff = pipeLength + 2 * endCorr;
    lambda = (2 * lEff) / harmonicNum;
    freq = V_SOUND / lambda;
    kWave = (2 * Math.PI) / lambda;
  } else {
    // Water-level resonance tube (closed at water surface, open at top)
    freq = clamp(Number(params.freq) || 512, 200, 1200);
    lambda = V_SOUND / freq;
    kWave = (2 * Math.PI) / lambda;
    lEff = pipeLength + endCorr;
    const quarterWaves = (4 * lEff) / lambda;
    const nearestOdd = Math.max(1, 2 * Math.round((quarterWaves - 1) / 2) + 1);
    nearestOrder = (nearestOdd + 1) / 2;
    harmonicNum = nearestOdd;
    const detune = Math.abs(quarterWaves - nearestOdd);
    resonance = 1 / (1 + Math.pow(detune / 0.14, 2));
    isResonant = detune < 0.11;
  }

  // Theoretical first resonance length L₁ = λ/4 - e for current frequency
  const l1Theory = Math.max(0.02, lambda * 0.25 - endCorr);

  return {
    setup,
    modeN,
    harmonicNum,
    pipeLength,
    tubeDiameter,
    endCorr,
    lEff,
    freq,
    lambda,
    kWave,
    resonance,
    nearestOrder,
    isResonant,
    l1Theory,
    overlay,
    paused,
  };
}

/**
 * Spatial displacement D(x) and pressure P(x) at physical coordinate x ∈ [0, L]
 * where x = 0 is the open mouth and x = L is the far/water end.
 */
function evalProfiles(x, phys) {
  const { setup, pipeLength, endCorr, kWave } = phys;
  if (setup === 'open') {
    const arg = kWave * (x + endCorr);
    return { D: Math.cos(arg), P: Math.sin(arg) };
  }
  // Closed pipe & water tube: x = L is rigid closed end (D = 0, |P| = 1)
  const arg = kWave * (pipeLength - x);
  return { D: Math.sin(arg), P: Math.cos(arg) };
}

function buildHorizontalPipeRig() {
  const group = new THREE.Group();
  const darkMat = makeAnodizedMat(0x162235, 0.34, 0.78);
  const metalMat = makeMetalMat(0x94a3b8, 0.26, 0.86);
  const brassMat = makeBrassMat(0xd4a950);
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xbce8ff,
    roughness: 0.08,
    metalness: 0.02,
    transmission: 0.78,
    transparent: true,
    opacity: 0.26,
    ior: 1.49,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  // Transparent horizontal acrylic tube (unit length along X via rotation.z = PI/2, scaled dynamically!)
  const tubeGeom = new THREE.CylinderGeometry(1, 1, 1, 32, 1, true);
  tubeGeom.rotateZ(Math.PI / 2);
  const tubeMesh = new THREE.Mesh(tubeGeom, glassMat);
  tubeMesh.position.set(0, PIPE_Y, 0);
  tubeMesh.renderOrder = 8;
  group.add(tubeMesh);

  // Subtle metallic mouth end rings
  const ringGeom = new THREE.TorusGeometry(1, 0.045, 10, 32);
  ringGeom.rotateY(Math.PI / 2);
  const leftRing = new THREE.Mesh(ringGeom, metalMat);
  const rightRing = new THREE.Mesh(ringGeom, metalMat);
  leftRing.position.set(-4, PIPE_Y, 0);
  rightRing.position.set(4, PIPE_Y, 0);
  group.add(leftRing, rightRing);

  // Two anodized support cradles standing on table y = 0
  const makeStand = () => {
    const s = new THREE.Group();
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.16, 1.35), darkMat);
    base.position.y = 0.08;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, PIPE_Y - 0.72, 14), metalMat);
    post.position.y = 0.16 + (PIPE_Y - 0.72) * 0.5;
    const cradle = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 1.2), darkMat);
    cradle.position.y = PIPE_Y - 0.62;
    s.add(base, post, cradle);
    return s;
  };
  const leftStand = makeStand();
  const rightStand = makeStand();
  group.add(leftStand, rightStand);

  // Compact vibrating acoustic loudspeaker at left open mouth
  const speakerGroup = new THREE.Group();
  const spkBox = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.45, 1.45), darkMat);
  spkBox.position.set(-0.65, 0, 0);
  const spkStand = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, PIPE_Y - 0.72, 14), darkMat);
  spkStand.position.set(-0.65, -(PIPE_Y - 0.72) * 0.5 - 0.72, 0);
  const spkBase = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.16, 1.4), darkMat);
  spkBase.position.set(-0.65, -PIPE_Y + 0.08, 0);
  const coneGeom = new THREE.ConeGeometry(0.56, 0.34, 24, 1, true);
  coneGeom.rotateZ(-Math.PI / 2);
  const speakerCone = new THREE.Mesh(
    coneGeom,
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.6, metalness: 0.2, side: THREE.DoubleSide })
  );
  speakerCone.position.set(-0.08, 0, 0);
  const dustCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.16, 14, 14),
    makeEmissiveMat(0x38bdf8, 0.75, 0.3)
  );
  dustCap.position.set(-0.18, 0, 0);
  speakerCone.add(dustCap);
  speakerGroup.add(spkBox, spkStand, spkBase, speakerCone);
  speakerGroup.position.set(-4.6, PIPE_Y, 0);
  group.add(speakerGroup);

  // Removable gleaming brass end-cap stopper (seals right end in Closed mode, parked on bench in Open mode!)
  const stopperGroup = new THREE.Group();
  const plugBody = new THREE.Mesh(new THREE.CylinderGeometry(0.96, 0.96, 0.28, 28), brassMat);
  plugBody.rotation.z = Math.PI / 2;
  const plugFlange = new THREE.Mesh(new THREE.CylinderGeometry(1.08, 1.08, 0.12, 28), brassMat);
  plugFlange.rotation.z = Math.PI / 2;
  plugFlange.position.x = 0.18;
  const plugHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.42, 14), darkMat);
  plugHandle.rotation.z = Math.PI / 2;
  plugHandle.position.x = 0.42;
  stopperGroup.add(plugBody, plugFlange, plugHandle);
  group.add(stopperGroup);

  return { group, tubeMesh, leftRing, rightRing, leftStand, rightStand, speakerGroup, speakerCone, stopperGroup };
}

function buildWaterTubeRig() {
  const group = new THREE.Group();
  const darkMat = makeAnodizedMat(0x162235, 0.35, 0.78);
  const metalMat = makeMetalMat(0x94a3b8, 0.25, 0.88);
  const brassMat = makeBrassMat(0xd4a950);
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xcbe8ff,
    roughness: 0.08,
    metalness: 0.02,
    transmission: 0.78,
    transparent: true,
    opacity: 0.28,
    ior: 1.49,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  // Heavy laboratory retort stand on table
  const base = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.20, 2.4), darkMat);
  base.position.set(-0.4, 0.10, 0);
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 6.2, 14), metalMat);
  rod.position.set(-1.75, 3.2, 0);
  group.add(base, rod);

  // Two bosshead clamps gripping the glass resonance cylinder
  for (const cy of [1.45, 4.35]) {
    const boss = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 0.28), darkMat);
    boss.position.set(-1.75, cy, 0);
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.25, 10), metalMat);
    arm.rotation.z = Math.PI / 2;
    arm.position.set(-1.12, cy, 0);
    const jaw = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.05, 8, 22), darkMat);
    jaw.rotation.x = Math.PI / 2;
    jaw.position.set(0, cy, 0);
    group.add(boss, arm, jaw);
  }

  // Vertical glass resonance tube (outer glass cylinder + solid bottom stopper)
  const glassTube = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, WT_HEIGHT, 30, 1, true), glassMat);
  glassTube.position.set(0, WT_BOT_Y + WT_HEIGHT * 0.5, 0);
  glassTube.renderOrder = 8;
  const botPlug = new THREE.Mesh(new THREE.CylinderGeometry(1.04, 1.04, 0.24, 26), darkMat);
  botPlug.position.set(0, WT_BOT_Y - 0.10, 0);
  const topLip = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.045, 10, 28), metalMat);
  topLip.rotation.x = Math.PI / 2;
  topLip.position.set(0, WT_TOP_Y, 0);
  group.add(glassTube, botPlug, topLip);

  // Graduated centimeter ruler bar beside the tube
  const rulerCanvas = document.createElement('canvas');
  rulerCanvas.width = 96;
  rulerCanvas.height = 512;
  const rctx = rulerCanvas.getContext('2d');
  rctx.fillStyle = '#1e293b';
  rctx.fillRect(0, 0, 96, 512);
  rctx.strokeStyle = '#94a3b8';
  rctx.fillStyle = '#cbd5e1';
  rctx.font = "600 18px 'JetBrains Mono', monospace";
  rctx.textAlign = 'right';
  rctx.textBaseline = 'middle';
  for (let cm = 0; cm <= 120; cm += 5) {
    const y = 14 + (cm / 120) * (512 - 28);
    const major = cm % 20 === 0;
    rctx.beginPath();
    rctx.moveTo(0, y);
    rctx.lineTo(major ? 32 : 18, y);
    rctx.stroke();
    if (major) rctx.fillText(`${cm}`, 88, y);
  }
  const rulerTex = new THREE.CanvasTexture(rulerCanvas);
  rulerTex.colorSpace = THREE.SRGBColorSpace;
  const rulerMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, WT_SCALE * 1.24, 0.06),
    new THREE.MeshStandardMaterial({ map: rulerTex, roughness: 0.55 })
  );
  rulerMesh.position.set(-1.12, WT_TOP_Y - WT_SCALE * 0.60, 0.05);
  group.add(rulerMesh);

  // Translucent sapphire water column inside tube (scaled dynamically!)
  const waterMat = new THREE.MeshPhysicalMaterial({
    color: 0x0284c7,
    emissive: 0x0369a1,
    emissiveIntensity: 0.28,
    roughness: 0.12,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
  });
  const waterCol = new THREE.Mesh(new THREE.CylinderGeometry(0.93, 0.93, 1.0, 26), waterMat);
  waterCol.position.set(0, WT_BOT_Y + 1, 0);
  const meniscusRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.94, 0.045, 10, 28),
    new THREE.MeshBasicMaterial({ color: 0x7dd3fc, toneMapped: false })
  );
  meniscusRing.rotation.x = Math.PI / 2;
  group.add(waterCol, meniscusRing);

  // Inner air-column resonance glow cylinder (lights up bright emerald-gold at resonance!)
  const resGlowMat = new THREE.MeshBasicMaterial({
    color: 0x34d399,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const resGlowMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.91, 0.91, 1.0, 24), resGlowMat);
  group.add(resGlowMesh);

  // Vibrating tuning fork clamped right above the open top mouth
  const forkGroup = new THREE.Group();
  const forkStem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.52, 12), brassMat);
  forkStem.rotation.z = Math.PI / 2;
  forkStem.position.set(-0.88, 0, 0);
  const forkU = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.045, 10, 18, Math.PI), brassMat);
  forkU.rotation.z = Math.PI / 2;
  forkU.position.set(-0.46, 0, 0);
  const prongTop = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.07, 0.10), brassMat);
  prongTop.position.set(0.0, 0.22, 0);
  const prongBot = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.07, 0.10), brassMat);
  prongBot.position.set(0.0, -0.22, 0);
  forkGroup.add(forkStem, forkU, prongTop, prongBot);
  forkGroup.position.set(0.0, WT_TOP_Y + 0.44, 0);
  group.add(forkGroup);

  // External water leveling reservoir bulb + flexible rubber connecting hose
  const resStand = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 4.4, 12), metalMat);
  resStand.position.set(2.45, 2.2, -0.2);
  const resBase = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.14, 1.1), darkMat);
  resBase.position.set(2.45, 0.07, -0.2);
  const bulbGroup = new THREE.Group();
  const bulbGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.34, 1.15, 20), glassMat);
  const bulbWater = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.31, 0.65, 20), waterMat);
  bulbWater.position.y = -0.20;
  bulbGroup.add(bulbGlass, bulbWater);
  bulbGroup.position.set(2.45, 2.6, 0);
  group.add(resStand, resBase, bulbGroup);

  const hoseCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, WT_BOT_Y - 0.12, 0),
    new THREE.Vector3(0.55, 0.18, 0.12),
    new THREE.Vector3(1.85, 0.18, 0.12),
    new THREE.Vector3(2.45, 1.85, 0),
  ]);
  const hoseMesh = new THREE.Mesh(
    new THREE.TubeGeometry(hoseCurve, 28, 0.06, 10, false),
    makeAnodizedMat(0x1e293b, 0.85, 0.1)
  );
  group.add(hoseMesh);

  // Draggable water-level meniscus handle
  const meniscusHandle = createDragHandle(0x38bdf8, 0.26);
  meniscusHandle.position.set(0.95, 2.8, 0);
  group.add(meniscusHandle);

  return {
    group,
    glassTube,
    botPlug,
    topLip,
    waterCol,
    meniscusRing,
    resGlowMesh,
    resGlowMat,
    prongTop,
    prongBot,
    bulbGroup,
    meniscusHandle,
  };
}

function updateHUD(ui, phys) {
  if (!ui?.setHUD) return;
  const { setup, harmonicNum, pipeLength, endCorr, lEff, freq, lambda, isResonant, nearestOrder, paused } = phys;

  let formulaLatex;
  let formulaText;
  let badge;
  let note;

  if (setup === 'closed') {
    formulaLatex = 'f_n = \\frac{n v}{4(L + e)} \\quad (n = 1, 3, 5, \\dots)';
    formulaText = 'fₙ = n v / 4(L + e)   (n = 1, 3, 5, …)';
    badge = { text: `Closed Pipe — Harmonic n = ${harmonicNum} (Odd Only)`, tone: 'good' };
    note = `Displacement Node (DN) = Pressure Antinode (PA) at the brass stopper; Displacement Antinode (DA) = Pressure Node (PN) at x = −e outside the open mouth.`;
  } else if (setup === 'open') {
    formulaLatex = 'f_n = \\frac{n v}{2(L + 2e)} \\quad (n = 1, 2, 3, \\dots)';
    formulaText = 'fₙ = n v / 2(L + 2e)   (n = 1, 2, 3, …)';
    badge = { text: `Open Pipe — Harmonic n = ${harmonicNum} (All Harmonics)`, tone: 'info' };
    note = `Both ends are open (DA / PN) with total end correction 2e = ${(200 * endCorr).toFixed(1)} cm. Open pipes support every integer harmonic n = 1, 2, 3, …`;
  } else {
    formulaLatex = 'L + e = \\frac{(2k - 1)\\lambda}{4}, \\quad e = 0.3d';
    formulaText = 'L + e = (2k − 1) λ / 4,   e = 0.3 d';
    const ordLabel = nearestOrder === 1 ? '1st' : nearestOrder === 2 ? '2nd' : nearestOrder === 3 ? '3rd' : `${nearestOrder}th`;
    badge = isResonant
      ? { text: `${ordLabel} Resonance Hit! (L + e = ${harmonicNum}λ/4)`, tone: 'good' }
      : { text: `Off Resonance — Drag Water Level to Tune`, tone: 'warn' };
    note = `Drag the cyan water-level handle up/down to match L + e = λ/4 (${(lambda * 0.25 - endCorr).toFixed(2)} m) or 3λ/4 (${(lambda * 0.75 - endCorr).toFixed(2)} m). Enable Audio to HEAR the loudness surge!`;
  }

  if (paused) note += ' [Paused]';

  ui.setHUD({
    formulaLatex,
    formulaText,
    badge,
    metrics: [
      { label: 'Frequency f', value: `${freq.toFixed(1)} Hz`, tone: 'accent' },
      { label: 'Wavelength λ', value: `${lambda.toFixed(3)} m`, tone: 'accent' },
      { label: 'Air Column L', value: `${pipeLength.toFixed(2)} m`, tone: 'emerald' },
      { label: 'End Corr. e', value: `${(endCorr * 100).toFixed(2)} cm`, tone: 'amber' },
      { label: 'Effective L_eff', value: `${lEff.toFixed(3)} m` },
      { label: 'Speed v (20 °C)', value: `${V_SOUND.toFixed(1)} m/s` },
    ],
    note,
  });
}

function updateGraph(ui, phys) {
  if (!ui?.setGraph) return;
  const { pipeLength, endCorr, freq, l1Theory, setup } = phys;

  // Mode 1: Displacement & Pressure amplitude envelopes along the air column x ∈ [0, L]
  const dispPts = [];
  const pressPts = [];
  for (let i = 0; i <= 80; i += 1) {
    const x = (i / 80) * pipeLength;
    const { D, P } = evalProfiles(x, phys);
    dispPts.push({ x, y: Math.abs(D) });
    pressPts.push({ x, y: Math.abs(P) });
  }

  // Mode 2: 1st Resonance Length L₁ vs 1/f (slope = v/4, y-intercept = -e!)
  const slope = setup === 'open' ? V_SOUND * 0.5 : V_SOUND * 0.25;
  const intercept = setup === 'open' ? -2 * endCorr : -endCorr;
  const linePts = [];
  for (let i = 0; i <= 40; i += 1) {
    const invF = 0.0005 + (i / 40) * 0.0045;
    linePts.push({ x: invF, y: slope * invF + intercept });
  }
  const curY = setup === 'open' ? Math.max(0.02, phys.lambda * 0.5 - 2 * endCorr) : l1Theory;

  ui.setGraph({
    modes: [
      {
        tabLabel: 'Disp. & Pressure Envelopes',
        title: 'Standing Wave Envelopes Along Air Column',
        subtitle: 'Cyan = Displacement |D(x)|; Amber = Pressure |Δp(x)| (Nodes & Antinodes swap!)',
        xLabel: 'Position from Open Mouth x (m)',
        yLabel: 'Normalized Amplitude',
        xMin: 0,
        xMax: Math.max(0.25, pipeLength),
        yMin: 0,
        yMax: 1.12,
        xTicks: 5,
        yTicks: 4,
        formatX: (v) => v.toFixed(2),
        formatY: (v) => v.toFixed(2),
        series: [
          { points: dispPts, color: '#38bdf8', width: 2.1 },
          { points: pressPts, color: '#fbbf24', width: 2.0, dash: [5, 3] },
        ],
        badgeText: 'DN = PA  |  DA = PN',
      },
      {
        tabLabel: 'L₁ vs 1/f (End Corr.)',
        title: setup === 'open' ? 'Open Pipe L₁ vs 1/f' : 'Closed Pipe Resonance L₁ vs 1/f',
        subtitle: `Linear fit: slope = ${setup === 'open' ? 'v/2' : 'v/4'} = ${slope.toFixed(1)} m/s, y-intercept = ${setup === 'open' ? '−2e' : '−e'}`,
        xLabel: 'Period 1 / f  (s)',
        yLabel: '1st Resonance Length L₁ (m)',
        xMin: 0,
        xMax: 0.005,
        yMin: -0.08,
        yMax: 0.55,
        xTicks: 5,
        yTicks: 5,
        formatX: (v) => (v * 1000).toFixed(1) + 'ms',
        formatY: (v) => v.toFixed(2),
        guides: [{ y: intercept, label: `y-int = ${intercept.toFixed(3)} m`, color: '#fb7185', dash: [3, 3] }],
        series: [{ points: linePts, color: '#34d399', width: 2.1 }],
        currentPoint: { x: clamp(1 / freq, 0.0004, 0.005), y: clamp(curY, -0.05, 0.55), color: '#fbbf24' },
        badgeText: `Slope = ${slope.toFixed(1)} m/s`,
      },
    ],
  });
}

function updateAudio(ui, phys) {
  if (!ui?.audio) return;
  if (phys.paused) {
    ui.audio.setTone({ freq: 440, gain: 0 });
    return;
  }
  const f = clamp(phys.freq, 90, 2200);
  if (phys.setup === 'closed') {
    // Hollow woody closed-pipe timbre: odd overtones only!
    ui.audio.setHarmonics({ f0: f, amps: [1.0, 0.0, 0.34, 0.0, 0.14], gain: 0.42 });
  } else if (phys.setup === 'open') {
    // Bright flute/organ open-pipe timbre: all integer overtones!
    ui.audio.setHarmonics({ f0: f, amps: [1.0, 0.42, 0.22, 0.12, 0.06], gain: 0.42 });
  } else {
    // Water resonance tube: pure tuning-fork tone swelling strongly at resonance!
    const gain = 0.06 + 0.42 * phys.resonance;
    ui.audio.setTone({ freq: f, gain, type: 'sine' });
  }
}

// ─── Experiment Module Export ────────────────────────────────────────
export default {
  id: 'airColumns',
  title: 'Resonance in Air Columns (Open & Closed Pipes)',
  shortTitle: 'Air Column Resonance',
  formulaPreview: 'fₙ = nv / 4L (Closed)',
  description: 'Explore longitudinal air-molecule oscillations and displacement/pressure standing waves in closed pipes, open pipes, and a draggable water-level resonance tube.',
  benchChip: 'Acoustics Bench: v = 343 m/s (20 °C)',
  hideLabTable: false,
  iconSvg: ICON_SVG,
  cameraPreset: {
    pos3D: [0.5, 5.0, 14.6],
    target3D: [0, 2.6, 0],
    view2D: 'side',
    orthoHeight: 8.4,
    target2D: [0, 2.6, 0],
  },
  defaultParams: {
    setup: 'closed',
    modeN: 1,
    freq: 512,
    pipeLength: 0.65,
    tubeDiameter: 5.0,
    overlay: 'both',
    paused: false,
  },
  controls: [
    {
      type: 'segmented',
      key: 'setup',
      label: 'Air Column Apparatus',
      options: [
        { value: 'closed', label: 'Closed Pipe' },
        { value: 'open', label: 'Open Pipe' },
        { value: 'waterTube', label: 'Water Tube' },
      ],
    },
    {
      type: 'range',
      key: 'modeN',
      label: 'Resonant Mode #',
      min: 1,
      max: 5,
      step: 1,
      decimals: 0,
      hint: 'Closed pipe: odd harmonics n = 1, 3, 5, 7, 9; Open pipe: n = 1..5',
      enabledWhen: (p) => p.setup !== 'waterTube',
    },
    {
      type: 'range',
      key: 'freq',
      label: 'Tuning Fork Freq f',
      min: 200,
      max: 1200,
      step: 5,
      unit: 'Hz',
      decimals: 0,
      enabledWhen: (p) => p.setup === 'waterTube',
    },
    {
      type: 'range',
      key: 'pipeLength',
      label: 'Air Column Length L',
      min: 0.20,
      max: 1.20,
      step: 0.01,
      unit: 'm',
      decimals: 2,
      hint: 'In Water Tube mode, drag the cyan meniscus handle directly!',
    },
    {
      type: 'range',
      key: 'tubeDiameter',
      label: 'Tube Diameter d',
      min: 2.0,
      max: 10.0,
      step: 0.5,
      unit: 'cm',
      decimals: 1,
      hint: 'Sets acoustic end correction e = 0.3 d outside open ends',
    },
    {
      type: 'segmented',
      key: 'overlay',
      label: 'Wave Envelope Overlay',
      options: [
        { value: 'displacement', label: 'Displacement' },
        { value: 'pressure', label: 'Pressure' },
        { value: 'both', label: 'Both' },
      ],
    },
    {
      type: 'toggle',
      key: 'paused',
      label: 'Pause Oscillation',
    },
  ],

  init(parentGroup, ui) {
    const root = new THREE.Group();
    root.name = 'airColumnsRoot';
    parentGroup.add(root);

    const pipeRig = buildHorizontalPipeRig();
    const waterRig = buildWaterTubeRig();
    root.add(pipeRig.group, waterRig.group);

    // 120 animated 3D air molecules shared across both setups (zero-GC InstancedMesh!)
    const molGeom = new THREE.SphereGeometry(0.068, 12, 10);
    const molMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.28,
      metalness: 0.15,
      emissive: 0x0c4a6e,
      emissiveIntensity: 0.35,
    });
    const molecules = new THREE.InstancedMesh(molGeom, molMat, NUM_MOLECULES);
    molecules.instanceMatrix.setUsage(THREE.DynamicDrawUsage);

    // Deterministic golden-ratio spiral layout inside tube cross-section so particles look organic & uniform
    const molSeeds = [];
    for (let i = 0; i < NUM_MOLECULES; i += 1) {
      const u = (i + 0.5) / NUM_MOLECULES;
      const angle = i * 2.3999632; // Golden angle
      const rad = 0.20 + 0.62 * Math.sqrt((i * 17) % 23 / 22);
      molSeeds.push({ u, rFrac: rad, ca: Math.cos(angle), sa: Math.sin(angle) });
      _dummy.position.set(0, 0, 0);
      _dummy.updateMatrix();
      molecules.setMatrixAt(i, _dummy.matrix);
      molecules.setColorAt(i, _colMid);
    }
    molecules.instanceMatrix.needsUpdate = true;
    if (molecules.instanceColor) molecules.instanceColor.needsUpdate = true;
    root.add(molecules);

    // Displacement (cyan) & Pressure (amber) wave ribbons + static envelopes
    const dispRibbon = createDynamicWaveRibbon(WAVE_PTS, 0.048, 0x38bdf8, { opacity: 0.94, plane: 'xy' });
    const dispEnvA = createDynamicLine(WAVE_PTS, 0x7dd3fc, 0.42);
    const dispEnvB = createDynamicLine(WAVE_PTS, 0x7dd3fc, 0.42);

    const pressRibbon = createDynamicWaveRibbon(WAVE_PTS, 0.045, 0xfbbf24, { opacity: 0.92, plane: 'xy' });
    const pressEnvA = createDynamicLine(WAVE_PTS, 0xfde68a, 0.42);
    const pressEnvB = createDynamicLine(WAVE_PTS, 0xfde68a, 0.42);

    root.add(dispRibbon, dispEnvA, dispEnvB, pressRibbon, pressEnvA, pressEnvB);

    const makePts = () => Array.from({ length: WAVE_PTS }, () => ({ x: 0, y: 0, z: 0 }));
    const labels = new Map();

    state = {
      root,
      ui,
      pipeRig,
      waterRig,
      molecules,
      molSeeds,
      dispRibbon,
      dispEnvA,
      dispEnvB,
      pressRibbon,
      pressEnvA,
      pressEnvB,
      ptsDisp: makePts(),
      ptsDispA: makePts(),
      ptsDispB: makePts(),
      ptsPress: makePts(),
      ptsPressA: makePts(),
      ptsPressB: makePts(),
      labels,
      phys: computePhysics(this.defaultParams),
      pipeSpan: 7.2,
      pipeRad: 0.62,
      wtRad: 0.46,
      meniscusY: 2.8,
      phase: 0,
    };
  },

  update(params) {
    if (!state) return;
    const phys = computePhysics(params);
    state.phys = phys;

    const { setup, pipeLength, tubeDiameter, overlay, resonance } = phys;
    const isWater = setup === 'waterTube';

    state.pipeRig.group.visible = !isWater;
    state.waterRig.group.visible = isWater;

    const showDisp = overlay === 'displacement' || overlay === 'both';
    const showPress = overlay === 'pressure' || overlay === 'both';
    state.dispRibbon.visible = showDisp;
    state.dispEnvA.visible = showDisp;
    state.dispEnvB.visible = showDisp;
    state.pressRibbon.visible = showPress;
    state.pressEnvA.visible = showPress;
    state.pressEnvB.visible = showPress;

    for (const spr of state.labels.values()) spr.visible = false;

    if (!isWater) {
      // Scale horizontal pipe visibly with length (0.20–1.20 m -> 3.6–9.4 world units) and diameter
      const pipeSpan = 3.2 + (pipeLength / 1.20) * 6.2;
      const pipeRad = 0.44 + ((tubeDiameter - 2.0) / 8.0) * 0.34;
      state.pipeSpan = pipeSpan;
      state.pipeRad = pipeRad;
      const halfL = pipeSpan * 0.5;

      state.pipeRig.tubeMesh.scale.set(pipeSpan, pipeRad, pipeRad);
      state.pipeRig.leftRing.position.set(-halfL, PIPE_Y, 0);
      state.pipeRig.leftRing.scale.setScalar(pipeRad);
      state.pipeRig.rightRing.position.set(halfL, PIPE_Y, 0);
      state.pipeRig.rightRing.scale.setScalar(pipeRad);

      state.pipeRig.leftStand.position.set(-halfL * 0.62, 0, 0);
      state.pipeRig.rightStand.position.set(halfL * 0.62, 0, 0);
      state.pipeRig.speakerGroup.position.set(-halfL - 0.55, PIPE_Y, 0);

      // Position brass end-cap stopper (sealing right end in Closed mode, resting on bench in Open mode!)
      state.pipeRig.stopperGroup.scale.setScalar(pipeRad);
      if (setup === 'closed') {
        state.pipeRig.stopperGroup.position.set(halfL + 0.04, PIPE_Y, 0);
        state.pipeRig.stopperGroup.rotation.set(0, 0, 0);
      } else {
        state.pipeRig.stopperGroup.position.set(halfL + 1.35, pipeRad * 0.95, 1.35);
        state.pipeRig.stopperGroup.rotation.set(0, 0.35, Math.PI / 2);
      }

      // Update static displacement & pressure envelope curves along horizontal pipe
      const envAmp = pipeRad * 0.88;
      for (let i = 0; i < WAVE_PTS; i += 1) {
        const u = i / (WAVE_PTS - 1);
        const xW = -halfL + u * pipeSpan;
        const { D, P } = evalProfiles(u * pipeLength, phys);
        const dA = Math.abs(D) * envAmp;
        const pA = Math.abs(P) * envAmp;
        state.ptsDispA[i].x = xW;
        state.ptsDispA[i].y = PIPE_Y + dA;
        state.ptsDispA[i].z = 0.06;
        state.ptsDispB[i].x = xW;
        state.ptsDispB[i].y = PIPE_Y - dA;
        state.ptsDispB[i].z = 0.06;

        state.ptsPressA[i].x = xW;
        state.ptsPressA[i].y = PIPE_Y + pA;
        state.ptsPressA[i].z = -0.06;
        state.ptsPressB[i].x = xW;
        state.ptsPressB[i].y = PIPE_Y - pA;
        state.ptsPressB[i].z = -0.06;
      }
      state.dispEnvA.setPoints(state.ptsDispA);
      state.dispEnvB.setPoints(state.ptsDispB);
      state.pressEnvA.setPoints(state.ptsPressA);
      state.pressEnvB.setPoints(state.ptsPressB);

      // Labels for ends & legend
      setDynamicLabel(
        state.labels,
        state.root,
        'leftEnd',
        'Open Mouth (DA / PN)',
        new THREE.Vector3(-halfL, PIPE_Y + pipeRad + 0.52, 0),
        { color: '#7dd3fc', scale: 0.0088 }
      );
      setDynamicLabel(
        state.labels,
        state.root,
        'rightEnd',
        setup === 'closed' ? 'Closed Stopper (DN / PA)' : 'Open End (DA / PN)',
        new THREE.Vector3(halfL, PIPE_Y + pipeRad + 0.52, 0),
        { color: setup === 'closed' ? '#fde68a' : '#7dd3fc', scale: 0.0088 }
      );
      setDynamicLabel(
        state.labels,
        state.root,
        'waveKey',
        'Cyan: Displacement   |   Amber: Pressure',
        new THREE.Vector3(0, PIPE_Y - pipeRad - 0.55, 0),
        { color: '#cbd5e1', scale: 0.0082 }
      );
    } else {
      // Water-Level Resonance Tube vertical geometry
      const wtRad = 0.34 + ((tubeDiameter - 2.0) / 8.0) * 0.24;
      state.wtRad = wtRad;
      const airWorldH = clamp(pipeLength * WT_SCALE, 0.72, WT_HEIGHT - 0.32);
      const meniscusY = WT_TOP_Y - airWorldH;
      const waterH = Math.max(0.18, meniscusY - WT_BOT_Y);
      state.meniscusY = meniscusY;

      state.waterRig.glassTube.scale.set(wtRad, 1, wtRad);
      state.waterRig.botPlug.scale.set(wtRad, 1, wtRad);
      state.waterRig.topLip.scale.setScalar(wtRad);

      state.waterRig.waterCol.scale.set(wtRad, waterH, wtRad);
      state.waterRig.waterCol.position.y = WT_BOT_Y + waterH * 0.5;
      state.waterRig.meniscusRing.scale.setScalar(wtRad);
      state.waterRig.meniscusRing.position.y = meniscusY;
      state.waterRig.meniscusHandle.position.set(wtRad + 0.42, meniscusY, 0);

      // Leveling reservoir bulb tracks water level inversely for authentic lab realism
      state.waterRig.bulbGroup.position.y = clamp(meniscusY, 1.3, 4.4);

      // Resonance glow inside air column above water meniscus
      state.waterRig.resGlowMesh.scale.set(wtRad, airWorldH, wtRad);
      state.waterRig.resGlowMesh.position.y = meniscusY + airWorldH * 0.5;
      state.waterRig.resGlowMat.opacity = 0.04 + 0.36 * Math.pow(resonance, 2);
      state.waterRig.resGlowMat.color.setHex(phys.isResonant ? 0x34d399 : 0x38bdf8);

      // Vertical Displacement & Pressure envelopes along the air column (from top mouth x=0 to meniscus x=L)
      const envW = wtRad * (0.45 + 0.72 * resonance);
      for (let i = 0; i < WAVE_PTS; i += 1) {
        const u = i / (WAVE_PTS - 1);
        const yW = WT_TOP_Y - u * airWorldH;
        const { D, P } = evalProfiles(u * pipeLength, phys);
        const dA = Math.abs(D) * envW;
        const pA = Math.abs(P) * envW;
        state.ptsDispA[i].x = dA;
        state.ptsDispA[i].y = yW;
        state.ptsDispA[i].z = 0.06;
        state.ptsDispB[i].x = -dA;
        state.ptsDispB[i].y = yW;
        state.ptsDispB[i].z = 0.06;

        state.ptsPressA[i].x = pA;
        state.ptsPressA[i].y = yW;
        state.ptsPressA[i].z = -0.06;
        state.ptsPressB[i].x = -pA;
        state.ptsPressB[i].y = yW;
        state.ptsPressB[i].z = -0.06;
      }
      state.dispEnvA.setPoints(state.ptsDispA);
      state.dispEnvB.setPoints(state.ptsDispB);
      state.pressEnvA.setPoints(state.ptsPressA);
      state.pressEnvB.setPoints(state.ptsPressB);

      setDynamicLabel(
        state.labels,
        state.root,
        'wtMouth',
        `Tuning Fork (${phys.freq.toFixed(0)} Hz) — Open Mouth`,
        new THREE.Vector3(1.55, WT_TOP_Y + 0.65, 0),
        { color: '#fde68a', scale: 0.0088 }
      );
      setDynamicLabel(
        state.labels,
        state.root,
        'wtLevel',
        `Water Meniscus (L = ${pipeLength.toFixed(2)} m)`,
        new THREE.Vector3(wtRad + 2.15, meniscusY, 0),
        { color: '#7dd3fc', scale: 0.0088 }
      );
    }

    updateHUD(state.ui, phys);
    updateGraph(state.ui, phys);
    updateAudio(state.ui, phys);
  },

  tick(elapsed, dt) {
    if (!state) return;
    const safeDt = Number.isFinite(dt) ? Math.min(Math.max(dt, 0), 0.05) : 0;
    const { setup, paused, freq, pipeLength, overlay, resonance } = state.phys;

    // Readable slow-motion visual phase rate
    const visFreq = 1.0 + 0.0022 * freq;
    if (!paused) {
      state.phase += safeDt * 2 * Math.PI * visFreq;
    }

    const cosW = Math.cos(state.phase);
    const isWater = setup === 'waterTube';
    const showDisp = overlay === 'displacement' || overlay === 'both';
    const showPress = overlay === 'pressure' || overlay === 'both';

    if (!isWater) {
      const halfL = state.pipeSpan * 0.5;
      const pipeRad = state.pipeRad;
      const maxDispWorld = 0.28;

      // Vibrate loudspeaker cone at mouth
      state.pipeRig.speakerCone.position.x = -0.08 + 0.06 * cosW;

      // Update 120 longitudinal 3D air molecules inside horizontal pipe (zero-GC!)
      for (let i = 0; i < NUM_MOLECULES; i += 1) {
        const seed = state.molSeeds[i];
        const xPhys = seed.u * pipeLength;
        const { D, P } = evalProfiles(xPhys, state.phys);
        const xBase = -halfL + seed.u * state.pipeSpan;
        const dx = D * maxDispWorld * cosW;
        const r = seed.rFrac * (pipeRad * 0.86);

        _dummy.position.set(clamp(xBase + dx, -halfL - 0.15, halfL - 0.06), PIPE_Y + r * seed.sa, r * seed.ca);
        const pInst = P * cosW;
        const s = 0.85 + 0.30 * Math.max(0, pInst);
        _dummy.scale.setScalar(s);
        _dummy.updateMatrix();
        state.molecules.setMatrixAt(i, _dummy.matrix);

        // Color air molecules by instantaneous pressure (compression = warm amber, rarefaction = cool cyan)
        if (pInst >= 0) _tmpCol.copy(_colMid).lerp(_colHot, clamp(pInst, 0, 1));
        else _tmpCol.copy(_colMid).lerp(_colCool, clamp(-pInst, 0, 1));
        state.molecules.setColorAt(i, _tmpCol);
      }
      state.molecules.instanceMatrix.needsUpdate = true;
      if (state.molecules.instanceColor) state.molecules.instanceColor.needsUpdate = true;

      // Update animated displacement & pressure ribbons
      const envAmp = pipeRad * 0.88;
      for (let i = 0; i < WAVE_PTS; i += 1) {
        const u = i / (WAVE_PTS - 1);
        const xW = -halfL + u * state.pipeSpan;
        const { D, P } = evalProfiles(u * pipeLength, state.phys);
        state.ptsDisp[i].x = xW;
        state.ptsDisp[i].y = PIPE_Y + D * envAmp * cosW;
        state.ptsDisp[i].z = 0.08;

        state.ptsPress[i].x = xW;
        state.ptsPress[i].y = PIPE_Y + P * envAmp * cosW;
        state.ptsPress[i].z = -0.08;
      }
      if (showDisp) state.dispRibbon.setPoints(state.ptsDisp);
      if (showPress) state.pressRibbon.setPoints(state.ptsPress);
    } else {
      const wtRad = state.wtRad;
      const airWorldH = WT_TOP_Y - state.meniscusY;
      const ampScale = 0.25 + 0.75 * resonance;
      const maxDispWorld = 0.20 * ampScale;

      // Vibrate tuning fork prongs visibly
      const forkVib = 0.045 * Math.sin(state.phase * 2.5);
      state.waterRig.prongTop.position.y = 0.22 + forkVib;
      state.waterRig.prongBot.position.y = -0.22 - forkVib;

      // Update 120 air molecules oscillating vertically inside the air column above water meniscus
      for (let i = 0; i < NUM_MOLECULES; i += 1) {
        const seed = state.molSeeds[i];
        const xPhys = seed.u * pipeLength;
        const { D, P } = evalProfiles(xPhys, state.phys);
        const yBase = WT_TOP_Y - seed.u * airWorldH;
        const dy = -D * maxDispWorld * cosW;
        const r = seed.rFrac * (wtRad * 0.84);

        _dummy.position.set(r * seed.ca, clamp(yBase + dy, state.meniscusY + 0.08, WT_TOP_Y + 0.12), r * seed.sa);
        const pInst = P * cosW * ampScale;
        _dummy.scale.setScalar(0.85 + 0.30 * Math.max(0, pInst));
        _dummy.updateMatrix();
        state.molecules.setMatrixAt(i, _dummy.matrix);

        if (pInst >= 0) _tmpCol.copy(_colMid).lerp(_colHot, clamp(pInst, 0, 1));
        else _tmpCol.copy(_colMid).lerp(_colCool, clamp(-pInst, 0, 1));
        state.molecules.setColorAt(i, _tmpCol);
      }
      state.molecules.instanceMatrix.needsUpdate = true;
      if (state.molecules.instanceColor) state.molecules.instanceColor.needsUpdate = true;

      // Update animated vertical standing wave ribbons inside air column
      const envW = wtRad * (0.45 + 0.72 * resonance);
      for (let i = 0; i < WAVE_PTS; i += 1) {
        const u = i / (WAVE_PTS - 1);
        const yW = WT_TOP_Y - u * airWorldH;
        const { D, P } = evalProfiles(u * pipeLength, state.phys);
        state.ptsDisp[i].x = D * envW * cosW;
        state.ptsDisp[i].y = yW;
        state.ptsDisp[i].z = 0.08;

        state.ptsPress[i].x = P * envW * cosW;
        state.ptsPress[i].y = yW;
        state.ptsPress[i].z = -0.08;
      }
      if (showDisp) state.dispRibbon.setPoints(state.ptsDisp);
      if (showPress) state.pressRibbon.setPoints(state.ptsPress);

      // Gentle pulse on meniscus drag handle
      state.waterRig.meniscusHandle.scale.setScalar(1.0 + 0.07 * Math.sin(elapsed * 4.0));
    }
  },

  getDragHandles() {
    if (!state || state.phys.setup !== 'waterTube') return [];
    return [
      {
        id: 'meniscusHandle',
        object: state.waterRig.meniscusHandle,
        plane: 'xy',
        cursor: 'ns-resize',
      },
    ];
  },

  onDrag(handleId, worldPos) {
    if (!state || handleId !== 'meniscusHandle') return;
    const airH = clamp(WT_TOP_Y - worldPos.y, 0.20 * WT_SCALE, 1.20 * WT_SCALE);
    const nextL = Math.round(clamp(airH / WT_SCALE, 0.20, 1.20) * 100) / 100;
    state.ui.setParams({ pipeLength: nextL });
  },

  dispose(parentGroup) {
    if (!state) return;
    state.ui?.audio?.silence();
    parentGroup.remove(state.root);
    disposeObject3D(state.root);
    state = null;
  },
};
