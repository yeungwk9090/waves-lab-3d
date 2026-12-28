import * as THREE from 'three';
import {
  LAB_CONSTANTS, clamp, lerp, wavelengthToRGB,
  makeAnodizedMat, makeMetalMat, makeBrassMat, makeGlassMat, makeEmissiveMat,
  createArrow3D, createDynamicWaveRibbon, createTextSprite, setDynamicLabel, disposeObject3D,
} from '../utils/waveMath.js';

const C_VACUUM = 2.99792458e8; // m/s
const H_PLANCK = 6.62607015e-34; // J s
const EV_JOULES = 1.602176634e-19; // J / eV

const BANDS = [
  {
    id: 'radio',
    label: 'Radio',
    fullName: 'Radio Waves',
    minLogF: 6.0,
    maxLogF: 9.0,
    defaultLogF: 7.5,
    colorHex: 0xef4444,
    cssColor: '#ef4444',
    scaleName: 'Building (~10 m)',
    scaleShort: 'Building',
    freqRangeText: '10⁶–10⁹',
    lambdaRangeText: '300–0.3',
    atmosphere: 'Transparent (Radio Window)',
    note: 'Broadcast radio, TV, Wi-Fi & radio astronomy · Non-ionising.',
  },
  {
    id: 'micro',
    label: 'Micro',
    fullName: 'Microwaves',
    minLogF: 9.0,
    maxLogF: 11.5,
    defaultLogF: 10.0,
    colorHex: 0xf97316,
    cssColor: '#f97316',
    scaleName: 'Coin (~3 cm)',
    scaleShort: 'Coin',
    freqRangeText: '10⁹–3×10¹¹',
    lambdaRangeText: '0.3–10⁻³',
    atmosphere: 'Mostly Transparent (H₂O bands)',
    note: 'Satellite links, radar & microwave ovens · Causes dielectric heating.',
  },
  {
    id: 'ir',
    label: 'IR',
    fullName: 'Infrared (IR)',
    minLogF: 11.5,
    maxLogF: 14.63,
    defaultLogF: 13.5,
    colorHex: 0xfb7185,
    cssColor: '#fb7185',
    scaleName: 'Pinhead (~10 μm)',
    scaleShort: 'Pinhead',
    freqRangeText: '3×10¹¹–4.3×10¹⁴',
    lambdaRangeText: '10⁻³–7×10⁻⁷',
    atmosphere: 'Partially Absorbed (CO₂/H₂O)',
    note: 'Thermal cameras, remote controls & optical fibres · Surface heating.',
  },
  {
    id: 'visible',
    label: 'Visible',
    fullName: 'Visible Light',
    minLogF: 14.63,
    maxLogF: 14.90,
    defaultLogF: 14.74,
    colorHex: 0x34d399,
    cssColor: '#34d399',
    scaleName: 'Bacterium (~0.5 μm)',
    scaleShort: 'Bacterium',
    freqRangeText: '4.3–7.9×10¹⁴',
    lambdaRangeText: '700–380 nm',
    atmosphere: 'Transparent (Optical Window)',
    note: 'Human vision, photosynthesis & lasers · High-power beams risk eye injury.',
  },
  {
    id: 'uv',
    label: 'UV',
    fullName: 'Ultraviolet (UV)',
    minLogF: 14.90,
    maxLogF: 16.5,
    defaultLogF: 15.6,
    colorHex: 0xa855f7,
    cssColor: '#a855f7',
    scaleName: 'Virus (~80 nm)',
    scaleShort: 'Virus',
    freqRangeText: '7.9×10¹⁴–3×10¹⁶',
    lambdaRangeText: '380–10 nm',
    atmosphere: 'Absorbed by Ozone Layer (O₃)',
    note: 'Sterilisation, fluorescence & vitamin D · Causes sunburn & DNA damage.',
  },
  {
    id: 'xray',
    label: 'X-ray',
    fullName: 'X-Rays',
    minLogF: 16.5,
    maxLogF: 19.0,
    defaultLogF: 17.8,
    colorHex: 0x38bdf8,
    cssColor: '#38bdf8',
    scaleName: 'Atom (~0.5 nm)',
    scaleShort: 'Atom',
    freqRangeText: '3×10¹⁶–10¹⁹',
    lambdaRangeText: '10⁻⁸–3×10⁻¹¹',
    atmosphere: 'Blocked by Upper Atmosphere',
    note: 'Medical radiography, CT scans & crystallography · Ionising radiation.',
  },
  {
    id: 'gamma',
    label: 'Gamma',
    fullName: 'Gamma Rays (γ)',
    minLogF: 19.0,
    maxLogF: 20.01,
    defaultLogF: 19.5,
    colorHex: 0xc084fc,
    cssColor: '#c084fc',
    scaleName: 'Nucleus (~10 fm)',
    scaleShort: 'Nucleus',
    freqRangeText: '10¹⁹–10²⁰+',
    lambdaRangeText: '< 3×10⁻¹¹',
    atmosphere: 'Blocked by Atmosphere',
    note: 'Nuclear decay, radiotherapy & cosmic bursts · Deeply penetrating & ionising.',
  },
];

function getBandForLogFreq(logF) {
  for (const b of BANDS) {
    if (logF >= b.minLogF && logF < b.maxLogF) return b;
  }
  return logF < BANDS[0].minLogF ? BANDS[0] : BANDS[BANDS.length - 1];
}

function formatSci(val, unit = '') {
  if (!Number.isFinite(val) || val <= 0) return `0 ${unit}`.trim();
  if (val >= 0.01 && val < 1000) {
    const dec = val >= 100 ? 1 : val >= 10 ? 2 : 3;
    return `${val.toFixed(dec)}${unit ? ' ' + unit : ''}`;
  }
  const exp = Math.floor(Math.log10(val));
  const mant = val / Math.pow(10, exp);
  const supMap = { '-': '⁻', '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹' };
  const expStr = String(exp).split('').map((ch) => supMap[ch] || ch).join('');
  return `${mant.toFixed(2)}×10${expStr}${unit ? ' ' + unit : ''}`;
}

function formatWavelengthNice(meters) {
  if (meters >= 1) return formatSci(meters, 'm');
  if (meters >= 1e-2) return `${(meters * 100).toFixed(2)} cm`;
  if (meters >= 1e-3) return `${(meters * 1000).toFixed(2)} mm`;
  if (meters >= 1e-6) return `${(meters * 1e6).toFixed(2)} μm`;
  if (meters >= 1e-9) return `${(meters * 1e9).toFixed(1)} nm`;
  if (meters >= 1e-12) return `${(meters * 1e12).toFixed(2)} pm`;
  return `${(meters * 1e15).toFixed(1)} fm`;
}

function formatEnergyNice(eV) {
  if (eV >= 1e6) return `${(eV / 1e6).toFixed(2)} MeV`;
  if (eV >= 1e3) return `${(eV / 1e3).toFixed(2)} keV`;
  if (eV >= 0.1) return `${eV.toFixed(2)} eV`;
  if (eV >= 1e-3) return `${(eV * 1e3).toFixed(2)} meV`;
  return formatSci(eV, 'eV');
}

function createSpectrumBarTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#0b1220';
  ctx.fillRect(0, 0, 1024, 160);

  const padX = 20;
  const barW = 1024 - padX * 2;
  const toX = (logF) => padX + ((logF - 6) / 14) * barW;

  // Draw colored segments for all 7 bands
  for (const b of BANDS) {
    const x1 = toX(b.minLogF);
    const x2 = toX(Math.min(20, b.maxLogF));
    if (b.id === 'visible') {
      const grad = ctx.createLinearGradient(x1, 0, x2, 0);
      grad.addColorStop(0.0, '#ef4444');
      grad.addColorStop(0.22, '#f59e0b');
      grad.addColorStop(0.45, '#22c55e');
      grad.addColorStop(0.7, '#38bdf8');
      grad.addColorStop(1.0, '#8b5cf6');
      ctx.fillStyle = grad;
      ctx.fillRect(x1, 22, Math.max(8, x2 - x1), 72);
    } else {
      ctx.fillStyle = b.cssColor;
      ctx.globalAlpha = 0.72;
      ctx.fillRect(x1, 22, Math.max(2, x2 - x1), 72);
      ctx.globalAlpha = 1.0;
    }

    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x1, 22);
    ctx.lineTo(x1, 94);
    ctx.stroke();

    // Band label centered
    const midX = (x1 + x2) / 2;
    ctx.fillStyle = '#f8fafc';
    ctx.font = b.id === 'visible' ? "700 15px 'Inter', sans-serif" : "700 20px 'Inter', sans-serif";
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (b.id === 'visible') {
      ctx.fillText('VIS', midX, 58);
    } else {
      ctx.fillText(b.label.toUpperCase(), midX, 58);
    }
  }

  // Border around bar
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.55)';
  ctx.lineWidth = 2;
  ctx.strokeRect(padX, 22, barW, 72);

  // Frequency log ticks below bar
  ctx.fillStyle = '#cbd5e1';
  ctx.font = "600 18px 'JetBrains Mono', monospace";
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  for (let lf = 6; lf <= 20; lf += 2) {
    const x = toX(lf);
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.65)';
    ctx.beginPath();
    ctx.moveTo(x, 94);
    ctx.lineTo(x, 108);
    ctx.stroke();
    ctx.fillText(`10^${lf}`, x, 114);
  }

  // Direction legend on top
  ctx.fillStyle = '#94a3b8';
  ctx.font = "600 13px 'Inter', sans-serif";
  ctx.textAlign = 'left';
  ctx.fillText('← Longer λ · Lower Energy', padX, 4);
  ctx.textAlign = 'right';
  ctx.fillText('Shorter λ · Higher Energy →', 1024 - padX, 4);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function buildScaleObjects() {
  const map = new Map();

  // 1. Radio: Skyscraper Building
  const bldg = new THREE.Group();
  const tower = new THREE.Mesh(
    new THREE.BoxGeometry(0.52, 1.05, 0.42),
    makeAnodizedMat(0x334155, 0.4, 0.6)
  );
  tower.position.y = 0.525;
  const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.03, 0.34, 8), makeMetalMat(0x94a3b8));
  spire.position.y = 1.22;
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 10), makeEmissiveMat(0xef4444, 1.4));
  beacon.position.y = 1.4;
  bldg.add(tower, spire, beacon);
  const winMat = makeEmissiveMat(0xfef08a, 0.8);
  const winGeom = new THREE.BoxGeometry(0.08, 0.06, 0.44);
  for (let row = 0; row < 4; row++) {
    for (let col = -1; col <= 1; col++) {
      const w = new THREE.Mesh(winGeom, winMat);
      w.position.set(col * 0.14, 0.22 + row * 0.21, 0);
      bldg.add(w);
    }
  }
  map.set('radio', bldg);

  // 2. Micro: Metallic Coin
  const coin = new THREE.Group();
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.08, 28), makeBrassMat(0xf59e0b));
  disc.rotation.x = Math.PI / 2;
  disc.position.y = 0.55;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.025, 10, 28), makeBrassMat(0xfde68a));
  rim.position.set(0, 0.55, 0.04);
  coin.add(disc, rim);
  map.set('micro', coin);

  // 3. IR: Sewing Pin with Red Pinhead
  const pin = new THREE.Group();
  const needle = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.88, 12), makeMetalMat(0xe2e8f0, 0.2, 0.95));
  needle.rotation.x = Math.PI;
  needle.position.y = 0.46;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 18, 18), makeEmissiveMat(0xfb7185, 0.55, 0.2));
  head.position.y = 0.96;
  pin.add(needle, head);
  map.set('ir', pin);

  // 4. Visible: Rod Bacterium
  const bact = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.46, 10, 18), makeEmissiveMat(0x34d399, 0.45, 0.3));
  body.rotation.z = Math.PI / 4;
  body.position.y = 0.56;
  const flag1 = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.018, 8, 20, Math.PI * 1.2), makeEmissiveMat(0x6ee7b7, 0.6));
  flag1.position.set(-0.34, 0.34, 0);
  bact.add(body, flag1);
  map.set('visible', bact);

  // 5. UV: Icosahedral Virus Capsid
  const virus = new THREE.Group();
  const capsid = new THREE.Mesh(new THREE.IcosahedronGeometry(0.36, 0), makeEmissiveMat(0xa855f7, 0.65, 0.25));
  capsid.position.y = 0.58;
  const wire = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.39, 0),
    new THREE.MeshBasicMaterial({ color: 0xe9d5ff, wireframe: true })
  );
  wire.position.y = 0.58;
  virus.add(capsid, wire);
  map.set('uv', virus);

  // 6. X-ray: Bohr Atom
  const atom = new THREE.Group();
  const nuc = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 16), makeEmissiveMat(0x38bdf8, 1.2));
  nuc.position.y = 0.58;
  atom.add(nuc);
  const orbMat = new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.75 });
  const orbGeom = new THREE.TorusGeometry(0.42, 0.015, 8, 36);
  const eMat = makeEmissiveMat(0xfef08a, 1.4);
  const eGeom = new THREE.SphereGeometry(0.045, 10, 10);
  for (let i = 0; i < 3; i++) {
    const ring = new THREE.Mesh(orbGeom, orbMat);
    ring.position.y = 0.58;
    ring.rotation.set(Math.PI / 3, (i * Math.PI) / 3, 0);
    const elec = new THREE.Mesh(eGeom, eMat);
    elec.position.set(0.42, 0, 0);
    ring.add(elec);
    atom.add(ring);
  }
  map.set('xray', atom);

  // 7. Gamma: Atomic Nucleus Cluster
  const nucleus = new THREE.Group();
  const pMat = makeEmissiveMat(0xf43f5e, 0.85, 0.25);
  const nMat = makeEmissiveMat(0x60a5fa, 0.75, 0.25);
  const sphGeom = new THREE.SphereGeometry(0.11, 12, 12);
  const offsets = [
    [0, 0, 0], [0.16, 0.08, 0.04], [-0.15, 0.1, -0.05], [0.06, -0.15, 0.1],
    [-0.1, -0.12, -0.12], [0.12, 0.14, -0.12], [-0.14, -0.04, 0.14], [0.0, 0.17, 0.1],
    [0.14, -0.1, -0.1], [-0.02, -0.17, 0.0],
  ];
  offsets.forEach(([ox, oy, oz], idx) => {
    const s = new THREE.Mesh(sphGeom, idx % 2 === 0 ? pMat : nMat);
    s.position.set(ox, 0.58 + oy, oz);
    nucleus.add(s);
  });
  map.set('gamma', nucleus);

  return map;
}

const NUM_WAVE_PTS = 160;
const NUM_ARROWS = 33;
const WAVE_X_MIN = -6.0;
const WAVE_X_MAX = 6.0;
const WAVE_AXIS_Y = 3.25;
const FIELD_AMP = 1.25;
const BAR_Y = 0.72;
const BAR_Z = 1.65;
const BAR_W = 11.2;

let root = null;
let uiRef = null;
let state = null;
let prevBand = null;
let prevLogFreq = null;
let simPhase = 0;

// Scene dynamic refs
let eRibbon = null;
let bRibbon = null;
let eFillMesh = null;
let bFillMesh = null;
let eArrows = [];
let bArrows = [];
let ePts = [];
let bPts = [];
let cursorGroup = null;
let mediumBlock = null;
let scaleHolder = null;
let scaleObjects = null;
let labels = new Map();
let cachedEColorHex = 0x38bdf8;

const tmpP1 = new THREE.Vector3();
const tmpP2 = new THREE.Vector3();

function getActiveWaveColorHex(logFreq, band) {
  if (band.id === 'visible') {
    const f = Math.pow(10, logFreq);
    const lambdaNm = (C_VACUUM / f) * 1e9;
    return wavelengthToRGB(lambdaNm).hex;
  }
  return 0x38bdf8;
}

function getActiveWaveColorCss(logFreq, band) {
  if (band.id === 'visible') {
    const f = Math.pow(10, logFreq);
    const lambdaNm = (C_VACUUM / f) * 1e9;
    return wavelengthToRGB(lambdaNm).css;
  }
  return '#38bdf8';
}

function updateWaveGeometry() {
  if (!state || !eRibbon || !bRibbon) return;
  const { logFreq, refractiveIndex, showVectors } = state;
  const eColorHex = cachedEColorHex;

  // Visual spatial cycles increase smoothly across the EM spectrum AND compress with refractive index n
  const normLog = clamp((logFreq - 6) / 14, 0, 1);
  const baseCycles = lerp(1.15, 4.6, normLog);
  const cycles = baseCycles * refractiveIndex;
  const span = WAVE_X_MAX - WAVE_X_MIN;
  const kVis = (2 * Math.PI * cycles) / span;

  eRibbon.setColor(eColorHex);
  eFillMesh.material.color.setHex(eColorHex);

  const eFillArr = eFillMesh.geometry.attributes.position.array;
  const bFillArr = bFillMesh.geometry.attributes.position.array;

  for (let i = 0; i < NUM_WAVE_PTS; i++) {
    const u = i / (NUM_WAVE_PTS - 1);
    const x = WAVE_X_MIN + u * span;
    const val = FIELD_AMP * Math.sin(kVis * (x - WAVE_X_MIN) - simPhase);

    ePts[i].x = x;
    ePts[i].y = WAVE_AXIS_Y + val;
    ePts[i].z = 0;

    bPts[i].x = x;
    bPts[i].y = WAVE_AXIS_Y;
    bPts[i].z = val;

    const idx = i * 6;
    // Vertical E envelope strip (axis <-> crest)
    eFillArr[idx] = x;
    eFillArr[idx + 1] = WAVE_AXIS_Y;
    eFillArr[idx + 2] = 0;
    eFillArr[idx + 3] = x;
    eFillArr[idx + 4] = WAVE_AXIS_Y + val;
    eFillArr[idx + 5] = 0;

    // Horizontal B envelope strip (axis <-> crest in Z)
    bFillArr[idx] = x;
    bFillArr[idx + 1] = WAVE_AXIS_Y;
    bFillArr[idx + 2] = 0;
    bFillArr[idx + 3] = x;
    bFillArr[idx + 4] = WAVE_AXIS_Y;
    bFillArr[idx + 5] = val;
  }

  eRibbon.setPoints(ePts);
  bRibbon.setPoints(bPts);
  eFillMesh.geometry.attributes.position.needsUpdate = true;
  bFillMesh.geometry.attributes.position.needsUpdate = true;

  for (let i = 0; i < NUM_ARROWS; i++) {
    const u = (i + 0.5) / NUM_ARROWS;
    const x = WAVE_X_MIN + u * span;
    const val = FIELD_AMP * Math.sin(kVis * (x - WAVE_X_MIN) - simPhase);

    if (!showVectors) {
      eArrows[i].visible = false;
      bArrows[i].visible = false;
      continue;
    }

    tmpP1.set(x, WAVE_AXIS_Y, 0);
    tmpP2.set(x, WAVE_AXIS_Y + val, 0);
    eArrows[i].setEndpoints(tmpP1, tmpP2, 0.92, eColorHex);

    tmpP1.set(x, WAVE_AXIS_Y, 0);
    tmpP2.set(x, WAVE_AXIS_Y, val);
    bArrows[i].setEndpoints(tmpP1, tmpP2, 0.92, 0xfb7185);
  }
}

function drawPreviewSpectrum(ctx, w, h, logFreq, n, band) {
  ctx.fillStyle = '#060c18';
  ctx.fillRect(0, 0, w, h);

  const padX = 12;
  const barW = w - padX * 2;
  const toX = (lf) => padX + clamp((lf - 6) / 14, 0, 1) * barW;

  // Header text
  ctx.fillStyle = '#94a3b8';
  ctx.font = "600 9px 'JetBrains Mono', monospace";
  ctx.textAlign = 'left';
  ctx.fillText('EM SPECTRUM (log₁₀ f)', padX, 13);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#7dd3fc';
  ctx.fillText(`n = ${n.toFixed(2)}`, w - padX, 13);

  // Spectrum ribbon
  const barY = 20;
  const barH = 26;
  for (const b of BANDS) {
    const x1 = toX(b.minLogF);
    const x2 = toX(Math.min(20, b.maxLogF));
    if (b.id === 'visible') {
      const grad = ctx.createLinearGradient(x1, 0, x2, 0);
      grad.addColorStop(0, '#ef4444');
      grad.addColorStop(0.35, '#22c55e');
      grad.addColorStop(0.7, '#38bdf8');
      grad.addColorStop(1, '#a855f7');
      ctx.fillStyle = grad;
    } else {
      ctx.fillStyle = b.cssColor;
    }
    ctx.globalAlpha = b.id === band.id ? 0.95 : 0.45;
    ctx.fillRect(x1, barY, Math.max(2, x2 - x1), barH);
    ctx.globalAlpha = 1;
  }
  ctx.strokeStyle = 'rgba(148,163,184,0.45)';
  ctx.lineWidth = 1;
  ctx.strokeRect(padX, barY, barW, barH);

  // Active cursor needle
  const curX = toX(logFreq);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(curX, barY - 3);
  ctx.lineTo(curX, barY + barH + 5);
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(curX, barY - 4);
  ctx.lineTo(curX - 4, barY - 9);
  ctx.lineTo(curX + 4, barY - 9);
  ctx.closePath();
  ctx.fill();

  // Atmospheric transmission strip
  const atmY = 56;
  const atmH = 26;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
  ctx.fillRect(padX, atmY, barW, atmH);

  ctx.beginPath();
  ctx.moveTo(padX, atmY + atmH);
  for (let i = 0; i <= 120; i++) {
    const lf = 6 + (i / 120) * 14;
    // Approximate Earth atmospheric transmission windows (Radio + Optical + narrow IR)
    let trans = 0.04;
    if (lf >= 7.2 && lf <= 10.6) {
      trans = 0.92 * Math.exp(-Math.pow((lf - 8.9) / 2.2, 6));
    } else if (lf >= 14.3 && lf <= 14.95) {
      trans = 0.88 * Math.exp(-Math.pow((lf - 14.68) / 0.25, 2));
    } else if (lf >= 12.8 && lf <= 14.3) {
      trans = 0.25 + 0.2 * Math.sin((lf - 12.8) * 9);
    }
    const px = toX(lf);
    const py = atmY + atmH - clamp(trans, 0.03, 0.95) * (atmH - 4);
    ctx.lineTo(px, py);
  }
  ctx.lineTo(padX + barW, atmY + atmH);
  ctx.closePath();
  ctx.fillStyle = 'rgba(56, 189, 248, 0.28)';
  ctx.fill();
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Cursor line across atmospheric window
  ctx.strokeStyle = 'rgba(255,255,255,0.6)';
  ctx.setLineDash([2, 2]);
  ctx.beginPath();
  ctx.moveTo(curX, atmY);
  ctx.lineTo(curX, atmY + atmH);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = '#94a3b8';
  ctx.font = "500 8.5px 'Inter', sans-serif";
  ctx.textAlign = 'left';
  ctx.fillText('Atmospheric Transmission Windows', padX + 4, atmY + 9);

  // Info summary box at bottom
  const boxY = 92;
  ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
  ctx.beginPath();
  ctx.roundRect(padX, boxY, barW, 74, 6);
  ctx.fill();
  ctx.stroke();

  const f = Math.pow(10, logFreq);
  const v = C_VACUUM / n;
  const lambda = v / f;
  const energyEv = (H_PLANCK * f) / EV_JOULES;

  ctx.fillStyle = getActiveWaveColorCss(logFreq, band);
  ctx.font = "700 11px 'Inter', sans-serif";
  ctx.textAlign = 'left';
  ctx.fillText(band.fullName, padX + 8, boxY + 16);

  ctx.fillStyle = '#e2e8f0';
  ctx.font = "600 9.5px 'JetBrains Mono', monospace";
  ctx.fillText(`Scale: ${band.scaleName}`, padX + 8, boxY + 33);
  ctx.fillStyle = '#cbd5e1';
  ctx.fillText(`λ = ${formatWavelengthNice(lambda)}`, padX + 8, boxY + 48);
  ctx.fillStyle = '#fbbf24';
  ctx.fillText(`E = ${formatEnergyNice(energyEv)}`, padX + 124, boxY + 48);
  ctx.fillStyle = '#94a3b8';
  ctx.font = "500 8.5px 'Inter', sans-serif";
  ctx.fillText(`Atm: ${band.atmosphere}`, padX + 8, boxY + 64);
}

export default {
  id: 'emWaveSpectrum',
  title: 'EM Waves (E ⊥ B) & Spectrum Explorer',
  shortTitle: 'EM Waves & Spectrum',
  formulaPreview: 'c = fλ, E ⊥ B ⊥ v',
  description:
    'Visualise mutually perpendicular oscillating electric (E) and magnetic (B) fields travelling at c/n across the entire electromagnetic spectrum from radio waves to gamma rays.',
  benchChip: 'EM Spectrum: 10⁶ to 10²⁰ Hz',
  hideLabTable: false,
  iconSvg: `<svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <line x1="1.5" y1="9" x2="16.5" y2="9" stroke-opacity="0.45"/>
    <path d="M2 9 C4 2.5, 6 2.5, 8 9 S12 15.5, 14 9"/>
    <path d="M2 9 C4 6.5, 6 6.5, 8 9 S12 11.5, 14 9" stroke-dasharray="1.8 1.6"/>
    <polyline points="14.5,7.2 16.5,9 14.5,10.8"/>
  </svg>`,
  cameraPreset: {
    pos3D: [5.6, 6.2, 13.8],
    target3D: [0, 2.35, 0.2],
    view2D: 'side',
    orthoHeight: 9.8,
    target2D: [0, 2.35, 0],
  },
  defaultParams: {
    band: 'visible',
    logFreq: 14.74,
    refractiveIndex: 1.0,
    showVectors: true,
    paused: false,
  },
  controls: [
    {
      type: 'segmented',
      key: 'band',
      label: 'EM Spectrum Band',
      options: BANDS.map((b) => ({ value: b.id, label: b.label })),
    },
    {
      type: 'range',
      key: 'logFreq',
      label: 'Log Frequency log₁₀(f)',
      min: 6.0,
      max: 20.0,
      step: 0.02,
      decimals: 2,
      unit: 'log Hz',
      hint: 'Continuously sweeps f from 1 MHz (Radio) to 10²⁰ Hz (Gamma)',
    },
    {
      type: 'range',
      key: 'refractiveIndex',
      label: 'Refractive Index n',
      min: 1.0,
      max: 2.4,
      step: 0.02,
      decimals: 2,
      hint: 'Vacuum = 1.00 · Water = 1.33 · Glass = 1.50 · Diamond = 2.40',
    },
    {
      type: 'toggle',
      key: 'showVectors',
      label: 'Show E & B Field Arrows',
    },
    {
      type: 'toggle',
      key: 'paused',
      label: 'Pause Animation',
    },
  ],

  init(parentGroup, ui) {
    uiRef = ui;
    prevBand = null;
    prevLogFreq = null;
    simPhase = 0;
    labels = new Map();
    eArrows = [];
    bArrows = [];
    ePts = Array.from({ length: NUM_WAVE_PTS }, () => ({ x: 0, y: WAVE_AXIS_Y, z: 0 }));
    bPts = Array.from({ length: NUM_WAVE_PTS }, () => ({ x: 0, y: WAVE_AXIS_Y, z: 0 }));

    root = new THREE.Group();
    parentGroup.add(root);

    const anodizedMat = makeAnodizedMat(0x1e293b, 0.38, 0.78);
    const metalMat = makeMetalMat(0x94a3b8, 0.25, 0.88);

    // ─── Left EM Waveguide Emitter & Right Absorber Pedestals ────────
    for (const side of [-1, 1]) {
      const xPos = side * 6.55;
      const base = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.22, 1.4), anodizedMat);
      base.position.set(xPos, 0.11, 0);
      base.castShadow = true;

      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, WAVE_AXIS_Y - 0.22, 16), metalMat);
      post.position.set(xPos, 0.22 + (WAVE_AXIS_Y - 0.22) / 2, 0);

      const housing = new THREE.Mesh(new THREE.BoxGeometry(0.85, 1.05, 1.05), anodizedMat);
      housing.position.set(xPos, WAVE_AXIS_Y, 0);
      housing.castShadow = true;

      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.36, 0.045, 12, 24),
        makeEmissiveMat(side < 0 ? 0x38bdf8 : 0x34d399, 0.9)
      );
      ring.rotation.y = Math.PI / 2;
      ring.position.set(xPos - side * 0.44, WAVE_AXIS_Y, 0);

      root.add(base, post, housing, ring);
    }

    // Propagation Axis Rod (+X)
    const axisRod = new THREE.Mesh(
      new THREE.CylinderGeometry(0.028, 0.028, WAVE_X_MAX - WAVE_X_MIN + 0.4, 12),
      makeMetalMat(0x64748b, 0.4, 0.7)
    );
    axisRod.rotation.z = Math.PI / 2;
    axisRod.position.set(0, WAVE_AXIS_Y, 0);
    root.add(axisRod);

    // Poynting velocity vector v = E × B along +X
    const vArrow = createArrow3D(0x34d399, 0.055, 0.17, 0.46);
    vArrow.setEndpoints(
      new THREE.Vector3(3.4, WAVE_AXIS_Y + 1.65, 0),
      new THREE.Vector3(5.8, WAVE_AXIS_Y + 1.65, 0),
      0.95,
      0x34d399
    );
    root.add(vArrow);

    // Orthogonal E-B-v Triad Reference near emitter
    const triadOrigin = new THREE.Vector3(-5.6, WAVE_AXIS_Y, 0);
    const eRef = createArrow3D(0x38bdf8, 0.032, 0.095, 0.25);
    eRef.setEndpoints(triadOrigin, new THREE.Vector3(-5.6, WAVE_AXIS_Y + 1.55, 0), 0.7, 0x38bdf8);
    const bRef = createArrow3D(0xfb7185, 0.032, 0.095, 0.25);
    bRef.setEndpoints(triadOrigin, new THREE.Vector3(-5.6, WAVE_AXIS_Y, 1.55), 0.7, 0xfb7185);
    root.add(eRef, bRef);

    // Static clean triad labels
    const lblE = createTextSprite('E (Electric Field)', { color: '#7dd3fc', fontSize: 26, scale: 0.0095 });
    lblE.position.set(-5.1, WAVE_AXIS_Y + 1.85, 0);
    const lblB = createTextSprite('B (Magnetic Field)', { color: '#fda4af', fontSize: 26, scale: 0.0095 });
    lblB.position.set(-5.1, WAVE_AXIS_Y - 0.25, 1.95);
    const lblV = createTextSprite('v = c / n (E ⊥ B ⊥ v)', { color: '#6ee7b7', fontSize: 26, scale: 0.0095 });
    lblV.position.set(4.5, WAVE_AXIS_Y + 2.05, 0);
    root.add(lblE, lblB, lblV);

    // Translucent Dielectric Medium Block (shown when n > 1.02)
    mediumBlock = new THREE.Mesh(
      new THREE.BoxGeometry(WAVE_X_MAX - WAVE_X_MIN - 0.2, 3.0, 2.9),
      makeGlassMat({ color: 0x38bdf8, opacity: 0.16, transmission: 0.55, roughness: 0.12 })
    );
    mediumBlock.position.set(0, WAVE_AXIS_Y, 0);
    mediumBlock.visible = false;
    root.add(mediumBlock);

    // ─── Dynamic E and B Wave Ribbons & Shaded Plane Envelopes ───────
    eRibbon = createDynamicWaveRibbon(NUM_WAVE_PTS, 0.055, 0x38bdf8, { plane: 'xy', opacity: 0.98 });
    bRibbon = createDynamicWaveRibbon(NUM_WAVE_PTS, 0.055, 0xfb7185, { plane: 'xz', opacity: 0.98 });
    root.add(eRibbon, bRibbon);

    const stripIndices = [];
    for (let i = 0; i < NUM_WAVE_PTS - 1; i++) {
      const a = i * 2;
      stripIndices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }

    const eFillGeom = new THREE.BufferGeometry();
    eFillGeom.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NUM_WAVE_PTS * 2 * 3), 3));
    eFillGeom.setIndex(stripIndices);
    eFillMesh = new THREE.Mesh(
      eFillGeom,
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.16,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    eFillMesh.frustumCulled = false;

    const bFillGeom = new THREE.BufferGeometry();
    bFillGeom.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NUM_WAVE_PTS * 2 * 3), 3));
    bFillGeom.setIndex(stripIndices);
    bFillMesh = new THREE.Mesh(
      bFillGeom,
      new THREE.MeshBasicMaterial({
        color: 0xfb7185,
        transparent: true,
        opacity: 0.16,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    bFillMesh.frustumCulled = false;
    root.add(eFillMesh, bFillMesh);

    // Pre-allocated vector arrow pools (zero GC in tick!)
    for (let i = 0; i < NUM_ARROWS; i++) {
      const ea = createArrow3D(0x38bdf8, 0.025, 0.075, 0.2);
      const ba = createArrow3D(0xfb7185, 0.025, 0.075, 0.2);
      eArrows.push(ea);
      bArrows.push(ba);
      root.add(ea, ba);
    }

    // ─── Floating 3D EM Spectrum Band Bar ────────────────────────────
    const barGroup = new THREE.Group();
    barGroup.position.set(-1.1, BAR_Y, BAR_Z);
    barGroup.rotation.x = -0.32;

    const barFrame = new THREE.Mesh(
      new THREE.BoxGeometry(BAR_W + 0.26, 1.52, 0.16),
      makeAnodizedMat(0x0f172a, 0.45, 0.72)
    );
    const barTex = createSpectrumBarTexture();
    const barFace = new THREE.Mesh(
      new THREE.PlaneGeometry(BAR_W, 1.38),
      new THREE.MeshBasicMaterial({ map: barTex, toneMapped: false })
    );
    barFace.position.z = 0.09;
    barGroup.add(barFrame, barFace);

    // Two sleek support feet onto the lab table
    for (const sx of [-4.2, 4.2]) {
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.6, 0.42), anodizedMat);
      foot.position.set(-1.1 + sx, 0.3, BAR_Z - 0.1);
      root.add(foot);
    }

    // Sliding glowing indicator cursor on the EM Spectrum Bar
    cursorGroup = new THREE.Group();
    const cursorRing = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 1.56, 0.24),
      new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: false, transparent: true, opacity: 0.92, toneMapped: false })
    );
    const cursorGlow = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 1.72, 0.28),
      makeEmissiveMat(0x38bdf8, 1.8)
    );
    cursorGroup.add(cursorRing, cursorGlow);
    cursorGroup.position.set(0, 0, 0.04);
    barGroup.add(cursorGroup);
    root.add(barGroup);

    // ─── Wavelength Scale Object Pedestal (Front-Right of Bench) ─────
    const pedX = 6.0;
    const pedZ = 2.05;
    const pedBase = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.85, 0.26, 24), anodizedMat);
    pedBase.position.set(pedX, 0.13, pedZ);
    const pedRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.74, 0.03, 10, 32),
      makeEmissiveMat(0x38bdf8, 0.9)
    );
    pedRing.rotation.x = Math.PI / 2;
    pedRing.position.set(pedX, 0.27, pedZ);
    root.add(pedBase, pedRing);

    scaleHolder = new THREE.Group();
    scaleHolder.position.set(pedX, 0.28, pedZ);
    scaleObjects = buildScaleObjects();
    for (const obj of scaleObjects.values()) {
      obj.visible = false;
      scaleHolder.add(obj);
    }
    root.add(scaleHolder);
  },

  update(params) {
    if (!root) return;

    // Bidirectional band <-> logFreq sync without infinite recursion
    const bandChanged = prevBand !== null && params.band !== prevBand;
    const freqChanged = prevLogFreq !== null && Math.abs(params.logFreq - prevLogFreq) > 1e-4;

    if (bandChanged && !freqChanged) {
      const targetBand = BANDS.find((b) => b.id === params.band) || BANDS[3];
      prevBand = targetBand.id;
      prevLogFreq = targetBand.defaultLogF;
      uiRef?.setParams({ logFreq: targetBand.defaultLogF });
      return;
    }

    const activeBand = getBandForLogFreq(params.logFreq);
    prevLogFreq = params.logFreq;
    prevBand = activeBand.id;
    if (activeBand.id !== params.band) {
      uiRef?.setParams({ band: activeBand.id });
      return;
    }

    state = { ...params };
    const { logFreq, refractiveIndex } = state;
    cachedEColorHex = getActiveWaveColorHex(logFreq, activeBand);

    const f = Math.pow(10, logFreq);
    const v = C_VACUUM / refractiveIndex;
    const lambda = v / f;
    const energyEv = (H_PLANCK * f) / EV_JOULES;

    // Position indicator cursor on 3D EM Spectrum Bar
    if (cursorGroup) {
      const innerSpan = BAR_W * ((1024 - 40) / 1024);
      const u = clamp((logFreq - 6) / 14, 0, 1);
      cursorGroup.position.x = (u - 0.5) * innerSpan;
    }

    // Dielectric glass block visual
    if (mediumBlock) {
      const inMedium = refractiveIndex > 1.02;
      mediumBlock.visible = inMedium;
      if (inMedium) {
        mediumBlock.material.opacity = clamp(0.10 + (refractiveIndex - 1.0) * 0.12, 0.1, 0.28);
        setDynamicLabel(
          labels,
          root,
          'mediumLbl',
          `Medium n = ${refractiveIndex.toFixed(2)} (v = ${(v / 1e8).toFixed(2)}×10⁸ m/s)`,
          new THREE.Vector3(0, WAVE_AXIS_Y + 1.85, 0),
          { color: '#bae6fd', fontSize: 25, scale: 0.009 }
        );
      } else if (labels.has('mediumLbl')) {
        labels.get('mediumLbl').visible = false;
      }
    }

    // Active 3D physical scale comparison object
    if (scaleObjects) {
      for (const [id, obj] of scaleObjects.entries()) {
        obj.visible = id === activeBand.id;
      }
      setDynamicLabel(
        labels,
        root,
        'scaleLbl',
        `Scale: ${activeBand.scaleName}`,
        new THREE.Vector3(6.0, 1.92, 2.05),
        { color: '#fde68a', fontSize: 24, scale: 0.009 }
      );
    }

    updateWaveGeometry();

    // Update HUD
    const mediumTag =
      refractiveIndex <= 1.01
        ? 'Vacuum (c)'
        : refractiveIndex <= 1.38
          ? 'Water-like'
          : refractiveIndex <= 1.65
            ? 'Glass-like'
            : 'High-n Crystal';

    uiRef?.setHUD({
      formulaLatex:
        refractiveIndex > 1.01
          ? `v = \\frac{c}{n} = f\\lambda,\\quad E = hf`
          : `c = f\\lambda = 3.00\\times 10^8\\text{ m/s},\\quad E = hf`,
      formulaText: 'c = fλ = 3.00×10⁸ m/s, E = hf',
      badge: {
        text: `${activeBand.fullName} · ${mediumTag}`,
        tone: activeBand.id === 'xray' || activeBand.id === 'gamma' ? 'warn' : activeBand.id === 'visible' ? 'good' : 'info',
      },
      metrics: [
        { label: 'EM Band', value: activeBand.fullName, tone: 'accent' },
        { label: 'Frequency f', value: formatSci(f, 'Hz'), tone: 'accent' },
        { label: 'Wavelength λ', value: formatWavelengthNice(lambda), tone: 'emerald' },
        { label: 'Speed v = c/n', value: `${(v / 1e8).toFixed(2)}×10⁸ m/s`, tone: 'amber' },
        { label: 'Photon Energy E', value: formatEnergyNice(energyEv), tone: 'rose' },
      ],
      note: `${activeBand.note} Scale: ${activeBand.scaleName}.`,
    });

    // Update PiP Preview Card
    uiRef?.setImagePreview({
      title: 'EM Spectrum Scale Card',
      badge: activeBand.label,
      badgeTone: activeBand.id === 'visible' ? 'real' : 'virtual',
      caption: `λ ≈ ${formatWavelengthNice(lambda)} · ${activeBand.scaleShort}`,
      draw: (ctx, w, h) => drawPreviewSpectrum(ctx, w, h, logFreq, refractiveIndex, activeBand),
    });

    // Update Log-Log Lab Graph: log10(lambda) vs log10(f)
    const logC = Math.log10(C_VACUUM);
    const logV = Math.log10(v);
    const vacPoints = [];
    const medPoints = [];
    for (let lf = 6; lf <= 20; lf += 0.5) {
      vacPoints.push({ x: lf, y: logC - lf });
      medPoints.push({ x: lf, y: logV - lf });
    }
    const series = [
      {
        points: vacPoints,
        color: '#94a3b8',
        width: 1.5,
        dash: refractiveIndex > 1.02 ? [4, 3] : null,
      },
    ];
    if (refractiveIndex > 1.02) {
      series.push({
        points: medPoints,
        color: '#38bdf8',
        width: 2.2,
      });
    } else {
      series[0].color = '#38bdf8';
      series[0].width = 2.2;
    }

    uiRef?.setGraph({
      title: 'Log-Log EM Dispersion: log₁₀(λ) vs log₁₀(f)',
      subtitle: 'Exact slope −1 across all 7 EM bands (λ = v / f)',
      xLabel: 'log₁₀(f / Hz)',
      yLabel: 'log₁₀(λ / m)',
      xMin: 6,
      xMax: 20,
      yMin: -12,
      yMax: 3,
      xTicks: 7,
      yTicks: 5,
      formatX: (x) => x.toFixed(0),
      formatY: (y) => y.toFixed(0),
      badgeText: `Slope = −1 (v = ${(v / 1e8).toFixed(2)}×10⁸ m/s)`,
      guides: [
        { x: 9.0, label: 'Micro', color: 'rgba(249,115,22,0.45)', dash: [2, 3] },
        { x: 14.74, label: 'Vis', color: 'rgba(52,211,153,0.75)', dash: [3, 3] },
        { x: 16.5, label: 'X-ray', color: 'rgba(56,189,248,0.45)', dash: [2, 3] },
      ],
      series,
      currentPoint: {
        x: logFreq,
        y: Math.log10(lambda),
        color: getActiveWaveColorCss(logFreq, activeBand),
      },
      table: {
        title: 'Electromagnetic Spectrum Summary',
        headers: ['Band', 'f (Hz)', 'λ (m)', 'Scale'],
        rows: BANDS.map((b) => [
          { text: b.label, tone: b.id === activeBand.id ? 'accent' : '' },
          b.freqRangeText,
          b.lambdaRangeText,
          b.scaleShort,
        ]),
      },
    });
  },

  tick(elapsed, dt) {
    if (!state || !root) return;
    const safeDt = Number.isFinite(dt) ? Math.min(dt, 0.05) : 0;

    if (!state.paused) {
      // Visual phase speed slows proportionally with refractive index n (v = c/n)
      const visualSpeed = 4.6 / Math.max(1.0, state.refractiveIndex);
      simPhase = (simPhase + safeDt * visualSpeed) % (Math.PI * 200);
      updateWaveGeometry();
    }

    if (scaleHolder) {
      scaleHolder.rotation.y += safeDt * 0.85;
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
    prevBand = null;
    prevLogFreq = null;
    eRibbon = null;
    bRibbon = null;
    eFillMesh = null;
    bFillMesh = null;
    eArrows = [];
    bArrows = [];
    ePts = [];
    bPts = [];
    cursorGroup = null;
    mediumBlock = null;
    scaleHolder = null;
    scaleObjects = null;
    labels = new Map();
  },
};
